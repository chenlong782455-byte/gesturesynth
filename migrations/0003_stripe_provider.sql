UPDATE orders SET provider = 'stripe' WHERE provider = 'waffo';
UPDATE events SET provider = 'stripe' WHERE provider = 'waffo';
