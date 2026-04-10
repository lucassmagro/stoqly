-- ============================================================
-- SECURITY FIXES — Correcoes identificadas na auditoria
-- ============================================================

-- 1. Fix get_tenant_id(): retornar NULL em vez de '' quando claim falta
-- NULL = NULL e FALSE em PostgreSQL, impedindo acesso indevido
CREATE OR REPLACE FUNCTION get_tenant_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT current_setting('request.jwt.claims', true)::json->>'org_id'
$$;

-- 2. Fix get_user_id(): retornar NULL em vez de ''
CREATE OR REPLACE FUNCTION get_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT current_setting('request.jwt.claims', true)::json->>'sub'
$$;

-- 3. Fix get_user_role(): retornar NULL em vez de 'org:member' padrao
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT current_setting('request.jwt.claims', true)::json->>'org_role'
$$;

-- 4. CHECK constraint: stock_current nao pode ser negativo
ALTER TABLE products ADD CONSTRAINT check_stock_non_negative
  CHECK (stock_current >= 0);

-- 5. CHECK constraint: discount nao pode exceder subtotal, total deve ser >= 0
ALTER TABLE sales ADD CONSTRAINT check_discount_not_exceeds_subtotal
  CHECK (discount <= subtotal);

ALTER TABLE sales DROP CONSTRAINT IF EXISTS sales_total_check;
ALTER TABLE sales ADD CONSTRAINT check_total_non_negative
  CHECK (total >= 0);

-- 6. Trigger para impedir stock negativo ANTES do insert
CREATE OR REPLACE FUNCTION validate_stock_movement()
RETURNS TRIGGER AS $$
DECLARE
  current_stock INTEGER;
BEGIN
  -- So validar movimentos de saida (quantity negativa)
  IF NEW.quantity < 0 THEN
    SELECT stock_current INTO current_stock
    FROM products
    WHERE id = NEW.product_id
    FOR UPDATE;  -- Lock a row para evitar race condition

    IF current_stock + NEW.quantity < 0 THEN
      RAISE EXCEPTION 'Estoque insuficiente. Disponivel: %, solicitado: %',
        current_stock, ABS(NEW.quantity);
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger BEFORE INSERT para validar antes do update_product_stock
CREATE TRIGGER validate_stock_before_movement
  BEFORE INSERT ON stock_movements
  FOR EACH ROW EXECUTE FUNCTION validate_stock_movement();

-- 7. Atualizar trigger de estoque com lock para evitar race condition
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

-- 8. Tornar audit_logs verdadeiramente imutavel (mesmo via service_role)
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs sao imutaveis e nao podem ser alterados ou deletados';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_audit_update
  BEFORE UPDATE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

CREATE TRIGGER prevent_audit_delete
  BEFORE DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

-- 9. Fix sale_items policy: vendedor so ve items das proprias vendas
DROP POLICY IF EXISTS "sale_items_tenant" ON sale_items;

CREATE POLICY "sale_items_tenant_select" ON sale_items
  FOR SELECT USING (
    sale_id IN (
      SELECT id FROM sales
      WHERE tenant_id = get_tenant_id()
      AND (
        get_user_role() IN ('org:admin', 'org:manager')
        OR user_id = get_user_id()
      )
    )
  );

CREATE POLICY "sale_items_tenant_insert" ON sale_items
  FOR INSERT WITH CHECK (
    sale_id IN (
      SELECT id FROM sales WHERE tenant_id = get_tenant_id()
    )
  );

-- sale_items nao devem ser editados nem deletados diretamente
CREATE POLICY "sale_items_no_update" ON sale_items
  FOR UPDATE USING (false);

CREATE POLICY "sale_items_no_delete" ON sale_items
  FOR DELETE USING (false);

-- 10. Fix chat_sessions: separar policies por operacao
DROP POLICY IF EXISTS "chat_sessions_tenant" ON chat_sessions;

CREATE POLICY "chat_sessions_select" ON chat_sessions
  FOR SELECT USING (tenant_id = get_tenant_id());

CREATE POLICY "chat_sessions_insert" ON chat_sessions
  FOR INSERT WITH CHECK (
    tenant_id = get_tenant_id()
    AND user_id = get_user_id()
  );

-- Chat sessions sao imutaveis
CREATE POLICY "chat_sessions_no_update" ON chat_sessions
  FOR UPDATE USING (false);

CREATE POLICY "chat_sessions_no_delete" ON chat_sessions
  FOR DELETE USING (false);
