CREATE TABLE IF NOT EXISTS product_orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name text NOT NULL,
    customer_email text NOT NULL,
    customer_phone text NOT NULL,
    customer_address text,
    language text NOT NULL DEFAULT 'en',
    items jsonb NOT NULL,
    pickup_location text,
    pickup_date date,
    delivery_preference text,
    notes text,
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'contacted', 'confirmed', 'completed', 'cancelled')),
    created_at timestamptz NOT NULL DEFAULT NOW(),
    updated_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE product_orders ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS product_orders_created_at_idx
    ON product_orders (created_at DESC);
CREATE INDEX IF NOT EXISTS product_orders_status_created_at_idx
    ON product_orders (status, created_at DESC);
