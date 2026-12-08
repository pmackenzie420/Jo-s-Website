const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { createRequestOriginGuard } = require('../middleware/request-origin');

test('browser form posts cannot trigger an admin action from an untrusted origin', async (t) => {
    const app = express();
    let mutations = 0;
    app.use('/api/admin', createRequestOriginGuard((origin) => origin === 'https://shop.example'));
    app.post('/api/admin/logout', (_req, res) => { mutations++; res.json({ ok: true }); });
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const url = `http://127.0.0.1:${server.address().port}/api/admin/logout`;
    for (const headers of [
        { origin: 'https://attacker.example', 'content-type': 'application/x-www-form-urlencoded' },
        { origin: 'null' },
        { 'sec-fetch-site': 'cross-site' }
    ]) {
        const response = await fetch(url, { method: 'POST', headers });
        assert.equal(response.status, 403);
        await response.text();
    }
    assert.equal(mutations, 0);
    for (const headers of [{ origin: 'https://shop.example' }, {}]) {
        const response = await fetch(url, { method: 'POST', headers });
        assert.equal(response.status, 200);
        await response.text();
    }
    assert.equal(mutations, 2);
});
