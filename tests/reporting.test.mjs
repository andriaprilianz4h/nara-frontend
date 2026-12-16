import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

async function setup(t, port, active) {
  const origin = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: String(port), NUXT_PUBLIC_REPORTING_ACTIVE: String(active) }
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

async function fillWizard(page, path = '/lapor/tanpa-nama') {
  await page.goto(path)
  await page.getByRole('heading', { name: 'Untuk siapa kamu bercerita?' }).waitFor()
  await page.getByRole('button', { name: 'Diri sendiri' }).click()
  await page.getByLabel('Tidak, saat ini aman').check()
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByRole('button', { name: 'Lainnya' }).click()
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByLabel('Ceritakan pengalamanmu').fill('Cerita sintetis')
  await page.getByLabel('Tidak', { exact: true }).check()
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByRole('button', { name: 'Lanjut tanpa bukti' }).click()
  await page.getByLabel('Aku sudah memeriksa ceritaku dan ingin mengirimkannya.').check()
}

const references = { data: {
  categories: [{ code: 'OTHER', label: 'Lainnya' }],
  reporter_types: [{ code: 'SELF', label: 'Diri sendiri' }],
  incident_locations: []
} }

test('Pengiriman nonaktif memberi status jelas dan tidak mengirim', async t => {
  const page = await setup(t, 43816, false)
  let submissions = 0
  await page.route('**/api/v1/**', route => {
    if (route.request().method() === 'POST') submissions++
    return route.fulfill({ json: references })
  })
  await fillWizard(page)
  assert.equal(await page.getByRole('button', { name: 'Kirim cerita' }).isDisabled(), true)
  await page.getByText('Pengiriman laporan belum tersedia. Ceritamu belum tersimpan.', { exact: false }).last().waitFor()
  assert.equal(submissions, 0)
})

test('HTTP 503 terlihat di langkah tinjau dan tidak mengunci navigasi', async t => {
  const page = await setup(t, 43817, true)
  let submissions = 0
  await page.route('**/api/v1/**', route => {
    if (route.request().method() === 'POST') {
      submissions++
      return route.fulfill({ status: 503, json: { message: 'Layanan belum tersedia.', errors: {}, request_id: 'synthetic' } })
    }
    return route.fulfill({ json: references })
  })
  await fillWizard(page)
  await page.getByRole('button', { name: 'Kirim cerita' }).click()
  const alert = page.getByRole('alert')
  await alert.getByText('Ceritamu belum tersimpan.', { exact: false }).waitFor()
  assert.equal(await alert.evaluate(el => document.activeElement === el), true)
  assert.equal(await page.getByRole('button', { name: 'Kembali' }).isEnabled(), true)
  assert.equal(submissions, 1)
})

test('Tanda terima hanya tampil setelah respons berhasil dan hilang saat reload', async t => {
  const page = await setup(t, 43818, true)
  let submissions = 0
  await page.route('**/api/v1/**', route => {
    if (route.request().method() === 'POST') {
      submissions++
      return route.fulfill({ status: 201, json: { data: { report_no: 'TEST-01', key: 'synthetic-secret-once' } } })
    }
    return route.fulfill({ json: references })
  })
  await fillWizard(page)
  await page.getByRole('button', { name: 'Kirim cerita' }).click()
  await page.getByText('synthetic-secret-once').waitFor()
  assert.equal(submissions, 1)
  await page.reload()
  assert.equal(await page.getByText('synthetic-secret-once').count(), 0)
})

test('Pelaporan rahasia membutuhkan sesi siswa dan memakai respons POST akun', async t => {
  const page = await setup(t, 43819, true)
  const profile = { public_id: '00000000-0000-4000-8000-000000000001', username: 'siswa_uji', display_name: 'Siswa Uji', roles: ['STUDENT'], school: { public_id: '00000000-0000-4000-8000-000000000002', code: 'UJI', name: 'Sekolah Uji' } }
  let posts = 0
  let sent
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, headers: { 'set-cookie': 'XSRF-TOKEN=synthetic; Path=/; SameSite=Lax' } }))
  await page.route('**/api/v1/**', route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/me')) return route.fulfill({ json: { data: profile } })
    if (url.pathname.endsWith('/reports/references')) return route.fulfill({ json: references })
    if (url.pathname.endsWith('/reports') && route.request().method() === 'POST') {
      posts++
      sent = route.request().postDataJSON()
      assert.equal(route.request().headers()['x-xsrf-token'], 'synthetic')
      return route.fulfill({ status: 201, json: { data: { report_no: 'RAHASIA-UJI', status: 'SUBMITTED' } } })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  await fillWizard(page, '/lapor/rahasia')
  await page.getByRole('button', { name: 'Kirim cerita' }).click()
  await page.getByText('RAHASIA-UJI').waitFor()
  assert.equal(posts, 1)
  assert.deepEqual(Object.keys(sent).sort(), ['category', 'conflict', 'narrative', 'reporter_type', 'urgent'])
  assert.equal(await page.getByText('Kunci akses rahasia').count(), 0)
  await page.getByRole('link', { name: 'Lihat Laporan saya' }).waitFor()
  await page.reload()
  assert.equal(await page.getByText('RAHASIA-UJI').count(), 0)
})

test('Tamu diarahkan ke login dengan tujuan pelaporan yang dibatasi', async t => {
  const page = await setup(t, 43820, true)
  await page.route('**/api/v1/me', route => route.fulfill({ status: 401, json: { message: 'Unauthenticated.' } }))
  await page.goto('/lapor/rahasia')
  await page.waitForURL(url => url.pathname === '/login' && url.searchParams.get('next') === '/lapor/rahasia')
  assert.equal(new URL(page.url()).searchParams.get('next'), '/lapor/rahasia')
})
