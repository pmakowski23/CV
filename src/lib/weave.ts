/** Helpers that turn CV data into thread patterns. Runs at build time only. */

const CELL = 6;

/** Each letter becomes one column of 8 bits, most significant bit on top. */
export function toBits(text: string): boolean[][] {
  return [...text].map((letter) =>
    [...(letter.codePointAt(0)! & 0xff).toString(2).padStart(8, "0")].map(
      (bit) => bit === "1"
    )
  );
}

/** A repeating CSS mask: a stitch wherever the binary of `text` has a one. */
export function binaryMask(text: string): { image: string; width: number } {
  const columns = toBits(text);
  const width = columns.length * CELL;
  const stitches = columns
    .flatMap((bits, x) =>
      bits.map((on, y) =>
        on
          ? `<rect x="${x * CELL}" y="${y * CELL + 0.75}" width="${CELL}" height="${CELL - 1.5}" rx="1.5"/>`
          : ""
      )
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${CELL * 8}">${stitches}</svg>`;
  return { image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, width };
}

/** Reads "2022 2024", "2025 2025 3mo." and "2026 now". */
export function parsePeriod(period: string) {
  const [from, to, note] = period.split(" ");
  const start = Number(from);
  const end = to === "now" ? new Date().getFullYear() : Number(to);
  return { start, end, label: periodLabel(from, to, note) };
}

function periodLabel(from: string, to: string, note?: string) {
  if (note) return `${parseInt(note)} months in ${from}`;
  return from === to ? from : `${from} to ${to}`;
}
