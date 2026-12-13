import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

async function startPortal(t, reporting = false) {
  const port = reporting ? '43790' : '43789'
  const baseURL = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: {
      ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: port,
      NUXT_PUBLIC_REPORTING_ACTIVE: String(reporting)
    }
  })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(baseURL).then(r => r.ok).catch(() => false)) return baseURL
    await delay(250)
  }
  throw new Error('Server uji tidak merespons')
}

test('Tampilan aktif menyediakan navigasi tanpa mengirim laporan', async t => {
  const url = await startPortal(t, true)
  assert.equal((await fetch(url + '/dev/components')).status, 404)
  const html = await fetch(url).then(response => response.text())
  assert.match(html, /href="\/lapor"/)
  assert.match(html, /href="\/cek-laporan"/)
  assert.match(html, /Tanpa Nama atau Identitas Rahasia/)
})

test('Dashboard RBAC untuk tujuh peran, layar kecil dan pergantian sesi', async t => {
  const baseURL = await startPortal(t)
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', item => {
    if (/hydration/i.test(item.text()) || item.type() === 'error' && !item.location().url.includes('/api/v1/')) errors.push(item.text())
  })
  const profiles = [
    ['SUPER_ADMIN', 'CONFIG'], ['SCHOOL_ADMIN', 'ADMIN'], ['PRINCIPAL', 'STATS'],
    ['COUNSELOR', 'WORK'], ['HOMEROOM_TEACHER', 'WORK'], ['CASE_OFFICER', 'WORK'], ['STUDENT', 'SELF']
  ]
  let current = profiles[0]
  let failure = 0
  const item = (code, route_name, children = []) => ({
    public_id: code, code, label: code, icon: 'UserRound', route_name, sort_order: 1, children
  })
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, headers: { 'set-cookie': 'XSRF-TOKEN=demo; Path=/' } }))
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/auth/logout')) {
      assert.equal(route.request().headers()['x-xsrf-token'], 'demo')
      failure = 401
      return route.fulfill({ json: { message: 'Berhasil keluar.' } })
    }
    if (failure === 401 || failure === 403 && path.endsWith('/navigation')) {
      return route.fulfill({ status: failure, json: { errors: {} } })
    }
    if (path.endsWith('/permissions')) return route.fulfill({ json: { data: ['account.self', 'dashboard.view'] } })
    if (path.endsWith('/navigation')) return route.fulfill({ json: { data: [
      item('HOME', 'dashboard'), item(current[1], null, [item('Belum tersedia', 'belum-ada')]),
      item('Akun ' + current[0], 'account'), item('Tujuan asing', 'https://example.invalid')
    ] } })
    return route.fulfill({ json: { data: {
      public_id: current[0], username: '00012', display_name: current[0], roles: [current[0]],
      school: { public_id: 'demo', code: 'TEST', name: 'Sekolah Uji' }
    } } })
  })
  for (const [index, profile] of profiles.entries()) {
    current = profile
    const width = [360, 390, 768, 1440][index % 4]
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/dashboard')
    await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
    const open = page.getByRole('button', { name: 'Buka menu' })
    if (width <= 800) await open.press('Enter')
    await page.getByRole('link', { name: 'Akun ' + current[0] }).waitFor()
    assert.equal(await page.getByText(current[1], { exact: true }).count(), 0)
    assert.equal(await page.getByText('Tujuan asing').count(), 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 390 || width === 1440) await page.screenshot({ path: 'screenshots/dashboard-' + width + '.png' })
    if (width <= 800) {
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
    }
  }
  await page.goto('/akun')
  await page.getByRole('heading', { name: 'Pengaturan akun' }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Pengaturan akun' }).waitFor()
  await page.setViewportSize({ width: 1440, height: 850 })
  current = profiles[0]
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByRole('link', { name: 'Akun SUPER_ADMIN' }).waitFor()
  assert.equal(await page.getByText('Akun STUDENT', { exact: true }).count(), 0)
  failure = 403
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByText(/belum memiliki akses/).waitFor()
  assert.equal(await page.getByText('Akun SUPER_ADMIN', { exact: true }).count(), 0)
  failure = 0
  await page.getByRole('button', { name: 'Coba lagi' }).click()
  await page.getByRole('link', { name: 'Akun SUPER_ADMIN' }).waitFor()
  await page.getByRole('button', { name: 'Keluar', exact: true }).click()
  await page.waitForURL('**/login')
  assert.deepEqual(errors, [])
})

test('Portal NARA dengan API sintetis', async t => {
  const baseURL = await startPortal(t)
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  await page.context().addCookies([{ name: 'nara_session', value: 'demo', url: baseURL }])
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'warning' && /hydration/i.test(m.text())) errors.push(m.text())
    if (m.type() === 'error' && !m.location().url.startsWith(baseURL + '/api/v1/')) errors.push(m.text())
  })
  let session = false
  const calls = []
  await page.route('**/api/v1/**', async route => {
    const req = route.request()
    if (/\/me\/(permissions|navigation)$/.test(new URL(req.url()).pathname)) {
      return route.fulfill({ json: { data: req.url().endsWith('/permissions') ? ['dashboard.view'] : [] } })
    }
    const account = req.url().endsWith('/me')
    calls.push([account, Boolean(await req.headerValue('cookie'))])
    if (req.url().endsWith('/school/profile')) {
      return route.fulfill({ json: { data: { public_id: 'demo', code: 'TEST', name: 'Sekolah Uji' } } })
    }
    if (!account) return route.fulfill({ json: { data: { status: 'ok' } } })
    if (!session) return route.fulfill({ status: 401, json: { message: 'Unauthorized', errors: {}, request_id: 'demo' } })
    return route.fulfill({ json: { data: {
      display_name: 'Demo', public_id: '00000000-0000-4000-8000-000000000001', roles: ['student'],
      username: '00012', school: { public_id: 'demo', code: 'TEST', name: 'Sekolah Uji' }
    } } })
  })
  for (const width of [360, 390, 414, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/', '/lapor', '/tanpa-nama', '/cek-laporan', '/login', '/aktivasi', '/bercerita', '/belajar', '/konsultasi']) {
      if (path !== '/' && ![360, 768, 1440].includes(width)) continue
      await page.goto(path)
      await page.getByText('Terhubung ke server').waitFor({ state: 'attached' })
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' ' + width)
      if (path === '/') {
        const logo = page.getByRole('img', { name: 'NARA, beranda' })
        assert.equal(await logo.getAttribute('src'), '/logo.png')
        await logo.evaluate(image => image.decode())
        assert.ok(await logo.isVisible())
        await page.getByText('Sekolah Uji').waitFor()
        assert.equal(await page.getByText('Terhubung ke server').isVisible(), true)
        assert.ok(await page.evaluate(() => {
          const heading = document.querySelector('h1')
          return heading.offsetHeight <= 2 * parseFloat(getComputedStyle(heading).lineHeight) + 1
            && [...document.querySelectorAll('header .btn,.actions .btn,.tile')].every(el => el.offsetHeight >= 48)
            && [...document.querySelectorAll('.tile span')].every(el =>
              el.getBoundingClientRect().right <= el.parentElement.querySelector('img').getBoundingClientRect().left + 1)
        }), 'Proporsi komponen ' + width)
        const help = page.getByRole('button', { name: 'Cari bantuan sekarang' })
        await help.focus()
        await page.keyboard.press('Enter')
        await page.getByRole('dialog').waitFor()
        await page.keyboard.press('Escape')
        assert.ok(await help.evaluate(el => el === document.activeElement))
        if (width < 761) {
          const menu = page.getByRole('button', { name: 'Menu' })
          await menu.click()
          await page.keyboard.press('Tab')
          await page.keyboard.press('Escape')
          assert.equal(await menu.getAttribute('aria-expanded'), 'false')
          await menu.click()
        }
        await page.getByRole('link', { name: 'FAQ' }).click()
        await page.waitForURL('**/#faq')
        for (const summary of await page.locator('summary').all()) {
          await summary.focus()
          await page.keyboard.press('Enter')
          assert.ok(await summary.evaluate(el => el.parentElement.open))
        }
        for (const card of await page.locator('.tile').all()) {
          await card.click()
          await page.getByRole('button', { name: 'Tutup' }).click()
        }
      }
      if (path === '/login') await page.getByRole('heading', { name: 'Masuk ke NARA' }).waitFor()
    }
  }
  session = true
  await page.goto('/login')
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
  assert.ok(calls.every(([account, cookie]) => account === cookie))
  await page.route('**/api/v1/school/profile', r => r.fulfill({ json: { data: {} } }))
  await page.goto('/')
  await page.getByText('Profil sekolah belum tersedia').waitFor()
  await page.route('**/api/v1/health', r => r.abort())
  await page.goto('/')
  await page.getByText(/Koneksi terputus/).waitFor()
  assert.deepEqual(errors, [])
})
