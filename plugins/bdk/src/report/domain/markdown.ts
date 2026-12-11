// The Markdown of the run files as HTML for the summary page (#551): headings, paragraphs,
// nested lists, fenced code, tables, inline code, bold, italic and links. Every text is escaped
// first, so a run file never injects markup; a link keeps its target only for http(s). Pure.

/** Text as HTML character data or attribute value. */
export function escape(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** One line of Markdown inline syntax as HTML. */
export function inline(text: string): string {
  const out: string[] = [];
  const pattern = /(`+)([\s\S]*?[^`])\1(?!`)|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let at = 0;
  for (const match of text.matchAll(pattern)) {
    out.push(emphasis(escape(text.slice(at, match.index))));
    if (match[2] !== undefined) out.push(`<code>${escape(match[2].trim())}</code>`);
    else {
      const label = emphasis(escape(match[3] ?? ""));
      const href = match[4] ?? "";
      out.push(/^https?:\/\//.test(href) ? `<a href="${escape(href)}">${label}</a>` : label);
    }
    at = match.index + match[0].length;
  }
  out.push(emphasis(escape(text.slice(at))));
  return out.join("");
}

function emphasis(html: string): string {
  return html
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w*])\*(?=\S)([^*]+?)(?<=\S)\*(?![\w*])/g, "$1<em>$2</em>")
    .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, "<del>$1</del>");
}

const BULLET = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

interface ListItem {
  readonly indent: number;
  readonly ordered: boolean;
  readonly text: string;
}

/** List items as nested lists; an item indented deeper than the one before nests under it. */
function list(items: readonly ListItem[]): string {
  const out: string[] = [];
  const open: { indent: number; tag: string }[] = [];
  for (const item of items) {
    const tag = item.ordered ? "ol" : "ul";
    while (open.length > 0 && (open.at(-1)?.indent ?? 0) > item.indent) {
      out.push(`</li></${open.pop()?.tag ?? "ul"}>`);
    }
    const top = open.at(-1);
    if (top === undefined || item.indent > top.indent) {
      out.push(`<${tag}>`);
      open.push({ indent: item.indent, tag });
    } else out.push("</li>");
    out.push(`<li>${inline(item.text)}`);
  }
  while (open.length > 0) out.push(`</li></${open.pop()?.tag ?? "ul"}>`);
  return out.join("");
}

function cells(line: string): string[] {
  const inner = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|"));
}

const DIVIDER = /^\s*\|?(\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/;

/** A Markdown document as HTML; the frontmatter between the first `---` lines is dropped. */
export function markdown(source: string): string {
  let lines = source.replace(/\r\n?/g, "\n").split("\n");
  if (lines[0] === "---") {
    const end = lines.indexOf("---", 1);
    if (end !== -1) lines = lines.slice(end + 1);
  }
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const fence = /^\s*(`{3,}|~{3,})\s*([\w-]*)/.exec(line);
    if (fence !== null) {
      const marker = fence[1] ?? "```";
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith(marker)) {
        body.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      out.push(`<pre><code>${escape(body.join("\n"))}</code></pre>`);
      continue;
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading !== null) {
      // The page holds its own h1 and h2: a run file's headings start at h3.
      const level = Math.min(6, (heading[1]?.length ?? 1) + 2);
      out.push(`<h${String(level)}>${inline(heading[2] ?? "")}</h${String(level)}>`);
      i += 1;
      continue;
    }
    if (line.trimStart().startsWith("|") && DIVIDER.test(lines[i + 1] ?? "")) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trimStart().startsWith("|")) {
        rows.push(cells(lines[i] ?? ""));
        i += 1;
      }
      out.push(
        `<table><thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead><tbody>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`,
      );
      continue;
    }
    if (BULLET.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        const bullet = BULLET.exec(current);
        if (bullet !== null) {
          items.push({
            indent: bullet[1]?.length ?? 0,
            ordered: /\d/.test(bullet[2] ?? ""),
            text: bullet[3] ?? "",
          });
        } else if (current.trim() !== "" && /^\s+/.test(current) && items.length > 0) {
          const last = items.pop();
          if (last !== undefined) items.push({ ...last, text: `${last.text} ${current.trim()}` });
        } else break;
        i += 1;
      }
      out.push(list(items));
      continue;
    }
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length) {
      const current = lines[i] ?? "";
      if (current.trim() === "" || BULLET.test(current) || /^(#{1,6}\s|\s*(```|~~~))/.test(current))
        break;
      paragraph.push(current.trim());
      i += 1;
    }
    const quote = paragraph.every((each) => each.startsWith(">"));
    const text = paragraph.map((each) => (quote ? each.replace(/^>\s?/, "") : each)).join(" ");
    out.push(quote ? `<blockquote><p>${inline(text)}</p></blockquote>` : `<p>${inline(text)}</p>`);
  }
  return out.join("\n");
}
