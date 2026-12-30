"use strict";

// In your own project, use require("simulated_annealling") instead.
const { SimulatedAnnealing, anneal } = require("./index");

// Solves x² = 16. The energy of a guess says how far its square is from 16.
const getEnergy = (x) => Math.abs(x * x - 16);
// A neighbor is at most 0.5 away.
const getNeighbor = (x) => x + Math.random() - 0.5;

const options = {
  coolingFactor: 0.09,
  stabilizingFactor: 1.005,
  freezingTemperature: 0.001,
  initialTemperature: 15,
  initialStabilizer: 30,
};

// In one call, which returns the best solution of the whole run
const { solution } = anneal(
  { initial: Math.random() * 16, neighbor: getNeighbor, energy: getEnergy },
  options,
);
console.log("Best solution: " + solution);

// Step by step, where you keep the solutions
let current;
let candidate;
const annealer = SimulatedAnnealing(
  options,
  () => {
    current = Math.random() * 16;
    return getEnergy(current);
  },
  () => {
    candidate = getNeighbor(current);
    return getEnergy(candidate);
  },
  () => {
    current = candidate;
  },
);
while (annealer.Do()) {
  // console.log("Temperature: " + annealer.GetCurrentTemperature());
  // console.log("Energy: " + annealer.GetCurrentEnergy());
}
console.log("Last solution: " + current);
