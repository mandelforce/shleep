// Simple placeholder sheep. The meadow renderer replaces these in stage 3 through the scene adapter.
const LOOKS: Record<string, { wool: string; face: string; accent?: string; label?: string }> = {
  sheep_philosopher: { wool: '#cfd3da', face: '#3b3f4a', accent: '#c75b5b', label: 'Philosopher' },
  sheep_dreamer: { wool: '#f6efe0', face: '#e8c9a8', accent: '#7b8fd8', label: 'Dreamer' },
  sheep_engineer: { wool: '#f3ead8', face: '#7a5236', accent: '#e0b23c', label: 'Engineer' },
  sheep_flock: { wool: '#f4efe6', face: '#2e2a2a' },
};

export function Sheep({ asset, refusing, sign, showLabel }: { asset: string; refusing?: boolean; sign?: string; showLabel?: boolean }) {
  const l = LOOKS[asset] ?? LOOKS.sheep_flock;
  return (
    <g>
      <ellipse cx="0" cy="-4" rx="34" ry="6" fill="#0b1f1a" opacity="0.35" />
      {[-18, -6, 8, 18].map((x) => (
        <rect key={x} x={x - 3} y={-24} width="6" height="20" rx="3" fill={l.face} />
      ))}
      <g transform={refusing ? 'rotate(-4)' : undefined}>
        {[-20, -8, 4, 16, -14, 2, 14].map((x, i) => (
          <circle key={i} cx={x} cy={i < 4 ? -38 : -50} r={14} fill={l.wool} />
        ))}
        <ellipse cx="26" cy="-48" rx="11" ry="14" fill={l.face} />
        <circle cx="30" cy="-51" r="2.2" fill="#fff" />
        {l.accent && <path d="M14 -40 q8 6 16 0 l-2 8 q-6 3 -12 0z" fill={l.accent} />}
      </g>
      {refusing && sign && (
        <g transform="translate(-12,-112)">
          <rect x="-4" y="30" width="4" height="34" fill="#8a6a45" />
          <rect x="-30" y="0" width="56" height="32" rx="3" fill="#fbf4e2" stroke="#8a6a45" />
          <text x="-2" y="21" textAnchor="middle" fontSize="13" fontWeight="700" fill="#5b3b1f">{sign}</text>
        </g>
      )}
      {showLabel && l.label && (
        <text x="0" y="16" textAnchor="middle" fontSize="12" fill="#e8f0ff" opacity="0.85">{l.label}</text>
      )}
    </g>
  );
}
