CREATE TABLE IF NOT EXISTS pricing_settings (
    setting_key text PRIMARY KEY,
    rules jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE pricing_settings ENABLE ROW LEVEL SECURITY;
