# Overview do Sistema Stoqly

Stoqly e um sistema SaaS (Software as a Service) multi-tenant de gestao de estoque, Ponto de Venda (PDV) e assistente de Inteligencia Artificial projetado especificamente para micro, pequenas e medias empresas brasileiras.

O sistema integra operacoes de inventario fisica, vendas no balcao, canais de entrega (como iFood), comunicacoes automatizadas e insights orientados por inteligencia artificial em uma plataforma unificada e segura.

---

## Arquitetura de 3 Camadas

A operacao de automacao e inteligencia artificial do Stoqly segue uma arquitetura estruturada em tres niveis para garantir previsibilidade, confiabilidade e facilidade de manutencao:

1. **Camada 1: Diretiva (O que fazer)**
   SOPs (Procedimentos Operacionais Padrao) escritos em formato Markdown localizados no diretorio directives/. Definem as regras de negocio, fluxos de trabalho, limites operacionais e tratamentos de excecao em linguagem clara e estruturada.

2. **Camada 2: Orquestracao (Tomada de Decisao)**
   Esta camada e responsavel por interpretar as diretivas de alto nivel e coordenar a chamada de ferramentas ou scripts especificos. Ela funciona como a ponte de decisao inteligente entre a intencao de negocio e a execucao técnica.

3. **Camada 3: Execucao (Fazer o Trabalho)**
   Scripts deterministicos de execucao automatizada (localizados no diretorio execution/). Sao modulos de codigo fechados que realizam operacoes de leitura e escrita, processamento de dados e chamadas de APIs externas com alta testabilidade e robustez.

---

## Funcionalidades Principais do Sistema

### 1. Painel de Controle (Dashboard)
Interface analitica centralizada com graficos consolidados de faturamento, ticket medio, volume de transacoes e historicos temporais. O painel e protegido por politicas rigorosas de isolamento multi-tenant e possui tratamento robusto de dados vazios ou falhas de conexao.

### 2. Gestao de Estoque (Inventario)
Controle completo de produtos com suporte para:
- Codigo de barras e SKU.
- Categorias personalizadas e unidades de medida customizaveis.
- Preco de custo e preco de venda.
- Regras de estoque minimo (alerta critico) e estoque maximo.
- Movimentacao automatica de estoque baseada em triggers de banco de dados para compras, vendas, perdas e ajustes manuais.

### 3. Ponto de Venda (PDV) e Gestao de Vendas
Modulo para lancamento rapido de vendas direto no balcao. Registra:
- Multiplos canais de venda: balcao, agente de IA, WhatsApp, ou integracao com iFood.
- Meios de pagamento diversos: dinheiro, Pix, cartao de debito e cartao de credito.
- Descontos aplicados e subtotalizadores por transacao.
- Modulo de cancelamento e correcao de vendas com justificativa obrigatoria para fins de auditoria.

### 4. Assistente de Inteligencia Artificial (Stoqly Agent)
Agente inteligente alimentado por LangGraph, LangChain e OpenAI com suporte a streaming de respostas em tempo real. Suas principais caracteristicas sao:
- **Ferramentas Analiticas**: O agente pode consultar catalogo de produtos, verificar alertas de estoque minimo, gerar relatorios financeiros consolidados de venda por periodo (hoje, semana, mes), classificar o ranking de produtos mais vendidos e calcular a lucratividade do periodo com listagem de margens operacionais.
- **Transacoes Seguras (Pending Actions)**: Para acoes que envolvem escrita no banco de dados (registrar vendas, dar baixa em perdas ou adicionar entradas de estoque), o agente prepara os dados em um formato temporario (PendingAction) que e retornado a interface visual para revisao e confirmacao explicita do operador, eliminando o risco de acoes involuntarias ou incorretas por parte da IA.
- **Filtro de Acesso**: O uso do agente esta restrito a planos superiores e respeita limites mensais de quota de mensagens (como 500 mensagens/mes no plano Pro).

### 5. Log de Auditoria Imutavel
Tabela de auditoria para fins de conformidade e seguranca que registra qualquer alteracao relevante feita no sistema (como atualizacao de precos, criacao de usuarios ou alteracoes de estoque). A tabela e estritamente de apenas adicao, impedindo operacoes de atualizacao ou delecao de registros de auditoria por qualquer usuario do sistema.

### 6. Central de Notificacoes
Sistema de alertas internos segmentados por tenant, notificando os operadores sobre eventos criticos em tempo real:
- Estoque critico ou produto zerado no catalogo.
- Confirmacao de novas vendas e canais externos.
- Status de sincronizacao de plataformas integradas.

### 7. Integracoes de Terceiros
- **iFood Merchant API**: Sincronizacao bidirecional que permite o ajuste em lote ou em tempo real de niveis de estoque e disponibilidade de itens diretamente no cardapio do iFood a partir do Stoqly, alem de controle de status (disponivel/indisponivel).
- **WhatsApp**: Log e despacho simulado de notificacoes de estoque ou vendas aos clientes e administradores.
- **Stripe**: Gateway de processamento de pagamentos que gerencia as assinaturas e planos de uso dos clientes do Stoqly.
- **Clerk**: Servico de gerenciamento de identidade e controle de acesso multi-tenant.

---

## Tecnologias e Arquitetura de Software

### Frontend
- Framework: Next.js 16 (App Router)
- Biblioteca de interface: React 19
- Estilizacao: Tailwind CSS 4 e componentes shadcn/ui
- Provedor de estado: React Query para gerenciamento e sincronizacao de cache

### Backend e Infraestrutura
- Banco de dados: Supabase (PostgreSQL com suporte nativo a Row Level Security - RLS)
- Rate limiting: Upstash Redis (usado para controle de requisicoes e limites de uso do agente de IA)
- Envio de e-mails: Resend
- Testes automatizados: Integracoes com Playwright para testes de ponta a ponta (E2E) e Vitest para testes unitarios/integracao.

---

## Estrutura do Banco de Dados (Schema)

O banco de dados PostgreSQL e estruturado com dez arquivos de migracao organizados sequencialmente:

- `001_tenants`: Tabela principal de organizacoes do Clerk contendo informacoes de faturamento Stripe, limites do agente de IA e andamento do onboarding.
- `002_products`: Tabela de catalogo de produtos contendo detalhes de precificacao e regras de controle de quantidade de estoque.
- `003_sales`: Cabecalhos e itens detalhados das transacoes financeiras e canais de origem da venda.
- `004_stock_movements`: Historico detalhado de entradas e saidas de inventario. Contem trigger que atualiza a contagem atualizada de estoque na tabela de produtos ao inserir um novo registro de movimentacao.
- `005_chat`: Armazenamento de sessoes de interacao dos usuarios com o assistente inteligente.
- `006_audit_logs`: Tabela protegida contendo snapshots do estado anterior e novo das entidades atualizadas no sistema.
- `007_rls_policies`: Politicas de Row Level Security garantindo isolamento total entre diferentes inquilinos (tenants). Um usuario da organizacao A jamais podera visualizar ou editar informacoes pertencentes a organizacao B.
- `008_analytics_views`: Procedimentos armazenados e views especializadas em consultas rapidas para geracao do Dashboard, como ranking de faturamento de produtos por intervalo de dias (`get_top_products`).
- `009_security_fixes`: Ajustes finos adicionais nas politicas de seguranca do banco de dados e controle de acesso a nivel de linha.
- `010_notifications`: Tabela que suporta o motor de alertas internos do sistema, aplicando RLS para restringir o acesso apenas aos usuarios autenticados da organizacao correspondente.
