import test from 'node:test'
import assert from 'node:assert/strict'
import { parseApiError } from '../app/lib/apiErrors.ts'
import { required, nis, nisn, loginSchema, passwordChange, fileError, date, time, email } from '../app/lib/validation.ts'

test('Nomor siswa tetap teks, tanggal dan waktu harus valid', () => {
  assert.equal(nis.parse('0001'), '0001')
  assert.equal(nisn.parse('0012345678'), '0012345678')
  for (const [schema, input] of [[required('Nama'), ' '], [nis, 1], [nisn, '01'], [date, '2025-02-29'], [time, '24:00'], [email, 'abc']]) {
    assert.ok(!schema.safeParse(input).success)
  }
  assert.equal(time.parse('00:30'), '00:30')
})

test('Login dan perubahan kata sandi mengikuti kontrak', () => {
  assert.deepEqual(loginSchema.parse({ username: '  Demo ', password: ' a ' }), { username: 'demo', password: ' a ' })
  const valid = { current_password: 'a', password: 'x'.repeat(15), password_confirmation: 'x'.repeat(15) }
  assert.ok(passwordChange.safeParse(valid).success)
  for (const patch of [{ current_password: valid.password }, { password_confirmation: 'b'.repeat(15) },
    ...[14, 129].map(n => ({ password: 'x'.repeat(n), password_confirmation: 'x'.repeat(n) }))]) {
    assert.ok(!passwordChange.safeParse({ ...valid, ...patch }).success)
  }
})

test('422 bertingkat dan kesalahan umum tidak meneruskan detail teknis', () => {
  const { fields } = parseApiError({ response: { status: 422, _data: { errors: {
    username: ['Username wajib diisi.'], siswa: [{ nis: ['NIS wajib diisi.'] }], 'files[1]': ['SQLSTATE: 01']
  } } } })
  assert.equal(fields.username, 'Username wajib diisi.')
  assert.equal(fields['siswa.0.nis'], 'NIS wajib diisi.')
  assert.doesNotMatch(fields['files.1'], /SQLSTATE/)
  for (const status of [0, 400, 401, 403, 404, 419, 422, 429, 500]) {
    const { message } = parseApiError({ status, message: 'stack trace' })
    assert.ok(message && !message.includes('stack trace'))
  }
  assert.match(parseApiError({ cause: { name: 'TimeoutError' } }).message, /Waktu/)
})

test('Ukuran dan jenis file', () => {
  const file = new File(['demo'], 'uji.txt', { type: 'text/plain' })
  assert.equal(fileError(file, 4, ['text/*']), '')
  assert.match(fileError(file, 3), /Ukuran/)
  assert.match(fileError(file, 10, ['image/png']), /Jenis/)
})

test('Kontrak login dan ganti kata sandi menolak rahasia malformed tanpa trim', () => {
  assert.ok(!loginSchema.safeParse({ username: 'demo', password: '' }).success)
  assert.ok(!loginSchema.safeParse({ username: 'demo', password: 'x'.repeat(129) }).success)
  assert.ok(!loginSchema.safeParse({ username: 'demo', password: 'bad\u0000secret' }).success)
  assert.deepEqual(loginSchema.parse({ username: '  00012 ', password: ' pass ' }),
    { username: '00012', password: ' pass ' })
})

test('Status 403 dan limit retry memiliki pesan ramah', () => {
  assert.match(parseApiError({ status: 403, message: 'private trace' }).message, /akses/)
  assert.match(parseApiError({ status: 429 }).message, /Terlalu banyak/)
})
