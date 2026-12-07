import { useData } from "vitepress";
import { defineComponent, h, nextTick, onMounted, ref, useId, watch } from "vue";
import { straightenEdgeEnds } from "./edge-ends.ts";
import { backSequenceLabels } from "./label-backing.ts";

// A diagram shrinks to the page width, but not below this share of its own width: text stays
// readable and a wide diagram scrolls sideways instead, on phones. On desktop every diagram fits
// at 0.8 or more; `docs:diagram-fit` measures it on the built site.
const minScale = 0.6;

/** A design system token as the page resolves it now, in the current theme. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * Mermaid's base theme in the design system's colors and type: hairline boxes on the raised
 * surface, ink lines, the brand blue only as the accent of notes and highlights. Read from the
 * tokens on every draw, so a theme switch redraws in the other theme's values.
 */
function brandVariables(): Record<string, string> {
  const surface = token("--bg-raised");
  const subtle = token("--bg-subtle");
  const text = token("--fg-default");
  const body = token("--fg-body");
  const line = token("--fg-muted");
  const border = token("--line-strong");
  return {
    darkMode: String(document.documentElement.classList.contains("dark")),
    fontFamily: token("--font-sans"),
    fontSize: "14px",
    background: token("--bg-page"),
    primaryColor: surface,
    primaryTextColor: text,
    primaryBorderColor: border,
    secondaryColor: subtle,
    secondaryTextColor: text,
    secondaryBorderColor: border,
    tertiaryColor: subtle,
    tertiaryTextColor: text,
    tertiaryBorderColor: border,
    lineColor: line,
    textColor: body,
    mainBkg: surface,
    nodeBorder: border,
    clusterBkg: subtle,
    clusterBorder: token("--line-default"),
    edgeLabelBackground: token("--bg-page"),
    titleColor: text,
    actorBkg: surface,
    actorBorder: border,
    actorTextColor: text,
    actorLineColor: line,
    signalColor: body,
    signalTextColor: text,
    labelBoxBkgColor: subtle,
    labelBoxBorderColor: border,
    labelTextColor: text,
    loopTextColor: text,
    noteBkgColor: subtle,
    noteBorderColor: token("--accent"),
    noteTextColor: text,
    activationBkgColor: subtle,
    activationBorderColor: border,
    sequenceNumberColor: token("--fg-on-accent"),
  };
}

/**
 * Draws one diagram from the URI-encoded `code` that the `mermaid` fence rule writes. Until the
 * diagram is drawn (and without JavaScript) the source shows as code. Mermaid loads only in the
 * browser and only on pages with a diagram; the diagram is drawn again when the theme changes.
 */
export default defineComponent({
  name: "Mermaid",
  props: { code: { type: String, required: true } },
  setup(props) {
    const { isDark } = useData();
    const source = decodeURIComponent(props.code);
    const id = `mermaid-${useId()}`;
    const root = ref<HTMLElement>();
    const svg = ref("");
    const error = ref("");
    let drawn = 0;

    async function draw(): Promise<void> {
      const attempt = ++drawn;
      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: brandVariables(),
          // Wrapping off: a label line wider than the wrapping width breaks at any hyphen that
          // fits (`/bdk:implement-` / `part`), so a label breaks only at its author's <br/>. The
          // mermaid blocks test keeps those lines short and the width the same for every page.
          // Edge labels ignore this width; `brand.css` lifts their 200 px cap.
          flowchart: { wrappingWidth: 10000 },
          // Mermaid lays flowcharts out with ELK. Its default node placement (Brandes-Koepf,
          // balanced) puts a node and the label of the edge into it off each other's line, so
          // edges jog before their arrowheads, and a label of one edge of a two-way pair lands
          // on the other edge. Unaligned placement draws those edges straight; measured on
          // every flowchart of the site in #497, it keeps every diagram within the column.
          elk: { nodePlacementAlignment: "NONE" },
          // Sequence wrapping cuts a word wider than its box into pieces with a hyphen of its
          // own (`/bdk:pr-rev-` / `iew`); off, a text breaks only at <br/>. The tighter layout
          // (Mermaid's defaults: 150 px boxes, 50 px gaps and side margins) lets a diagram of
          // four or five lifelines fit the content column. The same test rejects a block that
          // sets its own configuration. A block label (`alt`, `loop`, ...) wider than its block
          // is still broken by Mermaid whatever `wrap` says; `docs:diagram-fit` fails on it.
          sequence: {
            wrap: false,
            width: 96,
            actorMargin: 10,
            noteMargin: 8,
            diagramMarginX: 8,
          },
        });
        // render() draws a syntax error as a diagram of its own; parse() throws it instead, so
        // the reader gets the error with the source.
        await mermaid.parse(source);
        // Mermaid sizes the labels in a scratch element inside `root`, so the page styles that
        // apply to the drawn diagram apply to the measurement too, and no label is cut off.
        const { svg: result } = await mermaid.render(id, source, root.value);
        // A theme switch during the render started a newer one; its result wins.
        if (attempt === drawn) {
          svg.value = result;
          error.value = "";
          await nextTick();
          const drawing = root.value?.querySelector("svg");
          if (drawing) {
            drawing.style.minWidth = `${String(Math.round(drawing.viewBox.baseVal.width * minScale))}px`;
            // Mermaid draws sequence texts with no background, so lifelines and frame lines
            // would run through them; measured in the DOM, so only once the SVG is in it.
            if (drawing.getAttribute("aria-roledescription") === "sequence") {
              backSequenceLabels(drawing);
            }
            // ELK spreads the edges into one node over its side and bends each to its spot
            // just before the arrowhead; measured too, so also only once the SVG is in the DOM.
            if (drawing.getAttribute("aria-roledescription") === "flowchart-v2") {
              straightenEdgeEnds(drawing);
            }
          }
        }
      } catch (reason) {
        if (attempt === drawn) {
          error.value = reason instanceof Error ? reason.message : String(reason);
        }
      }
    }

    onMounted(draw);
    watch(isDark, draw);

    return () => {
      if (svg.value && !error.value) {
        return h("div", { ref: root, class: "mermaid", innerHTML: svg.value });
      }
      return h("div", { ref: root, class: "mermaid mermaid-source" }, [
        error.value ? h("p", { class: "mermaid-error" }, `Diagram error: ${error.value}`) : null,
        h("pre", h("code", source)),
      ]);
    };
  },
});
