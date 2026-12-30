// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { seededRandom } from "../index.js";
import { renderPages } from "../scripts/pages.mjs";
import { startApp } from "../site/app.js";
import config from "../site/config.json";
import { initTheme } from "../site/theme.js";

const pages = await renderPages(config, "");

const find = (id) => document.getElementById(id);
const textOf = (id) => find(id).textContent.trim();
const cityCount = () => find("markers").children.length;
const routeOf = () => find("route").getAttribute("points");
const lengthOf = () => Number(textOf("length").replace(",", ""));

function change(id, value, type = "input") {
  find(id).value = value;
  find(id).dispatchEvent(new Event(type, { bubbles: true }));
}

function openPage(path = "") {
  const { html } = pages.find((page) => page.path === path);
  document.documentElement.lang = html.match(/<html lang="([^"]+)"/)[1];
  // The tests start the app themselves, so they leave out its script.
  document.body.innerHTML = html.match(/<body>(.*)<script/s)[1];
  initTheme();
  startApp();
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockImplementation(seededRandom(1));
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-GB"]);
  vi.spyOn(location, "assign").mockImplementation(() => {});
  vi.spyOn(location, "replace").mockImplementation(() => {});
  openPage();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("demo", () => {
  test("shortens the route until it is frozen", () => {
    expect(cityCount()).toBe(50);
    expect(routeOf().split(" ")).toHaveLength(50);
    const [route, length] = [routeOf(), lengthOf()];

    find("start").click();
    expect(textOf("start")).toBe("Pause");
    let frames = 0;
    while (textOf("start") === "Pause") {
      vi.advanceTimersToNextFrame();
      frames++;
    }

    // There are 300 steps, one more because the cooling factor is rounded, and one to see the end.
    expect(frames).toBe(302);
    expect(textOf("temperature")).toBe("0.1");
    expect(textOf("length")).toBe(textOf("best-length"));
    expect(lengthOf()).toBeLessThan(length / 3);

    // The next run starts again from the beginning.
    find("start").click();
    expect(textOf("temperature")).toBe("100");
    expect(routeOf()).toBe(route);
  });

  test("can be paused", () => {
    find("start").click();
    vi.advanceTimersToNextFrame();
    find("start").click();
    expect(textOf("start")).toBe("Start");
    const [route, temperature] = [routeOf(), textOf("temperature")];
    vi.advanceTimersToNextFrame();
    expect([routeOf(), textOf("temperature")]).toEqual([route, temperature]);

    find("start").click();
    vi.advanceTimersToNextFrame();
    expect(Number(textOf("temperature"))).toBeLessThan(Number(temperature));
  });

  test("adds a city where the map is clicked", () => {
    vi.spyOn(find("map"), "getBoundingClientRect").mockReturnValue({
      left: 10,
      top: 20,
      width: 300,
      height: 200,
    });
    const click = () =>
      find("map").dispatchEvent(
        new MouseEvent("click", { clientX: 85, clientY: 170 }),
      );

    click();
    expect(cityCount()).toBe(51);
    expect(find("cities").value).toBe("51");
    const city = find("markers").lastElementChild;
    expect([city.getAttribute("cx"), city.getAttribute("cy")]).toEqual([
      "150",
      "300",
    ]);

    change("cities", "150");
    click();
    expect(cityCount()).toBe(150);
  });

  test("keeps the cities when the settings change", () => {
    const places = () =>
      [...find("markers").children].map((city) => city.getAttribute("cx"));
    const before = places();
    change("steps", "500");
    expect(places()).toEqual(before);
    change("cities", "60");
    expect(places().slice(0, 50)).toEqual(before);
    change("cities", "20");
    expect(places()).toEqual(before.slice(0, 20));

    find("new-cities").click();
    expect(cityCount()).toBe(20);
    expect(places()).not.toEqual(before.slice(0, 20));
  });

  test("shows the options for the settings", () => {
    const options = () => new Function(`return ${textOf("options")}`)();
    expect(options()).toEqual({
      initialTemperature: 100,
      freezingTemperature: 0.1,
      cooling: "geometric",
      coolingFactor: 0.02276,
      initialStabilizer: 200,
      stabilizingFactor: 1,
    });

    change("cooling", "linear");
    change("initialTemperature", "50.1");
    change("steps", "100");
    expect(options()).toMatchObject({ cooling: "linear", coolingFactor: 0.5 });
  });
});

describe("settings", () => {
  const storedNames = readFileSync("PRIVACY.md", "utf8").match(
    /simulated_annealling:\w+/g,
  );

  test("are stored under the names in the privacy notice", () => {
    expect(localStorage).toHaveLength(0);
    change("cities", "30");
    change("initialTemperature", "200");
    change("steps", "150");
    change("cooling", "linear");
    find("theme").click();
    change("language", "fr", "change");

    expect({ ...localStorage }).toEqual({
      "simulated_annealling:cities": "30",
      "simulated_annealling:initialTemperature": "200",
      "simulated_annealling:steps": "150",
      "simulated_annealling:cooling": "linear",
      "simulated_annealling:theme": "dark",
      "simulated_annealling:language": "fr",
    });
    expect(Object.keys(localStorage).sort()).toEqual(storedNames.sort());

    openPage();
    expect(cityCount()).toBe(30);
    expect(textOf("temperature")).toBe("200");
    expect(find("steps").value).toBe("150");
    expect(find("cooling").value).toBe("linear");
  });

  test("are ignored if they do not exist", () => {
    localStorage.setItem("simulated_annealling:cooling", "quick");
    localStorage.setItem("simulated_annealling:language", "xx");
    localStorage.setItem("simulated_annealling:theme", "pink");
    openPage();
    expect(find("cooling").value).toBe("geometric");
    expect(find("language").value).toBe("en");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  test("work when the browser blocks storage", () => {
    vi.stubGlobal("localStorage", {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    });
    openPage();
    change("cities", "30");
    expect(cityCount()).toBe(30);
  });
});

test("the theme follows the system until the visitor chooses", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  openPage();
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(find("theme").getAttribute("aria-pressed")).toBe("true");

  find("theme").click();
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(find("theme").getAttribute("aria-pressed")).toBe("false");

  openPage();
  expect(document.documentElement.dataset.theme).toBe("light");
});

describe("language", () => {
  test("sends visitors of the start page on to their own language", () => {
    expect(location.replace).not.toHaveBeenCalled();
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["zh-HK"]);
    openPage();
    expect(location.replace).toHaveBeenLastCalledWith("zh-TW/");

    localStorage.setItem("simulated_annealling:language", "fr");
    openPage();
    expect(location.replace).toHaveBeenLastCalledWith("fr/");
  });

  test("lets visitors stay on a page that they opened or chose", () => {
    openPage("fr/");
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["zh-HK"]);
    localStorage.setItem("simulated_annealling:language", "en");
    openPage();
    expect(location.replace).not.toHaveBeenCalled();
  });

  test("remembers a choice and opens its page", () => {
    change("language", "fr", "change");
    expect(location.assign).toHaveBeenLastCalledWith("./fr/");
    expect(localStorage.getItem("simulated_annealling:language")).toBe("fr");

    openPage("fr/");
    change("language", "ar", "change");
    expect(location.assign).toHaveBeenLastCalledWith("../ar/");
    expect(find("language").value).toBe("fr");

    change("language", "en", "change");
    expect(location.assign).toHaveBeenLastCalledWith("../");
  });

  test("decides how numbers are written", () => {
    openPage("de/");
    expect(textOf("length")).toMatch(/^\d+\.\d{3}$/);
  });
});
