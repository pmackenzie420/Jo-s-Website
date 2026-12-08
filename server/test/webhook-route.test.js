const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const { registerWebhookRoutes } = require('../routes/webhook');

const createMockRes = () => {
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        send(payload) {
            this.body = payload;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
    return res;
};

for (const type of ['checkout.session.completed', 'checkout.session.expired']) {
    test(`${type} returns a retryable error when database processing fails`, async () => {
        const handlers = {};
        const app = { post: (path, ...steps) => { handlers[path] = steps.at(-1); } };
        const fail = async () => { throw new Error('database unavailable'); };
        registerWebhookRoutes(app, {
            stripe: { webhooks: { constructEvent: (body) => body } },
            webhookSecret: 'test',
            finalizeOrderFromSession: fail,
            releaseReservedOrder: fail
        });
        const res = createMockRes();
        await handlers['/api/webhook']({
            headers: { 'stripe-signature': 'test' },
            body: { type, data: { object: { id: 'cs_test', metadata: { order_id: 'order-1' } } } }
        }, res);
        assert.equal(res.statusCode, 500);
        assert.notDeepEqual(res.body, { received: true });
    });
}

test('webhook route finalizes completed sessions and releases expired reservations', async () => {
    const routeHandlers = {};
    const app = {
        post(path, ...handlers) {
            routeHandlers[`POST ${path}`] = handlers[handlers.length - 1];
        }
    };

    const finalizeCalls = [];
    const releaseCalls = [];
    const stripe = {
        webhooks: {
            constructEvent(body) {
                return body;
            }
        }
    };

    registerWebhookRoutes(app, {
        stripe,
        webhookSecret: 'whsec_test',
        finalizeOrderFromSession: async (session) => {
            finalizeCalls.push(session.id);
            return { status: 'paid', orderId: session.metadata?.order_id || 'order-1' };
        },
        releaseReservedOrder: async (orderId) => {
            releaseCalls.push(orderId);
            return { status: 'released', orderId };
        }
    });

    const webhookHandler = routeHandlers['POST /api/webhook'];
    assert.ok(webhookHandler);

    const completedReq = {
        headers: { 'stripe-signature': 'sig' },
        body: {
            type: 'checkout.session.completed',
            data: { object: { id: 'cs_completed', metadata: { order_id: 'ord_1' } } }
        }
    };
    const completedRes = createMockRes();
    await webhookHandler(completedReq, completedRes);
    assert.equal(completedRes.statusCode, 200);
    assert.deepEqual(completedRes.body, { received: true });
    assert.deepEqual(finalizeCalls, ['cs_completed']);

    const expiredReq = {
        headers: { 'stripe-signature': 'sig' },
        body: {
            type: 'checkout.session.expired',
            data: { object: { id: 'cs_expired', metadata: { order_id: 'ord_2' } } }
        }
    };
    const expiredRes = createMockRes();
    await webhookHandler(expiredReq, expiredRes);
    assert.equal(expiredRes.statusCode, 200);
    assert.deepEqual(expiredRes.body, { received: true });
    assert.deepEqual(releaseCalls, ['ord_2']);
});

test('email webhook route returns 503 when Resend webhook secret is missing', async () => {
    const routeHandlers = {};
    const app = {
        post(path, ...handlers) {
            routeHandlers[`POST ${path}`] = handlers[handlers.length - 1];
        }
    };

    registerWebhookRoutes(app, {
        stripe: {
            webhooks: {
                constructEvent(body) {
                    return body;
                }
            }
        },
        webhookSecret: 'whsec_test',
        finalizeOrderFromSession: async () => ({ status: 'paid', orderId: 'order-1' }),
        releaseReservedOrder: async () => ({ status: 'released', orderId: 'order-1' })
    });

    const emailWebhookHandler = routeHandlers['POST /api/email/webhook'];
    assert.ok(emailWebhookHandler);

    const req = {
        headers: {},
        body: Buffer.from('{}', 'utf8')
    };
    const res = createMockRes();

    await emailWebhookHandler(req, res);

    assert.equal(res.statusCode, 503);
    assert.equal(res.body, 'Resend webhook not configured');
});
