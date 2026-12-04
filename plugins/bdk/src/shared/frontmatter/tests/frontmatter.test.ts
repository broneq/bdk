import { describe, expect, it } from "vitest";

import { readFrontmatter, splitFrontmatter } from "../index.ts";

describe("splitFrontmatter", () => {
  it("splits the block from the body as written", () => {
    expect(splitFrontmatter("---\na: 1\nb: 2\n---\n# Title\r\n")).toEqual({
      yaml: "a: 1\nb: 2",
      body: "# Title\r\n",
    });
  });

  it("accepts a byte order mark, CRLF, blanks after a fence and an empty block", () => {
    expect(splitFrontmatter("\uFEFF--- \r\na: 1\r\n---\t\r\nbody")).toEqual({
      yaml: "a: 1",
      body: "body",
    });
    expect(splitFrontmatter("---\n---\nbody")).toEqual({ yaml: "", body: "body" });
    expect(splitFrontmatter("---\na: 1\n---")).toEqual({ yaml: "a: 1", body: "" });
  });

  it("finds no block without a leading fence or a closing one", () => {
    expect(splitFrontmatter("# Title\n---\na: 1\n---\n")).toBeUndefined();
    expect(splitFrontmatter("---\na: 1\n")).toBeUndefined();
    expect(splitFrontmatter("----\na: 1\n----\n")).toBeUndefined();
  });
});

describe("readFrontmatter", () => {
  it("reads the mapping and the body", () => {
    expect(readFrontmatter("---\nid: x\nn: [1, 2]\n---\ntext\n")).toEqual({
      data: { id: "x", n: [1, 2] },
      body: "text\n",
    });
  });

  it("reads an empty block as an empty mapping", () => {
    expect(readFrontmatter("---\n---\ntext")).toEqual({ data: {}, body: "text" });
  });

  it("names a missing block, YAML that does not parse and YAML that is no mapping", () => {
    expect(readFrontmatter("text")).toEqual({ fault: "missing" });
    expect(readFrontmatter("---\na: [1\n---\n")).toMatchObject({ fault: "yaml" });
    expect(readFrontmatter("---\n- a\n---\n")).toEqual({ fault: "not-mapping" });
    expect(readFrontmatter("---\nplain\n---\n")).toEqual({ fault: "not-mapping" });
  });
});
