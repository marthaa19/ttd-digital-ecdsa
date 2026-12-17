import { useState } from 'react'
import KeyGenerator from './components/KeyGenerator.jsx'
import SignDocument from './components/SignDocument.jsx'
import VerifyDocument from './components/VerifyDocument.jsx'
import SealMark from './components/SealMark.jsx'

const TABS = [
  { id: 'kunci', label: 'Kunci', desc: 'Bangkitkan pasangan kunci' },
  { id: 'tanda-tangan', label: 'Tanda Tangan', desc: 'Tandatangani dokumen' },
  { id: 'verifikasi', label: 'Verifikasi', desc: 'Periksa keaslian dokumen' },
]

export default function App() {
  const [tab, setTab] = useState('kunci')

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          <SealMark />
          <div>
            <strong>Tanda Tangan Digital</strong>
            <span>SHA-256 dan ECDSA P-256</span>
          </div>
        </div>

        <nav className="steps" role="tablist" aria-label="Langkah penggunaan">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? 'step active' : 'step'}
              onClick={() => setTab(t.id)}
            >
              <span className="step-n">{i + 1}</span>
              <span className="step-text">
                <b>{t.label}</b>
                <small>{t.desc}</small>
              </span>
            </button>
          ))}
        </nav>

        <p className="rail-note">
          Semua perhitungan berjalan di browser kamu. Kunci privat tidak pernah dikirim ke server.
        </p>
      </aside>

      <main className="stage">
        {/* Semua modul tetap dimuat agar isinya tidak hilang saat pindah tab */}
        <div hidden={tab !== 'kunci'}>
          <KeyGenerator />
        </div>
        <div hidden={tab !== 'tanda-tangan'}>
          <SignDocument />
        </div>
        <div hidden={tab !== 'verifikasi'}>
          <VerifyDocument />
        </div>
      </main>
    </div>
  )
}
