import {
  boardRows,
  COLUMNS,
  diffBoard,
  type Flight,
  type RowUpdate,
} from "./board.js";
import "./style.css";

interface Snapshot {
  flights: Flight[];
  lastUpdated: string | null; // ISO 8601, or null before the first successful poll
}

// Browser re-fetch cadence (hits the backend's local cache only). Staleness is
// flagged once the data is older than STALE_AFTER_MS.
const REFRESH_MS = 5000;
const STALE_AFTER_MS = 30_000;

const NBSP = " ";

const app = document.querySelector<HTMLElement>("#app");

// Persistent board chrome, built once. Rows are reconciled in place (never a full
// re-render) so unchanged cells don't flash and the layout never jumps.
const boardEl = document.createElement("div");
boardEl.className = "board";
const headerEl = buildRow(
  COLUMNS.map((c) =>
    c.align === "right" ? c.label.padStart(c.width) : c.label.padEnd(c.width),
  ),
  [],
  "row header",
);
boardEl.append(headerEl);

const emptyEl = document.createElement("div");
emptyEl.className = "board-empty";
emptyEl.append(...tiles("NO FLIGHTS", false));

const statusEl = document.createElement("div");
statusEl.className = "status";

app?.append(boardEl, emptyEl, statusEl);

const rowEls = new Map<string, HTMLElement>();
let prevRows = boardRows([]);

function tiles(text: string, flip: boolean): HTMLElement[] {
  return [...text].map((ch) => {
    const tile = document.createElement("span");
    tile.className = flip ? "tile flip" : "tile";
    tile.textContent = ch === " " ? NBSP : ch;
    if (flip) {
      tile.addEventListener(
        "animationend",
        () => tile.classList.remove("flip"),
        { once: true },
      );
    }
    return tile;
  });
}

function setCell(cell: HTMLElement, text: string, flip: boolean): void {
  cell.replaceChildren(...tiles(text, flip));
}

function buildRow(
  cells: string[],
  flipped: number[],
  className = "row",
): HTMLElement {
  const row = document.createElement("div");
  row.className = className;
  cells.forEach((text, i) => {
    const cell = document.createElement("span");
    cell.className = "cell";
    setCell(cell, text, flipped.includes(i));
    row.append(cell);
  });
  return row;
}

function updateRow(row: HTMLElement, ru: RowUpdate): void {
  // Only rebuild (and flip) the cells that actually changed.
  for (const i of ru.flipped) {
    const cell = row.children[i] as HTMLElement | undefined;
    if (cell) setCell(cell, ru.cells[i] ?? "", true);
  }
}

function render(flights: Flight[]): void {
  const next = boardRows(flights);
  const empty = next.length === 0;
  boardEl.classList.toggle("hidden", empty);
  emptyEl.classList.toggle("hidden", !empty);

  if (empty) {
    for (const el of rowEls.values()) el.remove();
    rowEls.clear();
    prevRows = next;
    return;
  }

  const { rows, removedKeys } = diffBoard(prevRows, next);
  for (const key of removedKeys) {
    rowEls.get(key)?.remove();
    rowEls.delete(key);
  }

  let anchor: ChildNode = headerEl;
  for (const ru of rows) {
    let el = rowEls.get(ru.key);
    if (el) {
      updateRow(el, ru);
    } else {
      el = buildRow(ru.cells, ru.flipped);
      rowEls.set(ru.key, el);
    }
    if (el.previousSibling !== anchor)
      boardEl.insertBefore(el, anchor.nextSibling);
    anchor = el;
  }

  prevRows = next;
}

function updateStatus(lastUpdated: string | null): void {
  if (lastUpdated === null) {
    statusEl.textContent = "waiting for first update…";
    statusEl.classList.remove("stale");
    return;
  }
  const ageMs = Date.now() - Date.parse(lastUpdated);
  statusEl.textContent = `updated ${Math.max(0, Math.round(ageMs / 1000))}s ago`;
  statusEl.classList.toggle("stale", ageMs > STALE_AFTER_MS);
}

async function load(): Promise<void> {
  try {
    const res = await fetch("/api/flights");
    const snapshot = (await res.json()) as Snapshot;
    render(snapshot.flights);
    updateStatus(snapshot.lastUpdated);
  } catch (err) {
    // Keep the last rendered board on a transient fetch error; try again next tick.
    console.error("Failed to refresh flights:", err);
  }
}

void load();
setInterval(() => void load(), REFRESH_MS);
