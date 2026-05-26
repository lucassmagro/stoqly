-- Tabela de notificações
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('estoque_critico', 'venda_realizada', 'ifood_sync', 'entrada_estoque', 'produto_zerado')),
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  read        BOOLEAN NOT NULL DEFAULT false,
  link        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_tenant ON notifications(tenant_id);
CREATE INDEX idx_notifications_tenant_read ON notifications(tenant_id, read);
CREATE INDEX idx_notifications_tenant_created ON notifications(tenant_id, created_at DESC);

-- RLS Policies
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own tenant notifications"
  ON notifications FOR SELECT
  USING (auth.jwt() ->> 'org_id' = tenant_id);

CREATE POLICY "Users can update their own tenant notifications"
  ON notifications FOR UPDATE
  USING (auth.jwt() ->> 'org_id' = tenant_id);

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);
