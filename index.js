"use strict";

/**
 * Runs simulated annealing one temperature at a time. The caller keeps the solutions and only
 * reports their energies. See index.d.ts for the details.
 */
const SimulatedAnnealing = (
  options,
  generateNewSolution,
  generateNeighbor,
  acceptNeighbor,
) => {
  const { cooling = "linear" } = options;
  if (cooling !== "linear" && cooling !== "geometric") {
    throw new RangeError(`Unknown cooling: ${cooling}`);
  }
  const isGeometric = cooling === "geometric";

  // An option that is 0 counts as missing. Programs written for version 2.0 can depend on that.
  const coolingFactor = options.coolingFactor || 0.05;
  const stabilizingFactor = options.stabilizingFactor || 1.005;
  // Geometric cooling never gets down to 0, so it has to stop before that.
  const freezingTemperature =
    options.freezingTemperature || (isGeometric ? 0.001 : 0);
  const random = options.random || (() => Math.random());
  let temperature = options.initialTemperature || 20;
  let stabilizer = options.initialStabilizer || 35;
  let energy = generateNewSolution();

  // The higher the temperature, the more likely it is to accept a worse solution.
  const isAccepted = (increase) =>
    increase < 0 || random() < Math.exp(-increase / temperature);

  return {
    Do() {
      if (temperature > freezingTemperature) {
        for (let i = 0; i < stabilizer; ++i) {
          const neighborEnergy = generateNeighbor();
          if (isAccepted(neighborEnergy - energy)) {
            acceptNeighbor();
            energy = neighborEnergy;
          }
        }
        temperature = isGeometric
          ? temperature * (1 - coolingFactor)
          : temperature - coolingFactor;
        stabilizer *= stabilizingFactor;
        return true;
      }
      temperature = freezingTemperature;
      return false;
    },

    GetCurrentEnergy() {
      return energy;
    },

    GetCurrentTemperature() {
      return temperature;
    },
  };
};

const NUMERIC_OPTIONS = [
  "initialTemperature",
  "freezingTemperature",
  "coolingFactor",
  "initialStabilizer",
  "stabilizingFactor",
];

/**
 * Looks for the solution with the lowest energy and returns the best one it has seen.
 */
const anneal = ({ initial, neighbor, energy }, options = {}) => {
  // With other numbers, a run could go on forever or end before it tries anything.
  for (const name of NUMERIC_OPTIONS) {
    const value = options[name];
    if (value !== undefined && !(value >= 0 && value < Infinity)) {
      throw new RangeError(
        `The ${name} must be a positive number, but it is ${value}`,
      );
    }
  }

  let current = initial;
  let candidate;
  let candidateEnergy;
  let best = initial;
  let bestEnergy = energy(initial);
  if (typeof bestEnergy !== "number" || Number.isNaN(bestEnergy)) {
    throw new TypeError(`The energy must be a number, but it is ${bestEnergy}`);
  }

  const annealer = SimulatedAnnealing(
    options,
    () => bestEnergy,
    () => {
      candidate = neighbor(current, annealer.GetCurrentTemperature());
      candidateEnergy = energy(candidate);
      return candidateEnergy;
    },
    () => {
      current = candidate;
      if (candidateEnergy < bestEnergy) {
        best = candidate;
        bestEnergy = candidateEnergy;
      }
    },
  );
  while (annealer.Do()) {
    // Every call lowers the temperature, until the run is frozen.
  }

  return { solution: best, energy: bestEnergy };
};

/**
 * Returns a function like Math.random() that gives the same numbers for the same seed.
 */
const seededRandom = (seed) => {
  // This is the mulberry32 generator. It is not suitable for cryptography.
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let bits = Math.imul(state ^ (state >>> 15), state | 1);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
    return ((bits ^ (bits >>> 14)) >>> 0) / 2 ** 32;
  };
};

module.exports = { SimulatedAnnealing, anneal, seededRandom };
