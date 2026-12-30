import { SimulatedAnnealing } from "../index.js";

// The size of the map
export const WIDTH = 600;
export const HEIGHT = 400;
const MARGIN = 20;

export function createCity() {
  return {
    x: MARGIN + Math.random() * (WIDTH - 2 * MARGIN),
    y: MARGIN + Math.random() * (HEIGHT - 2 * MARGIN),
  };
}

/**
 * The length of a round trip that visits the cities in this order.
 */
export function measure(route) {
  return route.reduce((sum, city, index) => {
    const next = route[(index + 1) % route.length];
    return sum + Math.hypot(next.x - city.x, next.y - city.y);
  }, 0);
}

/**
 * Returns a copy of a route with a random part reversed. This replaces the two roads at the ends
 * of the part and keeps all others.
 */
export function reversePart(route) {
  const start = Math.floor(Math.random() * route.length);
  const end = start + 1 + Math.floor(Math.random() * (route.length - start));
  return [
    ...route.slice(0, start),
    ...route.slice(start, end).reverse(),
    ...route.slice(end),
  ];
}

/**
 * Looks for a short route, one temperature at a time.
 */
export function startRun(cities, options) {
  let current = { route: cities, length: measure(cities) };
  let best = current;
  let candidate;
  // The length at every temperature so far
  const lengths = [current.length];

  const annealer = SimulatedAnnealing(
    options,
    () => current.length,
    () => {
      const route = reversePart(current.route);
      candidate = { route, length: measure(route) };
      return candidate.length;
    },
    () => {
      current = candidate;
      if (current.length < best.length) {
        best = current;
      }
    },
  );

  return {
    /**
     * Goes on to the next temperature. At the end, it returns false and goes back to the best route.
     */
    step() {
      const isRunning = annealer.Do();
      if (!isRunning) {
        current = best;
      }
      lengths.push(current.length);
      return isRunning;
    },

    getState: () => ({
      ...current,
      lengths,
      bestLength: best.length,
      temperature: annealer.GetCurrentTemperature(),
    }),
  };
}
