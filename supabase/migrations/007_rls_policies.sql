-- ============================================================
-- ROW LEVEL SECURITY — Isolamento completo por tenant
-- O tenant_id vem do JWT do Clerk (claim: org_id)
-- ============================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE tenants         ENABLE ROW LEVEL SECURITY;
ALTER TABLE products        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales           ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs      ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Funções helper que leem claims do JWT do Clerk
-- ============================================================

-- Retorna o org_id do Clerk JWT (= tenant_id no banco)
CREATE OR REPLACE FUNCTION get_tenant_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT coalesce(
    current_setting('request.jwt.claims', true)::json->>'org_id',
    ''
  )
$$;

-- Retorna o role do Clerk JWT (org:admin, org:member, etc.)
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT coalesce(
    current_setting('request.jwt.claims', true)::json->>'org_role',
    'org:member'
  )
$$;

-- Retorna o sub (user_id) do Clerk JWT
CREATE OR REPLACE FUNCTION get_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT coalesce(
    current_setting('request.jwt.claims', true)::json->>'sub',
    ''
  )
$$;

-- ============================================================
-- TENANTS — cada org só lê/edita o próprio tenant
-- ============================================================
CREATE POLICY "tenants_select_own" ON tenants
  FOR SELECT USING (id = get_tenant_id());

CREATE POLICY "tenants_update_own" ON tenants
  FOR UPDATE USING (id = get_tenant_id());

-- INSERT é feito pelo admin client (webhook do Clerk), não pelo usuário autenticado

-- ============================================================
-- PRODUCTS — isolamento por tenant
-- ============================================================
CREATE POLICY "products_tenant_all" ON products
  FOR ALL USING (tenant_id = get_tenant_id());

-- ============================================================
-- SALES — isolamento por tenant + vendedor vê só as próprias
-- ============================================================
CREATE POLICY "sales_tenant_select" ON sales
  FOR SELECT USING (
    tenant_id = get_tenant_id() AND (
      get_user_role() IN ('org:admin', 'org:manager')
      OR user_id = get_user_id()
    )
  );

CREATE POLICY "sales_tenant_insert" ON sales
  FOR INSERT WITH CHECK (tenant_id = get_tenant_id());

CREATE POLICY "sales_tenant_update" ON sales
  FOR UPDATE USING (
    tenant_id = get_tenant_id() AND
    get_user_role() IN ('org:admin', 'org:manager')
  );

-- Cancelamentos são feitos via UPDATE (status = 'cancelled'), não DELETE
-- Proibir DELETE de vendas por todos os roles
CREATE POLICY "sales_no_delete" ON sales
  FOR DELETE USING (false);

-- ============================================================
-- SALE_ITEMS — acesso via sales do mesmo tenant
-- ============================================================
CREATE POLICY "sale_items_tenant" ON sale_items
  FOR ALL USING (
    sale_id IN (
      SELECT id FROM sales WHERE tenant_id = get_tenant_id()
    )
  );

-- ============================================================
-- STOCK_MOVEMENTS — isolamento por tenant
-- ============================================================
CREATE POLICY "stock_movements_tenant_select" ON stock_movements
  FOR SELECT USING (tenant_id = get_tenant_id());

CREATE POLICY "stock_movements_tenant_insert" ON stock_movements
  FOR INSERT WITH CHECK (tenant_id = get_tenant_id());

-- Movimentações são imutáveis (sem UPDATE ou DELETE)
CREATE POLICY "stock_movements_no_update" ON stock_movements
  FOR UPDATE USING (false);

CREATE POLICY "stock_movements_no_delete" ON stock_movements
  FOR DELETE USING (false);

-- ============================================================
-- CHAT_SESSIONS — isolamento por tenant
-- ============================================================
CREATE POLICY "chat_sessions_tenant" ON chat_sessions
  FOR ALL USING (tenant_id = get_tenant_id());

-- ============================================================
-- AUDIT_LOGS — somente admin/manager leem; ninguém altera
-- ============================================================
CREATE POLICY "audit_logs_select" ON audit_logs
  FOR SELECT USING (
    tenant_id = get_tenant_id() AND
    get_user_role() IN ('org:admin', 'org:manager')
  );

-- INSERT permitido apenas via admin client (service_role bypassa RLS)
-- UPDATE e DELETE proibidos para todos
REVOKE UPDATE, DELETE ON audit_logs FROM authenticated;
REVOKE UPDATE, DELETE ON audit_logs FROM anon;
