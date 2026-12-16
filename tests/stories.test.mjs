import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

test('Cerita saya menjaga pengiriman tertutup dan menampilkan riwayat serta detail milik siswa', async t => {
  const origin = 'http://127.0.0.1:43820'
  const id = '00000000-0000-4000-8000-000000000025'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43820' } })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: origin })
  const errors = []
  let history = 'full'
  let submitCount = 0
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/me/permissions')) return route.fulfill({ json: { data: ['dashboard.view'] } })
    if (path.endsWith('/me/navigation')) return route.fulfill({ json: { data: [{ public_id: 'menu', code: 'STORY', label: 'Cerita saya', icon: 'Heart', route_name: 'my-stories', sort_order: 1, children: [] }] } })
    if (path.endsWith('/counseling/topics')) return route.fulfill({ json: { data: [{ public_id: id, code: 'FRIENDS', label: 'Pertemanan' }] } })
    if (path.endsWith('/stories/readiness')) return route.fulfill({ json: { data: { recipient_ready: false, topics_ready: true, can_submit: false } } })
    if (path.endsWith('/me/stories')) return route.fulfill({ status: history === 'error' ? 503 : 200, json: { data: history === 'empty' ? [] : [{ public_id: id, topic: 'FRIENDS', created_at: '2026-12-16T07:00:00Z', body: 'RAHASIA' }] } })
    if (path.endsWith('/stories/' + id)) return route.fulfill({ json: { data: { public_id: id, topic: 'FRIENDS', created_at: '2026-12-16T07:00:00Z', body: 'Isi cerita sintetis' } } })
    if (route.request().method() === 'POST') submitCount++
    return route.fulfill({ json: { data: { public_id: 'student-a', username: 'synthetic', display_name: 'Siswa Uji', roles: ['STUDENT'], school: { public_id: 'school', code: 'TEST', name: 'Sekolah Uji' } } } })
  })
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/cerita')
    await page.getByRole('heading', { name: 'Riwayat ceritaku' }).waitFor()
    await page.getByRole('link', { name: /Lihat cerita/ }).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.equal(await page.locator('.story-form .nf-label', { hasText: 'Topik cerita' }).count(), 1)
    assert.equal(await page.locator('.story-form .nf-label', { hasText: 'Isi cerita' }).count(), 1)
    assert.equal(await page.getByRole('button', { name: 'Kirim ceritaku' }).isDisabled(), true)
    assert.doesNotMatch(await page.getByRole('main').innerText(), /RAHASIA/)
  }
  assert.equal(submitCount, 0)
  await page.getByRole('link', { name: /Lihat cerita/ }).click()
  await page.waitForTimeout(500)
  assert.match(await page.getByRole('main').innerText(), /Isi cerita sintetis/, 'detail: ' + page.url() + ' ' + await page.getByRole('main').innerText())
  history = 'empty'
  await page.goto('/cerita')
  await page.getByText('Belum ada cerita').waitFor()
  assert.equal(await page.getByText('Halaman 1').count(), 0)
  history = 'error'
  await page.reload()
  await page.getByRole('button', { name: 'Coba lagi' }).waitFor()
  assert.equal(await page.getByText('Belum ada cerita').count(), 0)
  assert.deepEqual(errors, [])
})

test('Cerita dapat dikirim hanya saat readiness siap dan respons 201 terkonfirmasi', async t => {
  const origin = 'http://127.0.0.1:43821'
  const id = '00000000-0000-4000-8000-000000000026'
  const server = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '43821' } })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: origin })
  const errors = []
  let submitted = false
  let readiness = 'ready'
  let postStatus = 201
  let posts = 0
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204 }))
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/me/permissions')) return route.fulfill({ json: { data: ['dashboard.view'] } })
    if (path.endsWith('/me/navigation')) return route.fulfill({ json: { data: [] } })
    if (path.endsWith('/counseling/topics')) return route.fulfill({ json: { data: [{ public_id: id, code: 'FRIENDS', label: 'Pertemanan' }] } })
    if (path.endsWith('/stories/readiness')) return route.fulfill({ status: readiness === 'error' ? 503 : 200, json: { data: { recipient_ready: true, topics_ready: true, can_submit: true } } })
    if (path.endsWith('/me/stories')) return route.fulfill({ json: { data: submitted ? [{ public_id: id, topic: 'FRIENDS', created_at: '2026-12-16T07:00:00Z' }] : [] } })
    if (path.endsWith('/stories') && route.request().method() === 'POST') {
      posts++
      assert.deepEqual(route.request().postDataJSON(), { topic: 'FRIENDS', body: 'Cerita sintetis' })
      if (postStatus === 201) submitted = true
      return route.fulfill({ status: postStatus, json: postStatus === 201
        ? { data: { public_id: id, topic: 'FRIENDS', created_at: '2026-12-16T07:00:00Z' } }
        : { message: 'Penerima tidak tersedia' } })
    }
    return route.fulfill({ json: { data: { public_id: 'student-a', username: 'synthetic', display_name: 'Siswa Uji', roles: ['STUDENT'], school: { public_id: 'school', code: 'TEST', name: 'Sekolah Uji' } } } })
  })
  await page.goto('/cerita')
  await page.getByRole('heading', { name: 'Tulis ceritamu' }).waitFor()
  await page.getByRole('button', { name: 'Kirim ceritaku' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Kirim ceritaku' }).isDisabled(), true)
  await page.locator('.story-form .nara-select-trigger').click()
  await page.getByRole('option', { name: 'Pertemanan' }).click()
  await page.getByRole('textbox', { name: 'Isi cerita' }).fill('Cerita sintetis')
  await page.getByRole('button', { name: 'Kirim ceritaku' }).click()
  await page.getByText('Ceritamu sudah berhasil dikirim.').waitFor()
  await page.getByRole('link', { name: /Lihat cerita/ }).waitFor()
  assert.equal(posts, 1)
  assert.equal(await page.getByRole('textbox', { name: 'Isi cerita' }).inputValue(), '')
  postStatus = 503
  await page.locator('.story-form .nara-select-trigger').click()
  await page.getByRole('option', { name: 'Pertemanan' }).click()
  await page.getByRole('textbox', { name: 'Isi cerita' }).fill('Cerita sintetis')
  await page.getByRole('button', { name: 'Kirim ceritaku' }).click()
  await page.getByText(/Penerima cerita tidak lagi tersedia/).waitFor()
  assert.equal(posts, 2)
  readiness = 'error'
  await page.reload()
  await page.getByText(/Kesiapan|kendala/).first().waitFor()
  assert.equal(await page.getByRole('button', { name: 'Kirim ceritaku' }).isDisabled(), true)
  assert.deepEqual(errors, [])
})
