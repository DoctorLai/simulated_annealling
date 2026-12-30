import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

// npm hands its own options to scripts. Without them, these tests also pass when they run as part
// of "npm publish --dry-run".
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("npm_")),
);

// Installs the package like a user would, which shows whether it contains every file it needs.
let project;
let files;

const run = (command, args, cwd = project) =>
  execFileSync(command, args, { cwd, env, encoding: "utf8" });

beforeAll(async () => {
  project = await mkdtemp(join(tmpdir(), "simulated_annealling-"));
  await writeFile(join(project, "package.json"), "{}");
  // npm 12 prints an object with the name of the package as the key, and older versions an array.
  const [{ filename, files: packed }] = Object.values(
    JSON.parse(
      run("npm", ["pack", "--json", "--pack-destination", project], "."),
    ),
  );
  files = packed.map(({ path }) => path).sort();
  run("npm", ["install", "--offline", "--no-audit", "--no-fund", filename]);
}, 60_000);

afterAll(() => rm(project, { recursive: true, force: true }));

test("contains the library, its types and nothing else", () => {
  expect(files).toEqual([
    "LICENSE",
    "README.md",
    "index.d.ts",
    "index.js",
    "package.json",
  ]);
});

test("can be required", () => {
  const code = `
    const { SimulatedAnnealing, anneal, seededRandom } = require("simulated_annealling");
    console.log(typeof SimulatedAnnealing, typeof anneal, typeof seededRandom);
  `;
  expect(run(process.execPath, ["-e", code])).toBe(
    "function function function\n",
  );
});

test("can be imported, with named exports", () => {
  const code = `
    import { SimulatedAnnealing, anneal, seededRandom } from "simulated_annealling";
    console.log(typeof SimulatedAnnealing, typeof anneal, typeof seededRandom);
  `;
  expect(run(process.execPath, ["--input-type=module", "-e", code])).toBe(
    "function function function\n",
  );
});

test("installs no other packages", () => {
  const { dependencies } = JSON.parse(run("npm", ["ls", "--all", "--json"]));
  expect(Object.keys(dependencies)).toEqual(["simulated_annealling"]);
  expect(dependencies.simulated_annealling.dependencies).toBeUndefined();
});

test("sample.js runs in a copy of the repository", () => {
  const output = run(process.execPath, ["sample.js"], ".");
  const [best, last] = output.match(/-?\d+\.\d+/g).map(Math.abs);
  expect(best).toBeCloseTo(4, 1);
  expect(last).toBeCloseTo(4, 0);
});
