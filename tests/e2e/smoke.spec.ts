import { expect, test } from '@playwright/test'

test.describe('Authentication & role isolation smoke checks', () => {
  test('renders username/password login and redirects protected routes', async ({ page }) => {
    await page.goto('/student')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('heading', { name: 'Skill Tracker for Squaddies' })).toBeVisible()
    await expect(page.getByLabel('Username')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()

    await page.goto('/professor')
    await expect(page).toHaveURL(/\/login/)
  })
})
