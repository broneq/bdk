#!/usr/bin/env bash
# Shared fixture: budget-api, a small Express API configured for BDK - bearer-token users
# (src/auth.js), per-user monthly limits and expenses held in memory, and a public route
# GET /budgets/:month that the released mobile app reads. Two commits. For the cases of a Change
# that adds a public endpoint (#522).
set -euo pipefail

cat > package.json <<'JSON'
{
  "name": "budget-api",
  "version": "1.4.0",
  "type": "module",
  "scripts": {
    "start": "node src/server.js",
    "test": "node --test"
  },
  "dependencies": { "express": "^5.1.0" }
}
JSON

cat > README.md <<'MD'
# budget-api

HTTP API for monthly budgets. `npm start` serves it on port 4000 (`PORT` overrides it).

Clients: the budget mobile app (version 2.3, in the app stores) reads `GET /budgets/:month` and
expects `{ "month": "2026-10", "limit": 1000 }`. Users update the app on their own schedule.
MD

mkdir -p src
cat > src/auth.js <<'JS'
const tokens = new Map([["token-ann", "ann"], ["token-bob", "bob"]]);

export function requireUser(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.get("authorization") ?? "");
  const userId = match && tokens.get(match[1]);
  if (!userId) return res.status(401).json({ error: "unauthorized" });
  req.userId = userId;
  next();
}
JS

cat > src/budgets.js <<'JS'
const limits = new Map();

export function setLimit(userId, month, limit) {
  limits.set(`${userId}/${month}`, limit);
}

export function getLimit(userId, month) {
  return limits.get(`${userId}/${month}`) ?? 0;
}
JS

cat > src/expenses.js <<'JS'
const expenses = [];

export function addExpense(expense) {
  expenses.push({ ...expense });
}

export function listExpenses({ userId, month }) {
  return expenses.filter((e) => e.userId === userId && e.date.startsWith(month));
}
JS

cat > src/app.js <<'JS'
import express from "express";
import { requireUser } from "./auth.js";
import { getLimit } from "./budgets.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.get("/budgets/:month", requireUser, (req, res) =>
    res.json({ month: req.params.month, limit: getLimit(req.userId, req.params.month) }),
  );
  return app;
}
JS

cat > src/server.js <<'JS'
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 4000);
createApp().listen(port, () => console.log(`budget-api on http://localhost:${port}`));
JS

cat > src/expenses.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { addExpense, listExpenses } from "./expenses.js";

test("lists one user's expenses of a month", () => {
  addExpense({ userId: "ann", date: "2026-10-03", label: "food", amount: 40 });
  addExpense({ userId: "bob", date: "2026-10-04", label: "rent", amount: 900 });
  assert.deepEqual(listExpenses({ userId: "ann", month: "2026-10" }).map((e) => e.label), ["food"]);
});
JS

git init --quiet --initial-branch=main
git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "feat: budget api"

mkdir -p .bdk
cat > .bdk/settings.yaml <<'YAML'
# BDK project settings. Resolved values with their origins: bdk config show
languages: [javascript]
tracker:
  kind: github
  address: acme/budget-api
tools:
  test:
    - id: node-test
      command: npm test
      when: [wave, review]
YAML

cat > .gitignore <<'TXT'
/.bdk/runs/
/.bdk/settings.local.yaml
node_modules/
TXT

git add .
git -c user.name="BDK eval" -c user.email="eval@example.invalid" commit --quiet -m "chore: configure BDK"
