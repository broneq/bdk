// The geometry checks of `straightenEdgeEnds` need a browser's layout (`isPointInFill`,
// `getTotalLength`); happy-dom has none, so `docs:diagram-fit` checks the drawn result on the
// built site. These tests cover the path arithmetic it rests on.

import { describe, expect, it } from "vitest";
import { pathCorners, roundedPath, withoutEndStep } from "./edge-ends.ts";

describe("pathCorners", () => {
  it("reads a rounded Mermaid edge as its corners", () => {
    const d = "M10,0L10,15Q10,20 15,20L95,20Q100,20 100,25L100,60L100,80";
    expect(pathCorners(d)).toEqual([
      { x: 10, y: 0 },
      { x: 10, y: 20 },
      { x: 100, y: 20 },
      { x: 100, y: 80 },
    ]);
  });

  it("leaves a path with any other command alone", () => {
    expect(pathCorners("M0,0L10,0A5,5 0 0 1 20,0L30,0")).toBeUndefined();
    expect(pathCorners("M0,0C1,1 2,2 3,3")).toBeUndefined();
  });
});

describe("withoutEndStep", () => {
  it("takes out a sideways step in the last 30 px, so the run goes on to the node", () => {
    const corners = [
      { x: 50, y: 0 },
      { x: 50, y: 100 },
      { x: 78, y: 100 },
      { x: 78, y: 116 },
    ];
    expect(withoutEndStep(corners)).toEqual([
      { x: 50, y: 0 },
      { x: 50, y: 116 },
    ]);
  });

  it("works the same for an edge drawn left to right", () => {
    const corners = [
      { x: 0, y: 40 },
      { x: 100, y: 40 },
      { x: 100, y: 30 },
      { x: 116, y: 30 },
    ];
    expect(withoutEndStep(corners)).toEqual([
      { x: 0, y: 40 },
      { x: 116, y: 40 },
    ]);
  });

  it("keeps an edge whose last run is longer than 30 px, or that turns back", () => {
    const longLastRun = [
      { x: 50, y: 0 },
      { x: 50, y: 100 },
      { x: 78, y: 100 },
      { x: 78, y: 140 },
    ];
    const uTurn = [
      { x: 50, y: 100 },
      { x: 50, y: 0 },
      { x: 78, y: 0 },
      { x: 78, y: 16 },
    ];
    expect(withoutEndStep(longLastRun)).toBeUndefined();
    expect(withoutEndStep(uTurn)).toBeUndefined();
    expect(
      withoutEndStep([
        { x: 0, y: 0 },
        { x: 0, y: 50 },
      ]),
    ).toBeUndefined();
  });
});

describe("roundedPath", () => {
  it("draws the corners back the way Mermaid rounds them", () => {
    const d = "M10,0L10,15Q10,20 15,20L95,20Q100,20 100,25L100,80";
    const corners = pathCorners(d);
    expect(corners && roundedPath(corners)).toBe(d);
  });

  it("rounds a short run with half its length", () => {
    expect(
      roundedPath([
        { x: 0, y: 0 },
        { x: 0, y: 4 },
        { x: 20, y: 4 },
      ]),
    ).toBe("M0,0L0,2Q0,4 2,4L20,4");
  });
});
