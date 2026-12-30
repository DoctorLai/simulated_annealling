"use strict";

// Checks the package on Node.js versions that are too old for the test tools.
const assert = require("assert");
const { SimulatedAnnealing, anneal, seededRandom } = require("..");

const getEnergy = (x) => Math.abs(x * x - 16);

for (const cooling of ["linear", "geometric"]) {
  const random = seededRandom(1);
  const { solution } = anneal(
    { initial: 10, neighbor: (x) => x + random() - 0.5, energy: getEnergy },
    { cooling, random },
  );
  assert(getEnergy(solution) < 0.01, `${cooling} cooling found ${solution}`);
}

let current = 10;
let candidate;
const annealer = SimulatedAnnealing(
  { random: seededRandom(1) },
  () => getEnergy(current),
  () => {
    candidate = current + Math.random() - 0.5;
    return getEnergy(candidate);
  },
  () => {
    current = candidate;
  },
);
assert.strictEqual(annealer.Do(), true);
assert.strictEqual(annealer.GetCurrentEnergy(), getEnergy(current));
assert.strictEqual(annealer.GetCurrentTemperature(), 19.95);

console.log(`The package works on Node.js ${process.version}`);
