-- Movimentações de estoque
CREATE TABLE IF NOT EXISTS stock_movements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id),
  user_id     TEXT NOT NULL,  -- Clerk user.id
  type        TEXT NOT NULL
              CHECK (type IN ('purchase', 'sale', 'loss', 'adjustment')),
  quantity    INTEGER NOT NULL,  -- positivo = entrada, negativo = saída
  reason      TEXT,
  sale_id     UUID REFERENCES sales(id),
  unit_cost   NUMERIC(10, 2),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_movements_tenant ON stock_movements(tenant_id);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_tenant_created ON stock_movements(tenant_id, created_at DESC);

-- Trigger: atualiza stock_current automaticamente após cada movimentação
CREATE OR REPLACE FUNCTION update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET
    stock_current = stock_current + NEW.quantity,
    updated_at = now()
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_stock_movement
  AFTER INSERT ON stock_movements
  FOR EACH ROW EXECUTE FUNCTION update_product_stock();
