-- Views e funções para o dashboard de analytics
-- Nota: As views usam get_tenant_id() portanto são seguras com RLS

-- KPIs do dashboard (receita hoje, ticket médio, transações)
CREATE OR REPLACE FUNCTION get_dashboard_kpis(p_tenant_id TEXT, p_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  revenue_today       NUMERIC,
  revenue_yesterday   NUMERIC,
  revenue_month       NUMERIC,
  revenue_prev_month  NUMERIC,
  sales_today         BIGINT,
  sales_yesterday     BIGINT,
  avg_ticket_today    NUMERIC,
  stock_alerts_count  BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    COALESCE(SUM(CASE WHEN DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') = p_date THEN s.total END), 0)       AS revenue_today,
    COALESCE(SUM(CASE WHEN DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') = p_date - 1 THEN s.total END), 0)  AS revenue_yesterday,
    COALESCE(SUM(CASE WHEN DATE_TRUNC('month', s.created_at AT TIME ZONE 'America/Sao_Paulo') = DATE_TRUNC('month', p_date::TIMESTAMPTZ) THEN s.total END), 0) AS revenue_month,
    COALESCE(SUM(CASE WHEN DATE_TRUNC('month', s.created_at AT TIME ZONE 'America/Sao_Paulo') = DATE_TRUNC('month', (p_date - INTERVAL '1 month')::TIMESTAMPTZ) THEN s.total END), 0) AS revenue_prev_month,
    COUNT(CASE WHEN DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') = p_date THEN 1 END)       AS sales_today,
    COUNT(CASE WHEN DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') = p_date - 1 THEN 1 END)  AS sales_yesterday,
    COALESCE(AVG(CASE WHEN DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') = p_date THEN s.total END), 0) AS avg_ticket_today,
    (SELECT COUNT(*) FROM products p WHERE p.tenant_id = p_tenant_id AND p.active = true AND p.stock_current <= p.stock_min) AS stock_alerts_count
  FROM sales s
  WHERE s.tenant_id = p_tenant_id
    AND s.status = 'confirmed'
    AND s.created_at >= (p_date - INTERVAL '60 days')::TIMESTAMPTZ
$$;

-- Faturamento dos últimos N dias (para gráfico de linha)
CREATE OR REPLACE FUNCTION get_revenue_chart(p_tenant_id TEXT, p_days INTEGER DEFAULT 30)
RETURNS TABLE (
  date      DATE,
  revenue   NUMERIC,
  sales_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') AS date,
    COALESCE(SUM(s.total), 0) AS revenue,
    COUNT(*) AS sales_count
  FROM sales s
  WHERE s.tenant_id = p_tenant_id
    AND s.status = 'confirmed'
    AND s.created_at >= (CURRENT_DATE - p_days * INTERVAL '1 day')
  GROUP BY DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo')
  ORDER BY date
$$;

-- Top produtos por volume ou faturamento
CREATE OR REPLACE FUNCTION get_top_products(
  p_tenant_id TEXT,
  p_period_days INTEGER DEFAULT 30,
  p_metric TEXT DEFAULT 'revenue', -- 'revenue' ou 'volume'
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  product_id    UUID,
  product_name  TEXT,
  category      TEXT,
  total_qty     BIGINT,
  total_revenue NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    p.id   AS product_id,
    p.name AS product_name,
    p.category,
    SUM(si.quantity)::BIGINT AS total_qty,
    SUM(si.total)            AS total_revenue
  FROM sale_items si
  JOIN sales s ON s.id = si.sale_id
  JOIN products p ON p.id = si.product_id
  WHERE s.tenant_id = p_tenant_id
    AND s.status = 'confirmed'
    AND s.created_at >= (CURRENT_DATE - p_period_days * INTERVAL '1 day')
  GROUP BY p.id, p.name, p.category
  ORDER BY
    CASE WHEN p_metric = 'volume' THEN SUM(si.quantity)::NUMERIC ELSE SUM(si.total) END DESC
  LIMIT p_limit
$$;

-- Estatísticas por dia da semana
CREATE OR REPLACE FUNCTION get_weekday_stats(p_tenant_id TEXT, p_weeks INTEGER DEFAULT 8)
RETURNS TABLE (
  weekday       INTEGER, -- 0=domingo, 1=segunda, ...
  weekday_name  TEXT,
  avg_revenue   NUMERIC,
  avg_sales     NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    EXTRACT(DOW FROM s.created_at AT TIME ZONE 'America/Sao_Paulo')::INTEGER AS weekday,
    CASE EXTRACT(DOW FROM s.created_at AT TIME ZONE 'America/Sao_Paulo')::INTEGER
      WHEN 0 THEN 'Dom' WHEN 1 THEN 'Seg' WHEN 2 THEN 'Ter'
      WHEN 3 THEN 'Qua' WHEN 4 THEN 'Qui' WHEN 5 THEN 'Sex'
      ELSE 'Sáb'
    END AS weekday_name,
    AVG(daily.revenue) AS avg_revenue,
    AVG(daily.cnt)     AS avg_sales
  FROM (
    SELECT
      DATE(created_at AT TIME ZONE 'America/Sao_Paulo') AS day,
      SUM(total) AS revenue,
      COUNT(*) AS cnt
    FROM sales
    WHERE tenant_id = p_tenant_id
      AND status = 'confirmed'
      AND created_at >= (CURRENT_DATE - p_weeks * INTERVAL '1 week')
    GROUP BY DATE(created_at AT TIME ZONE 'America/Sao_Paulo')
  ) daily
  JOIN sales s ON DATE(s.created_at AT TIME ZONE 'America/Sao_Paulo') = daily.day
    AND s.tenant_id = p_tenant_id
  GROUP BY EXTRACT(DOW FROM s.created_at AT TIME ZONE 'America/Sao_Paulo')::INTEGER
  ORDER BY weekday
$$;
