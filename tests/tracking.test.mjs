import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const number = 'A'.repeat(32)
const secret = 'b'.repeat(64)
const timeline = { data: { report_no: number, status: 'SUBMITTED', timeline: [
  { status: 'SUBMITTED', message: 'Pembaruan publik sintetis', created_at: '2026-12-16T08:00:00+07:00' }
] } }

async function setup(t, port, reportingActive = false) {
  const origin = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: String(port), NUXT_PUBLIC_REPORTING_ACTIVE: String(reportingActive) }
  })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  return browser.newPage({ baseURL: origin, reducedMotion: 'reduce' })
}

async function fill(page, report = number, key = secret) {
  await page.getByLabel('Nomor laporan').fill(report)
  await page.locator('input[name="key"]').fill(key)
}

test('Pelacakan anonim memvalidasi, menormalkan, dan membersihkan kunci', async t => {
  const page = await setup(t, 43822)
  await page.context().addCookies([{ name: 'nara_session', value: 'synthetic-session', url: 'http://127.0.0.1:43822' }])
  let requests = 0
  await page.route('**/api/v1/anonymous/track', route => {
    requests++
    const request = route.request()
    assert.equal(request.method(), 'POST')
    assert.deepEqual(request.postDataJSON(), { report_no: number, key: secret })
    assert.equal(request.headers().cookie, undefined)
    assert.equal(request.headers()['x-xsrf-token'], undefined)
    return route.fulfill({ status: 200, json: timeline })
  })
  const response = await page.goto('/cek-laporan')
  assert.match(response.headers()['cache-control'], /no-store/)
  assert.equal(requests, 0)
  await fill(page, 'tidak-valid', 'tidak-valid')
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.getByText('Masukkan nomor laporan 32 karakter', { exact: false }).waitFor()
  assert.equal(requests, 0)
  await fill(page, '  ' + number.toLowerCase() + '  ', '  ' + secret.toUpperCase() + '  ')
  assert.equal(await page.locator('input[name="key"]').getAttribute('type'), 'password')
  await page.getByRole('button', { name: 'Tampilkan kunci akses' }).click()
  assert.equal(await page.locator('input[name="key"]').getAttribute('type'), 'text')
  await page.getByRole('button', { name: 'Sembunyikan kunci akses' }).click()
  await page.getByRole('button', { name: 'Lacak cerita' }).click()
  await page.getByRole('heading', { name: 'Laporan ditemukan' }).waitFor()
  assert.equal(requests, 1)
  await page.getByText('Pembaruan publik sintetis').waitFor()
  assert.equal(await page.getByText(secret).count(), 0)
  assert.equal(new URL(page.url()).search, '')
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage)).then(value => value.includes(secret)), false)
  await page.getByRole('button', { name: 'Periksa kembali' }).click()
  assert.equal(await page.locator('input[name="key"]').inputValue(), '')
  await page.reload()
  assert.equal(await page.getByRole('heading', { name: 'Laporan ditemukan' }).count(), 0)
})

test('Kunci salah, rate limit, layanan offline, dan respons cacat tidak menampilkan hasil', async t => {
  const page = await setup(t, 43823, false)
  let status = 404
  let hits = 0
  await page.route('**/api/v1/anonymous/track', route => { hits++; return status === 0
    ? route.abort('failed') : status === 200
    ? route.fulfill({ status: 200, json: { data: { report_no: number, status: 'SUBMITTED' } } })
    : route.fulfill({ status, headers: status === 429 ? { 'Retry-After': '2' } : {}, json: { message: 'Rahasia tidak boleh tampil', errors: status === 422 ? { report_no: ['Periksa nomor laporan.'] } : {}, request_id: 'synthetic' } }) })
  await page.goto('/cek-laporan')
  await fill(page)
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.waitForTimeout(500)
  assert.equal(hits, 1)
  await page.locator('.tracking-error').waitFor()
  assert.match(await page.locator('.tracking-error').textContent(), /Nomor laporan atau kunci akses tidak sesuai/)
  assert.equal(await page.getByRole('heading', { name: 'Laporan ditemukan' }).count(), 0)
  status = 429
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.getByText('Terlalu banyak percobaan.', { exact: false }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Lacak cerita' }).isDisabled(), true)
  await page.waitForTimeout(2100)
  status = 503
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.getByText('Layanan pelacakan sedang tidak tersedia.', { exact: false }).waitFor()
  status = 200
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.getByText('Status laporan belum dapat ditampilkan.', { exact: false }).waitFor()
  assert.equal(await page.getByRole('heading', { name: 'Laporan ditemukan' }).count(), 0)
  status = 422
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.getByText('Periksa nomor laporan.', { exact: false }).waitFor()
  status = 0
  await page.getByRole('button', { name: 'Lacak cerita' }).press('Enter')
  await page.getByText('Belum dapat terhubung ke layanan pelacakan.', { exact: false }).waitFor()
})

test('Timeline kosong, status tidak dikenal, keluar, dan viewport tetap aman', async t => {
  const page = await setup(t, 43824)
  const errors = []
  page.on('pageerror', cause => errors.push(cause.message))
  await page.route('**/api/v1/anonymous/track', route => route.fulfill({ status: 200, json: { data: { report_no: number, status: 'UNKNOWN', timeline: [] } } }))
  await page.goto('/')
  await page.locator('.tile').filter({ hasText: 'Bercerita' }).click()
  await page.getByRole('button', { name: 'Lacak ceritamu' }).click()
  await page.waitForURL('**/cek-laporan')
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/cek-laporan')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    if (width === 390 || width === 1440) await page.screenshot({ path: `screenshots/tracking-${width}.png`, fullPage: true })
  }
  await fill(page)
  await page.getByRole('button', { name: 'Lacak cerita' }).click()
  await page.getByText('Status diperbarui').first().waitFor()
  await page.getByText('Belum ada perkembangan').waitFor()
  await page.getByRole('button', { name: 'Selesai dan bersihkan tampilan' }).click()
  await page.waitForURL('**/')
  await page.goBack()
  assert.equal(await page.locator('input[name="key"]').inputValue(), '')
  assert.deepEqual(errors, [])
})
