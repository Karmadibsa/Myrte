/* QR code en SVG (aucun script externe) : sert au lien d'invitation personnel (CDC §8.3). */
import { useMemo, type JSX } from 'react';
import qrcode from 'qrcode-generator';

export function qrModules(text: string): boolean[][] {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

export function QrCode({ text, label }: { text: string; label: string }): JSX.Element {
  const grid = useMemo(() => qrModules(text), [text]);
  const quiet = 4;
  const size = grid.length + quiet * 2;
  const d = grid
    .flatMap((row, r) =>
      row.flatMap((dark, c) => (dark ? [`M${c + quiet} ${r + quiet}h1v1h-1z`] : [])),
    )
    .join('');
  return (
    <svg
      className="qr"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#1b1530" />
    </svg>
  );
}
