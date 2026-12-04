import { describe, expect, it } from "vitest";
import { sectionOf } from "./site.ts";

describe("sectionOf", () => {
  it("names the plugin and, for bdk, the part of it", () => {
    expect(sectionOf("bdk/guide/install.md")).toEqual({ label: "bdk guide", numbered: true });
    expect(sectionOf("bdk/concepts/e2e.md")).toEqual({ label: "bdk concepts", numbered: true });
    expect(sectionOf("bdk/reference/skills.md")).toEqual({
      label: "bdk reference",
      numbered: false,
    });
  });

  it("labels a small plugin's overview by the plugin and its Reference as such", () => {
    expect(sectionOf("bdk-craft/index.md")).toEqual({ label: "bdk-craft", numbered: true });
    expect(sectionOf("git-identity/reference.md")).toEqual({
      label: "git-identity reference",
      numbered: false,
    });
  });

  it("has no section for the home page or a page outside a plugin", () => {
    expect(sectionOf("index.md")).toBeUndefined();
    expect(sectionOf("other/page.md")).toBeUndefined();
  });
});
