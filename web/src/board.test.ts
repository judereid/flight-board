import { describe, expect, it } from "vitest";
import { boardRows, diffBoard, type Flight } from "./board.js";

function flight(partial: Partial<Flight> = {}): Flight {
  return {
    callsign: "ANZ1",
    originCountry: "New Zealand",
    lat: 0,
    lon: 0,
    altitudeM: 1000,
    speedMs: 200,
    headingDeg: 90,
    ...partial,
  };
}

describe("boardRows", () => {
  it("returns no rows for no flights", () => {
    expect(boardRows([])).toEqual([]);
  });

  it("formats and pads each cell to its fixed column width", () => {
    const [row] = boardRows([
      flight({
        callsign: "ANZ1",
        altitudeM: 1000,
        speedMs: 200,
        headingDeg: 90,
      }),
    ]);
    expect(row?.key).toBe("ANZ1");
    expect(row?.cells).toEqual([
      "ANZ1".padEnd(8), // FLIGHT, left
      "1000".padStart(6), // ALT, right
      "200".padStart(6), // SPEED, right
      "90".padStart(7), // HEADING, right
      "New Zealand".padEnd(16), // COUNTRY, left
    ]);
  });

  it("renders missing values and missing callsign as a dash", () => {
    const [row] = boardRows([
      flight({
        callsign: "  ",
        altitudeM: null,
        speedMs: null,
        headingDeg: null,
      }),
    ]);
    expect(row?.cells[0]).toBe("—".padEnd(8));
    expect(row?.cells[1]).toBe("—".padStart(6));
    expect(row?.key).toBe("~New Zealand"); // country fallback when no callsign
  });

  it("orders rows stably by key", () => {
    const rows = boardRows([
      flight({ callsign: "QFA2" }),
      flight({ callsign: "ANZ1" }),
    ]);
    expect(rows.map((r) => r.key)).toEqual(["ANZ1", "QFA2"]);
  });
});

describe("diffBoard", () => {
  it("flips every cell of a brand-new row", () => {
    const next = boardRows([flight({ callsign: "ANZ1" })]);
    const { rows, removedKeys } = diffBoard([], next);
    expect(rows[0]?.flipped).toEqual([0, 1, 2, 3, 4]);
    expect(removedKeys).toEqual([]);
  });

  it("flips only the cells whose value changed", () => {
    const prev = boardRows([flight({ callsign: "ANZ1", altitudeM: 1000 })]);
    const next = boardRows([flight({ callsign: "ANZ1", altitudeM: 2000 })]);
    expect(diffBoard(prev, next).rows[0]?.flipped).toEqual([1]); // only ALT
  });

  it("flips nothing when the row is unchanged", () => {
    const rows = boardRows([flight({ callsign: "ANZ1" })]);
    expect(diffBoard(rows, rows).rows[0]?.flipped).toEqual([]);
  });

  it("reports keys that are gone and follows the next order", () => {
    const prev = boardRows([
      flight({ callsign: "ANZ1" }),
      flight({ callsign: "QFA2" }),
    ]);
    const next = boardRows([flight({ callsign: "QFA2" })]);
    const { rows, removedKeys } = diffBoard(prev, next);
    expect(removedKeys).toEqual(["ANZ1"]);
    expect(rows.map((r) => r.key)).toEqual(["QFA2"]);
  });
});
