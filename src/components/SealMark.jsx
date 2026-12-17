// Logo: perisai bergradasi dengan goresan tanda tangan di dalamnya
export default function SealMark({ size = 46 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="seal-mark">
      <defs>
        <linearGradient id="logo-g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a5f3fc" />
          <stop offset="1" stopColor="#60a5fa" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="15" fill="#fff" fillOpacity="0.1" stroke="url(#logo-g)" strokeWidth="1.5" />
      <path
        d="M24 9.5 36 14.5v9.5c0 7.5-5 12.5-12 15.5-7-3-12-8-12-15.5v-9.5z"
        fill="url(#logo-g)" fillOpacity="0.22" stroke="url(#logo-g)" strokeWidth="2" strokeLinejoin="round"
      />
      <path
        d="M17 25c1.8-4.5 3.5-7 4.7-7s.3 5.5 1.8 5.5 2-3 3.3-3 .6 3 2 3 1.5-1 2.7-2.5"
        fill="none" stroke="url(#logo-g)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  )
}
