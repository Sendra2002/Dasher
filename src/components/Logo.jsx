export default function Logo({ inverse = false }) {
  return (
    <div className={`brand-logo ${inverse ? 'brand-logo--inverse' : ''}`} aria-label="Dashora">
      <svg viewBox="0 0 44 44" role="img" aria-hidden="true">
        <rect x="2" y="2" width="40" height="40" rx="14" fill="currentColor" />
        <path d="M12 29V16h8.5c5.2 0 8.5 2.6 8.5 6.5S25.7 29 20.5 29H12Zm6-4.5h2.5c1.9 0 3-.9 3-2.5s-1.1-2.5-3-2.5H18v5Z" fill="#17152B"/>
        <path d="m29.5 13.5 4.5-4.5M31.5 17l7-2" stroke="#FF784F" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
      <span>dashora</span>
    </div>
  )
}
