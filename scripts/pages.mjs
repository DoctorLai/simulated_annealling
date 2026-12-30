// Renders the pages of the website. Every language gets a page of its own, so that search engines
// find the translated text. The documentation and the privacy notice are made from the Markdown
// files, so that there is only one version of them.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Marked } from "marked";
import { getHeadingList, gfmHeadingId } from "marked-gfm-heading-id";
import { LANGUAGES, pathOf } from "../site/languages.mjs";

const read = (path) => readFile(join(import.meta.dirname, "..", path), "utf8");

const { homepage, keywords } = JSON.parse(await read("package.json"));
const REPOSITORY =
  "https://github.com/DoctorLai/simulated_annealling/blob/main/";

const DOCUMENTS = {
  "README.md": {
    path: "docs.html",
    hasContents: true,
    title: "Documentation of simulated_annealling",
    description:
      "How to solve optimization problems with simulated annealing in JavaScript: installation, examples, all options and how to choose them.",
  },
  "PRIVACY.md": {
    path: "privacy.html",
    title: "Privacy notice of simulated_annealling",
    description:
      "What the simulated_annealling package and its website do with your data.",
  },
};

/**
 * Returns the path and the HTML of every page.
 */
export async function renderPages(config, version) {
  const layout = await read("site/layout.html");
  const demo = await read("site/demo.html");
  const pages = [];

  function addPage(path, messages, values) {
    const { tags, notices } = renderServices(config, messages);
    const page = {
      ...messages,
      root: path.includes("/") ? "../" : "./",
      url: homepage + path,
      keywords: escapeHtml(keywords.join(", ")),
      services: tags,
      notices,
      revision: version,
      ...values,
    };
    const body = values.body ?? fill(demo, page);
    pages.push({ path, html: fill(layout, { ...page, body }) });
  }

  for (const { code, dir = "ltr" } of LANGUAGES) {
    const messages = await readMessages(code);
    addPage(pathOf(code), messages, {
      lang: code,
      dir,
      description: `${messages.tagline} ${messages.about}`,
      alternates: renderAlternates(),
      languageOptions: renderLanguageOptions(code),
    });
  }

  const english = await readMessages("en");
  for (const [source, document] of Object.entries(DOCUMENTS)) {
    const { path, title, description, hasContents } = document;
    const content = renderMarkdown(await read(source), hasContents);
    addPage(path, english, {
      lang: "en",
      dir: "ltr",
      title,
      description,
      alternates: "",
      body: `<nav><a href="./">${english.title}</a></nav>\n    <main>${content}</main>`,
    });
  }

  return pages;
}

export function renderSitemap(pages) {
  const urls = pages.map(
    ({ path }) => `  <url><loc>${homepage}${path}</loc></url>\n`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}</urlset>
`;
}

// The Google services that site/config.json turns on, each with a notice and a way to opt out.
function renderServices({ analytics, adsense }, messages) {
  const services = [];

  if (analytics.enabled) {
    services.push({
      tag: `<script async src="${analytics.src}"></script>`,
      notice: messages.analyticsNotice,
      optOut: "https://tools.google.com/dlpage/gaoptout",
    });
  }
  if (adsense.enabled) {
    if (!/^ca-pub-\d{16}$/.test(adsense.client)) {
      throw new Error(
        `site/config.json: "${adsense.client}" is not an AdSense client ID`,
      );
    }
    services.push({
      tag: `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsense.client}" crossorigin="anonymous"></script>`,
      notice: messages.adsNotice,
      optOut: "https://adssettings.google.com/",
    });
  }

  return {
    tags: services.map(({ tag }) => tag).join("\n    "),
    notices: services
      .map(
        ({ notice, optOut }) =>
          `<p>${notice} <a href="${optOut}">${messages.optOut}</a></p>`,
      )
      .join("\n      "),
  };
}

// Tells search engines about the same page in the other languages.
function renderAlternates() {
  const alternates = LANGUAGES.map(({ code }) => [code, code]);
  alternates.push(["x-default", "en"]);
  return alternates
    .map(
      ([hreflang, code]) =>
        `<link rel="alternate" hreflang="${hreflang}" href="${homepage}${pathOf(code)}" />`,
    )
    .join("\n    ");
}

function renderLanguageOptions(current) {
  return LANGUAGES.map(({ code, name }) => {
    const selected = code === current ? " selected" : "";
    return `<option value="${code}" lang="${code}"${selected}>${name}</option>`;
  }).join("\n        ");
}

function renderMarkdown(text, hasContents) {
  const markdown = new Marked(gfmHeadingId(), {
    // Links between files lead to the page made from the file, or to the file on GitHub. The
    // images are in site/, and the build puts them next to the pages.
    walkTokens(token) {
      if (token.type === "image") {
        token.href = token.href.replace(/^site\//, "");
      } else if (token.type === "link" && !/^(\w+:|#)/.test(token.href)) {
        token.href =
          DOCUMENTS[token.href]?.path ?? `${REPOSITORY}${token.href}`;
      }
    },
  });
  // The badges at the top of the README are for GitHub.
  const html = markdown.parse(text.replace(/\[!\[[\s\S]*?<\/details>/, ""));
  if (!hasContents) {
    return html;
  }

  const contents = getHeadingList()
    .filter(({ level }) => level === 2 || level === 3)
    .map(
      ({ id, level, text }) =>
        `<li class="level-${level}"><a href="#${id}">${text}</a></li>\n`,
    )
    .join("");
  return html.replace("<h2", `<ul class="contents">\n${contents}</ul>\n<h2`);
}

async function readMessages(code) {
  const messages = JSON.parse(await read(`site/lang/${code}.json`));
  return Object.fromEntries(
    Object.entries(messages).map(([key, text]) => [key, escapeHtml(text)]),
  );
}

function escapeHtml(text) {
  return text.replace(
    /[&<>"]/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

function fill(template, values) {
  return template.replace(/{{(\w+)}}/g, (placeholder, name) => {
    if (values[name] === undefined) {
      throw new Error(`The website has no text for ${placeholder}`);
    }
    return values[name];
  });
}
