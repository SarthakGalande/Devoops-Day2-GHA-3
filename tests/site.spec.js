// Automated tests for the student website (Playwright).
// expect(actual).toBe(expected) works like JUnit's assertEquals(expected, actual).
const { test, expect } = require('@playwright/test');

const PAGES = ['index.html', 'about.html', 'projects.html', 'contact.html'];

// TC-01 Page load
test('TC-01 home page loads with correct title and heading', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page).toHaveTitle(/Home \| Alex Student/);
  await expect(page.locator('h1')).toContainText("I’m Alex");
});

// TC-02 Navigation
test('TC-02 navigation links open the correct pages', async ({ page }) => {
  await page.goto('/index.html');
  const nav = page.getByRole('navigation', { name: 'Main' });

  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/about\.html$/);
  await expect(page.locator('h2').first()).toHaveText('About me');
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');

  await nav.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/projects\.html$/);
  await expect(page.locator('h2').first()).toHaveText('Projects');

  await nav.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/contact\.html$/);
  await expect(page.locator('h2').first()).toHaveText('Contact me');

  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/index\.html$/);
});

// TC-03 Broken links
test('TC-03 no broken internal links', async ({ page, request }) => {
  for (const file of PAGES) {
    await page.goto('/' + file);
    const hrefs = await page.$$eval('a[href]', as => as.map(a => a.getAttribute('href')));
    for (const href of hrefs) {
      if (/^(https?:|mailto:|#)/.test(href)) continue; // check internal links only
      const res = await request.get('/' + href);
      expect(res.status(), `${file} -> ${href}`).toBe(200);
    }
  }
});

// TC-04 Contact form: empty
test('TC-04 empty contact form is blocked by required fields', async ({ page }) => {
  await page.goto('/contact.html');
  await page.getByRole('button', { name: 'Send message' }).click();
  const nameMissing = await page.locator('input[name="name"]').evaluate(el => el.validity.valueMissing);
  expect(nameMissing).toBe(true);
  await expect(page.locator('#form-status')).toHaveText('');
});

// TC-05 Contact form: invalid email
test('TC-05 invalid email is rejected', async ({ page }) => {
  await page.goto('/contact.html');
  await page.fill('input[name="name"]', 'Test User');
  await page.fill('input[name="email"]', 'abc');
  await page.fill('textarea[name="message"]', 'Hello');
  await page.getByRole('button', { name: 'Send message' }).click();
  const typeMismatch = await page.locator('input[name="email"]').evaluate(el => el.validity.typeMismatch);
  expect(typeMismatch).toBe(true);
  await expect(page.locator('#form-status')).toHaveText('');
});

// TC-06 Contact form: valid
test('TC-06 valid contact form shows status message', async ({ page }) => {
  await page.goto('/contact.html');
  await page.fill('input[name="name"]', 'Test User');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('textarea[name="message"]', 'Hello Alex');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('#form-status')).toHaveText('Opening your email app…');
});

// TC-07 Mobile menu
test('TC-07 mobile menu opens and closes', async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto('/index.html');
  const menuBtn = page.getByRole('button', { name: 'Toggle menu' });
  const list = page.locator('nav ul');

  await expect(list).toBeHidden();
  await menuBtn.click();
  await expect(list).toBeVisible();
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
  await menuBtn.click();
  await expect(list).toBeHidden();
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
});

// TC-08 Responsive layout
test('TC-08 no horizontal scrolling on a phone-sized screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  for (const file of PAGES) {
    await page.goto('/' + file);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow, file).toBeLessThanOrEqual(0);
  }
});

// TC-09 Dark mode
test('TC-09 dark mode uses dark background', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/index.html');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(15, 22, 38)');
});

// TC-10 Keyboard use
test('TC-10 keyboard Tab reaches links and shows focus', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari tabs to links only if enabled in system settings');
  await page.goto('/index.html');
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement.tagName);
  expect(first).toBe('A');
  await expect(page.locator('a.logo')).toBeFocused();
});

// TC-12 Content
test('TC-12 every page has title, description and no leftover dev text', async ({ page }) => {
  for (const file of PAGES) {
    await page.goto('/' + file);
    await expect(page).toHaveTitle(/\| Alex Student$/);
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc.length).toBeGreaterThan(10);
    const text = (await page.locator('body').innerText()).toLowerCase();
    expect(text).not.toContain('lorem ipsum');
    expect(text).not.toContain('todo');
    expect(text).not.toContain('undefined');
  }
});
