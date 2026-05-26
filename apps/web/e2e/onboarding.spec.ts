import { test, expect } from '@playwright/test';

test.describe('Fluxo de Onboarding', () => {
  // Configura a autenticação de dev antes de cada teste
  test.beforeEach(async ({ page }) => {
    // Faz login via dev endpoint — segue redirecionamentos do Clerk até chegar no dashboard
    await page.goto('/api/dev/login');
    // O Clerk pode demorar a processar o sign-in token, aumentamos o timeout
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30000 });
  });

  test('Página de onboarding exibe passo 1 (Nome da empresa) para novo usuário', async ({ page }) => {
    // Acessa o onboarding diretamente simulando um usuário sem organização
    await page.goto('/onboarding?mock_no_org=1');
    
    // Deve exibir o passo de nome da empresa
    await expect(page.getByText('Qual o nome da sua empresa?').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByPlaceholder('Ex: Mercadinho São José')).toBeVisible();
  });

  test('Proteção de rota: tentar acessar /onboarding após já ter completado (com org)', async ({ page }) => {
    // Tenta acessar o onboarding com flag mock_has_org para simular que JÁ TEM organização
    await page.goto('/onboarding?mock_has_org=1');
    
    // O middleware deve interceptar e mandar de volta para o dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test('Fluxo completo de onboarding (UI Steps)', async ({ page }) => {
    // Intercepta TODAS as chamadas para a API do Clerk antes de navegar
    await page.route('**/v1/organizations', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'org_mock_123',
          name: 'Empresa Teste E2E',
          slug: 'empresa-teste-e2e',
          object: 'organization',
          created_at: Date.now(),
          updated_at: Date.now(),
          members_count: 1,
        }),
      });
    });

    // Intercepta chamadas de memberships do Clerk
    await page.route('**/v1/users/me/organization_memberships**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    });

    // Intercepta a API de client do Clerk para setActive
    await page.route('**/v1/client**', async (route) => {
      if (route.request().method() === 'GET') {
        return route.fallback();
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
    });

    // Intercepta o POST para /api/onboarding para não alterar o banco de dados
    await page.route('**/api/onboarding', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
      } else {
        await route.fallback();
      }
    });

    // Acessa o onboarding diretamente com a flag mock_no_org
    await page.goto('/onboarding?mock_no_org=1');

    // Passo 0: Nome da Empresa
    await expect(page.getByText('Qual o nome da sua empresa?')).toBeVisible({ timeout: 10000 });
    await page.getByPlaceholder('Ex: Mercadinho São José').fill('Empresa Teste E2E');
    await page.getByPlaceholder('Ex: Mercadinho São José').press('Enter');

    // Passo 1: Tipo de Negócio
    await expect(page.getByText('Qual é o seu tipo de negócio?')).toBeVisible({ timeout: 10000 });
    await page.getByText('Pet Shop').click();

    // Passo 2: Categorias — verifica a primeira categoria do template petshop
    await expect(page.getByText('Categorias de produtos')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Ração').first()).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();

    // Passo 3: Unidades
    await expect(page.getByText('Unidades de medida')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Continuar' }).click();

    // Passo 4: Conclusão
    await expect(page.getByText('Tudo pronto')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Entrar no Stoqly/i }).click();

    // Verifica se redirecionou para o dashboard (o mock da API retorna sucesso)
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });
});
