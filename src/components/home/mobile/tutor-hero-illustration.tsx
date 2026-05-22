/** 首页 Banner 右侧商业插画（SVG） */
export function TutorHeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <ellipse cx="80" cy="185" rx="55" ry="8" fill="#F9A825" fillOpacity="0.25" />
      <rect x="48" y="95" width="64" height="78" rx="12" fill="#fff" stroke="#1a1a1a" strokeWidth="2" />
      <path
        d="M48 118h64v12H48z"
        fill="#FFD54F"
      />
      <circle cx="80" cy="72" r="28" fill="#FFE082" stroke="#1a1a1a" strokeWidth="2" />
      <circle cx="80" cy="72" r="22" fill="#fff" />
      <path
        d="M68 68c4-8 20-8 24 0M72 78c2 2 16 2 18 0"
        stroke="#1a1a1a"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="108" y="55" width="36" height="48" rx="6" fill="#fff" stroke="#1a1a1a" strokeWidth="1.5" />
      <path d="M114 68h24M114 78h18M114 88h20" stroke="#FFD54F" strokeWidth="3" strokeLinecap="round" />
      <circle cx="126" cy="48" r="10" fill="#FFD54F" stroke="#1a1a1a" strokeWidth="1.5" />
      <path d="M40 130l-12 28h24l-12-28z" fill="#4FC3F7" stroke="#1a1a1a" strokeWidth="1.5" />
      <path d="M120 130l12 28H108l12-28z" fill="#4FC3F7" stroke="#1a1a1a" strokeWidth="1.5" />
    </svg>
  );
}
