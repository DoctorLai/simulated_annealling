import { afterEach, describe, expect, test, vi } from "vitest";
import { SimulatedAnnealing, anneal, seededRandom } from "../index.js";

const getEnergy = (x) => Math.abs(x * x - 16);

afterEach(() => vi.restoreAllMocks());

// Runs the example of version 2.0 to the end and counts what happens.
function solve(options) {
  const counts = { temperatures: 0, neighbors: 0, accepted: 0 };
  let current;
  let candidate;

  const annealer = SimulatedAnnealing(
    options,
    () => {
      current = Math.random() * 16;
      return getEnergy(current);
    },
    () => {
      counts.neighbors++;
      candidate = current + (Math.random() - 0.5);
      return getEnergy(candidate);
    },
    () => {
      counts.accepted++;
      current = candidate;
    },
  );
  while (annealer.Do()) {
    counts.temperatures++;
  }
  return { ...counts, current, annealer };
}

describe("SimulatedAnnealing", () => {
  // The results come from simulated_annealling 2.0.2 on npm.
  test.each([
    [{}, 400, 44662, 34177, 72179, -4.00193459354341, 0],
    [
      {
        coolingFactor: 0.09,
        stabilizingFactor: 1.005,
        freezingTemperature: 0.001,
        initialTemperature: 15,
        initialStabilizer: 30,
      },
      ...[167, 7881, 6076, 12698, -4.004048463655636, 0.001],
    ],
    [
      {
        coolingFactor: 0.7,
        stabilizingFactor: 1.5,
        freezingTemperature: 1,
        initialTemperature: 5,
        initialStabilizer: 2.5,
      },
      ...[6, 54, 34, 80, 3.8248197427019477, 1],
    ],
  ])(
    "works exactly like version 2.0.2 with %j",
    (options, temperatures, neighbors, accepted, draws, result, end) => {
      const random = vi
        .spyOn(Math, "random")
        .mockImplementation(seededRandom(1));
      const { annealer, current, ...counts } = solve(options);

      expect(counts).toEqual({ temperatures, neighbors, accepted });
      expect(random).toHaveBeenCalledTimes(draws);
      expect(current).toBe(result);
      expect(annealer.GetCurrentEnergy()).toBe(getEnergy(result));
      expect(annealer.GetCurrentTemperature()).toBe(end);
    },
  );

  // Programs written for version 2.0 can depend on these details, too.
  test("keeps the order of events of version 2.0.2", () => {
    const energiesInAccept = [];
    let energy = 5;
    const annealer = SimulatedAnnealing(
      { initialStabilizer: 3 },
      () => energy,
      () => --energy,
      () => energiesInAccept.push(annealer.GetCurrentEnergy()),
    );
    annealer.Do();
    // While a neighbor is being accepted, the energy is still that of the solution before it.
    expect(energiesInAccept).toEqual([5, 4, 3]);
    expect(annealer.GetCurrentEnergy()).toBe(2);
  });

  test("takes a random number for a neighbor with the same energy", () => {
    const accept = vi.fn();
    const annealer = SimulatedAnnealing(
      { initialStabilizer: 3 },
      () => 1,
      () => 1,
      accept,
    );
    // Tests can replace Math.random() after the run has started.
    const random = vi.spyOn(Math, "random").mockReturnValue(0.99);
    annealer.Do();
    expect(random).toHaveBeenCalledTimes(3);
    expect(accept).toHaveBeenCalledTimes(3);
  });

  test("uses the default value for an option that is 0", () => {
    const run = (options) => {
      vi.spyOn(Math, "random").mockImplementation(seededRandom(1));
      return solve(options).current;
    };
    const zeros = {
      coolingFactor: 0,
      stabilizingFactor: 0,
      freezingTemperature: 0,
      initialTemperature: 0,
      initialStabilizer: 0,
    };
    expect(run(zeros)).toBe(run({}));
  });

  test("lowers the temperature until it is frozen, and then stays there", () => {
    const start = (options) =>
      SimulatedAnnealing(
        { initialTemperature: 8, coolingFactor: 0.5, ...options },
        () => 0,
        () => 0,
        () => {},
      );
    const temperatures = (annealer, count) =>
      Array.from({ length: count }, () => {
        const isRunning = annealer.Do();
        return [isRunning, annealer.GetCurrentTemperature()];
      });

    const linear = start({ freezingTemperature: 7.2 });
    expect(linear.GetCurrentTemperature()).toBe(8);
    expect(temperatures(linear, 4)).toEqual([
      [true, 7.5],
      [true, 7],
      [false, 7.2],
      [false, 7.2],
    ]);

    const geometric = start({ cooling: "geometric", freezingTemperature: 1.5 });
    expect(temperatures(geometric, 5)).toEqual([
      [true, 4],
      [true, 2],
      [true, 1],
      [false, 1.5],
      [false, 1.5],
    ]);
  });

  test("ends with geometric cooling, although that never gets to 0", () => {
    const { temperatures, annealer } = solve({ cooling: "geometric" });
    expect(temperatures).toBe(194);
    expect(annealer.GetCurrentTemperature()).toBe(0.001);
  });

  test("uses the random option", () => {
    // The neighbor is worse by 1, so it is accepted with a probability of exp(-1 / 2) = 0.61.
    const acceptsWith = (random) => {
      const accept = vi.fn();
      SimulatedAnnealing(
        { initialTemperature: 2, initialStabilizer: 1, random: () => random },
        () => 0,
        () => 1,
        accept,
      ).Do();
      return accept.mock.calls.length === 1;
    };
    expect(acceptsWith(0.6)).toBe(true);
    expect(acceptsWith(0.61)).toBe(false);
  });

  test("rejects an unknown kind of cooling", () => {
    expect(() => solve({ cooling: "quick" })).toThrow(
      new RangeError("Unknown cooling: quick"),
    );
  });
});

describe("anneal", () => {
  // Walks from 0 to 9 and accepts every step, unless that is impossible.
  const walk = (energy, neighbor = (x) => x + 1) =>
    anneal(
      { initial: 0, neighbor, energy },
      {
        initialTemperature: 1,
        coolingFactor: 1,
        initialStabilizer: 9,
        random: () => 0,
      },
    );

  test("returns the best solution of the run", () => {
    // The best solution is in the middle, at the start and at the end.
    expect(walk((x) => Math.abs(x - 3))).toEqual({ solution: 3, energy: 0 });
    expect(walk((x) => x)).toEqual({ solution: 0, energy: 0 });
    expect(walk((x) => -x)).toEqual({ solution: 9, energy: -9 });
  });

  test("returns the first one of several best solutions", () => {
    expect(walk(() => 5)).toEqual({ solution: 0, energy: 5 });
  });

  test.each([Infinity, NaN])("never accepts an energy of %s", (forbidden) => {
    const neighbor = vi.fn((x) => x + 1);
    const energy = (x) => (x > 2 ? forbidden : -x);
    expect(walk(energy, neighbor)).toEqual({ solution: 2, energy: -2 });
    expect(neighbor.mock.lastCall[0]).toBe(2);
  });

  test("tells neighbor the temperature", () => {
    const neighbor = vi.fn((x) => x);
    anneal(
      { initial: 5, neighbor, energy: (x) => x },
      { initialTemperature: 2, coolingFactor: 1, initialStabilizer: 1 },
    );
    // The number of neighbors has grown to 1.005 at the second temperature, so there are two.
    expect(neighbor.mock.calls).toEqual([
      [5, 2],
      [5, 1],
      [5, 1],
    ]);
  });

  test("gives the same result for the same seed", () => {
    const run = (seed) => {
      const random = seededRandom(seed);
      return anneal(
        { initial: 10, neighbor: (x) => x + random() - 0.5, energy: getEnergy },
        { random },
      );
    };
    expect(run(1)).toEqual(run(1));
    expect(run(1)).not.toEqual(run(2));
  });

  // These runs would go on forever or end before they try anything.
  test.each([
    ["initialTemperature", Infinity],
    ["initialTemperature", Math.max(...[])],
    ["freezingTemperature", -1],
    ["coolingFactor", -0.1],
    ["initialStabilizer", Infinity],
    ["stabilizingFactor", NaN],
  ])("rejects the %s %d", (name, value) => {
    const problem = { initial: 1, neighbor: (x) => x, energy: (x) => x };
    expect(() => anneal(problem, { [name]: value })).toThrow(
      new RangeError(
        `The ${name} must be a positive number, but it is ${value}`,
      ),
    );
  });

  test("fails if energy forgets to return a number", () => {
    const problem = { initial: 1, neighbor: (x) => x, energy: () => {} };
    expect(() => anneal(problem)).toThrow(
      new TypeError("The energy must be a number, but it is undefined"),
    );
    expect(() => anneal({ ...problem, energy: () => NaN })).toThrow(TypeError);
  });
});

test("seededRandom gives the numbers of the mulberry32 generator", () => {
  // These come from the original implementation in C.
  const random = seededRandom(42);
  expect([random(), random(), random()]).toEqual([
    2581720956 / 2 ** 32,
    1925393290 / 2 ** 32,
    3661312704 / 2 ** 32,
  ]);
});
