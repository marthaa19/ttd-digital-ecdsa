import { useState } from 'react'
import { signDocument } from '../lib/crypto.js'
import { publicFromPrivate, b64urlToHex, downloadJson } from '../lib/keys.js'
import { Field } from './Field.jsx'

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

  return (
    <section className="card">
      <h2>2. Penandatanganan Dokumen (Sisi Alice)</h2>
      <p className="hint">
        Alur: dokumen → hash <strong>SHA-256</strong> → <strong>ECDSA Signing</strong> dengan kunci
        privat → pasangan nilai <strong>(r, s)</strong>. Dokumen tidak dienkripsi; hasilnya berupa
        berkas tanda tangan terpisah (detached signature).
      </p>

      <label>
        Dokumen yang akan ditandatangani (PDF, DOCX, gambar, atau TXT)
        <input type="file" accept=".pdf,.docx,.txt,image/*" onChange={handleDocFile} />
      </label>

      <label>
        Kunci privat (berkas .jwk.json)
        <input type="file" accept=".json" onChange={handleKeyFile} />
      </label>
      {keyName && <p className="notice">Kunci privat dimuat: {keyName}</p>}

      <label>
        Identitas penandatangan
        <input
          value={signer}
          onChange={e => setSigner(e.target.value)}
          placeholder="contoh: Alice"
        />
      </label>

      <button onClick={handleSign} disabled={loading}>
        {loading ? 'Menandatangani...' : 'Tandatangani Dokumen'}
      </button>

      {error && <p className="warning">{error}</p>}

      {result && (
        <>
          <h3>Panel Inspeksi: Hasil Penandatanganan</h3>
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

          <div className="row">
            <button onClick={() => downloadJson(result, `${result.fileName}.sig.json`)}>
              Unduh Berkas Tanda Tangan (.sig.json)
            </button>
          </div>
        </>
      )}
    </section>
  )
}
