# Stoqly

SaaS multi-tenant de gestao de estoque, PDV e agente de IA para pequenas e medias empresas brasileiras.

## Stack

- **Framework:** Next.js 16 (App Router) com React 19
- **Banco de dados:** Supabase (PostgreSQL)
- **Autenticacao:** Clerk
- **Pagamentos:** Stripe
- **Agente IA:** LangGraph + LangChain + OpenAI
- **Estilizacao:** Tailwind CSS 4 + shadcn/ui
- **Email:** Resend
- **Rate limiting:** Upstash Redis
- **Analytics:** Vercel Analytics + Speed Insights

## Setup local

```bash
git clone <url-do-repositorio>
cd sistema-estoque/apps/web
npm install
cp .env.example .env.local
# Preencha as variaveis em .env.local com suas credenciais
npm run dev
```

O servidor de desenvolvimento inicia em `http://localhost:3000`.

## Estrutura de pastas

```
sistema-estoque/
  apps/
    web/                  # Aplicacao Next.js principal
      app/
        (auth)/           # Paginas de login e cadastro
        (dashboard)/      # Painel principal (protegido)
        (marketing)/      # Landing page e paginas publicas
        api/              # Rotas de API
        onboarding/       # Fluxo de onboarding
        pricing/          # Pagina de precos
      components/         # Componentes React reutilizaveis
      hooks/              # Custom hooks
      lib/                # Utilitarios, clients e configuracoes
      public/             # Assets estaticos
  supabase/               # Migrations e configuracao do Supabase
```

## Scripts disponiveis

| Comando         | Descricao                          |
| --------------- | ---------------------------------- |
| `npm run dev`   | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera o build de producao           |
| `npm run start` | Inicia o servidor de producao      |
| `npm run lint`  | Executa o linter (ESLint)          |

## Variaveis de ambiente

Copie `.env.example` para `.env.local` e preencha os valores. As variaveis necessarias:

**Clerk (autenticacao)**
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `CLERK_WEBHOOK_SECRET`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`

**Supabase (banco de dados)**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_URL`

**OpenAI (agente IA)**
- `OPENAI_API_KEY`

**Stripe (pagamentos)**
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_STARTER_PRICE_ID`
- `STRIPE_PRO_PRICE_ID`
- `STRIPE_BUSINESS_PRICE_ID`

**Resend (email)**
- `RESEND_API_KEY`

**Upstash Redis (rate limiting)**
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

**App**
- `NEXT_PUBLIC_APP_URL`

## Planos

| Plano      | Preco mensal |
| ---------- | ------------ |
| Starter    | R$ 149       |
| Pro        | R$ 299       |
| Business   | R$ 499       |
