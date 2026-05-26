# Fluxo Principal de Trabalho (SOP)

## Objetivo
Orientar o Agente sobre como operar no projeto Stoqly seguindo a arquitetura de 3 camadas.

## Contexto
O Stoqly é um sistema de PDV e Gestão de Estoque monorepo (Next.js 16).

## Procedimento Padrão

### 1. Auditoria e Mapeamento
Sempre que receber uma nova tarefa complexa:
- Verifique se existe uma diretiva relacionada em `directives/`.
- Mapeie os arquivos afetados no monorepo (`apps/web`).

### 2. Execução Determinística
- Se a tarefa envolver processamento de dados em massa, scraping ou chamadas de API repetitivas:
  - Crie/Use um script Python em `execution/`.
  - Use o script para gerar dados limpos em `.tmp/`.
- Se a tarefa for alteração de código UI/Lógica:
  - Siga as diretrizes de design premium descritas em `AGENTS.md`.

### 3. Validação
- Execute os testes unitários (`npm run test` na raiz).
- Execute os testes E2E (`npm run e2e` na raiz).

### 4. Fechamento
- Atualize o `CHANGELOG_SESSAO.md` na raiz.
- Se aprendeu algo novo sobre as APIs (Clerk, Supabase, Stripe), atualize esta diretiva.

## Ferramentas de Execução Relacionadas
- N/A (Por enquanto)
