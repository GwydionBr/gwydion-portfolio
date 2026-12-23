import { expect, test, type Page } from '@playwright/test'

async function checkView(page: Page, path: string, desktop: boolean) {
  // The wide two-pane layout opens the first project automatically.
  if (desktop && path.endsWith('/projects')) {
    await page.waitForURL((url) => url.pathname.startsWith(path + '/'))
  } else {
    await page.waitForURL((url) => url.pathname === path)
  }
  await expect(page.locator('main h1')).toHaveText(/\S/)
  await expect(page.locator('main h1')).toBeVisible()
  await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'))
  await page.evaluate(async () => {
    const visible = Array.from(document.images).filter((image) => {
      const rect = image.getBoundingClientRect()
      return rect.width && rect.height && rect.top < innerHeight && rect.bottom > 0
    })
    await Promise.all(visible.map((image) => image.decode()))
  })
}

for (const desktop of [true, false]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe((desktop ? 'desktop ' : 'phone ') + colorScheme, () => {
      test.use({
        colorScheme,
        viewport: desktop ? { width: 1440, height: 900 } : { width: 390, height: 844 },
      })
      test.beforeEach(async ({ page }) => {
        // Vercel alone proxies Umami. Never send test visits to analytics.
        await page.route('/lx/s.js', (route) =>
          route.fulfill({ contentType: 'application/javascript', body: '' }),
        )
      })
      test('sitemap and navigation', async ({ page, request }) => {
        const failures: string[] = []
        page.on('pageerror', (error) => failures.push(error.message))
        page.on('console', (message) => {
          if (message.type() === 'error') failures.push(message.text())
        })
        page.on('requestfailed', (req) => failures.push(req.url() + ' ' + req.failure()?.errorText))
        page.on('response', (res) => {
          if (res.status() >= 400) failures.push(res.status() + ' ' + res.url())
        })
        const sitemap = await request.get('/sitemap.xml')
        expect(sitemap.status()).toBe(200)
        const paths = Array.from(
          (await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g),
          (match) => new URL(match[1]).pathname,
        )
        const english = paths.filter((path) => path.startsWith('/en'))
        expect(english).toContain('/en')
        expect(paths.filter((path) => path.startsWith('/de')).sort()).toEqual(
          english.map((path) => '/de' + path.slice(3)).sort(),
        )
        const headings = new Map<string, string>()
        for (const path of paths) {
          await test.step(path, async () => {
            const response = await page.goto(path)
            expect(response?.status()).toBe(200)
            await checkView(page, path, desktop)
            await expect(page.locator('html')).toHaveAttribute(
              'data-mantine-color-scheme',
              colorScheme,
            )
            await page.waitForLoadState('networkidle')
            headings.set(path, await page.locator('main h1').innerText())
            await page.keyboard.press('Tab')
            await expect(page.locator('a[href="#main"]')).toBeFocused()
            await page.keyboard.press('Enter')
            await expect(page.locator('main')).toBeFocused()
            // Opening search requires hydrated event handlers.
            await expect(async () => {
              await page.keyboard.press('ControlOrMeta+k')
              await expect(page.getByRole('dialog')).toBeVisible({ timeout: 500 })
            }).toPass({ timeout: 5000 })
            await page.waitForLoadState('networkidle')
            expect(failures).toEqual([])
          })
        }
        for (const lang of ['en', 'de']) {
          await page.goto('/' + lang)
          await page.waitForLoadState('networkidle')
          const nav = page.locator(desktop ? 'aside nav' : 'footer nav').first()
          const links = nav.locator('a')
          const targets = await links.evaluateAll((nodes) =>
            nodes.map((node) => node.getAttribute('href') ?? ''),
          )
          expect(targets).toEqual(
            expect.arrayContaining([
              '/' + lang,
              '/' + lang + '/projects',
              '/' + lang + '/about',
              '/' + lang + '/contact',
            ]),
          )
          const documentId = await page.evaluate(() => performance.timeOrigin)
          for (const path of [...targets.slice(1), targets[0]]) {
            await test.step('navigate ' + path, async () => {
              await nav.locator('a[href="' + path + '"]').click()
              await expect(page.locator('main h1')).toHaveText(headings.get(path) ?? '')
              await checkView(page, path, desktop)
              await page.waitForLoadState('networkidle')
              expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentId)
              expect(failures).toEqual([])
            })
          }
        }
      })
    })
  }
}
