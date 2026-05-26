# Auditoria e Normalização de Gráficos (Dashboard)

## Objetivo
Garantir que os gráficos do dashboard reflitam os dados reais das RPCs do Supabase sem erros de tipagem ou vazamento de dados.

## Entradas
- Respostas JSON das API Routes (`/api/analytics`).
- Schemas das RPCs em `supabase/migrations/`.

## Procedimento

### 1. Verificação de Tipagem
- Comparar se o banco retorna `snake_case` e o frontend espera `camelCase`.
- Usar a camada de transformação em `apps/web/lib/analytics/transform.ts`.

### 2. Tratamento de Estados
- Garantir que todos os componentes de gráfico tratem `loading` (Skeletons) e `empty state` (Mensagens amigáveis).

### 3. Segurança Multi-Tenant
- **CRÍTICO:** Todas as chamadas devem passar o `tenant_id` obtido via Clerk JWT.
- Verificar cache do Redis: a chave deve conter o ID da organização para evitar colisão de dados entre clientes.

## Scripts de Execução
- `npx vitest apps/web/lib/analytics/transform.test.ts`: Valida se a normalização está correta.

## Aprendizados (Self-Annealing)
- A RPC `get_top_products` espera `p_period_days` (int) e não a string do período.
- O cache do Redis deve ser invalidado quando houver nova venda para manter o dashboard atualizado.
