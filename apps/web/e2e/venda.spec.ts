import { test, expect } from '@playwright/test';

test.describe('Fluxo de Nova Venda (Smoke Test Estrutural)', () => {
  // Configura a autenticação de dev antes de cada teste
  test.beforeEach(async ({ page }) => {
    // Essa rota cria uma sessão clerk válida no dev env e redireciona para o /dashboard
    await page.goto('/api/dev/login');
    // Espera o redirecionamento para o dashboard após o login acontecer no backend
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('Verificar que a página /vendas carrega corretamente após login', async ({ page }) => {
    await page.goto('/vendas');
    await expect(page).toHaveURL(/\/vendas/);
    await expect(page.getByRole('heading', { name: /vendas/i }).first()).toBeVisible();
  });

  test('Verificar que o botão de "Nova Venda" está visível e clicável', async ({ page }) => {
    await page.goto('/vendas');
    const novaVendaBtn = page.getByRole('link', { name: /nova venda/i });
    await expect(novaVendaBtn).toBeVisible();
    
    // Verifica se o link aponta para o lugar certo em vez de forçar a navegação do framework
    await expect(novaVendaBtn).toHaveAttribute('href', '/vendas/nova');
  });

  test('Verificar que o formulário de venda abre corretamente', async ({ page }) => {
    await page.goto('/vendas/nova');
    await expect(page.getByText('Resumo da venda').first()).toBeVisible();
    await expect(page.getByPlaceholder('Buscar por nome...').first()).toBeVisible();
  });
});
