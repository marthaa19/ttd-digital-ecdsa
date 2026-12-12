import { useState } from 'react'
import { generateKeyPair } from '../lib/crypto.js'
import { loadDirectory, publishKey } from '../lib/directory.js'
import { b64urlToHex, downloadJson } from '../lib/keys.js'
import { Field } from './Field.jsx'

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

  return (
    <section className="card">
      <h2>1. Manajemen Pasangan Kunci</h2>
      <p className="hint">
        ECDSA memakai sepasang kunci: <strong>kunci privat (d)</strong> untuk menandatangani dan{' '}
        <strong>kunci publik (Q = d × G)</strong> untuk memverifikasi. Kunci privat dibuat dan
        disimpan hanya di browser ini.
      </p>

      <label>
        Nama pemilik kunci
        <input
          value={owner}
          onChange={e => setOwner(e.target.value)}
          placeholder="contoh: Alice"
        />
      </label>

      <button onClick={handleGenerate} disabled={loading}>
        {loading ? 'Membuat kunci...' : 'Bangkitkan Pasangan Kunci (ECDSA P-256)'}
      </button>

      {message && <p className="notice">{message}</p>}

      {keys && (
        <>
          <div className="warning">
            <strong>Kunci privat hanya ada di browser ini.</strong> Unduh sekarang dan
            simpan baik-baik. Kunci privat tidak dikirim ke server dan tidak bisa
            dipulihkan kalau hilang.
          </div>

          <div className="row">
            <button onClick={() => downloadJson(keys.privateJwk, `${baseName}-private.jwk.json`)}>
              Unduh Kunci Privat
            </button>
            <button onClick={() => downloadJson(keys.publicJwk, `${baseName}-public.jwk.json`)}>
              Unduh Kunci Publik
            </button>
            <button onClick={handlePublish}>Publikasikan Kunci Publik</button>
          </div>

          <h3>Panel Inspeksi: Kunci Publik (Q)</h3>
          <dl className="inspect">
            <Field label="Algoritma / Kurva" value={`ECDSA / ${keys.publicJwk.crv}`} copy={false} />
            <Field label="Q.x (hex)" value={b64urlToHex(keys.publicJwk.x)} />
            <Field label="Q.y (hex)" value={b64urlToHex(keys.publicJwk.y)} />
            <Field label="Format JWK" value={JSON.stringify(keys.publicJwk, null, 2)} block />
          </dl>
        </>
      )}

      <h3>Direktori Kunci Publik ({directory.length})</h3>
      {directory.length === 0 ? (
        <p className="muted">Belum ada kunci yang dipublikasikan.</p>
      ) : (
        <ul className="directory">
          {directory.map(item => (
            <li key={item.id}>
              <strong>{item.owner}</strong>
              <span className="muted">
                {' '}
                - {new Date(item.publishedAt).toLocaleString('id-ID')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
