// keys.js - fungsi bantu untuk kunci dan berkas

// Kunci publik (Q) diturunkan dari kunci privat JWK: cukup ambil kty, crv, x, y
export function publicFromPrivate(jwk) {
  return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true, key_ops: ['verify'] }
}

// Ubah base64url (format x, y pada JWK) menjadi hex
export function b64urlToHex(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  return [...bin].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
}

// Unduh objek sebagai berkas .json di komputer pengguna
export function downloadJson(obj, fileName) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}