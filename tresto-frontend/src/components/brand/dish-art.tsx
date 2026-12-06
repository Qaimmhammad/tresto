/** Warm illustrated plate standing in for the hero food photograph. */
export default function DishArt() {
  return (
    <svg viewBox="0 0 370 440" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true">
      <rect width="370" height="440" fill="#C98B54" />
      <rect width="370" height="440" fill="#8A4B24" opacity="0.18" />
      <circle cx="185" cy="230" r="150" fill="#F7EFE2" />
      <circle cx="185" cy="230" r="128" fill="#FFFCF3" />
      <ellipse cx="160" cy="205" rx="92" ry="54" fill="#E8C48A" />
      <ellipse cx="160" cy="205" rx="80" ry="44" fill="#F0D29C" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`rotate(-18 185 230) translate(0 ${i * 30})`}>
          <rect x="95" y="195" width="190" height="6" rx="3" fill="#7A7D78" />
          {[0, 1, 2, 3, 4].map((j) => (
            <rect key={j} x={110 + j * 32} y="186" width="26" height="24" rx="10" fill={j % 2 ? "#6E2C14" : "#8C3B1C"} />
          ))}
        </g>
      ))}
      <circle cx="262" cy="300" r="20" fill="#B42318" />
      <circle cx="232" cy="318" r="16" fill="#C8371F" />
      <path d="M110 300 q20 -18 40 0 q-20 18 -40 0z" fill="#4E8A43" />
      <path d="M130 322 q20 -16 38 2 q-20 14 -38 -2z" fill="#5E9A4F" />
      <ellipse cx="292" cy="250" rx="14" ry="8" fill="#F3E7B4" />
    </svg>
  );
}

