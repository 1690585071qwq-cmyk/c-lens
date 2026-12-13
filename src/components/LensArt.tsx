// A glass lens connects the same expression to two different predictions.
export default function LensArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 288 180" fill="none" className="lens-art">
      <defs>
        <linearGradient id="rim" x1="0" y1="0" x2=".65" y2="1">
          <stop stopColor="#c6cbff" />
          <stop offset=".22" stopColor="#7977f7" />
          <stop offset=".57" stopColor="#5144d8" />
          <stop offset=".85" stopColor="#3525a7" />
          <stop offset="1" stopColor="#675bf5" />
        </linearGradient>
        <linearGradient id="face" x1=".18" y1=".02" x2=".92" y2="1">
          <stop stopColor="#fff" /><stop offset=".4" stopColor="#c9caff" />
          <stop offset=".75" stopColor="#9187ff" /><stop offset="1" stopColor="#7466e8" />
        </linearGradient>
        <linearGradient id="crystal" x1=".1" y1="0" x2=".8" y2="1">
          <stop stopColor="#abb5ff" /><stop offset=".28" stopColor="#eef4ff" />
          <stop offset=".65" stopColor="#e4e6ff" /><stop offset="1" stopColor="#a6a4ff" />
        </linearGradient>
        <linearGradient id="handle">
          <stop stopColor="#5143d0" /><stop offset=".16" stopColor="#9187ff" />
          <stop offset=".36" stopColor="#7065f8" /><stop offset=".8" stopColor="#3425af" />
          <stop offset="1" stopColor="#2b2388" />
        </linearGradient>
        <radialGradient id="shadow">
          <stop stopColor="#5749dd" stopOpacity=".24" /><stop offset="1" stopColor="#5749dd" stopOpacity="0" />
        </radialGradient>
        <pattern id="dots" patternUnits="userSpaceOnUse" width="14" height="14">
          <circle cx="7" cy="7" r="1.05" fill="#8477ed" opacity=".32" />
        </pattern>
        <radialGradient id="fade"><stop offset=".5" stopColor="white"/><stop offset="1" stopColor="black"/></radialGradient>
        <mask id="area"><ellipse cx="139" cy="90" rx="147" ry="103" fill="url(#fade)" /></mask>
      </defs>
      <path d="M0 0h288v180H0z" fill="url(#dots)" mask="url(#area)" />
      <ellipse cx="133" cy="158" rx="80" ry="12" fill="url(#shadow)" />
      <g strokeWidth="1.7" strokeLinecap="round">
        <path d="M13 87h65" stroke="#a6a3fc" strokeDasharray="3 5" />
        <path d="M142 82C221 82 180 51 254 51h26" stroke="#897bfa" strokeDasharray="4 5" />
        <path d="M142 92C222 92 181 129 254 129h26" stroke="#3dc3b2" strokeDasharray="4 5" />
        <circle cx="249" cy="51" r="4" fill="white" stroke="#8574ff" />
        <circle cx="249" cy="129" r="4" fill="white" stroke="#20b7a6" />
        <circle cx="34" cy="87" r="3" fill="white" stroke="#a6a3fc" />
      </g>
      <g transform="translate(117,76) rotate(-42)">
        <rect x="-8" y="42" width="16" height="24" rx="5" fill="url(#handle)" />
        <rect x="-11" y="58" width="22" height="53" rx="10" fill="url(#handle)" />
        <path d="M-10 64q10 5 20 0" stroke="#cac9ff" strokeWidth="3" />
        <path d="M-10 68q10 5 20 0" stroke="#928bff" strokeWidth="1.5" />
        <path d="M-5 73v26" stroke="#bbbaff" strokeOpacity=".52" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <circle cx="120" cy="80" r="52" fill="url(#rim)" />
      <circle cx="116" cy="75" r="52" fill="url(#face)" stroke="#8b84fb" />
      <circle cx="116" cy="75" r="46" fill="url(#rim)" />
      <circle cx="117" cy="77" r="42.5" fill="url(#crystal)" stroke="#e6eaff" />
      <path d="M83 85a36 36 0 0 1 37-44" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".9" />
      <path d="M147 92q-7 14-24 18" stroke="#fff" strokeLinecap="round" strokeWidth="2.5" opacity=".7" />
      <g transform="rotate(-9 117 77)" stroke="#4a3fd6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5">
        <path d="m103 68-10 9 10 9m28-18 10 9-10 9m-10-24-8 30" />
      </g>
      <path d="M53 29q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11Zm143 53q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z" fill="#7367f4" />
      <path d="M179 22q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Z" fill="#2bc6b1" />
      <path stroke="#9386f5" strokeLinecap="round" strokeWidth="2" d="M61 124v10m-5-5h10" />
    </svg>
  )
}
