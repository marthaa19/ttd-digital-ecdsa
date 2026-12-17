import { useState } from 'react'
import { signDocument } from '../lib/crypto.js'
import { publicFromPrivate, b64urlToHex, downloadJson } from '../lib/keys.js'
import { Field } from './Field.jsx'
import FileDrop from './FileDrop.jsx'
import Pipeline from './Pipeline.jsx'

export default function SignDocument() {
  const [docFile, setDocFile] = useState(null)
  const [privateJwk, setPrivateJwk] = useState(null)
  const [keyName, setKeyName] = useState('')
  const [signer, setSigner] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleDocFile(e) {
    setDocFile(e.target.files[0] ?? null)
    setResult(null)
    setError('')
  }

  async function handleKeyFile(e) {
    const file = e.target.files[0]
    setResult(null)
    setError('')
    if (!file) return
    try {
      const jwk = JSON.parse(await file.text())
      if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.d) {
        throw new Error('Berkas ini bukan kunci privat ECDSA P-256 (tidak memiliki nilai d).')
      }
      setPrivateJwk(jwk)
      setKeyName(file.name)
    } catch (err) {
      setPrivateJwk(null)
      setKeyName('')
      setError(err instanceof SyntaxError ? 'Berkas kunci bukan JSON yang valid.' : err.message)
    }
  }

  async function handleSign() {
    setError('')
    setResult(null)
    if (!docFile) return setError('Pilih dokumen yang akan ditandatangani.')
    if (!privateJwk) return setError('Muat kunci privat terlebih dahulu.')

    setLoading(true)
    try {
      const buffer = await docFile.arrayBuffer()
      const sig = await signDocument(buffer, docFile.name, privateJwk, publicFromPrivate(privateJwk))
      setResult({ signer: signer.trim() || 'Tanpa nama', ...sig })
    } catch (err) {
      setError('Gagal menandatangani: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const stages = [
    { label: 'Dokumen', sub: docFile ? docFile.name : undefined, state: docFile ? 'done' : 'idle' },
    { label: 'Hash SHA-256', sub: result ? `${result.documentHash.slice(0, 12)}…` : undefined, state: result ? 'done' : docFile ? 'ready' : 'idle' },
    { label: 'Tanda tangan ECDSA', sub: result ? 'Memakai kunci privat d' : privateJwk ? 'Kunci privat dimuat' : 'Butuh kunci privat', state: result ? 'done' : docFile && privateJwk ? 'ready' : 'idle' },
    { label: 'Pasangan (r, s)', sub: result ? `${result.signature.r.slice(0, 12)}…` : undefined, state: result ? 'done' : 'idle' },
  ]

  return (
    <section className="module">
      <header className="module-head">
        <h2>Tandatangani dokumen</h2>
        <p>
          Dokumen di-hash dengan <strong>SHA-256</strong>, lalu ditandatangani dengan{' '}
          <strong>ECDSA</strong> memakai kunci privat sehingga menghasilkan pasangan nilai{' '}
          <strong>(r, s)</strong>. Dokumen tidak dienkripsi; hasilnya berupa berkas tanda tangan
          terpisah (detached signature).
        </p>
      </header>

      <Pipeline stages={stages} label="Alur penandatanganan" />

      <div className="module-grid">
        <div className="panel form-col">
          <FileDrop
            label="Dokumen yang akan ditandatangani"
            accept=".pdf,.docx,.txt,image/*"
            onChange={handleDocFile}
            fileName={docFile?.name}
            empty="PDF, DOCX, gambar, atau TXT"
          />

          <FileDrop
            label="Kunci privat"
            accept=".json"
            onChange={handleKeyFile}
            fileName={keyName}
            empty="Berkas .jwk.json milik kamu"
          />

          <label className="text-field">
            <span>Identitas penandatangan</span>
            <input
              value={signer}
              onChange={e => setSigner(e.target.value)}
              placeholder="contoh: Alice"
            />
          </label>

          <button className="btn btn-primary" onClick={handleSign} disabled={loading}>
            {loading ? 'Menandatangani...' : 'Tandatangani dokumen'}
          </button>

          {error && <p className="alert alert-error" role="alert">{error}</p>}
        </div>

        <div className="out-col">
          {result ? (
            <div className="panel">
              <h3>Inspeksi hasil penandatanganan</h3>
              <dl className="inspect">
                <Field label="Dokumen" value={result.fileName} copy={false} />
                <Field label="Message digest SHA-256 (hex)" value={result.documentHash} />
                <Field label="Tanda tangan r (hex)" value={result.signature.r} />
                <Field label="Tanda tangan s (hex)" value={result.signature.s} />
                <Field label="Kunci publik Q.x (hex)" value={b64urlToHex(result.publicKey.x)} />
                <Field label="Kunci publik Q.y (hex)" value={b64urlToHex(result.publicKey.y)} />
                <Field
                  label="Algoritma"
                  value={`${result.algorithm} / ${result.curve} / ${result.hash}`}
                  copy={false}
                />
                <Field label="Penandatangan" value={result.signer} copy={false} />
                <Field label="Stempel waktu" value={result.timestamp} copy={false} />
              </dl>

              <div className="actions">
                <button className="btn btn-primary" onClick={() => downloadJson(result, `${result.fileName}.sig.json`)}>
                  Unduh berkas tanda tangan (.sig.json)
                </button>
              </div>
            </div>
          ) : (
            <div className="panel panel-empty">
              <h3>Hasil belum ada</h3>
              <p>Pilih dokumen dan kunci privat, lalu tandatangani. Message digest, nilai r dan s, serta kunci publik akan tampil di sini.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
