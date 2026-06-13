import { describe, expect, it } from "vitest";
import { boundingBox } from "./boundingBox.js";

describe("boundingBox", () => {
  it("spans ~1 degree each way at the equator for a 111.32km radius", () => {
    const box = boundingBox(0, 0, 111.32);
    expect(box.lamin).toBeCloseTo(-1, 5);
    expect(box.lamax).toBeCloseTo(1, 5);
    expect(box.lomin).toBeCloseTo(-1, 5);
    expect(box.lomax).toBeCloseTo(1, 5);
  });

  it("widens longitude with latitude (Wellington, 15km)", () => {
    const box = boundingBox(-41.2865, 174.7762, 15);
    expect(box.lamin).toBeCloseTo(-41.4212, 3);
    expect(box.lamax).toBeCloseTo(-41.1518, 3);
    expect(box.lomin).toBeCloseTo(174.5969, 3);
    expect(box.lomax).toBeCloseTo(174.9555, 3);
  });
});
