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

async function fillWizard(page) {
  await page.goto('/lapor/tanpa-nama')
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
