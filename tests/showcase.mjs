import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.location().url.endsWith('/api/v1/me') && m.text().includes('401')) return
    if (['warning','error'].includes(m.type())) errors.push(m.text().slice(0, 170))
  })
  page.setDefaultTimeout(8000)
  const origin = process.env.NARA_DEV_ORIGIN || 'http://127.0.0.1:3000'
  await page.goto(new URL('/dev/components', origin).href, { timeout: 60000 })
  await page.waitForLoadState('networkidle', { timeout: 45000 })
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(errors, [])
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    if ([390,1440].includes(width)) await page.screenshot({ path: 'screenshots/components-' + width + '.png', fullPage: true })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow ' + width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  const name = page.locator('[name=nama]')
  await name.fill('Demo')
  await page.getByText('4 karakter', { exact: true }).waitFor()
  const mode = page.locator('select').first()
  await mode.selectOption('Nonaktif')
  assert.ok(await name.isDisabled())
  await mode.selectOption('Baca saja')
  assert.ok(!(await name.isEditable()))
  await mode.selectOption('Default')
  const password = page.locator('[name=password]')
  assert.equal(await password.getAttribute('type'), 'password')
  await page.getByLabel('Tampilkan kata sandi').first().click()
  assert.equal(await password.getAttribute('type'), 'text')
  await page.getByLabel('Sembunyikan kata sandi').click()
  const search = page.locator('input[role=combobox]')
  await search.fill('8A')
  await search.press('Enter')
  assert.equal(await search.inputValue(), 'Kelas 8A')
  await page.locator('input[type=file]').setInputFiles({ name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.alloc(1100) })
  await page.getByText(/Ukuran file melebihi/).waitFor()
  await page.getByLabel('Hapus demo.txt').click()
  assert.equal(await page.getByText('demo.txt').count(), 0)
  await page.locator('.nf-drop').evaluate(el => {
    const data = new DataTransfer()
    data.items.add(new File(['demo'], 'demo.txt', { type: 'text/plain' }))
    el.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: data }))
  })
  await page.getByLabel('Hapus demo.txt').click()
  await page.locator('input[type=file]').evaluate(input => {
    const data = new DataTransfer()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2
    return new Promise(done => canvas.toBlob(blob => {
      data.items.add(new File([blob], 'demo.png', { type: 'image/png' }))
      input.files = data.files
      input.dispatchEvent(new Event('change'))
      done()
    }))
  })
  assert.equal(await page.getByAltText('Pratinjau file').count(), 0)
  await page.getByLabel('Pratinjau PNG lokal').check()
  await page.getByAltText('Pratinjau file').evaluate(img => img.decode())
  await page.getByLabel('Hapus demo.png').click()
  const open = page.getByRole('button', { name: 'Buka konfirmasi' })
  await open.click()
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(() => document.activeElement.closest('dialog') !== null))
  await page.keyboard.press('Escape')
  await page.getByText('Dibatalkan').waitFor()
  assert.ok(await open.evaluate(el => document.activeElement === el))
  await open.click()
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByText('Dikonfirmasi').waitFor()
  const step = page.getByRole('button', { name: '2. Pilihan' })
  await step.press('Enter')
  assert.equal(await step.getAttribute('aria-current'), 'step')
  await page.getByText('Periksa isian', { exact: true }).click()
  await page.getByText(/Masukkan username atau NIS kamu/).waitFor()
  await page.getByText('Contoh Laravel 422').click()
  assert.equal(await page.locator('#demo-nis').getAttribute('aria-invalid'), 'true')
  await page.route('**/api/v1/health', route => route.fulfill({ json: { data: { status: 'ok' } } }))
  await page.route('**/api/v1/school/profile', route => route.fulfill({
    json: { data: { name: 'Sekolah Demo', code: 'TEST', public_id: 'demo' } }
  }))
  await page.route('**/api/v1/me', route => route.fulfill({ status: 401, json: { message: 'Unauthenticated' } }))
  await page.getByText('Pratinjau beranda V2').click()
  await page.getByText('Sekolah Demo').waitFor()
  await page.getByText('Tutup pratinjau').click()
  assert.deepEqual(errors, [])
  console.log('Showcase lulus pada enam viewport')
} finally {
  await browser.close()
}
