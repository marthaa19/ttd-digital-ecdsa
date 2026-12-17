import { useState } from 'react'
import { verifyDocument } from '../lib/crypto.js'
import { loadDirectory } from '../lib/directory.js'
import { b64urlToHex, publicFromPrivate } from '../lib/keys.js'
import { Field, CopyButton } from './Field.jsx'
import FileDrop from './FileDrop.jsx'
import Pipeline from './Pipeline.jsx'
import Stamp from './Stamp.jsx'

// Tampilkan string hex; karakter yang berbeda dari pasangannya diberi warna
function HashDiff({ text, other }) {
  return (
    <span className="hash">
      {[...text].map((ch, i) => (
        <span key={i} className={(ch !== other[i] ? 'diff' : '') + (i % 8 === 7 ? ' gap' : '')}>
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

  const stages = [
    { label: 'Dokumen diterima', sub: docFile ? docFile.name : undefined, state: docFile ? 'done' : 'idle' },
    {
      label: 'Hash ulang e′',
      sub: result ? (result.hashMatches ? 'Sama dengan hash awal' : `${diff} dari 64 karakter berubah`) : undefined,
      state: result ? (result.hashMatches ? 'ok' : 'bad') : docFile && sigFile ? 'ready' : 'idle',
    },
    {
      label: 'Cek v = r',
      sub: result ? (result.valid ? 'Terpenuhi' : 'Tidak terpenuhi') : sigFile ? 'Berkas tanda tangan dimuat' : 'Butuh tanda tangan',
      state: result ? (result.valid ? 'ok' : 'bad') : 'idle',
    },
    { label: 'Putusan', sub: result ? (result.valid ? 'Valid' : 'Tidak valid') : undefined, state: result ? (result.valid ? 'ok' : 'bad') : 'idle' },
  ]

  return (
    <section className="module">
      <header className="module-head">
        <h2>Verifikasi dokumen</h2>
        <p>
          ECDSA <strong>tidak mendekripsi</strong> tanda tangan untuk memunculkan kembali hash asli.
          Verifikasi menghitung ulang hash dokumen (<strong>e′</strong>), lalu memeriksa apakah{' '}
          <strong>v = r</strong> memakai tanda tangan (r, s) dan kunci publik pengirim (Q).
        </p>
      </header>

      <Pipeline stages={stages} label="Alur verifikasi" />

      <div className="module-grid">
        <div className="panel form-col">
          <FileDrop
            label="Dokumen yang diterima"
            accept=".pdf,.docx,.txt,image/*"
            onChange={handleDocFile}
            fileName={docFile?.name}
            empty="PDF, DOCX, gambar, atau TXT"
          />

          <FileDrop
            label="Berkas tanda tangan"
            accept=".json,.sig"
            onChange={handleSigFile}
            fileName={sigName}
            empty="Berkas .sig.json dari pengirim"
          />

          <fieldset className="source">
            <legend>Kunci publik pengirim</legend>
            <div className="segmented">
              <label>
                <input
                  type="radio"
                  name="key-source"
                  checked={keySource === 'directory'}
                  onChange={() => { setKeySource('directory'); resetResult() }}
                />
                <span>Dari direktori</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="key-source"
                  checked={keySource === 'upload'}
                  onChange={() => { setKeySource('upload'); resetResult() }}
                />
                <span>Unggah berkas</span>
              </label>
            </div>

            {keySource === 'directory' ? (
              <label className="text-field">
                <span className="sr-only">Pemilik kunci</span>
                <select
                  value={selectedId}
                  onFocus={() => setDirectory(loadDirectory())}
                  onChange={e => { setSelectedId(e.target.value); resetResult() }}
                >
                  <option value="">Pilih pemilik kunci</option>
                  {directory.map(k => (
                    <option key={k.id} value={k.id}>
                      {k.owner} ({new Date(k.publishedAt).toLocaleString('id-ID')})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <FileDrop
                label="Kunci publik"
                accept=".json"
                onChange={handleKeyFile}
                fileName={uploadedKeyName}
                empty="Berkas -public.jwk.json"
              />
            )}
          </fieldset>

          <button className="btn btn-primary" onClick={handleVerify} disabled={loading}>
            {loading ? 'Memverifikasi...' : 'Verifikasi dokumen'}
          </button>

          {error && <p className="alert alert-error" role="alert">{error}</p>}
        </div>

        <div className="out-col">
          {result ? (
            <>
              <div className={result.valid ? 'verdict verdict-valid' : 'verdict verdict-invalid'} role="status">
                <Stamp valid={result.valid} />
                <div className="verdict-text">
                  <h3>{result.valid ? 'Dokumen asli dan utuh' : 'Dokumen dimodifikasi atau tanda tangan palsu'}</h3>
                  <p>{reasonText(result)}</p>
                </div>
              </div>

              <div className="panel">
                <h3>Perbandingan hash SHA-256</h3>
                <dl className="inspect">
                  <dt>Hash saat penandatanganan (dari berkas tanda tangan)</dt>
                  <dd className="cell">
                    <span className="cell-value">
                      <HashDiff text={result.signedHash} other={result.computedHash} />
                    </span>
                    <CopyButton text={result.signedHash} />
                  </dd>
                  <dt>Hash dokumen yang dihitung ulang (e′)</dt>
                  <dd className="cell">
                    <span className="cell-value">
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
              </div>

              <div className="panel">
                <h3>Inspeksi komponen verifikasi</h3>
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
              </div>
            </>
          ) : (
            <div className="panel panel-empty">
              <h3>Belum ada putusan</h3>
              <p>Pilih dokumen, berkas tanda tangan, dan kunci publik pengirim. Hasilnya muncul di sini sebagai cap valid atau tidak valid, lengkap dengan perbandingan hash.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
