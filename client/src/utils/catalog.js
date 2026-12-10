import PRICING_RULES from '../../../shared/pricing-rules.json';
import { API_URL } from '../constants/api';

let ACTIVE_PRICING_RULES = PRICING_RULES;
let CATEGORY_LIST = Array.isArray(ACTIVE_PRICING_RULES?.categories)
  ? ACTIVE_PRICING_RULES.categories
  : [];
const pricingRulesListeners = new Set();

const getPricingRules = () => ACTIVE_PRICING_RULES;

const subscribeToPricingRules = (listener) => {
  pricingRulesListeners.add(listener);
  return () => pricingRulesListeners.delete(listener);
};

const setPricingRules = (rules) => {
  if (!Array.isArray(rules?.categories) || rules.categories.length !== CATEGORY_LIST.length) return false;
  ACTIVE_PRICING_RULES = rules;
  CATEGORY_LIST = rules.categories;
  pricingRulesListeners.forEach((listener) => listener());
  return true;
};

const loadPricingRules = async () => {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(`${API_URL}/pricing-rules`, {
      cache: 'no-store',
      signal: controller.signal
    });
    if (!response.ok) return false;
    return setPricingRules(await response.json());
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
};

const normalizeName = (value) => {
  if (typeof value !== 'string') return '';
  return value.toLowerCase();
};

const findCategoryByName = (name) => {
  const normalized = normalizeName(name);
  if (!normalized) return null;
  return (
    CATEGORY_LIST.find((category) =>
      (category?.keywords || []).some((keyword) =>
        normalized.includes(String(keyword).toLowerCase())
      )
    ) || null
  );
};

const findCategoryByKey = (key) =>
  CATEGORY_LIST.find((category) => category?.key === key) || null;

const getUnitCentsFromCategory = (category, quantity) => {
  const qty = Number(quantity);
  if (!category || !Number.isFinite(qty) || qty <= 0) return 0;
  const tiers = Array.isArray(category.tiers) ? category.tiers : [];
  const sorted = [...tiers].sort(
    (first, second) => Number(second.minQty || 0) - Number(first.minQty || 0)
  );
  const match = sorted.find((tier) => qty >= Number(tier.minQty || 0));
  return Number(match?.unitCents || 0);
};

const getTierPrice = (name, quantity) => {
  const category = findCategoryByName(name);
  return getUnitCentsFromCategory(category, quantity) / 100;
};

const isCategory = (name, key) => findCategoryByName(name)?.key === key;

const isLohmannHenName = (name) => isCategory(name, 'layer');
const isMeatHenName = (name) => isCategory(name, 'meat');
const isLambName = (name) => isCategory(name, 'lamb');

const getMinOrderQuantity = (name) =>
  Number(findCategoryByName(name)?.minOrderQty || 0);

const isPickupRestricted = (name, pickupLocation) => {
  const normalizedLocation = normalizeName(pickupLocation);
  if (!normalizedLocation) return false;
  const restricted = findCategoryByName(name)?.restrictedPickupLocations || [];
  return restricted.some(
    (location) => String(location).toLowerCase() === normalizedLocation
  );
};

const getDepositEligibleMinQty = () =>
  Number(findCategoryByKey('layer')?.depositEligibleMinQty || 0);

const getDepositRequiredAboveQty = () =>
  Number(findCategoryByKey('layer')?.depositRequiredAboveQty || 0);

const getDepositRate = () => {
  const rate = Number(findCategoryByKey('layer')?.depositRate);
  if (!Number.isFinite(rate)) return 0.25;
  return Math.min(Math.max(rate, 0), 1);
};

export {
  getTierPrice,
  isLohmannHenName,
  isMeatHenName,
  isLambName,
  getMinOrderQuantity,
  isPickupRestricted,
  getDepositEligibleMinQty,
  getDepositRequiredAboveQty,
  getDepositRate,
  getPricingRules,
  setPricingRules,
  loadPricingRules,
  subscribeToPricingRules,
};
