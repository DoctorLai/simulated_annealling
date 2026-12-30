import { isSupported, LANGUAGES, matchLanguage, pathOf } from "./languages.mjs";
import { createCity, HEIGHT, startRun, WIDTH } from "./route.js";
import { load, save } from "./storage.js";
import { isDark, toggleTheme } from "./theme.js";

const SVG = "http://www.w3.org/2000/svg";
// At this temperature, the route hardly changes any more.
const FREEZING_TEMPERATURE = 0.1;

const find = (id) => document.getElementById(id);

/**
 * Connects the page to the library.
 */
export function startApp() {
  startLanguage();
  startTheme();
  startDemo();
}

function startTheme() {
  const button = find("theme");
  button.setAttribute("aria-pressed", isDark());
  button.addEventListener("click", () => {
    toggleTheme();
    button.setAttribute("aria-pressed", isDark());
  });
}

function startDemo() {
  const map = find("map");
  const startButton = find("start");
  const cityCount = find("cities");
  const settings = [...document.querySelectorAll("#settings [name]")];

  let cities = [];
  let options;
  let run;
  let frame;
  let isFinished;

  function reset() {
    pause();
    options = readOptions();
    run = startRun(cities, options);
    isFinished = false;

    find("markers").replaceChildren(...cities.map(createMarker));
    find("options").textContent = describe(options);
    for (const control of settings) {
      const value = control.parentElement.querySelector(".value");
      if (value) {
        value.textContent = formatNumber(Number(control.value));
      }
    }
    draw();
  }

  function draw() {
    const { route, length, lengths, bestLength, temperature } = run.getState();
    const steps = Number(find("steps").value);
    const longest = Math.max(...lengths);
    const curve = lengths.map((value, index) => ({
      x: index / steps,
      y: 1 - value / longest,
    }));

    find("route").setAttribute("points", toPoints(route));
    find("curve").setAttribute("points", toPoints(curve));
    map.style.setProperty(
      "--heat",
      `${(100 * temperature) / options.initialTemperature}%`,
    );
    find("temperature").textContent = formatNumber(temperature);
    find("length").textContent = formatNumber(Math.round(length));
    find("best-length").textContent = formatNumber(Math.round(bestLength));
  }

  function step() {
    isFinished = !run.step();
    draw();
    if (isFinished) {
      pause();
    } else {
      frame = requestAnimationFrame(step);
    }
  }

  function start() {
    if (isFinished) {
      reset();
    }
    frame = requestAnimationFrame(step);
    startButton.textContent = startButton.dataset.pause;
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = undefined;
    startButton.textContent = startButton.dataset.start;
  }

  // Keeps the cities that are on the map already.
  function changeCities() {
    cities = cities.slice(0, Number(cityCount.value));
    while (cities.length < Number(cityCount.value)) {
      cities.push(createCity());
    }
    reset();
  }

  for (const control of settings) {
    restore(control);
    control.addEventListener("input", () => {
      save(control.name, control.value);
      changeCities();
    });
  }
  startButton.addEventListener("click", () =>
    frame === undefined ? start() : pause(),
  );
  find("new-cities").addEventListener("click", () => {
    cities = [];
    changeCities();
  });
  map.addEventListener("click", ({ clientX, clientY }) => {
    if (cities.length < Number(cityCount.max)) {
      const { left, top, width, height } = map.getBoundingClientRect();
      cities.push({
        x: ((clientX - left) / width) * WIDTH,
        y: ((clientY - top) / height) * HEIGHT,
      });
      cityCount.value = cities.length;
      reset();
    }
  });
  changeCities();
}

function restore(control) {
  const saved = load(control.name);
  const isKnown = control.options
    ? [...control.options].some(({ value }) => value === saved)
    : saved !== null;
  if (isKnown) {
    control.value = saved;
  }
}

function readOptions() {
  const initialTemperature = Number(find("initialTemperature").value);
  const steps = Number(find("steps").value);
  const cooling = find("cooling").value;
  const coolingFactor =
    cooling === "geometric"
      ? 1 - (FREEZING_TEMPERATURE / initialTemperature) ** (1 / steps)
      : (initialTemperature - FREEZING_TEMPERATURE) / steps;

  return {
    initialTemperature,
    freezingTemperature: FREEZING_TEMPERATURE,
    cooling,
    coolingFactor: Number(coolingFactor.toPrecision(4)),
    initialStabilizer: 4 * Number(find("cities").value),
    stabilizingFactor: 1,
  };
}

function describe(options) {
  const lines = Object.entries(options).map(
    ([name, value]) => `    ${name}: ${JSON.stringify(value)},\n`,
  );
  return `{\n${lines.join("")}  }`;
}

function createMarker({ x, y }) {
  const marker = document.createElementNS(SVG, "circle");
  marker.setAttribute("cx", x);
  marker.setAttribute("cy", y);
  marker.setAttribute("r", 4);
  return marker;
}

function toPoints(points) {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

function formatNumber(value) {
  return value.toLocaleString(document.documentElement.lang, {
    maximumFractionDigits: value < 10 ? 2 : 0,
  });
}

function startLanguage() {
  const select = find("language");
  const current = document.documentElement.lang;
  const saved = load("language");

  // The start page is in English. Visitors who prefer another language go on to its page.
  const preferred = isSupported(saved)
    ? saved
    : matchLanguage(navigator.languages);
  if (current === "en" && preferred !== "en") {
    location.replace(pathOf(preferred));
  }

  select.addEventListener("change", () => {
    const { code } = LANGUAGES.find(
      (language) => language.code === select.value,
    );
    save("language", code);
    // The browser can come back to this page, which should then show its own language.
    select.value = current;
    location.assign((current === "en" ? "./" : "../") + pathOf(code));
  });
}
