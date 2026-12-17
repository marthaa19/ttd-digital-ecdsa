// Lencana hasil verifikasi: perisai dengan tanda centang (valid) atau silang (tidak valid)
export default function Stamp({ valid }) {
  return (
    <div className={`seal ${valid ? 'seal-valid' : 'seal-invalid'}`} aria-hidden="true">
      <span className="seal-ring" />
      <svg viewBox="0 0 64 64" width="60" height="60" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 6 52 13v15c0 13-8.5 23-20 29C20.5 51 12 41 12 28V13z" fill="currentColor" fillOpacity="0.2" />
        {valid ? <path d="m22 32 7 7 13-15" /> : <path d="m24 24 16 16M40 24 24 40" />}
      </svg>
    </div>
  )
}
