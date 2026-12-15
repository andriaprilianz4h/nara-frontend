import test from 'node:test'
import assert from 'node:assert/strict'
import { parseNavigation, navigationRoute } from '../app/lib/dashboardNavigation.ts'

const node = (name, route_name, sort_order, children = []) => ({
  public_id: name, code: name, label: name, icon: null, route_name, sort_order, children
})

test('Navigasi mengurutkan setiap tingkat dan mempertahankan tujuan yang belum tersedia', () => {
  const items = parseNavigation([
    node('Akun', 'account', 70),
    node('Ruangku', null, 40, [node('Cerita', 'my-stories', 2), node('Laporan', 'my-reports', 1)]),
    node('Dashboard', 'dashboard', 10)
  ])
  assert.deepEqual(items.map(item => item.label), ['Dashboard', 'Ruangku', 'Akun'])
  assert.deepEqual(items[1].children.map(item => item.label), ['Laporan', 'Cerita'])
  assert.equal(items[1].icon, null)
  assert.throws(() => parseNavigation([{ label: 'Rusak' }]))
})

test('Tujuan API dipetakan ke named route yang terdaftar', () => {
  const exists = name => ['dashboard', 'akun', 'cerita', 'laporan-saya', 'konsultasi-saya', 'halaman-baru'].includes(name)
  assert.equal(navigationRoute('dashboard', exists), 'dashboard')
  assert.equal(navigationRoute('account', exists), 'akun')
  assert.equal(navigationRoute('my-stories', exists), 'cerita')
  assert.equal(navigationRoute('my-reports', exists), 'laporan-saya')
  assert.equal(navigationRoute('my-consultations', exists), 'konsultasi-saya')
  assert.equal(navigationRoute('halaman-baru', exists), 'halaman-baru')
  for (const value of [null, 'assigned-consultations', '//example.invalid', '/dashboard']) {
    assert.equal(navigationRoute(value, exists), undefined)
  }
})
