const express = require("express");
const fs = require("fs");
const path = require("path");
const { analyze } = require("./lib/analyze");

const PORT = Number(process.env.PORT) || 3105;
const DATA_DIR = path.join(__dirname, "data");
const SEED = path.join(DATA_DIR, "seed.json");
const STORE = path.join(DATA_DIR, "store.json");
const SAMPLE_DIR = path.join(__dirname, "samples");

function load() {
  if (!fs.existsSync(STORE)) fs.copyFileSync(SEED, STORE);
  return JSON.parse(fs.readFileSync(STORE, "utf8"));
}

function save(data) {
  fs.writeFileSync(STORE, JSON.stringify(data, null, 2));
}

function readSample(name) {
  return fs.readFileSync(path.join(SAMPLE_DIR, name), "utf8");
}

const app = express();
app.use(express.json({ limit: "200kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "repeatcheck" });
});

app.get("/api/samples", (_req, res) => {
  res.json({
    run1: {
      id: "run1",
      title: "Run 1: clean sample",
      messy: false,
      text: readSample("run1-clean.txt"),
    },
    run2: {
      id: "run2",
      title: "Run 2: messy sample",
      messy: true,
      text: readSample("run2-messy.txt"),
    },
  });
});

app.get("/api/runs", (_req, res) => {
  res.json(load());
});

app.post("/api/analyze", (req, res) => {
  const text = String(req.body.text || "");
  const label = String(req.body.label || "Custom run").trim();
  const messy = Boolean(req.body.messy);
  if (!text.trim()) {
    return res.status(400).json({ error: "Paste tutor feedback before running RepeatCheck." });
  }
  const result = analyze(text);
  const data = load();
  const run = {
    id: "run-" + Date.now(),
    label,
    messy,
    at: new Date().toISOString(),
    input: text,
    result,
  };
  data.runs.unshift(run);
  data.runs = data.runs.slice(0, 8);
  save(data);
  res.json(run);
});

app.post("/api/reset", (_req, res) => {
  fs.copyFileSync(SEED, STORE);
  res.json({ ok: true });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`RepeatCheck running at http://localhost:${PORT}`);
});
