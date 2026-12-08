CREATE TABLE IF NOT EXISTS confirmation_outbox (
    order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
    delivery_id uuid NOT NULL DEFAULT gen_random_uuid(),
    message jsonb,
    provider_body text,
    first_attempt_at timestamptz,
    next_attempt_at timestamptz NOT NULL DEFAULT NOW(),
    lease_until timestamptz,
    lease_token uuid,
    attempts integer NOT NULL DEFAULT 0,
    finished_at timestamptz,
    outcome text
);

ALTER TABLE confirmation_outbox ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS confirmation_outbox_due
    ON confirmation_outbox (next_attempt_at) WHERE finished_at IS NULL;

CREATE OR REPLACE FUNCTION queue_order_confirmation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status IN ('paid', 'fulfilled', 'picked_up')
       AND NEW.confirmation_email_sent_at IS NULL THEN
        IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
            INSERT INTO confirmation_outbox (order_id) VALUES (NEW.id)
            ON CONFLICT (order_id) DO NOTHING;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER queue_order_confirmation
AFTER INSERT OR UPDATE OF status ON orders
FOR EACH ROW EXECUTE FUNCTION queue_order_confirmation();
