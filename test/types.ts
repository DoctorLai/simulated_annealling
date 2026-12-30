// Checked by "npm run typecheck". It is never executed.
import {
  anneal,
  seededRandom,
  SimulatedAnnealing,
  type Annealer,
  type AnnealingOptions,
  type Problem,
  type Result,
} from "../index";

const options: AnnealingOptions = {
  initialTemperature: 15,
  freezingTemperature: 0.001,
  cooling: "geometric",
  coolingFactor: 0.09,
  initialStabilizer: 30,
  stabilizingFactor: 1.005,
  random: seededRandom(1),
};

// The type of the solution follows from the problem.
const { solution, energy } = anneal(
  { initial: 10, neighbor: (x) => x + 1, energy: (x) => Math.abs(x) },
  options,
);
const numbers: number[] = [solution, energy];

type City = [x: number, y: number];
const problem: Problem<City[]> = {
  initial: [[0, 1]],
  neighbor: (route, temperature) => route.slice(temperature),
  energy: (route) => route.length,
};
const result: Result<City[]> = anneal(problem);

const annealer: Annealer = SimulatedAnnealing(
  {},
  () => 1,
  () => 2,
  () => {},
);
const isRunning: boolean = annealer.Do();
numbers.push(annealer.GetCurrentEnergy(), annealer.GetCurrentTemperature());

export const results = [numbers, result.solution, isRunning];

// @ts-expect-error The energy is missing.
anneal({ initial: 1, neighbor: (x) => x });
// @ts-expect-error The neighbor has another type.
anneal<number>({ initial: 1, neighbor: () => "2", energy: () => 1 });
// @ts-expect-error Unknown kind of cooling.
anneal(problem, { cooling: "quick" });
// @ts-expect-error Unknown option.
anneal(problem, { temperature: 1 });
// @ts-expect-error A seed is required.
seededRandom();
