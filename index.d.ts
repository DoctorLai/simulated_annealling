/**
 * Options of a run. An option that is missing or 0 has its default value.
 */
export interface AnnealingOptions {
  /**
   * The temperature to start at. The higher it is, the more often a worse solution is accepted.
   *
   * @default 20
   */
  initialTemperature?: number;
  /**
   * The run ends when the temperature has fallen to this or below.
   *
   * @default 0 with linear cooling, 0.001 with geometric cooling
   */
  freezingTemperature?: number;
  /**
   * How the temperature falls. Linear cooling subtracts `coolingFactor` from it, and geometric
   * cooling multiplies it by `1 - coolingFactor`.
   *
   * @default "linear"
   */
  cooling?: "linear" | "geometric";
  /**
   * How fast the temperature falls.
   *
   * @default 0.05
   */
  coolingFactor?: number;
  /**
   * The number of neighbors to try at the first temperature.
   *
   * @default 35
   */
  initialStabilizer?: number;
  /**
   * What the number of neighbors to try is multiplied by after every temperature.
   *
   * @default 1.005
   */
  stabilizingFactor?: number;
  /**
   * Returns a number from 0 up to, but not including, 1. With `seededRandom`, a run can be repeated.
   *
   * @default Math.random
   */
  random?: () => number;
}

export interface Problem<Solution> {
  /** The solution to start from. */
  initial: Solution;
  /**
   * Returns a solution that differs a little from the given one, and leaves that one as it is.
   */
  neighbor: (solution: Solution, temperature: number) => Solution;
  /** Returns how bad a solution is. */
  energy: (solution: Solution) => number;
}

export interface Result<Solution> {
  solution: Solution;
  energy: number;
}

/**
 * Looks for the solution with the lowest energy and returns the best one it has seen.
 *
 * @example
 * const { solution } = anneal({
 *   initial: 10,
 *   neighbor: (x) => x + Math.random() - 0.5,
 *   energy: (x) => Math.abs(x * x - 16),
 * }); // About 4 or -4
 *
 * @throws {RangeError} If a number in the options is negative, infinite or `NaN`, or if `cooling` is
 * unknown.
 * @throws {TypeError} If the energy of the initial solution is not a number.
 */
export function anneal<Solution>(
  problem: Problem<Solution>,
  options?: AnnealingOptions,
): Result<Solution>;

export interface Annealer {
  /**
   * Tries the neighbors at the current temperature, then lowers the temperature.
   *
   * @returns Whether there was something to do. It is false once the run is frozen.
   */
  Do(): boolean;
  /** Returns the energy of the solution that was accepted last. */
  GetCurrentEnergy(): number;
  GetCurrentTemperature(): number;
}

/**
 * Starts a run that goes on one temperature at a time. The caller keeps the solutions.
 *
 * @param generateNewSolution Creates the first solution and returns its energy. It is called once.
 * @param generateNeighbor Creates a neighbor of the current solution and returns its energy.
 * @param acceptNeighbor Makes the last neighbor the current solution.
 * @throws {RangeError} If `cooling` is unknown.
 */
export function SimulatedAnnealing(
  options: AnnealingOptions,
  generateNewSolution: () => number,
  generateNeighbor: () => number,
  acceptNeighbor: () => void,
): Annealer;

/**
 * Returns a function like `Math.random` that gives the same numbers for the same seed. It is not
 * suitable for cryptography.
 *
 * @param seed An integer.
 */
export function seededRandom(seed: number): () => number;
