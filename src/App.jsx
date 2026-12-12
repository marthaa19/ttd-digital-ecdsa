import { useState } from 'react'
import KeyGenerator from './components/KeyGenerator.jsx'
import SignDocument from './components/SignDocument.jsx'
import VerifyDocument from './components/VerifyDocument.jsx'

const TABS = [
  { id: 'kunci', label: '1. Kunci' },
  { id: 'tanda-tangan', label: '2. Tanda Tangan' },
  { id: 'verifikasi', label: '3. Verifikasi' },
]

export default function App() {
  const [tab, setTab] = useState('kunci')

  return (
    <main className="container">
      <h1>Tanda Tangan Digital Dokumen</h1>
      <p className="muted">SHA-256 + ECDSA (NIST P-256), berjalan sepenuhnya di browser</p>

      <nav className="tabs" role="tablist">
        {TABS.map(t => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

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
  )
}
