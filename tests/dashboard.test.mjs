import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboardNavigation } from '../app/lib/dashboardNavigation.ts'

const node = (name, route_name, children = []) => ({
  public_id: name, label: name, icon: 'Folder', route_name, children
})

test('Navigasi hanya menampilkan rute Nuxt yang tersedia dan diizinkan', () => {
  const menu = [
    node('Beranda', 'dashboard'),
    node('Grup kosong', null, [node('Belum tersedia', 'my-reports')]),
    node('Pengaturan', null, [node('Akun', 'account')]),
    node('URL asing', '//example.invalid')
  ]
  const { links } = dashboardNavigation(['account.self'], menu, name => name === 'akun')
  assert.deepEqual(links.map(link => link.label), ['Pengaturan'])
  assert.equal(links[0].children[0].route, 'akun')
  assert.deepEqual(dashboardNavigation(['account.self'], menu, () => false).links, [])
  assert.deepEqual(dashboardNavigation([], menu, () => true).links, [])
  assert.throws(() => dashboardNavigation(['account.self'], [{ label: 'Rusak' }], () => true))
})
