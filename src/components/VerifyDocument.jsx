import { useState } from 'react'
import { verifyDocument } from '../lib/crypto.js'
import { loadDirectory } from '../lib/directory.js'
import { b64urlToHex, publicFromPrivate } from '../lib/keys.js'
import { Field, CopyButton } from './Field.jsx'

// Tampilkan string hex; karakter yang berbeda dari pasangannya diberi warna
function HashDiff({ text, other }) {
  return (
    <span>
      {[...text].map((ch, i) => (
        <span key={i} className={ch !== other[i] ? 'diff' : ''}>
          {ch}
        </span>
      ))}
    </span>
  )
}

function countDiff(a, b) {
  let n = 0
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) n++
  }
  return n
}

function reasonText(res) {
  if (res.valid) {
    return 'Tanda tangan ECDSA terverifikasi dengan kunci publik pengirim (v = r). Isi dokumen tidak berubah sejak ditandatangani.'
  }
  if (!res.hashMatches) {
    return 'Hash dokumen berbeda dengan hash saat penandatanganan: isi dokumen telah berubah, atau berkas tanda tangan berasal dari dokumen lain.'
  }
  return 'Hash dokumen cocok, tetapi tanda tangan tidak terverifikasi dengan kunci publik ini: kunci publik salah atau tanda tangan dipalsukan.'
}

export default function VerifyDocument() {
  const [docFile, setDocFile] = useState(null)
  const [sigFile, setSigFile] = useState(null)
  const [sigName, setSigName] = useState('')
  const [keySource, setKeySource] = useState('directory')
  const [directory, setDirectory] = useState(loadDirectory())
  const [selectedId, setSelectedId] = useState('')
  const [uploadedKey, setUploadedKey] = useState(null)
  const [uploadedKeyName, setUploadedKeyName] = useState('')
  const [result, setResult] = useState(null)
  const [usedKey, setUsedKey] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function resetResult() {
    setResult(null)
    setError('')
  }

  function handleDocFile(e) {
    setDocFile(e.target.files[0] ?? null)
    resetResult()
  }

  async function handleSigFile(e) {
    const file = e.target.files[0]
    resetResult()
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!data.signature?.r || !data.signature?.s || !data.documentHash) {
        throw new Error('Berkas ini bukan berkas tanda tangan yang valid (r, s, atau documentHash tidak ada).')
      }
      setSigFile(data)
      setSigName(file.name)
    } catch (err) {
      setSigFile(null)
      setSigName('')
      setError(err instanceof SyntaxError ? 'Berkas tanda tangan bukan JSON yang valid.' : err.message)
    }
  }

  async function handleKeyFile(e) {
    const file = e.target.files[0]
    resetResult()
    if (!file) return
    try {
      const jwk = JSON.parse(await file.text())
      if (jwk.d) {
        throw new Error('Ini adalah kunci PRIVAT. Gunakan berkas kunci publik (-public.jwk.json).')
      }
      if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y) {
        throw new Error('Berkas ini bukan kunci publik ECDSA P-256.')
      }
      setUploadedKey(publicFromPrivate(jwk))
      setUploadedKeyName(file.name)
    } catch (err) {
      setUploadedKey(null)
      setUploadedKeyName('')
      setError(err instanceof SyntaxError ? 'Berkas kunci bukan JSON yang valid.' : err.message)
    }
  }

  async function handleVerify() {
    resetResult()
    if (!docFile) return setError('Pilih dokumen yang diterima.')
    if (!sigFile) return setError('Pilih berkas tanda tangan.')

    let publicJwk
    if (keySource === 'directory') {
      const entry = directory.find(k => k.id === selectedId)
      if (!entry) return setError('Pilih kunci publik pengirim dari direktori.')
      publicJwk = publicFromPrivate(entry.publicJwk)
    } else {
      if (!uploadedKey) return setError('Unggah berkas kunci publik pengirim.')
      publicJwk = uploadedKey
    }

    setLoading(true)
    try {
      const buffer = await docFile.arrayBuffer()
      setResult(await verifyDocument(buffer, sigFile, publicJwk))
      setUsedKey(publicJwk)
    } catch (err) {
      setError('Gagal memverifikasi: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const diff = result ? countDiff(result.signedHash, result.computedHash) : 0

  return (
    <section className="card">
      <h2>3. Verifikasi Dokumen (Sisi Bob)</h2>
      <p className="hint">
        ECDSA <strong>tidak mendekripsi</strong> tanda tangan untuk memunculkan kembali hash asli.
        Verifikasi menghitung ulang hash dokumen (<strong>e′</strong>), lalu memeriksa apakah{' '}
        <strong>v = r</strong> memakai tanda tangan (r, s) dan kunci publik pengirim (Q).
      </p>

      <label>
        Dokumen yang diterima
        <input type="file" accept=".pdf,.docx,.txt,image/*" onChange={handleDocFile} />
      </label>

      <label>
        Berkas tanda tangan (.sig.json)
        <input type="file" accept=".json,.sig" onChange={handleSigFile} />
      </label>
      {sigName && <p className="notice">Berkas tanda tangan dimuat: {sigName}</p>}

      <strong>Kunci publik pengirim</strong>
      <div className="radio-row">
        <label>
          <input
            type="radio"
            checked={keySource === 'directory'}
            onChange={() => { setKeySource('directory'); resetResult() }}
          />
          Pilih dari direktori
        </label>
        <label>
          <input
            type="radio"
            checked={keySource === 'upload'}
            onChange={() => { setKeySource('upload'); resetResult() }}
          />
          Unggah berkas
        </label>
      </div>

      {keySource === 'directory' ? (
        <label>
          <select
            value={selectedId}
            onFocus={() => setDirectory(loadDirectory())}
            onChange={e => { setSelectedId(e.target.value); resetResult() }}
          >
            <option value="">-- pilih pemilik kunci --</option>
            {directory.map(k => (
              <option key={k.id} value={k.id}>
                {k.owner} ({new Date(k.publishedAt).toLocaleString('id-ID')})
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <label>
            Kunci publik (berkas .jwk.json)
            <input type="file" accept=".json" onChange={handleKeyFile} />
          </label>
          {uploadedKeyName && <p className="notice">Kunci publik dimuat: {uploadedKeyName}</p>}
        </>
      )}

      <button onClick={handleVerify} disabled={loading}>
        {loading ? 'Memverifikasi...' : 'Verifikasi Dokumen'}
      </button>

      {error && <p className="warning">{error}</p>}

      {result && (
        <>
          <div className={result.valid ? 'status status-valid' : 'status status-invalid'}>
            {result.valid
              ? 'VALID: Dokumen Asli & Utuh'
              : 'TIDAK VALID: Dokumen Telah Dimodifikasi / Tanda Tangan Palsu'}
            <small>{reasonText(result)}</small>
          </div>

          <h3>Perbandingan Hash SHA-256</h3>
          <dl className="inspect">
            <dt>Hash saat penandatanganan (dari berkas tanda tangan)</dt>
            <dd className="field">
              <span className="field-value">
                <HashDiff text={result.signedHash} other={result.computedHash} />
              </span>
              <CopyButton text={result.signedHash} />
            </dd>
            <dt>Hash dokumen yang dihitung ulang (e′)</dt>
            <dd className="field">
              <span className="field-value">
                <HashDiff text={result.computedHash} other={result.signedHash} />
              </span>
              <CopyButton text={result.computedHash} />
            </dd>
            <Field
              label="Hasil perbandingan"
              value={
                result.hashMatches
                  ? 'Hash IDENTIK'
                  : `Hash BERBEDA: ${diff} dari 64 karakter hex berubah (${Math.round((diff / 64) * 100)}%)`
              }
              copy={false}
            />
          </dl>

          <h3>Panel Inspeksi: Komponen Verifikasi</h3>
          <dl className="inspect">
            <Field label="Tanda tangan r (hex)" value={sigFile.signature.r} />
            <Field label="Tanda tangan s (hex)" value={sigFile.signature.s} />
            <Field label="Kunci publik yang dipakai, Q.x (hex)" value={b64urlToHex(usedKey.x)} />
            <Field label="Kunci publik yang dipakai, Q.y (hex)" value={b64urlToHex(usedKey.y)} />
            <Field
              label="Algoritma"
              value={`${sigFile.algorithm} / ${sigFile.curve} / ${sigFile.hash}`}
              copy={false}
            />
            <Field label="Penandatangan" value={sigFile.signer ?? '-'} copy={false} />
            <Field label="Stempel waktu" value={sigFile.timestamp} copy={false} />
          </dl>
        </>
      )}
    </section>
  )
}
