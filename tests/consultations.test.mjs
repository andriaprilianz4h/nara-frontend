import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

async function setup(t, port) {
  const origin = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: String(port) } })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  return browser.newPage({ baseURL: origin, reducedMotion: 'reduce' })
}

const profile = { public_id: '00000000-0000-4000-8000-000000000001', username: 'siswa_uji', display_name: 'Siswa Uji', roles: ['STUDENT'], school: { public_id: '00000000-0000-4000-8000-000000000002', code: 'UJI', name: 'Sekolah Uji' } }
const id = '00000000-0000-4000-8000-000000000003'
const item = { public_id: id, state: 'REQUESTED', requested_at: '2099-01-01T09:00:00+07:00', created_at: '2026-12-16T08:00:00+07:00', topic: 'Pertemanan' }

function mockPortal(page, options = {}) {
  const state = { history: [], unavailable: false, posts: 0, cancels: 0, role: 'STUDENT', ...options }
  page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, headers: { 'set-cookie': 'XSRF-TOKEN=synthetic; Path=/; SameSite=Lax' } }))
  page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/me')) return route.fulfill({ json: { data: { ...profile, roles: [state.role] } } })
    if (path.endsWith('/me/permissions')) return route.fulfill({ json: { data: ['dashboard.view', 'READ_OWN', 'SUBMIT_OWN'] } })
    if (path.endsWith('/me/navigation')) return route.fulfill({ json: { data: [] } })
    if (path.endsWith('/counseling/topics')) return route.fulfill({ json: { data: [{ code: 'FRIENDS', label: 'Pertemanan' }] } })
    if (path.endsWith('/me/consultations')) return route.fulfill(state.unavailable ? { status: 404, json: {} } : { json: { data: state.history } })
    if (path.endsWith('/consultations') && route.request().method() === 'POST') {
      state.posts++
      assert.deepEqual(Object.keys(route.request().postDataJSON()).sort(), ['requested_at', 'topic'])
      state.history = [item]
      return route.fulfill({ status: 201, json: { data: { state: 'REQUESTED' } } })
    }
    if (path.endsWith('/cancel')) {
      state.cancels++
      state.history = [{ ...item, state: 'CANCELLED' }]
      return route.fulfill({ json: { data: { state: 'CANCELLED' } } })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  return state
}

test('Modal Konsultasi BK mengarahkan tamu melalui login yang aman', async t => {
  const page = await setup(t, 43827)
  await page.route('**/api/v1/me', route => route.fulfill({ status: 401, json: { message: 'Unauthenticated.' } }))
  await page.goto('/')
  await page.locator('.tile').filter({ hasText: 'Konsultasi BK' }).click()
  await page.getByText('Kamu tidak harus sendiri.').waitFor()
  await page.getByRole('button', { name: 'Ajukan konsultasi', exact: false }).click()
  await page.waitForURL(url => url.pathname === '/login' && url.searchParams.get('next') === '/konsultasi')
  await page.goto('/kenali-layanan-bk')
  await page.getByRole('heading', { name: 'Kenali layanan BK' }).waitFor()
})

test('Siswa mengajukan, melihat riwayat, dan membatalkan setelah konfirmasi', async t => {
  const page = await setup(t, 43828)
  const state = mockPortal(page)
  const errors = []
  page.on('pageerror', cause => errors.push(cause.message))
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/konsultasi')
    await page.getByRole('heading', { name: 'Mari berbicara.' }).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }
  await page.getByRole('button', { name: 'Pertemanan' }).click()
  await page.locator('input[name="requested_at"]').fill('2020-01-01T09:00')
  await page.getByRole('button', { name: 'Kirim permintaan' }).press('Enter')
  await page.getByText('Pilih tanggal dan waktu WIB yang akan datang.').waitFor()
  assert.equal(state.posts, 0)
  await page.locator('input[name="requested_at"]').fill('2099-01-01T09:00')
  await page.getByRole('button', { name: 'Kirim permintaan' }).press('Enter')
  await page.getByRole('heading', { name: 'Permintaan konsultasimu sudah diterima.' }).waitFor()
  assert.equal(state.posts, 1)
  await page.getByRole('link', { name: 'Lihat konsultasi saya' }).click()
  await page.getByText('Menunggu konfirmasi').waitFor()
  assert.equal(await page.getByText('Jadwal dikonfirmasi').count(), 0)
  await page.getByRole('button', { name: 'Batalkan permintaan' }).click()
  await page.getByRole('heading', { name: 'Batalkan permintaan konsultasi?' }).waitFor()
  assert.equal(state.cancels, 0)
  const cancelled = page.waitForResponse(response => response.url().endsWith('/cancel') && response.status() === 200)
  await page.getByRole('button', { name: 'Ya, batalkan' }).click()
  await cancelled
  await page.getByText('Status: Dibatalkan', { exact: true }).waitFor()
  assert.equal(state.cancels, 1)
  assert.deepEqual(errors, [])
})

test('Role lain ditolak dan layanan yang belum tersedia tidak menampilkan riwayat', async t => {
  const page = await setup(t, 43829)
  const state = mockPortal(page, { role: 'COUNSELOR', unavailable: true })
  await page.goto('/konsultasi')
  await page.getByText('Formulir konsultasi hanya tersedia untuk akun siswa.').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Kirim permintaan' }).count(), 0)
  state.role = 'STUDENT'
  await page.goto('/konsultasi-saya')
  await page.getByText('Layanan konsultasi daring belum tersedia.').waitFor()
  assert.equal(await page.getByText('Permintaan saya').count(), 0)
})
