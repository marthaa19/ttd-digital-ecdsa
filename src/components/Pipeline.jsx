const DEFAULT_SUB = { idle: 'Menunggu', ready: 'Siap', done: 'Selesai', ok: 'Cocok', bad: 'Tidak cocok' }

// Alur proses empat tahap yang berubah warna sesuai kemajuan pengguna.
// state: idle | ready | done | ok | bad
export default function Pipeline({ stages, label }) {
  return (
    <ol className="pipeline" aria-label={label}>
      {stages.map(s => (
        <li key={s.label} className={`node node-${s.state}`}>
          <b>{s.label}</b>
          <small title={s.sub}>{s.sub ?? DEFAULT_SUB[s.state]}</small>
        </li>
      ))}
    </ol>
  )
}
