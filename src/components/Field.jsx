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
    <button type="button" className="copy-btn" onClick={handleCopy}>
      {copied ? 'Disalin!' : 'Salin'}
    </button>
  )
}

// Satu baris pada panel inspeksi: label, nilai, dan (opsional) tombol salin
export function Field({ label, value, copy = true, block = false }) {
  return (
    <>
      <dt>{label}</dt>
      <dd className="field">
        {block ? <pre>{value}</pre> : <span className="field-value">{value}</span>}
        {copy && <CopyButton text={value} />}
      </dd>
    </>
  )
}