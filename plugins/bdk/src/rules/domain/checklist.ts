// The rule items of a run's checklist (`docs/bdk/concepts/rules.md`, "The rules checklist"): one
// item per selected rule, its check the rule's bold lead and first sentence. Pure.

/** A part id of a plan, `01`; the item ids of a part start with it. */
export const PART = /^\d{2}$/;

/** A first sentence longer than this is cut at its first clause break. */
const LONG = 160;
const BREAKS = ["; ", ": ", " - "];

/** The sentence up to its first clause break outside parentheses and code, when it is long. */
function shortened(sentence: string): string {
  if (sentence.length <= LONG) return sentence;
  let depth = 0;
  let code = false;
  for (let at = 0; at < sentence.length; at += 1) {
    const char = sentence[at];
    if (char === "`") code = !code;
    else if (char === "(" && !code) depth += 1;
    else if (char === ")" && !code) depth = Math.max(0, depth - 1);
    else if (depth === 0 && !code && BREAKS.some((mark) => sentence.startsWith(mark, at))) {
      return sentence.slice(0, at).trim();
    }
  }
  return sentence;
}

/** The check of a rule: `Lead: first sentence`, or the first sentence of a rule without a lead. */
export function checkOf(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const lead = /^\*\*(.+?)\*\*\s*(.*)$/.exec(flat);
  const title = lead?.[1]?.replace(/[.:]$/, "").trim();
  const rest = lead === null ? flat : (lead[2] ?? "");
  const sentence = shortened(rest.split(/(?<=[.!?])\s+(?=[A-Z`*"(])/)[0]?.trim() ?? "");
  if (title === undefined || title === "") return sentence;
  return sentence === "" ? title : `${title}: ${sentence}`;
}

/** The item id of a rule: `<part>.<rule id>` for a part, the rule id alone without one. */
export function itemId(rule: string, part: string | undefined): string {
  return part === undefined ? rule : `${part}.${rule}`;
}
