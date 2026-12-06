import { test, expect } from '@playwright/test';

const BASE_URL = process.env.WEB_URL || 'http://localhost:3000';

const ROLE_EXPECTATIONS = [
  { role: 'PASSENGER', expectedPath: '/dashboard', expectedText: /ডেমো রিফান্ড ওয়ালেট|Demo Refund Wallet/i },
  { role: 'SUPER_ADMIN', expectedPath: '/admin', expectedText: /রেলওয়ে অপারেশনস|Railway Operations/i },
  { role: 'SYSTEM_ADMIN', expectedPath: '/admin', expectedText: /রেলওয়ে অপারেশনস|Railway Operations/i },
  { role: 'ZONE_ADMIN', expectedPath: '/admin', expectedText: /রেলওয়ে অপারেশনস|Railway Operations/i },
  { role: 'STATION_ADMIN', expectedPath: '/admin', expectedText: /রেলওয়ে অপারেশনস|Railway Operations/i },
  { role: 'TICKET_COUNTER', expectedPath: '/admin', expectedText: /রেলওয়ে অপারেশনস|Railway Operations/i },
  { role: 'TICKET_CHECKER', expectedPath: '/inspector', expectedText: /টিটিই পরিদর্শক|TTE Inspector/i },
  { role: 'FINANCE_AUDITOR', expectedPath: '/admin', expectedText: /রেলওয়ে অপারেশনস|Railway Operations/i },
] as const;

test.describe('8-Role One-Click Demo Login & Unified Dashboard Routing', () => {
  for (const item of ROLE_EXPECTATIONS) {
    test(`Clicking ${item.role} on /login redirects to ${item.expectedPath} with populated dashboard`, async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });

      const btn = page.getByTestId(`demo-login-${item.role}`);
      await expect(btn).toBeVisible();
      await btn.click();

      await page.waitForURL(new RegExp(`${item.expectedPath}$`));
      await expect(page.locator('main').first()).toContainText(item.expectedText);

      const stored = await page.evaluate(() => ({
        role: localStorage.getItem('active_role'),
        token: localStorage.getItem('auth_token'),
        profile: localStorage.getItem('user_profile'),
      }));

      expect(stored.role).toBe(item.role);
      expect(stored.token).toBeTruthy();
      expect(stored.profile).toBeTruthy();
    });
  }
});
