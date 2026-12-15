import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

test('FE-016 metode, langkah, keadaan gagal, dan keluar cepat', async t => {
  const origin = 'http://127.0.0.1:43816'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43816' }
  })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: origin, reducedMotion: 'reduce' })
  const errors = []
  let submissions = 0
  let fail = false
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error' && !e.location().url.includes('/api/v1/')) errors.push(e.text()) })
  await page.route('**/api/v1/**', route => {
    if (route.request().method() !== 'GET') submissions++
    if (fail) return route.abort()
    return route.fulfill({ json: { data: {
      categories: [{ code: 'OTHER', label: 'Lainnya' }],
      reporter_types: [{ code: 'SELF', label: 'Diri sendiri' }],
      incident_locations: [{ code: 'SCHOOL', label: 'Sekolah' }]
    } } })
  })
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/lapor')
    await page.getByRole('link', { name: 'Tanpa Nama' }).click()
    await page.getByRole('heading', { name: 'Laporan Tanpa Nama' }).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.equal(await page.getByRole('button', { name: 'Kirim laporan' }).isDisabled(), true)
    if (width === 390 || width === 1440) await page.screenshot({ path: 'screenshots/reporting-' + width + '.png' })
    await page.getByRole('button', { name: 'Keluar cepat' }).click()
    await page.waitForURL(origin + '/')
  }
  fail = true
  await page.goto('/lapor')
  await page.getByRole('link', { name: 'Tanpa Nama' }).click()
  await page.getByText('Koneksi terputus. Periksa jaringanmu.').waitFor()
  fail = false
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click()
  await page.getByRole('heading', { name: 'Laporan Tanpa Nama' }).waitFor()
  assert.equal(submissions, 0)
  assert.deepEqual(errors, [])
})

test('FE-017 kunci hanya tampil setelah 201 dan hilang setelah reload', async t => {
  const origin = 'http://127.0.0.1:43817'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43817', NUXT_PUBLIC_REPORTING_ACTIVE: 'true' }
  })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: origin })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const requests = []
  await page.route('**/api/v1/**', route => {
    const request = route.request()
    if (request.url().endsWith('/anonymous/reports')) {
      requests.push(request)
      return route.fulfill({ status: 201, json: { data: { report_no: 'TEST-01', key: 'synthetic-secret-once' } } })
    }
    return route.fulfill({ json: { data: {
      categories: [{ code: 'OTHER', label: 'Lainnya' }], reporter_types: [{ code: 'SELF', label: 'Diri sendiri' }], incident_locations: []
    } } })
  })
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/lapor/tanpa-nama')
    await page.getByRole('button', { name: 'Kirim laporan' }).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.getByLabel('Kategori kejadian').selectOption('OTHER')
  await page.getByLabel('Kamu melapor sebagai').selectOption('SELF')
  await page.getByLabel('Ceritakan kejadian').fill('Cerita sintetis')
  await page.getByRole('button', { name: 'Kirim laporan' }).click()
  await page.getByText('synthetic-secret-once').waitFor()
  assert.equal(requests.length, 1)
  assert.equal(await requests[0].headerValue('cookie'), null)
  assert.doesNotMatch(page.url(), /synthetic-secret-once/)
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })), /synthetic-secret-once/)
  await page.reload()
  assert.equal(await page.getByText('synthetic-secret-once').count(), 0)
  assert.deepEqual(errors, [])
})
