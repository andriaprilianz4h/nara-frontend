import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

test('Login Sanctum, beranda, pemulihan sesi, RBAC, kata sandi dan logout', async t => {
  const base = 'http://127.0.0.1:43791'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43791' }
  })
  t.after(() => server.kill())
  let ready = false
  for (let i = 0; i < 60 && !ready; i++) {
    ready = await fetch(base).then(response => response.ok).catch(() => false)
    if (!ready) await delay(250)
  }
  assert.ok(ready, 'Server hasil build tidak merespons')
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    const consoleErrors = []
    const calls = []
    let loggedIn = false
    let csrf = 'csrf-seed'
    let mode = 'ok'
    let permissions = ['account.self', 'dashboard.view']
    let waitForProfile
    const profile = {
      public_id: '00000000-0000-4000-8000-000000000001',
      username: '00012', display_name: 'Siswa Sintetis', roles: ['STUDENT'],
      school: { public_id: '00000000-0000-4000-8000-000000000002', code: 'TEST', name: 'Sekolah Sintetis' }
    }
    page.on('pageerror', error => consoleErrors.push(error.message))
    await context.route('**/sanctum/csrf-cookie', async route => {
      csrf = 'csrf-' + Math.random().toString(36).slice(2)
      await route.fulfill({
        status: 204,
        headers: { 'set-cookie': 'XSRF-TOKEN=' + encodeURIComponent(csrf) + '; Path=/; SameSite=Lax' }
      })
    })
    await context.route('**/api/v1/**', async route => {
      const request = route.request()
      const path = new URL(request.url()).pathname
      if (path.endsWith('/school/profile')) return route.fulfill({ json: { data: profile.school } })
      if (path.endsWith('/health')) return route.fulfill({ json: { data: { status: 'ok' } } })
      if (path.endsWith('/me/permissions')) return route.fulfill({ json: { data: permissions } })
      if (path.endsWith('/me/navigation')) return route.fulfill({ json: { data: [] } })
      if (path.endsWith('/dashboards/student')) return route.fulfill({ json: { data: {
        profile: { public_id: profile.public_id, full_name: profile.display_name },
        stories: 0, confidential_reports: 0, pending_consultations: 0
      } } })
      if (path.startsWith('/_nuxt/')) return route.continue()
      calls.push({ path, method: request.method(), cookie: await request.headerValue('cookie'), csrf: await request.headerValue('x-xsrf-token'), body: request.postData() })
      if (path.endsWith('/me')) {
        await waitForProfile
        return loggedIn && (await request.headerValue('cookie'))?.includes('nara_session=synthetic')
          ? route.fulfill({ json: { data: profile } })
          : route.fulfill({ status: 401, json: { message: 'Unauthorized', errors: {}, request_id: 'synthetic' } })
      }
      if (path.endsWith('/auth/login')) {
        if (mode === '419') return route.fulfill({ status: 419, json: { message: 'Sesi kedaluwarsa.', errors: {}, request_id: 'synthetic' } })
        if (mode === '429') return route.fulfill({ status: 429, headers: { 'Retry-After': '3' }, json: { message: 'Coba nanti.', errors: {}, request_id: 'synthetic' } })
        if (mode === '422') return route.fulfill({ status: 422, json: { message: 'Data tidak valid.', errors: { username: ['Masukkan NIS kamu.'] }, request_id: 'synthetic' } })
        if (mode === '403') return route.fulfill({ status: 403, json: { message: 'private stack', errors: {}, request_id: 'synthetic' } })
        const body = JSON.parse(request.postData() || '{}')
        assert.equal(body.username, '00012')
        assert.equal(body.password, ' pass ')
        assert.equal(await request.headerValue('x-xsrf-token'), csrf)
        loggedIn = true
        return route.fulfill({
          headers: { 'set-cookie': 'nara_session=synthetic; Path=/; HttpOnly; SameSite=Lax' },
          json: { data: profile }
        })
      }
      if (path.endsWith('/auth/password')) return route.fulfill({ json: { message: 'Kata sandi berhasil diubah.' } })
      if (path.endsWith('/auth/logout')) {
        assert.equal(await request.headerValue('x-xsrf-token'), csrf)
        assert.match(await request.headerValue('cookie'), /nara_session=synthetic/)
        loggedIn = false
        return route.fulfill({
          headers: { 'set-cookie': 'nara_session=; Path=/; Max-Age=0; HttpOnly' },
          json: { message: 'Berhasil keluar.' }
        })
      }
      return route.fulfill({ json: { data: { status: 'ok' } } })
    })

    await page.goto(base)
    await page.getByRole('link', { name: 'Masuk', exact: true }).click()
    await page.waitForURL('**/login')
    await page.getByText('Terhubung ke server').waitFor({ state: 'attached' })
    await page.getByLabel('Username atau NIS').fill(' 00012 ')
    await page.getByRole('textbox', { name: 'Kata sandi' }).fill(' pass ')
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.getByRole('heading', { name: 'Hai, Siswa!' }).waitFor()
    assert.match(page.url(), /\/dashboard$/)
    assert.ok(calls.some(call => call.path.endsWith('/auth/login') && call.body?.includes('"username":"00012"')))
    assert.ok(calls.some(call => call.path.endsWith('/me')))

    const header = page.locator('header')
    const dashboardLink = header.getByRole('link', { name: 'Dashboard', exact: true })
    const avatar = header.getByRole('button', { name: 'Menu akun' })
    await page.getByRole('link', { name: 'NARA, beranda' }).click()
    await dashboardLink.waitFor()
    assert.equal(await avatar.textContent(), 'SS')
    assert.equal(await header.count(), 1)
    assert.equal(await page.locator('.session-bar').count(), 0)
    assert.equal(await page.getByRole('link', { name: /aktivasi akun/i }).count(), 0)
    assert.ok(loggedIn)
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow ' + width)
      await avatar.press('Enter')
      const account = page.getByRole('menuitem', { name: 'Pengaturan Akun' })
      await account.waitFor()
      assert.equal(await account.getAttribute('href'), '/akun')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow menu ' + width)
      if ([390, 1440].includes(width)) {
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: 'screenshots/beranda-sesi-' + width + '.png', animations: 'disabled' })
      }
      await page.keyboard.press('Escape')
      await account.waitFor({ state: 'hidden' })
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Menu akun')
    }
    await page.getByRole('button', { name: 'Cari bantuan sekarang' }).press('Enter')
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await dashboardLink.click()
    await page.getByRole('heading', { name: 'Hai, Siswa!' }).waitFor()

    const tab = await context.newPage()
    let resolveProfile
    waitForProfile = new Promise(resolve => { resolveProfile = resolve })
    try {
      const pending = tab.waitForRequest('**/api/v1/me')
      await tab.goto(base)
      await pending
      assert.equal(await tab.getByRole('link', { name: 'Masuk', exact: true }).count(), 0)
      assert.equal(await tab.getByRole('button', { name: 'Menu akun' }).count(), 0)
    } finally {
      resolveProfile()
      waitForProfile = undefined
    }
    await tab.getByRole('link', { name: 'Dashboard', exact: true }).waitFor()
    await tab.reload()
    await tab.getByRole('link', { name: 'Dashboard', exact: true }).waitFor()
    await tab.goto(base + '/login?next=/akun')
    await tab.waitForURL('**/dashboard')

    permissions = ['dashboard.view']
    await tab.goto(base)
    await tab.getByRole('link', { name: 'Dashboard', exact: true }).waitFor()
    await tab.getByRole('button', { name: 'Menu akun' }).press('Enter')
    await tab.getByRole('menuitem', { name: 'Keluar' }).waitFor()
    assert.equal(await tab.getByRole('menuitem', { name: 'Pengaturan Akun' }).count(), 0)
    await tab.keyboard.press('Escape')

    loggedIn = false
    await tab.evaluate(() => window.dispatchEvent(new Event('focus')))
    await tab.getByRole('link', { name: 'Masuk', exact: true }).waitFor()
    assert.equal(await tab.getByRole('button', { name: 'Menu akun' }).count(), 0)
    // Pulihkan server sintetis untuk memeriksa logout eksplisit dari beranda.
    loggedIn = true
    permissions = ['account.self', 'dashboard.view']
    await tab.reload()
    await tab.getByRole('button', { name: 'Menu akun' }).press('Enter')
    await tab.getByRole('menuitem', { name: 'Keluar' }).press('Enter')
    await tab.waitForURL('**/login')
    assert.equal(loggedIn, false)
    assert.equal((await context.cookies()).some(cookie => cookie.name === 'nara_session'), false)
    await tab.goto(base)
    await tab.getByRole('link', { name: 'Masuk', exact: true }).waitFor()
    await tab.close()

    await page.goto(base + '/login')
    await page.getByLabel('Username atau NIS').fill('00012')
    await page.getByRole('textbox', { name: 'Kata sandi' }).fill(' pass ')
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.getByRole('heading', { name: 'Hai, Siswa!' }).waitFor()
    await page.reload()
    await page.waitForLoadState('networkidle')
    await page.getByRole('heading', { name: 'Hai, Siswa!' }).waitFor()
    await page.goto(base + '/akun')
    await page.getByRole('heading', { name: 'Pengaturan akun' }).waitFor()
    await page.locator('#account-current_password').fill('old pass')
    await page.locator('#account-password').fill('a secure passphrase')
    await page.locator('#account-password_confirmation').fill('a secure passphrase')
    await page.getByRole('button', { name: 'Ganti kata sandi' }).click()
    await page.getByText('Kata sandi berhasil diubah.').waitFor()
    await page.getByRole('button', { name: 'Keluar dari akun' }).click()
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    await page.waitForURL('**/login')
    assert.equal(loggedIn, false)

    for (const failure of ['419', '429', '422', '403']) {
      mode = failure
      await page.goto(base + '/login')
      await page.getByText('Terhubung ke server').waitFor({ state: 'attached' })
      await page.getByLabel('Username atau NIS').fill('00012')
      await page.getByRole('textbox', { name: 'Kata sandi' }).fill('secret')
      await page.getByRole('button', { name: 'Masuk', exact: true }).click()
      await page.getByRole('alert').first().waitFor()
      if (failure === '419') await page.getByText(/Sesi keamanan perlu diperbarui/).waitFor()
      if (failure === '429') {
        await page.getByText(/Coba lagi dalam/).waitFor()
        assert.ok(await page.getByRole('button', { name: /Tunggu/ }).isDisabled())
      }
      if (failure === '422') await page.getByText('Masukkan NIS kamu.').waitFor()
      if (failure === '403') {
        assert.equal(await page.getByText(/private stack/).count(), 0)
        await page.getByText(/belum memiliki akses/).waitFor()
      }
    }
    assert.deepEqual(consoleErrors, [])
    await context.close()
  } finally {
    await browser.close()
  }
})
