import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { seededRandom } from "../index.js";
import {
  createCity,
  HEIGHT,
  measure,
  reversePart,
  startRun,
  WIDTH,
} from "../site/route.js";

beforeEach(() => {
  vi.spyOn(Math, "random").mockImplementation(seededRandom(1));
});

afterEach(() => vi.restoreAllMocks());

test("measure includes the way back", () => {
  const route = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 3, y: 4 },
  ];
  expect(measure(route)).toBe(3 + 4 + 5);
});

test("reversePart keeps all cities and replaces at most two roads", () => {
  const roads = (route) =>
    route.map((city, index) =>
      [city, route[(index + 1) % route.length]].sort().join("-"),
    );
  const route = ["a", "b", "c", "d", "e", "f"];
  const seen = new Set();

  for (let i = 0; i < 500; i++) {
    const changed = reversePart(route);
    expect([...changed].sort()).toEqual(route);
    const kept = roads(changed).filter((road) => roads(route).includes(road));
    expect(kept.length).toBeGreaterThanOrEqual(route.length - 2);
    seen.add(changed.join(""));
  }
  expect(route.join("")).toBe("abcdef");
  // The route itself, and one other for each of the 15 parts with two or more cities
  expect(seen.size).toBe(16);
});

describe("startRun", () => {
  const options = { initialTemperature: 100, coolingFactor: 1 };

  test("finds a shorter route through the same cities", () => {
    const cities = Array.from({ length: 20 }, createCity);
    for (const { x, y } of cities) {
      expect(x > 0 && x < WIDTH && y > 0 && y < HEIGHT).toBe(true);
    }

    const run = startRun(cities, options);
    const before = run.getState();
    expect(before).toMatchObject({ route: cities, temperature: 100 });
    let steps = 0;
    while (run.step()) {
      steps++;
    }

    const after = run.getState();
    expect(steps).toBe(100);
    expect(after.length).toBeLessThan(before.length / 2);
    expect(new Set(after.route)).toEqual(new Set(cities));
    expect(after.length).toBeCloseTo(measure(after.route));
  });

  test("ends with the best route and has the length of every step", () => {
    const cities = Array.from({ length: 20 }, createCity);
    // The run ends while it is still hot, so its last route is not the best one.
    const run = startRun(cities, { ...options, freezingTemperature: 90 });
    let last;
    do {
      last = run.getState();
    } while (run.step());

    const end = run.getState();
    expect(last.length).toBeGreaterThan(last.bestLength);
    expect(end.length).toBe(end.bestLength);
    expect(end.lengths).toHaveLength(1 + 10 + 1);
    expect(end.lengths[0]).toBe(measure(cities));
    expect(end.lengths.at(-1)).toBe(end.bestLength);
  });
});
