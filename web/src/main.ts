import "./style.css";

// Shape of GET /api/flights (mirrors the backend domain Flight). Kept inline:
// the tracer bullet has no cross-root type sharing wired up yet.
interface Flight {
  callsign: string;
  originCountry: string;
  lat: number;
  lon: number;
  altitudeM: number | null;
  speedMs: number | null;
  headingDeg: number | null;
}

interface Snapshot {
  flights: Flight[];
  lastUpdated: string | null; // ISO 8601, or null before the first successful poll
}

const COLUMNS = ["FLIGHT", "ALT", "SPEED", "HEADING", "COUNTRY"] as const;

// How often the browser re-fetches the backend's cached snapshot. The backend
// polls the upstream on its own interval; the browser only ever hits /api/flights.
const REFRESH_MS = 5000;

const app = document.querySelector<HTMLElement>("#app");

// Staleness indicator — a small fixed line, kept outside #app so it survives the
// board re-render. (Just exposing lastUpdated; richer styling is out of scope.)
const statusEl = document.createElement("div");
statusEl.className = "status";
document.body.append(statusEl);

function updateStatus(lastUpdated: string | null): void {
  if (lastUpdated === null) {
    statusEl.textContent = "waiting for first update…";
    return;
  }
  const secs = Math.max(
    0,
    Math.round((Date.now() - Date.parse(lastUpdated)) / 1000),
  );
  statusEl.textContent = `updated ${secs}s ago`;
}

function num(value: number | null): string {
  return value === null ? "—" : String(Math.round(value));
}

function cells(flight: Flight): string[] {
  return [
    flight.callsign || "—",
    num(flight.altitudeM),
    num(flight.speedMs),
    num(flight.headingDeg),
    flight.originCountry || "—",
  ];
}

function render(flights: Flight[]): void {
  if (!app) return;
  app.replaceChildren();

  if (flights.length === 0) {
    app.classList.add("empty");
    app.textContent = "NO FLIGHTS";
    return;
  }

  app.classList.remove("empty");
  const board = document.createElement("div");
  board.className = "board";

  const header = document.createElement("div");
  header.className = "row header";
  for (const label of COLUMNS) {
    const cell = document.createElement("span");
    cell.textContent = label;
    header.append(cell);
  }
  board.append(header);

  for (const flight of flights) {
    const row = document.createElement("div");
    row.className = "row";
    for (const value of cells(flight)) {
      const cell = document.createElement("span");
      cell.textContent = value;
      row.append(cell);
    }
    board.append(row);
  }

  app.append(board);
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
