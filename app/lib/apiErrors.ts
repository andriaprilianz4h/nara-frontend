const messages: Record<number, string> = {
  400: 'Periksa kembali data yang kamu masukkan.',
  401: 'Kamu perlu masuk kembali atau memeriksa data akun.',
  403: 'Kamu belum memiliki akses untuk tindakan ini.',
  404: 'Data yang dicari tidak ditemukan.',
  409: 'Data berubah. Muat ulang sebelum melanjutkan.',
  419: 'Sesi formulir berakhir. Muat ulang halaman lalu coba lagi.',
  422: 'Periksa kembali isian yang ditandai.',
  429: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  500: 'Layanan sedang mengalami kendala. Coba lagi nanti.'
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

export function parseApiError(error: unknown) {
  const source = record(error)
  const response = record(source.response)
  const status = Number(source.status ?? source.statusCode ?? response.status)
  const data = record(source.data ?? response._data ?? response.data ?? source)
  const fields: Record<string, string> = Object.create(null)
  function visit(path: string, value: unknown) {
    if (typeof value === 'string' && path) {
      fields[path] ??= value.length <= 180 && !/[<>\r\n\\]|SQLSTATE|Exception|stack trace|https?:|\bat .+\(.*:\d+/i.test(value)
        ? value : 'Periksa kembali isian ini.'
      return
    }
    if (Array.isArray(value) && typeof value[0] === 'string') return visit(path, value[0])
    for (const [key, item] of Object.entries(record(value))) {
      const name = key.replace(/\[(\d+)\]/g, '.$1')
      if (name.split('.').some(part => !/^[\w-]+$/.test(part) || ['constructor', '__proto__', 'prototype'].includes(part))) continue
      visit(path ? path + '.' + name : name, item)
    }
  }
  if (status === 422) visit('', data.errors)
  const timedOut = [source, record(source.cause)].some(e => e.name === 'TimeoutError' || e.code === 'ETIMEDOUT')
  const message = timedOut ? 'Waktu tunggu habis. Coba lagi.'
    : messages[status] ?? (status ? messages[500]! : 'Koneksi terputus. Periksa jaringanmu.')
  return { fields, message }
}