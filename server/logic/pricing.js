const pool = require('../db');
const { parseOrderItems } = require('../utils/helpers');
const PRICING_RULES = require('../../shared/pricing-rules.json');

let ACTIVE_PRICING_RULES = PRICING_RULES;

const getPricingRules = () => JSON.parse(JSON.stringify(ACTIVE_PRICING_RULES));

const normalizeEditablePricingRules = (candidate) => {
    const defaults = Array.isArray(PRICING_RULES?.categories) ? PRICING_RULES.categories : [];
    const supplied = Array.isArray(candidate?.categories) ? candidate.categories : [];
    if (supplied.length !== defaults.length) return null;

    const categories = defaults.map((category) => {
        const update = supplied.find((item) => item?.key === category.key);
        if (!update || !Array.isArray(update.tiers) || update.tiers.length < 1 || update.tiers.length > 20) {
            return null;
        }
        const seen = new Set();
        const tiers = update.tiers.map((tier) => {
            const minQty = Number(tier?.minQty);
            const unitCents = Number(tier?.unitCents);
            if (
                !Number.isInteger(minQty) || minQty < 1 || minQty > 1_000_000
                || !Number.isInteger(unitCents) || unitCents < 1 || unitCents > 10_000_000
                || seen.has(minQty)
            ) return null;
            seen.add(minQty);
            return { minQty, unitCents };
        });
        if (tiers.some((tier) => !tier)) return null;
        return { ...category, tiers: tiers.sort((a, b) => b.minQty - a.minQty) };
    });
    if (categories.some((category) => !category)) return null;
    return { ...PRICING_RULES, categories };
};

const setPricingRules = (rules) => {
    const normalized = normalizeEditablePricingRules(rules);
    if (!normalized) throw new Error('Invalid pricing rules.');
    ACTIVE_PRICING_RULES = normalized;
    return getPricingRules();
};

const loadPricingRules = async (client) => {
    const result = await client.query(
        "SELECT rules FROM pricing_settings WHERE setting_key = 'current'"
    );
    if (result.rows[0]?.rules) setPricingRules(result.rows[0].rules);
    return getPricingRules();
};

const CATEGORY_LIST = () => Array.isArray(ACTIVE_PRICING_RULES?.categories)
    ? ACTIVE_PRICING_RULES.categories
    : [];

const normalizeName = (value) => {
    if (typeof value !== 'string') return '';
    return value.toLowerCase();
};

const findCategoryByName = (name) => {
    const normalized = normalizeName(name);
    if (!normalized) return null;
    return CATEGORY_LIST().find((category) =>
        (category?.keywords || []).some((keyword) =>
            normalized.includes(String(keyword).toLowerCase())
        )
    ) || null;
};

const findCategoryByKey = (key) =>
    CATEGORY_LIST().find((category) => category?.key === key) || null;

const getUnitCentsFromCategory = (category, quantity) => {
    const qty = Number(quantity);
    if (!category || !Number.isFinite(qty) || qty <= 0) return 0;
    const tiers = Array.isArray(category.tiers) ? category.tiers : [];
    const sorted = [...tiers].sort((first, second) =>
        Number(second.minQty || 0) - Number(first.minQty || 0)
    );
    const match = sorted.find((tier) => qty >= Number(tier.minQty || 0));
    return Number(match?.unitCents || 0);
};

const calculateItemPrice = (henName, qty) => {
    const category = findCategoryByName(henName);
    return getUnitCentsFromCategory(category, qty);
};

const isCategory = (name, key) => findCategoryByName(name)?.key === key;
const isLohmannHenName = (name) => isCategory(name, 'layer');
const isMeatHenName = (name) => isCategory(name, 'meat');
const isLambName = (name) => isCategory(name, 'lamb');
const getMinimumOrderQuantity = (name) =>
    Number(findCategoryByName(name)?.minOrderQty || 0);
const getDepositEligibleMinQty = () =>
    Number(findCategoryByKey('layer')?.depositEligibleMinQty || 0);
const getDepositRequiredAboveQty = () =>
    Number(findCategoryByKey('layer')?.depositRequiredAboveQty || 0);
const getDepositRate = () => {
    const rate = Number(findCategoryByKey('layer')?.depositRate);
    if (!Number.isFinite(rate)) return 0.25;
    return Math.min(Math.max(rate, 0), 1);
};

const isPickupLocationRestricted = (name, pickupLocation) => {
    const normalizedLocation = normalizeName(pickupLocation);
    if (!normalizedLocation) return false;
    const restricted = findCategoryByName(name)?.restrictedPickupLocations || [];
    return restricted.some(
        (location) => String(location).toLowerCase() === normalizedLocation
    );
};

const getPaymentDetails = (order) => {
    const totalCents = Number(order?.total_cents ?? 0);
    const amountPaidRaw = Number(order?.amount_paid_cents);
    const amountDueRaw = Number(order?.amount_due_cents);
    const paidCents = Number.isFinite(amountPaidRaw) ? amountPaidRaw : totalCents;
    const dueCents = Number.isFinite(amountDueRaw)
        ? amountDueRaw
        : Math.max(totalCents - paidCents, 0);
    const paymentType = order?.payment_type || (dueCents > 0 ? 'deposit' : 'full');
    return { totalCents, paidCents, dueCents, paymentType };
};

const getOrderSummary = async (orderId) => {
    const orderResult = await pool.query(
        `SELECT 
            orders.*,
            COALESCE(NULLIF(TRIM(orders.customer_name), ''), customers.name) as customer_name,
            COALESCE(NULLIF(TRIM(orders.customer_phone), ''), customers.phone) as customer_phone,
            COALESCE(NULLIF(TRIM(orders.customer_address), ''), customers.address) as customer_address
         FROM orders
         LEFT JOIN customers ON orders.customer_id = customers.id
         WHERE orders.id = $1`,
        [orderId]
    );

    if (orderResult.rows.length === 0) {
        return null;
    }

    const order = orderResult.rows[0];
    const parsedItems = parseOrderItems(order.items);
    const itemIds = parsedItems
        .map((item) => String(item.id))
        .filter((id) => id && id !== 'undefined' && id !== 'null');
    let henMap = new Map();
    if (itemIds.length > 0) {
        const hensResult = await pool.query(
            'SELECT id::text as id, name FROM hens WHERE id::text = ANY($1::text[])',
            [itemIds]
        );
        henMap = new Map(hensResult.rows.map((hen) => [hen.id, hen.name]));
    }
    const items = parsedItems.map((item) => {
        const id = String(item.id);
        const quantity = Number(item.quantity ?? item.qty ?? 0);
        const rawName = item.name || henMap.get(id) || 'Item';
        const name = String(rawName);
        const persistedUnitCents = Number(item.unit_cents ?? item.unitCents);
        const persistedLineCents = Number(item.line_cents ?? item.lineCents);
        const unitCents = Number.isFinite(persistedUnitCents) && persistedUnitCents >= 0
            ? Math.floor(persistedUnitCents)
            : calculateItemPrice(name, quantity);
        const calculatedLineCents = unitCents * quantity;
        const lineCents = Number.isFinite(persistedLineCents) && persistedLineCents >= 0
            ? Math.floor(persistedLineCents)
            : calculatedLineCents;
        return {
            id,
            name,
            quantity,
            unit_cents: unitCents,
            line_cents: lineCents
        };
    });

    return { order, items };
};

module.exports = {
    getPricingRules,
    normalizeEditablePricingRules,
    setPricingRules,
    loadPricingRules,
    calculateItemPrice,
    isLohmannHenName,
    isMeatHenName,
    isLambName,
    getMinimumOrderQuantity,
    getDepositEligibleMinQty,
    getDepositRequiredAboveQty,
    getDepositRate,
    isPickupLocationRestricted,
    getPaymentDetails,
    getOrderSummary
};
