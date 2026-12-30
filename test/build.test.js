import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import * as esbuild from "esbuild";
import { afterAll, beforeAll, expect, test } from "vitest";
import packageJson from "../package.json";
import { build } from "../scripts/build.mjs";

let output;

beforeAll(async () => {
  output = await mkdtemp(join(tmpdir(), "simulated_annealling-"));
  await build(output);
});

afterAll(() => rm(output, { recursive: true, force: true }));

test("the site shows the date and the commit it was built from", async () => {
  const html = await readFile(join(output, "index.html"), "utf8");
  expect(html).toMatch(
    /<bdi id="version">\d{4}-\d\d-\d\d \([0-9a-f]{7,}\)<\/bdi>/,
  );
});

test("every link and file of the site exists", async () => {
  const files = await readdir(output, { recursive: true });
  const contents = new Map();
  for (const page of files.filter((file) => file.endsWith(".html"))) {
    contents.set(page, await readFile(join(output, page), "utf8"));
  }

  const missing = [];
  for (const [page, html] of contents) {
    for (const [, target] of html.matchAll(/ (?:src|href)="([^"]+)"/g)) {
      const { href, hash } = new URL(target, packageJson.homepage + page);
      if (href.startsWith(packageJson.homepage)) {
        const file = href
          .slice(packageJson.homepage.length)
          .replace(/#.*/, "")
          .replace(/(^|\/)$/, "$1index.html");
        const exists = hash
          ? contents.get(file)?.includes(` id="${hash.slice(1)}"`)
          : files.includes(file);
        if (!exists) {
          missing.push(`${page}: ${target}`);
        }
      }
    }
  }
  expect(contents.size).toBeGreaterThan(25);
  expect(missing).toEqual([]);
});

test("the library can be bundled for browsers", async () => {
  const { outputFiles } = await esbuild.build({
    stdin: {
      contents: `
        import { anneal } from "./index.js";
        result = anneal({ initial: 9, neighbor: (x) => x - 1, energy: Math.abs });
      `,
      resolveDir: ".",
    },
    bundle: true,
    platform: "browser",
    write: false,
  });
  // A new context has no Node.js functions, such as require.
  const context = { result: undefined };
  runInNewContext(outputFiles[0].text, context);
  expect(context.result).toEqual({ solution: 0, energy: 0 });
});
