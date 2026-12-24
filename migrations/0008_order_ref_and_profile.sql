ALTER TABLE orders ADD COLUMN order_ref TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS orders_order_ref ON orders(order_ref) WHERE order_ref IS NOT NULL;
ALTER TABLE shipsite_sessions ADD COLUMN user_name TEXT;
ALTER TABLE shipsite_sessions ADD COLUMN user_picture TEXT;
