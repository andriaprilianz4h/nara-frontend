import { z } from 'zod'

export const required = (label: string) => z.string({ error: label + ' wajib diisi.' }).trim().min(1, label + ' wajib diisi.')
const length = (value: string) => Array.from(value).length
export const username = z.string({ error: 'Masukkan username atau NIS kamu.' })
  .trim().min(1, 'Masukkan username atau NIS kamu.')
  .transform(value => value.toLowerCase())
  .refine(v => length(v) <= 128, 'Username maksimal 128 karakter.')
export const nis = z.string({ error: 'Masukkan NIS kamu.' }).regex(/^\d+$/, 'Masukkan NIS kamu.')
export const nisn = z.string({ error: 'Masukkan NISN kamu.' }).regex(/^\d{10}$/, 'NISN terdiri dari 10 angka.')
export const email = z.email({ error: 'Masukkan alamat email yang valid.' })
export const date = z.iso.date({ error: 'Masukkan tanggal yang valid.' })
export const time = z.iso.time({ precision: -1, error: 'Masukkan jam dan menit yang valid.' })

export const loginPassword = z.string({ error: 'Masukkan kata sandi.' })
  .min(1, 'Masukkan kata sandi.')
  .refine(v => length(v) <= 128 && !v.includes('\u0000'), 'Kata sandi maksimal 128 karakter.')
export const newPassword = loginPassword.refine(v => length(v) >= 15, 'Gunakan minimal 15 karakter.')
export const loginSchema = z.object({ username, password: loginPassword })
export const passwordPair = z.object({ password: newPassword, password_confirmation: newPassword })
  .refine(v => v.password === v.password_confirmation, {
    path: ['password_confirmation'], message: 'Konfirmasi kata sandi belum sesuai.'
  })
export const passwordChange = passwordPair.safeExtend({ current_password: loginPassword })
  .refine(v => v.current_password !== v.password, {
    path: ['password'], message: 'Pilih kata sandi yang berbeda dari sebelumnya.'
  })

export const passwordChangeSchema = passwordChange

export function fileError(file: File, maxBytes?: number, types: string[] = []) {
  if (maxBytes !== undefined && file.size > maxBytes) return 'Ukuran file melebihi batas yang diizinkan.'
  if (types.length && !types.some(type => {
    const rule = type.toLowerCase()
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule)
    return rule.endsWith('/*') ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule
  })) return 'Jenis file belum didukung.'
  return ''
}
