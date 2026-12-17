import { useState } from 'react'

// Area pilih berkas: bisa diklik atau berkas diseret ke dalamnya.
// onChange menerima objek bertipe event (e.target.files) seperti <input type="file">.
export default function FileDrop({ label, accept, onChange, fileName, empty = 'Seret berkas ke sini atau pilih dari komputer' }) {
  const [over, setOver] = useState(false)

  function handleDrop(e) {
    e.preventDefault()
    setOver(false)
    if (e.dataTransfer.files.length) onChange({ target: { files: e.dataTransfer.files } })
  }

  return (
    <label
      className={`drop${over ? ' is-over' : ''}${fileName ? ' has-file' : ''}`}
      onDragOver={e => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
    >
      <span className="drop-label">{label}</span>
      <span className="drop-body">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {fileName
            ? <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="m9 14.5 2 2 4-4" /></>
            : <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M5 20h14" /></>}
        </svg>
        <span className="drop-text">{fileName || empty}</span>
        {fileName && <span className="drop-change">Ganti</span>}
      </span>
      <input type="file" accept={accept} onChange={onChange} />
    </label>
  )
}
