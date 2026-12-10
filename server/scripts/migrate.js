const { readFileSync } = require('node:fs');
const path = require('node:path');
const { ensurePickupDateNotesSchema } = require('../logic/pickup');
const { ensureOrderCustomerSnapshotsSchema } = require('../logic/order-customer-snapshots');
const { ensureAuditOpsSchema } = require('../logic/audit-ops');
const { ensureEmailOpsSchema } = require('../logic/email-ops');
const DEFAULT_PRICING_RULES = JSON.parse(readFileSync(
    path.join(__dirname, '../../shared/pricing-rules.json'),
    'utf8'
));

const migrations = [
    ['001-existing-runtime-schema', async (client) => {
        await ensurePickupDateNotesSchema(client);
        await ensureOrderCustomerSnapshotsSchema(client);
        await ensureAuditOpsSchema(client);
        await ensureEmailOpsSchema(client);
        await client.query(`
            CREATE TABLE IF NOT EXISTS rate_limit_entries (
                key text PRIMARY KEY,
                count integer NOT NULL,
                reset_at timestamptz NOT NULL
            );
            CREATE INDEX IF NOT EXISTS rate_limit_entries_reset_at_idx ON rate_limit_entries (reset_at)
        `);
    }],
    ['002-confirmation-outbox', (client) => client.query(
        readFileSync(path.join(__dirname, '../migrations/confirmation-outbox.sql'), 'utf8')
    )],
    ['003-admin-pricing-rules', async (client) => {
        await client.query(readFileSync(
            path.join(__dirname, '../migrations/admin-pricing-rules.sql'),
            'utf8'
        ));
        await client.query(
            `INSERT INTO pricing_settings (setting_key, rules)
             VALUES ('current', $1::jsonb)
             ON CONFLICT (setting_key) DO NOTHING`,
            [JSON.stringify(DEFAULT_PRICING_RULES)]
        );
    }],
    ['004-product-orders', (client) => client.query(
        readFileSync(path.join(__dirname, '../migrations/product-orders.sql'), 'utf8')
    )]
];

const migrate = async (client) => {
    await client.query('BEGIN');
    try {
        await client.query("SET LOCAL lock_timeout = '15s'");
        await client.query("SET LOCAL statement_timeout = '90s'");
        await client.query('SELECT pg_advisory_xact_lock(641102882)');
        await client.query('CREATE TABLE IF NOT EXISTS app_schema_migrations (id text PRIMARY KEY)');
        for (const [id, run] of migrations) {
            const existing = await client.query('SELECT id FROM app_schema_migrations WHERE id = $1', [id]);
            if (existing.rows.length) continue;
            await run(client);
            await client.query('INSERT INTO app_schema_migrations (id) VALUES ($1)', [id]);
        }
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    }
};

if (require.main === module) {
    const pool = (() => {
        const connectionString = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
        if (!connectionString) throw new Error('Set MIGRATION_DATABASE_URL or DATABASE_URL explicitly.');
        if (/^codex_readonly(?:\.|$)/.test(decodeURIComponent(new URL(connectionString).username))) {
            throw new Error('The audit credential cannot run migrations.');
        }
        const { Pool } = require('pg');
        return new Pool({
            connectionString,
            connectionTimeoutMillis: 15_000,
            ssl: {
                rejectUnauthorized: true,
                ca: readFileSync(path.join(__dirname, '../certs/supabase-ca.crt'), 'utf8')
            }
        });
    })();

    (async () => {
        try {
            const client = await pool.connect();
            try {
                await migrate(client);
                console.log('Application migrations complete');
            } finally {
                client.release();
            }
        } catch (err) {
            console.error('Application migration failed', err.code || err.name);
            process.exitCode = 1;
        } finally {
            await pool.end();
        }
    })();
}

module.exports = { migrate };
