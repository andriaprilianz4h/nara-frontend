import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const category = { public_id: '00000000-0000-4000-8000-000000000011', code: 'PREVENTION', label: 'Pencegahan' }
const id = '00000000-0000-4000-8000-000000000012'
const faqId = '00000000-0000-4000-8000-000000000013'
const content = { public_id: id, title: 'Menjaga teman', summary: 'Materi sintetis tentang saling menjaga.', published_at: '2026-12-16T08:00:00+07:00', category: { code: category.code, label: category.label } }

async function setup(t) {
  const port = 43831
  const origin = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['.output/server/index.mjs'], { env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: String(port) } })
  t.after(() => server.kill())
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break
    await delay(250)
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: origin, reducedMotion: 'reduce' })
  return page
}

test('Ruang Belajar publik memakai API, filter, detail aman, FAQ, dan modal', async t => {
  const page = await setup(t)
  const errors = []
  const calls = []
  page.on('pageerror', cause => errors.push(cause.message))
  await page.context().addCookies([{ name: 'nara_session', value: 'synthetic', url: 'http://127.0.0.1:43831' }])
  await page.route('**/api/v1/**', route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname.endsWith('/education/categories')) {
      calls.push(['categories', request.headers().cookie])
      return route.fulfill({ json: { data: [category] } })
    }
    if (url.pathname.endsWith('/education')) {
      calls.push(['contents', request.headers().cookie, url.searchParams.get('category'), url.searchParams.get('search')])
      const filtered = url.searchParams.get('search') === 'tidak ada' ? [] : [content]
      return route.fulfill({ json: { data: filtered, meta: { page: Number(url.searchParams.get('page')), has_more: false } } })
    }
    if (url.pathname.endsWith('/education/' + id)) {
      calls.push(['detail', request.headers().cookie])
      return route.fulfill({ json: { data: { ...content, summary: undefined, body: 'Baris pertama\n<script>alert(1)</script>\n<img src=x onerror=alert(1)>' } } })
    }
    if (url.pathname.endsWith('/faq')) {
      calls.push(['faq', request.headers().cookie])
      return route.fulfill({ json: { data: [{ public_id: faqId, question: 'Bagaimana membantu teman?', answer: 'Dengarkan dan cari orang dewasa tepercaya. <script>alert(1)</script>' }] } })
    }
    if (url.pathname.endsWith('/school/profile')) return route.fulfill({ json: { data: { public_id: 'school', name: 'Sekolah Uji', code: 'UJI' } } })
    if (url.pathname.endsWith('/health')) return route.fulfill({ json: { data: { status: 'ok' } } })
    calls.push(['other', url.pathname])
    return route.fulfill({ status: 401, json: {} })
  })

  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/belajar')
    await page.getByRole('heading', { name: 'Kenali, pahami, dan saling menjaga.' }).waitFor()
    await page.getByRole('heading', { name: 'Menjaga teman' }).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    if (width === 390 || width === 1440) await page.screenshot({ path: `screenshots/education-${width}.png`, fullPage: true })
  }
  assert.equal(calls.filter(call => call[0] === 'other' && call[1].endsWith('/me')).length, 0)
  assert.equal(calls.filter(call => ['categories', 'contents', 'detail', 'faq'].includes(call[0])).every(call => call[1] === undefined), true)
  await page.getByRole('button', { name: 'Pencegahan' }).click()
  await page.getByRole('button', { name: 'Pencegahan' }).getAttribute('aria-pressed').then(value => assert.equal(value, 'true'))
  await page.getByLabel('Cari judul materi').fill('tidak ada')
  await page.getByText('Belum ada materi yang tersedia').waitFor()
  await page.getByLabel('Cari judul materi').fill('Menjaga')
  await page.getByRole('heading', { name: 'Menjaga teman' }).waitFor()
  await page.getByRole('link', { name: 'Pelajari' }).click()
  await page.waitForURL('**/belajar/' + id)
  await page.getByText('Baris pertama', { exact: false }).waitFor()
  assert.equal(await page.locator('.detail-body script').count(), 0)
  assert.equal(await page.locator('.detail-body img').count(), 0)
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }
  await page.goto('/belajar/faq')
  await page.getByRole('button', { name: 'Bagaimana membantu teman?' }).click()
  await page.getByText('Dengarkan dan cari orang dewasa tepercaya.', { exact: false }).waitFor()
  assert.equal(await page.locator('.faq-answer script').count(), 0)
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }
  await page.goto('/')
  await page.locator('.tile').filter({ hasText: 'Ruang Belajar' }).click()
  await page.getByText('Apa yang ingin kamu pelajari?').waitFor()
  assert.equal(await page.getByText('Media edukasi belum tersedia').isVisible(), true)
  assert.equal(await page.getByRole('button', { name: 'Video dan infografis' }).count(), 0)
  await page.getByRole('button', { name: 'Tanya jawab' }).click()
  await page.waitForURL('**/belajar/faq')
  assert.deepEqual(errors, [])
})

test('Respons edukasi tidak valid menampilkan error dan retry tanpa konten palsu', async t => {
  const page = await setup(t)
  let valid = false
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/education/categories')) return route.fulfill({ json: { data: [] } })
    if (path.endsWith('/education')) return route.fulfill({ json: valid ? { data: [], meta: { page: 1, has_more: false } } : { data: { title: 'Salah' } } })
    if (path.endsWith('/health')) return route.fulfill({ json: { data: { status: 'ok' } } })
    return route.fulfill({ status: 404, json: {} })
  })
  await page.goto('/belajar')
  await page.getByText('Materi belum dapat dibaca. Coba lagi.').waitFor()
  valid = true
  await page.getByRole('button', { name: 'Coba lagi' }).click()
  await page.getByText('Belum ada materi yang tersedia').waitFor()
  await page.goto('/belajar/not-a-uuid')
  await page.getByRole('heading', { name: 'Materi tidak ditemukan' }).waitFor()
})
