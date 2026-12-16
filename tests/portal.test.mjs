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
  let accountOverride
  let failure = 0
  let navigationRequests = 0
  let empty = false
  let hasLearning = false
  const item = (code, route_name, sort_order, children = [], icon = 'UserRound') => ({
    public_id: code, code, label: code, icon, route_name, sort_order, children
  })
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, headers: { 'set-cookie': 'XSRF-TOKEN=demo; Path=/' } }))
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/dashboards/student')) {
      assert.equal(current[0], 'STUDENT')
      return route.fulfill({ json: { data: {
        profile: { public_id: '00000000-0000-4000-8000-000000000001', full_name: 'Alya Uji' },
        stories: 2, confidential_reports: 1, pending_consultations: 0
      } } })
    }
    if (path.endsWith('/navigation')) {
      navigationRequests++
      if (failure === -1) return route.abort()
    }
    if (path.endsWith('/auth/logout')) {
      assert.equal(route.request().headers()['x-xsrf-token'], 'demo')
      failure = 401
      return route.fulfill({ json: { message: 'Berhasil keluar.' } })
    }
    if (failure === 401 || failure === 403 && path.endsWith('/navigation')) {
      return route.fulfill({ status: failure, json: { errors: {} } })
    }
    if (path.endsWith('/permissions')) return route.fulfill({ json: { data: ['account.self', 'dashboard.view'] } })
    if (path.endsWith('/navigation')) {
      const children = current[0] === 'STUDENT' ? [
        item('Konsultasi saya', 'my-consultations', 3, [], 'Calendar'),
        item('Laporan saya', 'my-reports', 1, [], 'FileText'),
        item('Cerita saya', 'my-stories', 2, [], 'BookHeart')
      ] : [item('Fitur baru', 'belum-ada', 1, [], null)]
      return route.fulfill({ json: { data: empty ? [] : [
        item('Akun ' + current[0], 'account', 70),
        item(current[1], null, 40, [
          ...children, item('Pengaturan', null, 80, [item('Profil aktif', 'account', 1)])
        ], 'Heart'),
        item('HOME', 'dashboard', 10, [], 'LayoutDashboard'),
        item('Tujuan asing', 'https://example.invalid', 90, [], 'UnknownIcon'),
        item('Grup kosong', null, 95),
        ...(hasLearning ? [item('Ruang belajar', 'belajar', 80)] : [])
      ] } })
    }
    return route.fulfill({ json: { data: {
      public_id: accountOverride ?? current[0], username: '00012', display_name: current[0], roles: [current[0]],
      school: { public_id: 'demo', code: 'TEST', name: 'Sekolah Uji' }
    } } })
  })
  for (const [index, profile] of profiles.entries()) {
    current = profile
    const width = [360, 390, 768, 1440][index % 4]
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/dashboard')
    await page.getByRole('heading', { name: current[0] === 'STUDENT' ? 'Hai, Alya!' : 'Dashboard' }).waitFor()
    const open = page.getByRole('button', { name: 'Buka menu' })
    const bottom = page.getByRole('navigation', { name: 'Navigasi bawah', exact: true })
    if (width <= 800) {
      assert.equal(await bottom.getByRole('link', { name: 'Beranda' }).getAttribute('aria-current'), 'page')
      const labels = await bottom.locator('li').allTextContents()
      assert.deepEqual(labels.map(label => label.replace('(belum tersedia)', '').trim()),
        current[0] === 'STUDENT' ? ['Beranda', 'Laporan', 'Bercerita', 'BK'] : ['Beranda'])
      assert.equal(await bottom.getByRole('link', { name: 'Bercerita' }).count(), current[0] === 'STUDENT' ? 1 : 0)
      assert.equal(await bottom.getByRole('link', { name: 'Laporan' }).count(), current[0] === 'STUDENT' ? 1 : 0)
      assert.equal(await bottom.getByRole('link', { name: 'BK', exact: true }).count(), current[0] === 'STUDENT' ? 1 : 0)
    } else {
      await bottom.waitFor({ state: 'hidden' })
    }
    if (width <= 800) await open.press('Enter')
    await page.getByRole('link', { name: 'Akun ' + current[0] }).waitFor()
    const nav = page.getByRole('navigation', { name: width <= 800 ? 'Navigasi dashboard seluler' : 'Navigasi dashboard', exact: true })
    assert.equal(await nav.getByRole('link', { name: 'HOME', exact: true }).getAttribute('aria-current'), 'page')
    assert.equal(await nav.getByRole('link', { name: /Tujuan asing/ }).count(), 0)
    const group = nav.getByRole('button', { name: current[1], exact: true })
    assert.equal(await nav.getByText('Grup kosong').count(), 0)
    if (current[1] === 'SELF') {
      assert.equal(await group.getAttribute('aria-expanded'), 'true')
      await group.press('Enter')
    }
    assert.equal(await group.getAttribute('aria-expanded'), 'false')
    await group.press('Enter')
    assert.equal(await group.getAttribute('aria-expanded'), 'true')
    if (current[0] === 'STUDENT') {
      assert.deepEqual(await nav.locator('.dashboard-menu-unavailable:visible > span').allTextContents().then(labels =>
        labels.slice(0, 1).map(label => label.replace('Belum tersedia', '').trim())
      ), ['Tujuan asing'])
    }
    await group.press('Space')
    assert.equal(await group.getAttribute('aria-expanded'), 'false')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 390 || width === 1440) await page.screenshot({ path: 'screenshots/dashboard-' + width + '.png' })
    if (width <= 800) {
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
    }
  }
  hasLearning = true
  await page.setViewportSize({ width: 390, height: 850 })
  await page.reload()
  await page.getByRole('navigation', { name: 'Navigasi bawah' }).getByRole('link', { name: 'Belajar' }).waitFor()
  hasLearning = false
  await page.goto('/akun')
  await page.getByRole('heading', { name: 'Pengaturan akun' }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Pengaturan akun' }).waitFor()
  await page.setViewportSize({ width: 1440, height: 850 })
  const nav = page.getByRole('navigation', { name: 'Navigasi dashboard', exact: true })
  assert.equal(await nav.getByRole('button', { name: 'SELF' }).getAttribute('aria-expanded'), 'true')
  assert.equal(await nav.getByRole('link', { name: 'Profil aktif' }).getAttribute('aria-current'), 'page')
  const cached = navigationRequests
  await nav.getByRole('link', { name: 'HOME', exact: true }).click()
  await page.getByRole('heading', { name: 'Hai, Alya!' }).waitFor()
  await nav.getByRole('link', { name: 'Akun STUDENT' }).click()
  await page.getByRole('heading', { name: 'Pengaturan akun' }).waitFor()
  assert.equal(navigationRequests, cached)
  await page.getByRole('button', { name: 'Ciutkan sidebar' }).click()
  await nav.waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Tampilkan sidebar' }).click()
  await nav.waitFor()
  accountOverride = 'STUDENT'
  current = profiles[1]
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await nav.getByRole('link', { name: 'Akun SCHOOL_ADMIN' }).waitFor()
  assert.equal(await nav.getByText('Akun STUDENT', { exact: true }).count(), 0)
  accountOverride = undefined
  current = profiles[0]
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByRole('link', { name: 'Akun SUPER_ADMIN' }).waitFor()
  assert.equal(await page.getByText('Akun STUDENT', { exact: true }).count(), 0)
  failure = 403
  await page.reload()
  const main = page.getByRole('main')
  await main.getByText(/belum memiliki akses/).waitFor()
  assert.equal(await page.getByText('Akun SUPER_ADMIN', { exact: true }).count(), 0)
  failure = -1
  await main.getByRole('button', { name: 'Coba lagi' }).click()
  await main.getByText(/Koneksi terputus/).waitFor()
  failure = 0
  empty = true
  await main.getByRole('button', { name: 'Coba lagi' }).click()
  await nav.getByText('Belum ada menu yang tersedia.').waitFor()
  empty = false
  await page.reload()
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
    if (m.type() === 'warning' && /hydration/i.test(m.text())) errors.push(new URL(page.url()).pathname + ': ' + m.text())
    if (m.type() === 'error' && !m.location().url.startsWith(baseURL + '/api/v1/')) errors.push(new URL(page.url()).pathname + ': ' + m.text())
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
    for (const path of ['/', '/lapor', '/tanpa-nama', '/cek-laporan', '/login', '/aktivasi', '/bercerita', '/belajar']) {
      if (path !== '/' && ![360, 768, 1440].includes(width)) continue
      await page.goto(path)
      if (path === '/lapor') await page.getByRole('heading', { name: 'Berani bercerita' }).waitFor()
      else if (path === '/cek-laporan') await page.getByRole('heading', { name: 'Lacak ceritamu' }).waitFor()
      else await page.getByText('Terhubung ke server').waitFor({ state: 'attached' }).catch(() => {
        throw new Error('Indikator koneksi tidak muncul pada ' + path + ' lebar ' + width)
      })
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
          const storyDialog = page.locator('dialog.story-modal[open]')
          if (await storyDialog.count()) {
            const cardText = await card.textContent()
            const learning = cardText.includes('Ruang Belajar')
            const story = cardText.includes('Bercerita')
            const question = learning ? 'Apa yang ingin kamu pelajari?'
              : story ? 'Bagaimana kamu ingin bercerita?' : 'Apa yang ingin kamu lakukan?'
            assert.equal(await storyDialog.getByText(question).isVisible(), true)
            assert.equal(await storyDialog.locator('.story-shortcuts > div').count(), learning ? 4 : 3)
            assert.ok(await storyDialog.evaluate(el => {
              const bounds = el.getBoundingClientRect()
              return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight
            }))
            if (width === 390) {
              await page.setViewportSize({ width, height: 560 })
              const scroll = storyDialog.locator('.modal-scroll')
              assert.ok(await scroll.evaluate(el => el.scrollHeight > el.clientHeight))
              await scroll.evaluate(el => { el.scrollTop = 120 })
              assert.ok(await scroll.evaluate(el => el.scrollTop > 0))
              assert.equal(await storyDialog.evaluate(el => getComputedStyle(el).overflow), 'hidden')
              if (story) await page.screenshot({ path: 'screenshots/landing-bercerita-modal-scroll-390.png' })
              await page.setViewportSize({ width, height: 900 })
            }
            if (story && (width === 390 || width === 1440)) await page.screenshot({ path: 'screenshots/landing-bercerita-modal-' + width + '.png' })
          }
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

test('Dashboard siswa menjaga privasi, menangani data kosong, offline dan sesi kedaluwarsa', async t => {
  const baseURL = await startPortal(t, true)
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => {
    if (/hydration/i.test(msg.text()) || msg.type() === 'error' && !msg.location().url.includes('/api/v1/')) errors.push(msg.text())
  })
  const item = (label, route_name, sort_order, icon, children = []) => ({
    label, public_id: label, code: children.length ? 'SELF' : label, route_name, icon, sort_order, children
  })
  let status = 200
  const data = {
    profile: { public_id: '00000000-0000-4000-8000-000000000001', full_name: 'Alya Uji' },
    stories: 2, confidential_reports: 1, pending_consultations: 3,
    anonymous_history: 'RAHASIA_ANONIM', story_body: 'RAHASIA_CERITA'
  }
  await page.route('**/api/v1/**', route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path.endsWith('/dashboards/student')) {
      assert.equal(request.method(), 'GET')
      assert.equal(request.postData(), null)
      assert.equal(new URL(request.url()).search, '')
      if (status === -1) return route.abort()
      if (status === 201) return route.fulfill({ json: { data: { stories: -1 } } })
      return route.fulfill({ status, json: status === 200 ? { data } : { message: 'RAHASIA_GALAT' } })
    }
    if (path.endsWith('/permissions')) return route.fulfill({ json: { data: ['dashboard.view', 'READ_OWN', 'account.self'] } })
    if (path.endsWith('/navigation')) return route.fulfill({ json: { data: [
      item('Dashboard', 'dashboard', 10, 'LayoutDashboard'),
      item('Ruangku', null, 40, 'Heart', [
        item('Laporan saya', 'my-reports', 1, 'FileText'),
        item('Cerita saya', 'my-stories', 2, 'BookHeart'),
        item('Konsultasi saya', 'my-consultations', 3, 'Calendar')
      ]),
      item('Akun saya', 'account', 70, 'UserRound')
    ] } })
    return route.fulfill({ json: { data: {
      public_id: 'test', username: '00012', display_name: 'Alya U.', roles: ['STUDENT'],
      school: { public_id: 'demo', code: 'TEST', name: 'Sekolah Uji' }
    } } })
  })
  await page.goto('/dashboard')
  const main = page.getByRole('main')
  await main.getByText('Hai, Alya!').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 1295 : 960 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if ([390, 1440].includes(width)) await page.screenshot({ path: 'screenshots/dashboard-siswa-' + width + '.png' })
  }
  assert.equal(await main.getByRole('link', { name: 'Mulai melapor' }).getAttribute('href'), '/lapor')
  assert.deepEqual(await main.locator('#counts strong').allTextContents(), ['••', '••', '••'])
  await main.getByRole('button', { name: 'Lihat jumlah' }).press('Enter')
  assert.deepEqual(await main.locator('#counts strong').allTextContents(), ['1', '2', '3'])
  assert.doesNotMatch(await main.innerText(), /RAHASIA/)
  const mood = main.getByRole('button', { name: 'Tenang' })
  await mood.press('Space')
  assert.equal(await mood.getAttribute('aria-pressed'), 'true')
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  assert.equal(await mood.getAttribute('aria-pressed'), 'false')
  await main.getByRole('button', { name: 'Lihat jumlah' }).waitFor()
  for (const name of ['Baca tips', 'Butuh bantuan?']) {
    await main.getByRole('button', { name }).press('Enter')
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
  }
  status = 403
  await page.reload()
  await main.getByText(/belum memiliki akses/).waitFor()
  const retry = main.getByRole('button', { name: 'Coba lagi' })
  for (const [code, message] of [[-1, /Koneksi terputus/], [500, /mengalami kendala/], [201, /belum lengkap/], [429, /Terlalu banyak/]]) {
    status = code
    await retry.click()
    await main.getByText(message).waitFor()
    assert.doesNotMatch(await main.innerText(), /RAHASIA|Hai, Alya|Belum ada aktivitas|Aktivitasku/)
  }
  status = 200
  data.stories = data.confidential_reports = data.pending_consultations = 0
  await retry.click()
  await main.getByText('Belum ada aktivitas').waitFor()
  status = 401
  await page.reload()
  await page.waitForURL('**/login**')
  assert.deepEqual(errors, [])
})
