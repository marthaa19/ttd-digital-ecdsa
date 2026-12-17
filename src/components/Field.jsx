import { useState } from 'react'

// Tombol untuk menyalin teks ke clipboard
export function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button type="button" className="copy" onClick={handleCopy} aria-live="polite">
      {copied ? 'Disalin' : 'Salin'}
    </button>
  )
}

// Satu baris pada panel inspeksi: label, nilai, dan (opsional) tombol salin
export function Field({ label, value, copy = true, block = false }) {
  return (
    <>
      <dt>{label}</dt>
      <dd className="cell">
        {block ? <pre>{value}</pre> : <span className="cell-value">{value}</span>}
        {copy && <CopyButton text={value} />}
      </dd>
    </>
  )
}
