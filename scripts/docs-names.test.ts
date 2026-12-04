import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

import { OFF_SITE } from "../docs/.vitepress/repo-links.ts";
import { loadModel } from "./docs-reference/model.ts";
import { checkNames } from "./docs-reference/names.ts";
import { GENERATED, renderReference } from "./docs-reference/render.ts";

// Hand-written pages name only what exists (CONTRIBUTING.md, "Updating the docs"): every
// hand-written page of the site, prose and Mermaid blocks, against the plugin sources.

const DOCS = join(import.meta.dirname, "../docs");

function pages(): Map<string, string> {
  return new Map(
    readdirSync(DOCS, { recursive: true, encoding: "utf8" })
      .map((file) => file.split("\\").join("/"))
      .filter(
        (file) =>
          file.endsWith(".md") &&
          !file.split("/").some((part) => part.startsWith(".") || part === "node_modules") &&
          !OFF_SITE.some((dir) => file.startsWith(`${dir}/`)),
      )
      .sort()
      .map((file): [string, string] => [`docs/${file}`, readFileSync(join(DOCS, file), "utf8")])
      .filter(([, page]) => !page.startsWith(GENERATED)),
  );
}

it("names only skills, agents, commands, settings keys and Reference entries that exist", async () => {
  const model = await loadModel();
  expect(
    checkNames(model, renderReference(model), pages()),
    "Update these pages: they name something the plugins no longer have.",
  ).toEqual([]);
});
