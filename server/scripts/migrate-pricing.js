const { readFileSync } = require('node:fs');
const path = require('node:path');
const rules = require('../../shared/pricing-rules.json');

const migratePricing = async (client) => {
    await client.query('BEGIN');
    try {
        await client.query("SET LOCAL lock_timeout = '15s'");
        await client.query("SET LOCAL statement_timeout = '60s'");
        await client.query('SELECT pg_advisory_xact_lock(641102882)');
        await client.query(readFileSync(path.join(__dirname, '../migrations/admin-pricing-rules.sql'), 'utf8'));
        await client.query(
            `INSERT INTO pricing_settings (setting_key, rules)
             VALUES ('current', $1::jsonb)
             ON CONFLICT (setting_key) DO NOTHING`,
            [JSON.stringify(rules)]
        );
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    }
};

if (require.main === module) {
    const url = process.env.DATABASE_URL;
    if (!url || /^codex_readonly(?:\.|$)/.test(decodeURIComponent(new URL(url).username))) {
        throw new Error('The Railway application database credential is required for this migration.');
    }
    const pool = require('../db');
    (async () => {
        try {
            const client = await pool.connect();
            try {
                await migratePricing(client);
            } finally {
                client.release();
            }
            console.log('Pricing schema ready');
        } catch (error) {
            console.error('Pricing migration failed', error.code || error.name);
            process.exitCode = 1;
        } finally {
            await pool.end();
        }
    })();
}

module.exports = { migratePricing };
