import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

test('Laporan saya hanya menampilkan riwayat akun dan status publik', async t => {
  const origin = 'http://127.0.0.1:43819'
  const id = '00000000-0000-4000-8000-000000000019'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43819' } })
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
  let state = 'list'
  let user = 'student-a'
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/me/permissions')) return route.fulfill({ json: { data: ['dashboard.view'] } })
    if (path.endsWith('/me/navigation')) return route.fulfill({ json: { data: [{ public_id: 'menu', code: 'REPORT', label: 'Laporan saya', icon: 'FileText', route_name: 'my-reports', sort_order: 1, children: [] }] } })
    if (path.endsWith('/me/reports')) return route.fulfill({ status: state === 'forbidden' ? 403 : 200, json: { data: state === 'empty' ? [] : [{ public_id: id, report_no: 'TEST-19', status: 'SUBMITTED', created_at: '2026-12-15T07:00:00Z', narrative: 'RAHASIA' }] } })
    if (path.endsWith('/me/reports/' + id)) return route.fulfill({ json: { data: { report_no: 'TEST-19', status: 'IN_REVIEW', timeline: user === 'student-a' ? [{ status: 'SUBMITTED', message: 'Kami menerima laporanmu.', created_at: '2026-12-15T07:00:00Z' }] : [], internal_note: 'RAHASIA' } } })
    return route.fulfill({ json: { data: { public_id: user, username: 'synthetic', display_name: 'Siswa Uji', roles: ['STUDENT'], school: { public_id: 'school', code: 'TEST', name: 'Sekolah Uji' } } } })
  })
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/laporan-saya')
    await page.getByText('Laporan TEST-19').waitFor()
    assert.equal(await page.getByRole('link', { name: /Buat laporan baru/ }).getAttribute('href'), '/lapor/rahasia')
    assert.equal(await page.getByRole('link', { name: 'Lacak ceritamu' }).getAttribute('href'), '/cek-laporan')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.doesNotMatch(await page.getByRole('main').innerText(), /RAHASIA/)
  }
  await page.getByRole('main').getByRole('link', { name: /Lihat perkembangan/ }).click()
  await page.getByText('Kami menerima laporanmu.').waitFor()
  assert.doesNotMatch(await page.getByRole('main').innerText(), /RAHASIA/)
  user = 'student-b'
  state = 'empty'
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByText('Belum ada perkembangan').waitFor()
  assert.equal(await page.getByText('Kami menerima laporanmu.').count(), 0)
  state = 'empty'
  await page.goto('/laporan-saya')
  await page.getByText('Belum ada laporan').waitFor()
  assert.equal(await page.getByText('Halaman 1').count(), 0)
  assert.equal(await page.getByRole('link', { name: 'Buat laporan pertamamu' }).getAttribute('href'), '/lapor/rahasia')
  state = 'forbidden'
  await page.reload()
  await page.getByText(/belum memiliki akses/).waitFor()
  assert.deepEqual(errors, [])
})
