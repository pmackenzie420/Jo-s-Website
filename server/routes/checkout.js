const {
    CheckoutHttpError,
    parseCheckoutContext,
    resolvePickupDateId,
    buildCheckoutQuote,
    createReservedOrder,
    createCheckoutSession,
    buildOrderConfirmResponse
} = require('../logic/checkout-service');
const { logError } = require('../utils/logger');
const PRODUCT_CATALOG = require('../../shared/products-catalog.json');

const registerCheckoutRoutes = (app, deps) => {
    const {
        pool,
        stripe,
        sendServerError,
        checkoutLimiter: providedCheckoutLimiter,
        emailVerifyLimiter: providedEmailVerifyLimiter,
        orderConfirmLimiter,
        getRequestBaseUrl,
        normalizeCheckoutItems,
        normalizeLanguage,
        sanitizeText,
        isValidEmail,
        calculateItemPrice,
        isLohmannHenName,
        getMinimumOrderQuantity,
        getDepositEligibleMinQty,
        getDepositRequiredAboveQty,
        isPickupLocationRestricted,
        getPaymentDetails,
        getOrderSummary,
        parseCookies,
        signOrderConfirmToken,
        verifyOrderConfirmToken,
        verifyCheckoutEmail,
        verifyManagedEmailAddress: verifyManagedEmailAddressOverride,
        getCookieOptions,
        ORDER_CONFIRM_COOKIE,
        ORDER_CONFIRM_TTL_MS,
        CHECKOUT_MAX_ITEM_ROWS,
        RESERVED_ORDER_STATUS,
        CHECKOUT_RESERVATION_TTL_MINUTES,
        PAID_STATUSES,
        reserveStockForItems,
        withTransaction,
        finalizeOrderFromSession,
        releaseReservedOrder,
        sweepExpiredReservedOrders
    } = deps;
    const checkoutLimiter = typeof providedCheckoutLimiter === 'function'
        ? providedCheckoutLimiter
        : (_req, _res, next) => next();
    const emailVerifyLimiter = typeof providedEmailVerifyLimiter === 'function'
        ? providedEmailVerifyLimiter
        : (_req, _res, next) => next();
    const verifyEmail = typeof verifyCheckoutEmail === 'function'
        ? verifyCheckoutEmail
        : async () => ({
            accepted: true,
            shouldBlock: false,
            status: 'warning',
            reason: 'unconfigured',
            message: 'Email verification unavailable.',
            normalizedEmail: '',
            suggestion: null
        });
    const verifyManagedAddress = typeof verifyManagedEmailAddressOverride === 'function'
        ? verifyManagedEmailAddressOverride
        : async ({ email, language, verifyEmail: verifyEmailOverride }) => {
            const verification = await verifyEmailOverride(email, { language });
            return {
                normalizedEmail: verification?.normalizedEmail || String(email || '').trim().toLowerCase(),
                status: String(
                    verification?.status
                    || (verification?.shouldBlock ? 'invalid' : 'valid')
                ).trim().toLowerCase() || 'valid',
                shouldBlock: Boolean(verification?.shouldBlock),
                message: String(verification?.message || '').trim(),
                reason: String(verification?.reason || '').trim(),
                suggestion: verification?.suggestion || null,
                verification
            };
        };
    const configuredSweepIntervalSeconds = Number(process.env.CHECKOUT_SWEEP_MIN_INTERVAL_SECONDS);
    const checkoutSweepMinIntervalSeconds = Number.isFinite(configuredSweepIntervalSeconds)
        ? Math.max(configuredSweepIntervalSeconds, 10)
        : 60;
    const checkoutSweepMinIntervalMs = checkoutSweepMinIntervalSeconds * 1000;
    let checkoutSweepRunning = false;
    let lastCheckoutSweepAt = 0;
    const triggerCheckoutSweep = () => {
        if (checkoutSweepRunning) return;
        const now = Date.now();
        if (now - lastCheckoutSweepAt < checkoutSweepMinIntervalMs) return;
        checkoutSweepRunning = true;
        lastCheckoutSweepAt = now;
        Promise.resolve()
            .then(() => sweepExpiredReservedOrders())
            .catch((sweepError) => {
                logError('Checkout-triggered reservation sweep failed', sweepError);
            })
            .finally(() => {
                checkoutSweepRunning = false;
            });
    };

    app.post('/api/checkout/email-verify', emailVerifyLimiter, async (req, res) => {
        try {
            const email = typeof req.body?.email === 'string' ? req.body.email : '';
            const requestedLanguage = req.body?.language || req.get('accept-language');
            const language = normalizeLanguage(requestedLanguage);
            const verification = await verifyManagedAddress({
                pool,
                email,
                language,
                verifyEmail
            });
            return res.json({
                accepted: !verification.shouldBlock,
                normalizedEmail: verification.normalizedEmail,
                status: verification.status,
                message: verification.message || '',
                shouldBlock: verification.shouldBlock,
                suggestion: verification.suggestion || null,
                reason: verification.reason || verification?.verification?.reason || null
            });
        } catch (err) {
            return sendServerError(res, err, 'Email verification failed');
        }
    });

    app.post('/api/product-orders', checkoutLimiter, async (req, res) => {
        try {
            const customer = req.body?.customer || {};
            const name = sanitizeText(customer.name, 200);
            const email = sanitizeText(customer.email, 320).toLowerCase();
            const phone = sanitizeText(customer.phone, 50);
            const address = sanitizeText(customer.address, 300);
            const notes = sanitizeText(req.body?.notes, 1000);
            const deliveryPreference = sanitizeText(req.body?.deliveryPreference, 250);
            const language = normalizeLanguage(req.body?.language);
            if (!name || phone.replace(/\D/g, '').length < 7 || !isValidEmail(email)) {
                return res.status(400).json({ error: language === 'fr'
                    ? 'Veuillez fournir un nom, un téléphone et un courriel valides.'
                    : 'Enter a valid name, phone number, and email.' });
            }
            if (!Array.isArray(req.body?.items) || req.body.items.length < 1 || req.body.items.length > 20) {
                return res.status(400).json({ error: language === 'fr' ? 'Votre panier est vide ou invalide.' : 'Your cart is empty or invalid.' });
            }
            const catalogBySku = new Map(PRODUCT_CATALOG.products.map((product) => [product.sku, product]));
            const requestItems = [];
            for (const rawItem of req.body.items) {
                const product = catalogBySku.get(String(rawItem?.sku || ''));
                const quantity = Number(rawItem?.quantity);
                if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
                    return res.status(400).json({ error: language === 'fr' ? 'Un produit ou une quantité est invalide.' : 'A product or quantity is invalid.' });
                }
                const option = sanitizeText(rawItem?.option, 20);
                const validOptions = [...(product.options?.en || []), ...(product.options?.fr || [])];
                if (validOptions.length && !validOptions.includes(option)) {
                    return res.status(400).json({ error: language === 'fr' ? 'Veuillez choisir une taille valide.' : 'Choose a valid size.' });
                }
                requestItems.push({
                    sku: product.sku,
                    category: product.category,
                    title: product.title[language] || product.title.en,
                    quantity,
                    option: option || null,
                    sampleUnitCents: product.sampleUnitCents,
                    unit: product.unit[language] || product.unit.en
                });
            }
            const hasMeat = requestItems.some((item) => item.category === 'meat');
            const pickup = req.body?.pickup || {};
            const pickupLocation = hasMeat ? sanitizeText(pickup.location, 40) : null;
            const pickupDate = hasMeat ? sanitizeText(pickup.date, 10) : null;
            if (hasMeat) {
                if (!['hemmingford', 'bristol'].includes(pickupLocation) || !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate || '')) {
                    return res.status(400).json({ error: language === 'fr' ? 'Choisissez un lieu et une date de ramassage.' : 'Choose a pickup location and date.' });
                }
                const dateResult = await pool.query(
                    `SELECT id FROM pickup_dates
                     WHERE is_active = true AND date_value = $1::date AND location = $2 AND date_value >= CURRENT_DATE
                     ORDER BY created_at ASC, id ASC LIMIT 1`,
                    [pickupDate, pickupLocation]
                );
                if (!dateResult.rows.length) {
                    return res.status(400).json({ error: language === 'fr' ? 'Cette date de ramassage n’est plus disponible.' : 'That pickup date is no longer available.' });
                }
            }
            const result = await pool.query(
                `INSERT INTO product_orders
                    (customer_name, customer_email, customer_phone, customer_address, language,
                     items, pickup_location, pickup_date, delivery_preference, notes)
                 VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8::date, $9, $10)
                 RETURNING id, created_at`,
                [name, email, phone, address || null, language, JSON.stringify(requestItems), pickupLocation, pickupDate, deliveryPreference || null, notes || null]
            );
            return res.status(201).json({ reference: result.rows[0].id, receivedAt: result.rows[0].created_at });
        } catch (err) {
            return sendServerError(res, err, 'Failed to submit product order request');
        }
    });

    app.post('/api/checkout', checkoutLimiter, async (req, res) => {
        try {
            triggerCheckoutSweep();

            const checkoutContext = parseCheckoutContext(req, {
                normalizeCheckoutItems,
                normalizeLanguage,
                sanitizeText,
                isValidEmail,
                CHECKOUT_MAX_ITEM_ROWS
            });
            const emailAssessment = await verifyManagedAddress({
                pool,
                email: checkoutContext.customerEmail,
                language: checkoutContext.orderLanguage,
                verifyEmail
            });
            if (emailAssessment.shouldBlock) {
                return res.status(400).json({
                    error: emailAssessment.message || 'Customer email cannot receive mail.'
                });
            }
            const verifiedCustomerEmail = emailAssessment.normalizedEmail || checkoutContext.customerEmail;

            const pickupDateId = await resolvePickupDateId(
                pool,
                checkoutContext.pickupDate,
                checkoutContext.pickupLocation,
                checkoutContext.orderLanguage
            );

            const quote = await buildCheckoutQuote({
                pool,
                checkoutItems: checkoutContext.checkoutItems,
                pickupDateId,
                pickupLocation: checkoutContext.pickupLocation,
                requestedPayment: checkoutContext.requestedPayment,
                language: checkoutContext.orderLanguage,
                calculateItemPrice,
                isLohmannHenName,
                getMinimumOrderQuantity,
                getDepositEligibleMinQty,
                getDepositRequiredAboveQty,
                isPickupLocationRestricted
            });

            const baseUrl = getRequestBaseUrl(req);
            if (!baseUrl) {
                return res.status(500).json({ error: 'Checkout redirect URL not configured.' });
            }

            let orderId = null;
            let stripeSessionId = null;
            try {
                orderId = await createReservedOrder({
                    pool,
                    withTransaction,
                    reserveStockForItems,
                    pickupDateId,
                    reservationItems: quote.reservationItems,
                    customerName: checkoutContext.customerName,
                    customerPhone: checkoutContext.customerPhone,
                    customerEmail: verifiedCustomerEmail,
                    customerAddress: checkoutContext.customerAddress,
                    totalCents: quote.totalCents,
                    orderItemsForStorage: quote.orderItemsForStorage,
                    RESERVED_ORDER_STATUS,
                    pickupDate: checkoutContext.pickupDate,
                    pickupLocation: checkoutContext.pickupLocation,
                    paymentType: quote.paymentType,
                    amountPaidCents: quote.amountPaidCents,
                    amountDueCents: quote.amountDueCents,
                    orderLanguage: checkoutContext.orderLanguage,
                    requestId: req.requestId,
                    actorType: 'checkout',
                    actorId: verifiedCustomerEmail || checkoutContext.customerPhone || 'self_service'
                });

                const session = await createCheckoutSession({
                    stripe,
                    orderId,
                    paymentType: quote.paymentType,
                    lineItems: quote.lineItems,
                    baseUrl,
                    CHECKOUT_RESERVATION_TTL_MINUTES
                });
                stripeSessionId = session.id;

                await pool.query(
                    'UPDATE orders SET stripe_payment_id = $1 WHERE id = $2',
                    [session.id, orderId]
                );

                const confirmToken = signOrderConfirmToken(session.id);
                if (confirmToken) {
                    res.cookie(ORDER_CONFIRM_COOKIE, confirmToken, getCookieOptions(ORDER_CONFIRM_TTL_MS));
                }

                return res.json({ url: session.url });
            } catch (checkoutErr) {
                if (stripeSessionId) {
                    try {
                        await stripe.checkout.sessions.expire(stripeSessionId);
                    } catch (expireErr) {
                        logError(`Failed to expire Stripe session ${stripeSessionId}`, expireErr);
                    }
                }
                if (orderId) {
                    try {
                        await releaseReservedOrder(orderId, {
                            actorType: 'system',
                            actorId: 'checkout_cleanup',
                            requestId: req.requestId,
                            inventoryReason: 'checkout_cleanup_release'
                        });
                    } catch (releaseErr) {
                        logError(`Failed to release reservation for order ${orderId}`, releaseErr);
                    }
                }

                if (checkoutErr instanceof CheckoutHttpError) {
                    return res.status(checkoutErr.status).json({ error: checkoutErr.message });
                }
                if (String(checkoutErr?.message || '').includes('Insufficient')) {
                    const soldOutMsg = checkoutContext.orderLanguage === 'fr'
                        ? 'Un ou plusieurs articles viennent de se vendre. Veuillez rafraîchir et réessayer.'
                        : 'One or more items just sold out. Please refresh and try again.';
                    return res.status(409).json({ error: soldOutMsg });
                }
                throw checkoutErr;
            }
        } catch (err) {
            if (err instanceof CheckoutHttpError) {
                return res.status(err.status).json({ error: err.message });
            }
            return sendServerError(res, err, 'Checkout failed');
        }
    });

    app.get('/api/orders/confirm', orderConfirmLimiter, async (req, res) => {
        const sessionId = req.query.session_id;
        if (!sessionId) {
            return res.status(400).json({ error: 'session_id required' });
        }

        let session;
        let stripeSessionLoaded = false;
        try {
            session = await stripe.checkout.sessions.retrieve(sessionId);
            stripeSessionLoaded = Boolean(session);
        } catch (err) {
            logError('Invalid Stripe session', err);
        }

        try {
            let orderId = null;
            let orderStatus = null;
            const cookies = parseCookies(req.headers.cookie);
            const confirmToken = cookies[ORDER_CONFIRM_COOKIE];
            const confirmedSession = verifyOrderConfirmToken(confirmToken);

            if (session?.payment_status === 'paid') {
                const result = await finalizeOrderFromSession(session, {
                    source: 'checkout_confirm',
                    actorType: 'checkout',
                    actorId: 'customer',
                    requestId: req.requestId,
                    providerEventId: session?.id || sessionId,
                    paymentEventType: 'checkout_confirm.finalize'
                });
                if (result.status !== 'missing_order') {
                    orderId = result.orderId;
                    orderStatus = result.status;
                }
            }

            if (!orderId) {
                const lookup = await pool.query(
                    'SELECT id, status FROM orders WHERE stripe_payment_id = $1',
                    [session?.id || sessionId]
                );
                if (lookup.rows.length > 0) {
                    orderId = lookup.rows[0].id;
                    orderStatus = lookup.rows[0].status || orderStatus;
                }
            }

            if (!orderId) {
                return res.status(404).json({ error: 'Order not found' });
            }

            const summary = await getOrderSummary(orderId);
            if (!summary) {
                return res.status(404).json({ error: 'Order not found' });
            }

            const normalizedStatus = String(orderStatus || summary.order?.status || 'pending')
                .trim()
                .toLowerCase();
            const orderNumberRaw = Number(summary.order?.order_number);
            const orderNumber = Number.isFinite(orderNumberRaw) && orderNumberRaw > 0
                ? Math.floor(orderNumberRaw)
                : null;
            const stripePaid = session?.payment_status === 'paid';
            const isPaid =
                normalizedStatus !== 'cancelled'
                && (stripeSessionLoaded ? stripePaid : PAID_STATUSES.has(normalizedStatus));

            if (!isPaid) {
                return res.json({
                    success: false,
                    status: normalizedStatus,
                    order: null,
                    orderId,
                    orderNumber
                });
            }

            return res.json(
                buildOrderConfirmResponse({
                    order: summary.order,
                    items: summary.items,
                    orderStatus,
                    session,
                    sessionId,
                    confirmedSession,
                    normalizeLanguage,
                    getPaymentDetails,
                    PAID_STATUSES
                })
            );
        } catch (err) {
            logError('Error confirming order', err);
            return res.status(500).json({ error: 'Failed to confirm order' });
        }
    });
};

module.exports = {
    registerCheckoutRoutes
};
