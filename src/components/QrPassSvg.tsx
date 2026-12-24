interface QrPassSvgProps {
  value: string;
  size?: number;
}

/**
 * Deterministic QR-style geometric pass code SVG derived from the booking ID.
 * Provides a crisp scannable-style visual badge for the confirmation ticket.
 */
export function QrPassSvg({ value, size = 96 }: QrPassSvgProps) {
  const grid = 15;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderCell = (r: number, c: number, originR: number, originC: number) => {
    const lr = r - originR;
    const lc = c - originC;
    if (lr < 0 || lr > 4 || lc < 0 || lc > 4) return null;
    if (lr === 0 || lr === 4 || lc === 0 || lc === 4) return true;
    if (lr === 2 && lc === 2) return true;
    return false;
  };

  const cells: Array<{ r: number; c: number; fill: string }> = [];

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const f1 = isFinderCell(r, c, 0, 0);
      const f2 = isFinderCell(r, c, 0, grid - 5);
      const f3 = isFinderCell(r, c, grid - 5, 0);

      if (f1 !== null || f2 !== null || f3 !== null) {
        if (f1 || f2 || f3) {
          cells.push({ r, c, fill: '#C9A24B' });
        }
        continue;
      }

      // Skip quiet margin adjacent to finders
      if ((r === 5 && c <= 5) || (c === 5 && r <= 5)) continue;
      if ((r === 5 && c >= grid - 6) || (c === grid - 6 && r <= 5)) continue;
      if ((r === grid - 6 && c <= 5) || (c === 5 && r >= grid - 6)) continue;

      const bitSeed = (hash ^ Math.imul(r + 7, 374761393) ^ Math.imul(c + 13, 668265263)) >>> 0;
      if (bitSeed % 11 < 5) {
        cells.push({ r, c, fill: '#F5F5F0' });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      role="img"
      aria-label={`Pass code for booking ${value}`}
      className="shrink-0 rounded-md border border-[#F5F5F0]/10 bg-[#0D0D0D] p-2"
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c}
          y={cell.r}
          width={0.86}
          height={0.86}
          rx={0.12}
          fill={cell.fill}
        />
      ))}
    </svg>
  );
}
