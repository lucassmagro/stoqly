-- Tenants (distribuidoras, restaurantes, etc.)
-- O id é o Clerk organization.id (formato org_xxx)
CREATE TABLE IF NOT EXISTS tenants (
  id                      TEXT PRIMARY KEY,
  slug                    TEXT UNIQUE NOT NULL,
  name                    TEXT NOT NULL,
  business_type           TEXT NOT NULL DEFAULT 'other',
  custom_categories       TEXT[] NOT NULL DEFAULT '{}',
  custom_units            TEXT[] NOT NULL DEFAULT '{}',
  onboarding_completed    BOOLEAN NOT NULL DEFAULT false,
  plan                    TEXT NOT NULL DEFAULT 'starter'
                          CHECK (plan IN ('starter', 'pro', 'business')),
  stripe_customer_id      TEXT UNIQUE,
  stripe_subscription_id  TEXT UNIQUE,
  subscription_status     TEXT NOT NULL DEFAULT 'inactive',
  ai_messages_used        INTEGER NOT NULL DEFAULT 0,
  ai_messages_limit       INTEGER NOT NULL DEFAULT 0,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tenants_slug ON tenants(slug);
CREATE INDEX idx_tenants_stripe_customer ON tenants(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;
