// Pure board model + flip/diff logic — no DOM, so it's unit-testable in the
// plain node test env. main.ts turns this into DOM; the animation is CSS.

export interface Flight {
  callsign: string;
  originCountry: string;
  lat: number;
  lon: number;
  altitudeM: number | null;
  speedMs: number | null;
  headingDeg: number | null;
}

export interface Column {
  label: string;
  /** Fixed character width — fixed widths are what keep the board from reflowing. */
  width: number;
  align: "left" | "right";
}

export const COLUMNS: Column[] = [
  { label: "FLIGHT", width: 8, align: "left" },
  { label: "ALT", width: 6, align: "right" },
  { label: "SPEED", width: 6, align: "right" },
  { label: "HEADING", width: 7, align: "right" },
  { label: "COUNTRY", width: 16, align: "left" },
];

/** One board line: a stable key for identity + the padded cell strings. */
export interface Row {
  key: string;
  cells: string[];
}

/** A row to render, with the indices of the cells that should flip. */
export interface RowUpdate {
  key: string;
  cells: string[];
  flipped: number[];
}

const DASH = "—";

function numStr(value: number | null): string {
  return value === null ? DASH : String(Math.round(value));
}

function pad(value: string, { width, align }: Column): string {
  const clipped = value.length > width ? value.slice(0, width) : value;
  return align === "right" ? clipped.padStart(width) : clipped.padEnd(width);
}

/** Stable identity for a flight: its callsign, or a country fallback when absent. */
function rowKey(flight: Flight): string {
  const callsign = flight.callsign.trim();
  return callsign === "" ? `~${flight.originCountry}` : callsign;
}

function rawCells(flight: Flight): string[] {
  return [
    flight.callsign.trim() || DASH,
    numStr(flight.altitudeM),
    numStr(flight.speedMs),
    numStr(flight.headingDeg),
    flight.originCountry || DASH,
  ];
}

/** Flights → padded, stably-ordered rows. Pure. */
export function boardRows(flights: Flight[]): Row[] {
  return flights
    .map((flight) => {
      const raw = rawCells(flight);
      return {
        key: rowKey(flight),
        cells: COLUMNS.map((col, i) => pad(raw[i] ?? "", col)),
      };
    })
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/**
 * Decide what the renderer must do to go from `prev` to `next`: for each next row
 * (in order) which cell indices changed (so only those flip), and which keys are
 * gone. A brand-new row flips every cell. Pure.
 */
export function diffBoard(
  prev: Row[],
  next: Row[],
): { rows: RowUpdate[]; removedKeys: string[] } {
  const prevByKey = new Map(prev.map((row) => [row.key, row]));
  const nextKeys = new Set(next.map((row) => row.key));

  const rows: RowUpdate[] = next.map((row) => {
    const before = prevByKey.get(row.key);
    const flipped = row.cells
      .map((cell, i) => (before && before.cells[i] === cell ? -1 : i))
      .filter((i) => i >= 0);
    return { key: row.key, cells: row.cells, flipped };
  });

  const removedKeys = prev
    .map((row) => row.key)
    .filter((key) => !nextKeys.has(key));
  return { rows, removedKeys };
}
