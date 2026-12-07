/** A point in the diagram's own coordinates. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * The longest last run an edge may have for its step to count as one just above the arrowhead.
 * ELK bends an edge 16 px before the node it enters; a longer last run is a plain elbow.
 */
const lastRunMax = 30;
/** The corner radius of Mermaid's rounded edges (`generateRoundedPath(points, 5)`). */
const cornerRadius = 5;
/** How close two edge ends on one node may come, so arrowheads never touch. */
const endGap = 12;
/** How far past an edge's end the search for the node it enters looks. */
const probeDepth = 20;

/**
 * The corners of a Mermaid edge path made of straight lines and rounded corners (`M`, `L`, and
 * a `Q` at each corner), with the corner's own point in place of its curve. `undefined` for any
 * other path, such as one with a line hop arc (`A`), which is left as drawn.
 */
export function pathCorners(d: string): Point[] | undefined {
  const points: Point[] = [];
  for (const command of d.match(/[A-Za-z][^A-Za-z]*/g) ?? []) {
    const numbers = (command.slice(1).match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
    const [x, y] = numbers;
    const kind = command[0];
    const size = kind === "Q" ? 4 : 2;
    if (!(kind === "M" || kind === "L" || kind === "Q") || numbers.length !== size) {
      return undefined;
    }
    // A `Q`'s control point is the corner; the curve's end starts the next line.
    if (x !== undefined && y !== undefined) points.push({ x, y });
  }
  const distinct = points.filter((point, index) => {
    const before = points[index - 1];
    return !before || distance(point, before) > 0.5;
  });
  // A rounded corner leaves a point on the straight line before it; only real bends stay.
  return distinct.filter((point, index) => {
    const before = distinct[index - 1];
    const after = distinct[index + 1];
    return !before || !after || Math.abs(cross(before, point, after)) > 1;
  });
}

/**
 * The corners of an edge whose last run steps sideways just before the arrowhead, with the step
 * taken out: the run before it goes on straight to the node. `undefined` when the edge ends
 * without such a step. The caller checks that the new end still meets the node it entered.
 */
export function withoutEndStep(corners: readonly Point[]): Point[] | undefined {
  const [a, b, c, end] = corners.slice(-4);
  if (!a || !b || !c || !end) return undefined;
  const run = axis(a, b);
  const step = axis(b, c);
  if (!run || run !== axis(c, end) || !step || step === run) return undefined;
  if (distance(c, end) > lastRunMax) return undefined;
  // The run before the step and the last run point the same way: a Z, not a U-turn.
  if (Math.sign(along(run, a, b)) !== Math.sign(along(run, c, end))) return undefined;
  const newEnd = run === "v" ? { x: b.x, y: end.y } : { x: end.x, y: b.y };
  return [...corners.slice(0, -3), newEnd];
}

/** An SVG path through the corners, each corner rounded the way Mermaid rounds it. */
export function roundedPath(corners: readonly Point[]): string {
  const parts: string[] = [];
  corners.forEach((corner, index) => {
    const before = corners[index - 1];
    const after = corners[index + 1];
    if (!before) {
      parts.push(`M${format(corner)}`);
    } else if (!after) {
      parts.push(`L${format(corner)}`);
    } else {
      const radius = Math.min(
        cornerRadius,
        distance(before, corner) / 2,
        distance(corner, after) / 2,
      );
      parts.push(
        `L${format(towards(corner, before, radius))}`,
        `Q${format(corner)} ${format(towards(corner, after, radius))}`,
      );
    }
  });
  return parts.join("");
}

/**
 * Takes out each sideways step just above a flowchart arrowhead (ELK spreads the edges that enter
 * one node over its side and bends each to its own spot right before the node). The run before
 * the step goes on straight, when its end still meets the node's outline at the same depth, keeps
 * clear of every other edge end and crosses no more edges than before. Mermaid's stroke dash
 * array, which leaves room for the arrowhead, is set again for the new length.
 */
export function straightenEdgeEnds(svg: SVGSVGElement): void {
  // A node's outline is its `label-container`: a shape, or a group of shapes (stadium, hexagon).
  const shapes = [
    ...svg.querySelectorAll<SVGGeometryElement>(
      "g.node :is(rect, path, polygon).label-container, g.node g.label-container > :is(rect, path, polygon)",
    ),
  ];
  const routes = new Map<SVGPathElement, readonly Point[]>();
  for (const edge of svg.querySelectorAll<SVGPathElement>("path.flowchart-link")) {
    const corners = pathCorners(edge.getAttribute("d") ?? "");
    if (corners) routes.set(edge, corners);
  }
  for (const [edge, corners] of routes) {
    const straight = withoutEndStep(corners);
    const [before, end] = corners.slice(-2);
    const newEnd = straight?.at(-1);
    if (!straight || !before || !end || !newEnd) continue;
    const direction = unit(before, end);
    const entered = depthInto(shapes, end, direction);
    if (!entered) continue;
    const kept = depthInto([entered.shape], newEnd, direction);
    if (!kept || Math.abs(kept.depth - entered.depth) > 1) continue;
    const others = [...routes].filter(([other]) => other !== edge).map(([, route]) => route);
    const crowded = others.some((route) => {
      const otherEnd = route.at(-1);
      return otherEnd !== undefined && distance(otherEnd, newEnd) < endGap;
    });
    const crossingsOf = (route: readonly Point[]): number =>
      others.reduce((sum, other) => sum + crossings(route, other), 0);
    if (crowded || crossingsOf(straight) > crossingsOf(corners)) continue;
    edge.setAttribute("d", roundedPath(straight));
    routes.set(edge, straight);
    resetDashArray(edge);
  }
}

/**
 * How far past `end`, along `direction`, the edge meets the outline of one of the shapes, and
 * which shape: the arrowhead sits in that gap.
 */
function depthInto(
  shapes: readonly SVGGeometryElement[],
  end: Point,
  direction: Point,
): { depth: number; shape: SVGGeometryElement } | undefined {
  for (let depth = 0; depth <= probeDepth; depth += 0.5) {
    const probe = { x: end.x + direction.x * depth, y: end.y + direction.y * depth };
    const shape = shapes.find((candidate) => contains(candidate, probe));
    if (shape) return { depth, shape };
  }
  return undefined;
}

/** Whether a point of the diagram lies inside a node's shape, which sits in moved groups. */
function contains(shape: SVGGeometryElement, point: Point): boolean {
  const toShape = shape.getCTM()?.inverse();
  const fromSvg = shape.ownerSVGElement?.getCTM();
  if (!toShape || !fromSvg) return false;
  const local = new DOMPoint(point.x, point.y).matrixTransform(fromSvg).matrixTransform(toShape);
  return shape.isPointInFill(local);
}

/** Mermaid's `stroke-dasharray` for the edge's new length, with the same room at each end. */
function resetDashArray(edge: SVGPathElement): void {
  const style = edge.getAttribute("style") ?? "";
  const match = /stroke-dasharray:\s*([^;]*);/.exec(style);
  if (!match) return;
  const values = (match[1] ?? "").trim().split(/\s+/).map(Number);
  const startRoom = values[1] ?? 0;
  const endRoom = values.at(-1) ?? 0;
  const middle = edge.getTotalLength() - startRoom - endRoom;
  const patterned =
    edge.classList.contains("edge-pattern-dotted") ||
    edge.classList.contains("edge-pattern-dashed");
  // Mermaid's `generateDashArray`: 2 px dashes with 2 px gaps between the two rooms.
  const dashes = patterned
    ? Array.from({ length: Math.max(0, Math.floor(middle / 4)) }, () => "2 2").join(" ")
    : String(middle);
  const dashArray = `0 ${String(startRoom)} ${dashes} ${String(endRoom)}`;
  edge.setAttribute("style", style.replace(match[0], `stroke-dasharray: ${dashArray};`));
}

/** How many times two routes cross, touching ends not counted. */
function crossings(a: readonly Point[], b: readonly Point[]): number {
  let count = 0;
  a.forEach((p, i) => {
    const q = a[i + 1];
    if (!q) return;
    b.forEach((r, j) => {
      const s = b[j + 1];
      if (!s) return;
      if (cross(r, s, p) * cross(r, s, q) < 0 && cross(p, q, r) * cross(p, q, s) < 0) count += 1;
    });
  });
  return count;
}

function axis(from: Point, to: Point): "h" | "v" | undefined {
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  if (dx > 0.5 && dy <= 0.5) return "h";
  if (dy > 0.5 && dx <= 0.5) return "v";
  return undefined;
}

function along(direction: "h" | "v", from: Point, to: Point): number {
  return direction === "h" ? to.x - from.x : to.y - from.y;
}

function cross(o: Point, p: Point, q: Point): number {
  return (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function unit(from: Point, to: Point): Point {
  const length = distance(from, to) || 1;
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

function towards(from: Point, to: Point, length: number): Point {
  const direction = unit(from, to);
  return { x: from.x + direction.x * length, y: from.y + direction.y * length };
}

function format(point: Point): string {
  return `${String(Math.round(point.x * 1000) / 1000)},${String(Math.round(point.y * 1000) / 1000)}`;
}
