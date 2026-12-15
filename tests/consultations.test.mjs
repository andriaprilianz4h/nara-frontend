import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

test('Konsultasi saya menampilkan keadaan layanan dan permintaan belum pasti', async t => {
  const origin = 'http://127.0.0.1:43827'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43827' } })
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
  let unavailable = true
  let submitted = 0
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204 }))
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/consultations') && route.request().method() === 'POST') {
      submitted++
      return route.fulfill({ json: { data: { state: 'REQUESTED' } } })
    }
    if (path.endsWith('/me/consultations')) return route.fulfill(unavailable ? { status: 404, json: {} } : { json: { data: [{ public_id: '00000000-0000-4000-8000-000000000001', state: 'REQUESTED', requested_at: '2027-01-04T09:00:00+07:00', topic: 'FRIENDS' }] } })
    if (path.endsWith('/counseling/topics')) return route.fulfill({ json: { data: [{ code: 'FRIENDS', label: 'Pertemanan' }] } })
    if (path.endsWith('/me/permissions')) return route.fulfill({ json: { data: ['dashboard.view'] } })
    if (path.endsWith('/me/navigation')) return route.fulfill({ json: { data: [{ public_id: 'menu', code: 'BOOK', label: 'Konsultasi saya', icon: 'Calendar', route_name: 'my-consultations', sort_order: 1, children: [] }] } })
    return route.fulfill({ json: { data: { public_id: 'student', username: 'synthetic', display_name: 'Siswa Uji', roles: ['STUDENT'], school: { public_id: 'school', code: 'TEST', name: 'Sekolah Uji' } } } })
  })
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/konsultasi-saya')
    await page.getByText(/Layanan konsultasi daring belum tersedia/).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Kirim permintaan' }).count(), 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  unavailable = false
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click()
  await page.getByText('Permintaan dikirim, menunggu konfirmasi').waitFor()
  assert.equal(await page.getByText('Jadwal dikonfirmasi').count(), 0)
  await page.locator('select[name="topic"]').selectOption('FRIENDS')
  await page.locator('input[name="requested_at"]').fill('2020-01-01T09:00')
  await page.getByRole('button', { name: 'Kirim permintaan' }).click()
  await page.getByText('Pilih waktu WIB yang akan datang.').waitFor()
  assert.equal(submitted, 0)
  await page.locator('input[name="requested_at"]').fill('2099-01-01T09:00')
  await page.getByRole('button', { name: 'Kirim permintaan' }).click()
  await page.getByRole('button', { name: 'Kirim permintaan' }).waitFor()
  assert.equal(submitted, 1)
  assert.deepEqual(errors, [])
})
