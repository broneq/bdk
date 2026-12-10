<script setup lang="ts">
// The home page, built from the design system's components (Hero, SectionHeader, ServiceCards,
// process steps of ServiceCards with Segments, plain ServiceCards, FinalCTA band, Footer) in their
// markup and classes from ../design-system/components.css. Order: what BDK is, the plugins, the
// bdk workflow, why BDK, how to start.
import { withBase } from "vitepress";

const stages = [
  {
    command: "/bdk:intake",
    title: "Intake",
    text: "Opens a Change from a GitHub issue or an intent and copies its acceptance criteria word for word. Design and plan run it for you.",
    link: "/bdk/concepts/orchestrators#bdk-intake",
  },
  {
    command: "/bdk:design",
    title: "Design",
    text: "For a vague issue or an idea: maps the code, settles the acceptance criteria with you, writes the scenarios and key decisions into the issue.",
    link: "/bdk/concepts/orchestrators#bdk-design",
  },
  {
    command: "/bdk:plan",
    title: "Plan",
    text: "Starts here for an issue with acceptance criteria. Cuts the work into parts one agent each can finish, with the files and criteria of every part.",
    link: "/bdk/concepts/orchestrators#bdk-plan",
  },
  {
    command: "/bdk:execute",
    title: "Execute",
    text: "Builds the parts test-first, one after another in waves, and commits each on the Change's branch.",
    link: "/bdk/concepts/orchestrators#bdk-execute-and-the-bdk-execute-waves-lead",
  },
  {
    command: "/bdk:auto-review",
    title: "Review",
    text: "Reviews the diff, runs your checks, and drives the running product through every scenario as its user would.",
    link: "/bdk/concepts/orchestrators#bdk-auto-review",
    signal: true,
  },
  {
    command: "/bdk:close",
    title: "Close",
    text: "Checks the product against the spec in the issue, opens the pull request, and closes the issue.",
    link: "/bdk/concepts/orchestrators#bdk-close",
  },
];

const reasons = [
  {
    title: "The product, not only the code",
    text: "The review starts your product and uses what the Change promised through its CLI, API or browser.",
    link: "/bdk/concepts/e2e",
  },
  {
    title: "The spec lives in the issue",
    text: "Each Change's issue holds its proposal, scenarios and key decisions, approved at the design gate and closed with the pull request.",
    link: "/bdk/concepts/tracker-specs",
  },
  {
    title: "Autonomy you choose",
    text: "Stop at every design and every finding, or let each stage decide by your policy and record what it decided.",
    link: "/bdk/concepts/gates-and-budgets",
  },
  {
    title: "Everything is a file",
    text: "Every stage writes what it did and starts at its first missing file, so a stopped run picks up where it left off.",
    link: "/bdk/concepts/run-state",
  },
];

const plugins = [
  {
    name: "bdk",
    text: "The workflow: an idea or an issue through design, plan, build and a review that uses your product as its user would, to a pull request.",
    link: "/bdk/guide/",
    cta: "Get started",
  },
  {
    name: "bdk-craft",
    text: "Engineering skills Claude picks up by itself: test-driven development, debugging, refactoring, testing strategy, Mermaid diagrams.",
    link: "/bdk-craft/",
    cta: "See the skills",
  },
  {
    name: "bdk-explain",
    text: "Answers a question about your code, a flow or a concept with an interactive HTML page in your browser.",
    link: "/bdk-explain/",
    cta: "See how it works",
  },
  {
    name: "bdk-skill-kit",
    text: "A deterministic validator for Agent Skills and subagent files that explains every rule it checks.",
    link: "/bdk-skill-kit/",
    cta: "Check your skills",
  },
  {
    name: "git-identity",
    text: "Binds a project to one GitHub account and one commit identity, so every gh call and commit in it uses the right one.",
    link: "/git-identity/",
    cta: "Set it up",
  },
];

/** A plugin of the marketplace documented in its own repository. */
const related = {
  name: "capitan",
  text: "Turns a session into an orchestrator that hands every task to its own agent, git worktree and Herdr workspace.",
  link: "https://github.com/broneq/capitan",
  cta: "On GitHub",
};

const github = "https://github.com/broneq/bdk";

const year = new Date().getFullYear();
</script>

<template>
  <div class="bdk-home">
    <section class="bn-hero bn-grid bdk-dark bdk-hero">
      <div class="container bdk-hero-grid">
        <div class="content fade-in">
          <p class="bn-eyebrow"><span class="pre">//</span><span>Claude Code plugins</span></p>
          <h1>From an idea<br />to a pull request<span class="bn-dot">.</span></h1>
          <p class="lead">
            BDK is a set of Claude Code plugins. Its workflow opens, designs, plans, builds and
            reviews a change, checks the product the way its user would, and keeps the spec of each
            change in its issue. Every stage writes files you can read; every decision can stay
            yours.
          </p>
          <div class="cta-group">
            <a class="bn-btn bn-btn--primary" :href="withBase('/bdk/guide/')"
              >Get started<span class="arr" aria-hidden="true">→</span></a
            >
            <a class="bn-btn bn-btn--secondary" href="#plugins">The plugins</a>
          </div>
          <div class="tags">
            <ul class="bn-tag-list">
              <li><span class="bn-tag">Specs in your issues</span></li>
              <li><span class="bn-tag">E2E as a user</span></li>
              <li><span class="bn-tag">Test-first parts</span></li>
              <li><span class="bn-tag">You start each stage</span></li>
            </ul>
          </div>
        </div>
        <div class="bdk-terminal" aria-label="A session with BDK">
          <p class="bdk-terminal-head"><span class="bn-label">claude</span></p>
          <pre><code><span class="bdk-prompt">&gt;</span> /bdk:setup
<span class="bdk-out">.bdk/settings.yaml written</span>

<span class="bdk-prompt">&gt;</span> /bdk:design "orders export as CSV"
<span class="bdk-out">design approved, issue #42 created</span>
<span class="bdk-out">next: /bdk:plan orders-csv</span>

<span class="bdk-prompt">&gt;</span> /bdk:plan orders-csv
<span class="bdk-out">next: /bdk:execute orders-csv</span>
<span class="bdk-out">...</span>
<span class="bdk-prompt">&gt;</span> /bdk:close orders-csv
<span class="bdk-out">pull request opened</span></code></pre>
        </div>
      </div>
    </section>

    <section id="plugins" class="section">
      <div class="container">
        <header class="bn-section-header">
          <p class="bn-eyebrow"><span class="pre">//</span><span>The plugins</span></p>
          <h2 class="title">
            Five plugins<span class="bn-dot">.</span><span class="muted">Each works alone.</span>
          </h2>
          <p class="subtitle">
            Install <code>bdk</code> for the workflow; add any other when you want it, from the same
            marketplace.
          </p>
        </header>
        <div class="bn-cols bn-cols--3 bdk-plugins">
          <article v-for="plugin in plugins" :key="plugin.name" class="bn-service-card">
            <div class="head">
              <code class="bdk-command">{{ plugin.name }}@bdk</code>
            </div>
            <h3 class="title">{{ plugin.name }}</h3>
            <div class="body">
              <p>{{ plugin.text }}</p>
            </div>
            <a :href="withBase(plugin.link)" class="link">{{ plugin.cta }} →</a>
          </article>
          <article class="bn-service-card bdk-related">
            <div class="head">
              <code class="bdk-command">{{ related.name }}@bdk</code>
              <span class="bn-label">Related</span>
            </div>
            <h3 class="title">{{ related.name }}</h3>
            <div class="body">
              <p>{{ related.text }}</p>
            </div>
            <a :href="related.link" class="link">{{ related.cta }} ↗</a>
          </article>
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <header class="bn-section-header">
          <p class="bn-eyebrow"><span class="pre">//</span><span>The bdk workflow</span></p>
          <h2 class="title">
            Six stages<span class="bn-dot">.</span><span class="muted">One command each.</span>
          </h2>
          <p class="subtitle">
            Start an issue with acceptance criteria at <code>/bdk:plan</code>, a vague issue or an
            idea at <code>/bdk:design</code>; both open the Change through intake. Each stage ends
            by naming the next, and starting it is your approval.
          </p>
        </header>
        <ol class="bn-cols bn-cols--3 bdk-steps">
          <li v-for="(stage, i) in stages" :key="stage.command" class="bn-step">
            <div class="bn-segments" aria-hidden="true">
              <div :class="{ current: stage.signal }"><span class="bar"></span></div>
            </div>
            <article class="bn-service-card">
              <div class="head">
                <span class="num">{{ String(i + 1).padStart(2, "0") }}</span>
                <code class="bdk-command">{{ stage.command }}</code>
              </div>
              <h3 class="title">{{ stage.title }}</h3>
              <div class="body">
                <p>{{ stage.text }}</p>
              </div>
              <a :href="withBase(stage.link)" class="link">How it runs →</a>
            </article>
          </li>
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <header class="bn-section-header">
          <p class="bn-eyebrow"><span class="pre">//</span><span>Why BDK</span></p>
          <h2 class="title">
            Checks the product<span class="bn-dot">.</span
            ><span class="muted">Not only the code.</span>
          </h2>
        </header>
        <div class="bn-cols bn-cols--4">
          <article
            v-for="(reason, i) in reasons"
            :key="reason.title"
            class="bn-service-card bn-service-card--plain"
          >
            <div class="head">
              <span class="num">{{ String(i + 1).padStart(2, "0") }}</span>
            </div>
            <h3 class="title">{{ reason.title }}</h3>
            <div class="body">
              <p>{{ reason.text }}</p>
            </div>
            <a :href="withBase(reason.link)" class="link">Read more →</a>
          </article>
        </div>
      </div>
    </section>

    <section class="bn-final-cta bn-grid">
      <div class="container grid">
        <div>
          <h2>Start in three commands<span class="bn-dot">.</span></h2>
          <p class="intro">
            Add the marketplace, install <code>bdk</code>, then run <code>/bdk:setup</code> in your
            project. It detects your tests, linters and how to start the product.
          </p>
        </div>
        <div class="card">
          <pre class="bdk-install"><code>/plugin marketplace add broneq/bdk
/plugin install bdk@bdk
/bdk:setup</code></pre>
          <a class="bn-btn bn-btn--primary bn-btn--block" :href="withBase('/bdk/guide/install')"
            >Read the install guide<span class="arr" aria-hidden="true">→</span></a
          >
        </div>
      </div>
    </section>

    <footer class="bn-footer bdk-dark bn-grid">
      <div class="container">
        <div class="grid">
          <div>
            <a class="bn-logo" :href="withBase('/')">BDK<span class="dot">.</span></a>
            <p class="tagline">Claude Code plugins that take an idea to a reviewed pull request.</p>
          </div>
          <nav aria-labelledby="bdk-footer-docs">
            <h2 id="bdk-footer-docs" class="head">Plugins</h2>
            <ul>
              <li v-for="plugin in plugins" :key="plugin.name">
                <a :href="withBase(plugin.link)">{{ plugin.name }}</a>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="bdk-footer-project">
            <h2 id="bdk-footer-project" class="head">Project</h2>
            <ul>
              <li><a :href="github">GitHub</a></li>
              <li><a :href="`${github}/tree/main/docs/adr`">Architecture decisions</a></li>
              <li><a :href="`${github}/blob/main/CONTRIBUTING.md`">Contributing</a></li>
            </ul>
          </nav>
        </div>
        <div class="bottom">
          <span>&copy; {{ year }} Przemysław Broniszewski · MIT license</span>
          <a href="https://github.com/broneq/bdk">github.com/broneq/bdk</a>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* The design system's base.css utilities the home page needs, kept to this page. */
.bdk-home :deep(.section) {
  padding-block: var(--section-y);
}

.bdk-home :deep(.section--subtle) {
  background-color: var(--bg-subtle);
  --grid-fade-to: var(--bg-subtle);
}

.bdk-home :deep(.bn-grid--fade) {
  background-image:
    radial-gradient(130% 110% at 100% 0%, transparent 0%, var(--grid-fade-to, var(--bg-page)) 72%),
    linear-gradient(var(--grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
  background-size:
    100% 100%,
    var(--grid-size) var(--grid-size),
    var(--grid-size) var(--grid-size);
}

.bdk-home :deep(.bn-cols) {
  display: grid;
  gap: var(--cols-gap, var(--space-8));
  grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}

.bdk-home :deep(.bn-cols--3) {
  --cols: 3;
}

.bdk-home :deep(.bn-cols--4) {
  --cols: 4;
}

.bdk-home :deep(.fade-in) {
  animation: bnFadeInUp var(--dur-enter) var(--ease-out) both;
}

.bdk-home :deep(.bn-eyebrow) {
  margin: 0;
}

.bdk-home :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.85em;
}

.bdk-home :deep(.bn-section-header .subtitle code) {
  padding: 0.15em 0.4em;
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--fg-default);
}

@media (max-width: 1024px) {
  .bdk-home :deep(.bn-cols--3),
  .bdk-home :deep(.bn-cols--4) {
    --cols: 2;
  }
}

@media (max-width: 768px) {
  .bdk-home :deep(.bn-cols) {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Hero: text on the left, a session on the right instead of a portrait. */
.bdk-hero {
  min-height: auto;
}

.bdk-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--space-16);
  align-items: center;
}

.bdk-hero h1 {
  font-size: clamp(48px, 5.2vw, 84px);
}

.bdk-terminal {
  border: 1px solid var(--line-default);
  border-radius: var(--radius-sm);
  background: var(--bn-ink-950);
}

.bdk-terminal-head {
  padding: 12px 20px;
  border-bottom: 1px solid var(--line-default);
}

.bdk-terminal pre {
  margin: 0;
  padding: 20px;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 14px;
  line-height: 1.7;
  color: var(--fg-default);
}

.bdk-terminal code {
  font-size: inherit;
}

.bdk-prompt {
  color: var(--accent-text);
}

.bdk-out {
  color: var(--fg-muted);
}

@media (max-width: 1024px) {
  .bdk-hero-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Plugin cards: the install name on top; the related plugin, documented elsewhere, set apart. */
.bdk-related {
  border-style: dashed;
  background: transparent;
}

.bdk-plugins .bdk-command,
/* Process steps: the command beside the number. */
.bdk-steps .bdk-command {
  color: var(--fg-muted);
}

.bdk-steps .body p {
  color: var(--fg-body);
}

.bn-service-card .body p {
  color: var(--fg-body);
}

/* Install band: the commands on the ink card. */
.bdk-install {
  margin: 0;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 14px;
  line-height: 1.8;
  color: var(--bn-ink-100);
}

.bn-final-cta .intro code {
  padding: 0.15em 0.4em;
  border-radius: var(--radius-xs);
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

@media (max-width: 768px) {
  .bn-final-cta .grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-10);
  }

  .bn-footer .grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-8);
  }
}
</style>
