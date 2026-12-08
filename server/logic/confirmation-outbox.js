const { randomUUID } = require('node:crypto');

const claimConfirmation = async (pool, orderId = null) => {
    const result = await pool.query(
        `WITH candidate AS (
            SELECT order_id FROM confirmation_outbox
            WHERE finished_at IS NULL AND next_attempt_at <= NOW()
              AND (lease_until IS NULL OR lease_until <= NOW())
              AND ($1::uuid IS NULL OR order_id = $1)
            ORDER BY next_attempt_at
            LIMIT 1 FOR UPDATE SKIP LOCKED
         )
         UPDATE confirmation_outbox AS job
         SET lease_until = NOW() + INTERVAL '10 minutes', lease_token = $2,
             first_attempt_at = COALESCE(first_attempt_at, NOW()), attempts = attempts + 1
         FROM candidate WHERE job.order_id = candidate.order_id
         RETURNING job.*,
            job.first_attempt_at <= NOW() - INTERVAL '23 hours' AS expired`,
        [orderId, randomUUID()]
    );
    return result.rows[0];
};

const saveConfirmationMessage = async (pool, job, message) => {
    const result = await pool.query(
        `UPDATE confirmation_outbox SET message = COALESCE(message, $3::jsonb)
         WHERE order_id = $1 AND lease_token = $2 AND lease_until > NOW()
         RETURNING message`,
        [job.order_id, job.lease_token, JSON.stringify(message)]
    );
    if (!result.rows[0]) throw new Error('Confirmation delivery lease expired');
    return result.rows[0].message;
};

const persistConfirmationRequest = async (pool, job, body) => {
    const result = await pool.query(
        `UPDATE confirmation_outbox SET provider_body = COALESCE(provider_body, $3)
         WHERE order_id = $1 AND lease_token = $2 AND lease_until > NOW()
           AND first_attempt_at > NOW() - INTERVAL '23 hours'
         RETURNING provider_body`,
        [job.order_id, job.lease_token, body]
    );
    if (!result.rows[0]) throw new Error('Confirmation delivery lease or retry window expired');
    return result.rows[0].provider_body;
};

const settleConfirmation = async (pool, job, outcome, retry = false) => {
    const delayMinutes = Math.min(60, 2 ** Math.min(job.attempts, 6));
    await pool.query(
        `UPDATE confirmation_outbox
         SET finished_at = CASE WHEN $4 THEN NULL ELSE NOW() END,
             next_attempt_at = NOW() + $5 * INTERVAL '1 minute',
             lease_until = NULL, lease_token = NULL, outcome = $3,
             message = CASE WHEN $4 THEN message ELSE NULL END,
             provider_body = CASE WHEN $4 THEN provider_body ELSE NULL END
         WHERE order_id = $1 AND lease_token = $2`,
        [job.order_id, job.lease_token, outcome, retry, delayMinutes]
    );
};

module.exports = { claimConfirmation, saveConfirmationMessage, persistConfirmationRequest, settleConfirmation };
