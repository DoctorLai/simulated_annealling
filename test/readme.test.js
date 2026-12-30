import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import * as library from "../index.js";

const { SimulatedAnnealing, seededRandom } = library;

const readme = readFileSync("README.md", "utf8");
const examples = [...readme.matchAll(/^```js\n(.*?)^```$/gms)]
  .map(([, code]) => code)
  .filter((code) => code.includes("console.log"));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// Every console.log() has its output next to it, such as // 16 or // about 4 or -4.
test.each(examples)("the output is correct in\n%s", (code) => {
  vi.useFakeTimers(); // One example stops after 100 milliseconds.
  vi.spyOn(Math, "random").mockImplementation(seededRandom(1));
  const output = [];
  // One example goes on with what the ones above it have loaded.
  const load = code.includes("require(")
    ? ""
    : "const { anneal, seededRandom } = require();";
  new Function("require", "console", load + code)(() => library, {
    log: (value) => output.push(value),
  });

  const comments = [...code.matchAll(/^console\.log\(.*\); \/\/ (.*)$/gm)];
  expect(output).toHaveLength(comments.length);
  for (const [index, [, comment]] of comments.entries()) {
    if (comment.startsWith("about ")) {
      const distances = comment
        .match(/-?\d+/g)
        .map((number) => Math.abs(output[index] - number));
      expect(Math.min(...distances)).toBeLessThan(0.1);
    } else {
      expect(String(output[index])).toBe(comment);
    }
  }
});

function count(options) {
  let temperatures = 0;
  let neighbors = 0;
  const annealer = SimulatedAnnealing(
    options,
    () => 0,
    () => {
      neighbors++;
      return 0;
    },
    () => {},
  );
  while (annealer.Do()) {
    temperatures++;
  }
  return { temperatures, neighbors: neighbors.toLocaleString("en") };
}

test("the defaults in the table are correct", () => {
  const rows = [...readme.matchAll(/^\| `(\w+)` +\| `(.+?)` +\|/gm)];
  const defaults = Object.fromEntries(
    rows.map(([, name, value]) => [name, new Function(`return ${value}`)()]),
  );
  expect(Object.keys(defaults)).toHaveLength(7);
  expect(count(defaults)).toEqual(count({}));
});

test("the numbers in the text are correct", () => {
  const text = readme.replace(/\s+/g, " ");
  const byDefault = count({});
  const geometric = count({ initialTemperature: 100, cooling: "geometric" });
  const example = count({ initialTemperature: 2, cooling: "geometric" });

  for (const { temperatures, neighbors } of [byDefault, geometric]) {
    expect(text).toContain(
      `${temperatures} temperatures and ${neighbors} neighbors`,
    );
  }
  expect(text).toContain(`found it with ${example.neighbors} neighbors`);
});
