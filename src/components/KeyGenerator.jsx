import { useState } from 'react'
import { generateKeyPair } from '../lib/crypto.js'
import { loadDirectory, publishKey } from '../lib/directory.js'
import { b64urlToHex, downloadJson } from '../lib/keys.js'
import { Field } from './Field.jsx'
import Pipeline from './Pipeline.jsx'

export default function KeyGenerator() {
  const [owner, setOwner] = useState('')
  const [keys, setKeys] = useState(null)
  const [directory, setDirectory] = useState(loadDirectory())
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const baseName = (owner.trim() || 'kunci').replace(/\s+/g, '-').toLowerCase()

  async function handleGenerate() {
    setLoading(true)
    setMessage('')
    try {
      setKeys(await generateKeyPair())
    } catch (e) {
      setMessage('Gagal membuat kunci: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  function handlePublish() {
    if (!owner.trim()) {
      setMessage('Isi nama pemilik terlebih dahulu.')
      return
    }
    setDirectory(publishKey(owner.trim(), keys.publicJwk))
    setMessage('Kunci publik berhasil dipublikasikan ke direktori.')
  }

  const stages = [
    { label: 'Kunci privat d', sub: keys ? 'Acak 256 bit' : undefined, state: keys ? 'done' : loading ? 'ready' : 'idle' },
    { label: 'Kali titik G', sub: keys ? 'Q = d × G' : undefined, state: keys ? 'done' : 'idle' },
    { label: 'Kunci publik Q', sub: keys ? `${b64urlToHex(keys.publicJwk.x).slice(0, 12)}…` : undefined, state: keys ? 'done' : 'idle' },
    { label: 'Direktori', sub: directory.length ? `${directory.length} kunci` : undefined, state: directory.length ? 'done' : keys ? 'ready' : 'idle' },
  ]

  return (
    <section className="module">
      <header className="module-head">
        <h2>Pasangan kunci</h2>
        <p>
          ECDSA memakai sepasang kunci: <strong>kunci privat (d)</strong> untuk menandatangani dan{' '}
          <strong>kunci publik (Q = d × G)</strong> untuk memverifikasi. Kunci privat dibuat dan
          disimpan hanya di browser ini.
        </p>
      </header>

      <Pipeline stages={stages} label="Alur pembuatan kunci" />

      <div className="module-grid">
        <div className="panel form-col">
          <label className="text-field">
            <span>Nama pemilik kunci</span>
            <input
              value={owner}
              onChange={e => setOwner(e.target.value)}
              placeholder="contoh: Alice"
            />
          </label>

          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Membuat kunci...' : 'Bangkitkan pasangan kunci'}
          </button>
          <p className="fine">Kurva NIST P-256 (secp256r1), format JWK.</p>

          {message && <p className="alert alert-info" role="status">{message}</p>}

          {keys && (
            <>
              <div className="alert alert-warn">
                <strong>Kunci privat hanya ada di browser ini.</strong> Unduh sekarang dan simpan
                baik-baik. Kunci privat tidak dikirim ke server dan tidak bisa dipulihkan kalau hilang.
              </div>

              <div className="actions">
                <button className="btn btn-quiet" onClick={() => downloadJson(keys.privateJwk, `${baseName}-private.jwk.json`)}>
                  Unduh kunci privat
                </button>
                <button className="btn btn-quiet" onClick={() => downloadJson(keys.publicJwk, `${baseName}-public.jwk.json`)}>
                  Unduh kunci publik
                </button>
                <button className="btn btn-primary" onClick={handlePublish}>Publikasikan kunci publik</button>
              </div>
            </>
          )}
        </div>

        <div className="out-col">
          {keys ? (
            <div className="panel">
              <h3>Inspeksi kunci publik (Q)</h3>
              <dl className="inspect">
                <Field label="Algoritma / kurva" value={`ECDSA / ${keys.publicJwk.crv}`} copy={false} />
                <Field label="Q.x (hex)" value={b64urlToHex(keys.publicJwk.x)} />
                <Field label="Q.y (hex)" value={b64urlToHex(keys.publicJwk.y)} />
                <Field label="Format JWK" value={JSON.stringify(keys.publicJwk, null, 2)} block />
              </dl>
            </div>
          ) : (
            <div className="panel panel-empty">
              <h3>Belum ada kunci</h3>
              <p>Isi nama pemilik, lalu bangkitkan pasangan kunci. Komponen kunci publik (Q.x dan Q.y) akan tampil di sini.</p>
            </div>
          )}

          <div className="panel">
            <h3>Direktori kunci publik <span className="count">{directory.length}</span></h3>
            {directory.length === 0 ? (
              <p className="muted">Belum ada kunci yang dipublikasikan. Kunci yang dipublikasikan bisa dipilih saat verifikasi.</p>
            ) : (
              <ul className="directory">
                {directory.map(item => (
                  <li key={item.id}>
                    <span className="avatar" aria-hidden="true">{item.owner.slice(0, 1).toUpperCase()}</span>
                    <span className="dir-main">
                      <strong>{item.owner}</strong>
                      <small>{new Date(item.publishedAt).toLocaleString('id-ID')}</small>
                    </span>
                    <code className="dir-key" title="Awal Q.x">{b64urlToHex(item.publicJwk.x).slice(0, 10)}…</code>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
