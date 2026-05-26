import { test, expect } from '@playwright/test';

test.describe('Autenticação e Redirecionamentos', () => {
  test('Acesso à landing page (/) deve funcionar sem login', async ({ page }) => {
    await page.goto('/');
    // Espera que o texto ou elemento principal da landing page carregue.
    // Como é uma landing page, o título do projeto ou algum h1 estará visível.
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page).toHaveURL('http://localhost:3000/');
  });

  test('Acesso a /dashboard sem login deve redirecionar para /sign-in', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test('Acesso a /estoque sem login deve redirecionar para /sign-in', async ({ page }) => {
    await page.goto('/estoque');
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test('Acesso a /vendas sem login deve redirecionar para /sign-in', async ({ page }) => {
    await page.goto('/vendas');
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
