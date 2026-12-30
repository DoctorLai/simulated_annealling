# simulated_annealling

[![CI](https://github.com/DoctorLai/simulated_annealling/actions/workflows/ci.yaml/badge.svg?branch=main)](https://github.com/DoctorLai/simulated_annealling/actions/workflows/ci.yaml)
[![Deploy](https://github.com/DoctorLai/simulated_annealling/actions/workflows/deploy.yaml/badge.svg?branch=main)](https://github.com/DoctorLai/simulated_annealling/actions/workflows/deploy.yaml)
[![npm version](https://img.shields.io/npm/v/simulated_annealling?logo=npm)](https://www.npmjs.com/package/simulated_annealling)
[![npm downloads](https://img.shields.io/npm/dm/simulated_annealling)](https://www.npmjs.com/package/simulated_annealling)
[![Node.js version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FDoctorLai%2Fsimulated_annealling%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&logo=nodedotjs&color=5fa04e)](package.json)
[![License](https://img.shields.io/github/license/DoctorLai/simulated_annealling)](LICENSE)
[![Privacy policy](https://img.shields.io/badge/privacy-policy-blue)](PRIVACY.md)
[![Code style: Prettier](https://img.shields.io/badge/code_style-prettier-ff69b4?logo=prettier)](https://prettier.io)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

<details>
<summary>Repository activity and languages</summary>

[![Top language](https://img.shields.io/github/languages/top/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling)
[![JavaScript](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FDoctorLai%2Fsimulated_annealling%2Fbadges%2Fjavascript.json)](https://github.com/DoctorLai/simulated_annealling/tree/badges)
[![Repo size](https://img.shields.io/github/repo-size/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling)
[![Last commit](https://img.shields.io/github/last-commit/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling/commits/main)
[![Commit activity](https://img.shields.io/github/commit-activity/y/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling/graphs/commit-activity)
[![Open issues](https://img.shields.io/github/issues/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling/issues)
[![Open pull requests](https://img.shields.io/github/issues-pr/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling/pulls)
[![Stars](https://img.shields.io/github/stars/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling)
[![Watchers](https://img.shields.io/github/watchers/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling)
[![Forks](https://img.shields.io/github/forks/DoctorLai/simulated_annealling)](https://github.com/DoctorLai/simulated_annealling/forks)

</details>

Simulated annealing for Node.js and the browser. It finds good solutions to problems that have too
many possible solutions to try them all, such as planning a route or a timetable.

![An animation of a route through 40 cities, which gets shorter while it cools down](site/demo.svg)

```js
const { anneal } = require("simulated_annealling");

// Solves x² = 16, starting from 10
const { solution } = anneal({
  initial: 10,
  neighbor: (x) => x + Math.random() - 0.5,
  energy: (x) => Math.abs(x * x - 16),
});

console.log(solution); // about 4 or -4
```

[Live demo](https://doctorlai.github.io/simulated_annealling/) |
[简体中文](https://doctorlai.github.io/simulated_annealling/zh-CN/) |
[繁體中文](https://doctorlai.github.io/simulated_annealling/zh-TW/) |
[Documentation](https://doctorlai.github.io/simulated_annealling/docs.html) |
[Ask DeepWiki](https://deepwiki.com/DoctorLai/simulated_annealling)

- Works for every problem where you can change a solution a little and say how bad it is.
- Returns the best solution of the whole run.
- Repeats a run exactly if you give it a seed.
- Can go step by step, to draw the progress or to stop after a time limit.
- Has no dependencies and comes with TypeScript types.

## Installation

```sh
npm install simulated_annealling
```

Mind the spelling: the name has a double l. The package needs Node.js 14 or later.

## Usage

Load the package with `require`, as above, or with `import`:

```js
import { anneal } from "simulated_annealling";
```

### anneal(problem, options)

Looks for the solution with the lowest energy, and returns the best one it has seen as
`{ solution, energy }`. You describe the problem with three properties:

| Property                          | Meaning                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `initial`                         | The solution to start from. It can be of any type, such as a number, an array or an object.             |
| `neighbor(solution, temperature)` | Returns a solution that differs a little from the given one. It must leave the given one as it is.      |
| `energy(solution)`                | Returns how bad a solution is, as a number. To look for the highest value, return it with a minus sign. |

This example looks for the shortest round trip through 16 cities on a 4×4 grid:

```js
const { anneal, seededRandom } = require("simulated_annealling");

const random = seededRandom(1);
const cities = Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)]);

function routeLength(route) {
  return route.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = route[(i + 1) % route.length];
    return sum + Math.hypot(nextX - x, nextY - y);
  }, 0);
}

// Reverses a random part of the route.
function reversePart(route) {
  const start = Math.floor(random() * route.length);
  const end = start + 1 + Math.floor(random() * (route.length - start));
  return [
    ...route.slice(0, start),
    ...route.slice(start, end).reverse(),
    ...route.slice(end),
  ];
}

const { solution, energy } = anneal(
  { initial: cities, neighbor: reversePart, energy: routeLength },
  { initialTemperature: 2, cooling: "geometric", random },
);

console.log(routeLength(cities).toFixed(1)); // 25.7
console.log(energy); // 16
```

A length of 16 is the shortest possible, because the next city is always at least 1 away. The run
found it with 7,791 neighbors, and there are 653,837,184,000 different round trips.

### Options

`anneal` and `SimulatedAnnealing` have the same options. An option that is 0 has its default value.
`anneal` rejects negative and infinite numbers.

| Option                | Default       | Effect                                                                                                            |
| --------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `initialTemperature`  | `20`          | The temperature to start at. The higher it is, the more often a worse solution is accepted.                       |
| `freezingTemperature` | `0`           | The run ends when the temperature gets down to this. With geometric cooling, the default is `0.001`.              |
| `cooling`             | `"linear"`    | How the temperature falls: `"linear"` subtracts `coolingFactor`, `"geometric"` multiplies by 1 − `coolingFactor`. |
| `coolingFactor`       | `0.05`        | How fast the temperature falls.                                                                                   |
| `initialStabilizer`   | `35`          | The number of neighbors to try at the first temperature.                                                          |
| `stabilizingFactor`   | `1.005`       | What the number of neighbors is multiplied by after every temperature.                                            |
| `random`              | `Math.random` | A function that returns a number from 0 up to, but not including, 1.                                              |

#### Choosing the options

**Temperatures** have the same unit as energies. A better neighbor is always accepted. One that is
worse by `d` is accepted with the probability `Math.exp(-d / temperature)`, so a neighbor that is
worse by 1 has a chance of 61% at the temperature 2, and of 0.7% at 0.2. Start at one to five times
the usual difference between neighbors, which accepts 37% to 82% of the worse ones at first. End well
below the smallest difference that matters.

**The length of a run** depends on how many temperatures it goes through. The default options lead to
400 temperatures and 44,662 neighbors. The number of neighbors grows by 0.5% with every temperature,
so runs with many temperatures take very long: with `initialTemperature: 100` and no other option,
there are 2,000 temperatures and 150 million neighbors. Raise `coolingFactor` as well, or use
geometric cooling, which then needs 225 temperatures and 14,610 neighbors. For a run with a certain
number of temperatures, set `coolingFactor` to

- `(initialTemperature - freezingTemperature) / count` with linear cooling, or
- `1 - (freezingTemperature / initialTemperature) ** (1 / count)` with geometric cooling.

**The kind of cooling** that works better depends on the problem, so try both. Geometric cooling
spends more of its time at low temperatures. On the grid above, the options of the example find the
shortest route with every seed from 1 to 400. The default options, with linear cooling, find it with
363 of these seeds.

### seededRandom(seed)

Returns a function like `Math.random` that gives the same numbers for the same seed, which is an
integer. Use it for your own functions and for the `random` option, and the result is the same every
time:

```js
const random = seededRandom(42);

const { solution } = anneal(
  {
    initial: 10,
    neighbor: (x) => x + random() - 0.5,
    energy: (x) => Math.abs(x * x - 16),
  },
  { random },
);

console.log(solution); // 3.9999848469160497
```

### SimulatedAnnealing(options, generateNewSolution, generateNeighbor, acceptNeighbor)

Goes through a run one temperature at a time, for example to draw the progress, to stop early, or to
change a large solution in place. You keep the solutions, in three functions:

| Function                | Task                                                                  |
| ----------------------- | --------------------------------------------------------------------- |
| `generateNewSolution()` | Creates the first solution and returns its energy. It is called once. |
| `generateNeighbor()`    | Creates a neighbor of the current solution and returns its energy.    |
| `acceptNeighbor()`      | Makes the neighbor that was created last the current solution.        |

It returns an object with three methods:

| Method                    | Effect                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `Do()`                    | Tries the neighbors at the current temperature and then lowers it. Returns `false` once there is nothing left to do. |
| `GetCurrentEnergy()`      | Returns the energy of the current solution.                                                                          |
| `GetCurrentTemperature()` | Returns the current temperature.                                                                                     |

This run stops after 100 milliseconds, or earlier if it is done:

```js
const { SimulatedAnnealing } = require("simulated_annealling");

const getEnergy = (x) => Math.abs(x * x - 16);
let current = 10;
let candidate;

const annealer = SimulatedAnnealing(
  { initialTemperature: 15, coolingFactor: 0.09 },
  () => getEnergy(current),
  () => {
    candidate = current + Math.random() - 0.5;
    return getEnergy(candidate);
  },
  () => {
    current = candidate;
  },
);

const deadline = Date.now() + 100;
while (Date.now() < deadline && annealer.Do());

console.log(current); // about 4 or -4
```

The current solution at the end is not always the best one of the run. If you need the best one, keep
it in `acceptNeighbor`, or use `anneal`.

### Browsers

The package uses nothing that is specific to Node.js, so bundlers such as Vite, webpack and esbuild
can include it in a web page. `anneal` blocks the page until it is done. For a long run, call `Do()`
once per animation frame, like the [live demo](https://doctorlai.github.io/simulated_annealling/) does,
or use a web worker.

## Limits

- A run finds a good solution, but it cannot tell whether that is the best one. Try a few seeds to see
  how much the results differ.
- A solution with an energy of `Infinity` or `NaN` is never accepted, which is a way to forbid
  solutions. The run starts from `initial`, so that one has to be allowed.

## Development

```sh
npm install
npm run check
```

`npm run check` runs the same checks as CI: formatting, linting, types, tests with a minimum coverage,
the build of the website and a smoke test. [CONTRIBUTING.md](CONTRIBUTING.md) lists the other commands
and explains how to add a translation.

## More

- [CHANGELOG.md](CHANGELOG.md): what changed in each version
- [SUPPORT.md](SUPPORT.md): where to ask questions, and how to support the project
- [SECURITY.md](SECURITY.md): how to report a vulnerability
- [PRIVACY.md](PRIVACY.md): what the package and the website do with your data

## License

[MIT](LICENSE)
