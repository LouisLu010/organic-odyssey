import { MOLECULES } from '../game/molecules';
import type { Molecule, Reaction } from '../game/types';

export function Structure({
  molecule,
  className = '',
  labels = true,
}: {
  molecule: Molecule;
  className?: string;
  labels?: boolean;
}) {
  const heavy = molecule.atoms
    .map((a, index) => ({ ...a, index }))
    .filter((a) => a.element !== 'H');
  const xs = heavy.map((a) => a.position[0]);
  const ys = heavy.map((a) => a.position[1]);
  const minX = Math.min(...xs) - 0.8;
  const maxX = Math.max(...xs) + 0.8;
  const minY = Math.min(...ys) - 0.7;
  const maxY = Math.max(...ys) + 0.7;
  const scale = 28;
  const position = (index: number) => {
    const p = molecule.atoms[index].position;
    return [(p[0] - minX) * scale, (maxY - p[1]) * scale];
  };
  return (
    <svg
      className={`structure ${className}`}
      role="img"
      aria-label={`${molecule.name}的结构式`}
      viewBox={`0 0 ${(maxX - minX) * scale} ${(maxY - minY) * scale}`}
    >
      {molecule.bonds
        .filter(
          (b) => molecule.atoms[b.from].element !== 'H' && molecule.atoms[b.to].element !== 'H',
        )
        .map((b, index) => {
          const [x1, y1] = position(b.from);
          const [x2, y2] = position(b.to);
          const length = Math.hypot(x2 - x1, y2 - y1);
          const nx = (-(y2 - y1) / length) * 2;
          const ny = ((x2 - x1) / length) * 2;
          return (
            <g key={index} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              {Array.from({ length: b.order }, (_, i) => (
                <line
                  key={i}
                  x1={x1 + nx * (i * 2 - b.order + 1)}
                  y1={y1 + ny * (i * 2 - b.order + 1)}
                  x2={x2 + nx * (i * 2 - b.order + 1)}
                  y2={y2 + ny * (i * 2 - b.order + 1)}
                />
              ))}
            </g>
          );
        })}
      {labels
        ? heavy
            .filter((a) => a.element === 'O')
            .map((a) => {
              const [x, y] = position(a.index);
              const hasH = molecule.bonds.some(
                (b) =>
                  (b.from === a.index && molecule.atoms[b.to].element === 'H') ||
                  (b.to === a.index && molecule.atoms[b.from].element === 'H'),
              );
              return (
                <text
                  key={a.index}
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fill="currentColor"
                  stroke="var(--bg)"
                  strokeWidth="4"
                  paintOrder="stroke"
                  fontSize="12"
                  fontFamily="Arial"
                >
                  {hasH ? 'OH' : 'O'}
                </text>
              );
            })
        : null}
    </svg>
  );
}

export function ReactionGlyph({ type }: { type: Reaction['icon'] }) {
  const molecule = {
    oxidize: 'ethanol',
    reduce: 'butadiene',
    esterify: 'ethyl-acetate',
    dehydrate: 'ethene',
  }[type];
  return <Structure molecule={MOLECULES[molecule]} />;
}

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 48 52" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M24 2 44 14v24L24 50 4 38V14Z" />
        <path d="m16 31 8-12 9 13" />
        <circle cx="16" cy="31" r="3" />
        <circle cx="24" cy="19" r="3" />
        <circle cx="33" cy="32" r="3" />
      </g>
    </svg>
  );
}
