const sample1El = document.getElementById("sample1");
const sample2El = document.getElementById("sample2");
const resultsEl = document.getElementById("results");
const customEl = document.getElementById("custom");
const msgEl = document.getElementById("msg");

let samples = null;

async function boot() {
  const res = await fetch("/api/samples");
  samples = await res.json();
  sample1El.textContent = samples.run1.text;
  sample2El.textContent = samples.run2.text;
  await fetch("/api/reset", { method: "POST" });
  await runSample("run1");
  await runSample("run2");
}

async function runSample(which) {
  const sample = samples[which];
  await analyze({ text: sample.text, label: sample.title, messy: sample.messy });
}

async function analyze(payload) {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    msgEl.textContent = data.error || "Could not analyze that feedback.";
    return;
  }
  msgEl.textContent = `${data.label} finished. ${data.result.conflictCount} conflict(s) flagged.`;
  await renderHistory();
}

async function renderHistory() {
  const res = await fetch("/api/runs");
  const data = await res.json();
  resultsEl.innerHTML = data.runs.map(renderRun).join("");
}

function renderRun(run) {
  const result = run.result;
  const conflicts = result.conflicts.length
    ? result.conflicts
        .map(
          (conflict) => `
        <div class="conflict">
          <h3>Conflict: ${escapeHtml(conflict.label)}</h3>
          <p><strong>One side:</strong> ${conflict.up.map(escapeHtml).join(" / ")}</p>
          <p><strong>Other side:</strong> ${conflict.down.map(escapeHtml).join(" / ")}</p>
          <p><strong>Ask the tutor:</strong> ${escapeHtml(conflict.question)}</p>
        </div>`
        )
        .join("")
    : `<p class="conflict-empty">No conflicting comments in this run.</p>`;

  const checklist = result.checklist
    .map(
      (item) => `
      <div class="item ${item.blockedByConflict ? "blocked" : ""}">
        <span class="badge">${escapeHtml(item.label)}</span>
        ${item.recurring ? '<span class="badge">recurring</span>' : ""}
        ${item.blockedByConflict ? '<span class="badge flag">conflict — do not pick a side</span>' : ""}
        <p>${escapeHtml(item.action)}</p>
        <p class="sources">From: ${item.sources.map(escapeHtml).join(" · ")}</p>
      </div>`
    )
    .join("");

  return `
    <article class="run${run.messy ? " messy-run" : ""}">
      <div class="run-head">
        <h2>${escapeHtml(run.label)}</h2>
        <div class="stats">
          <span class="stat">${result.commentCount} comments</span>
          <span class="stat">${result.recurringCount} recurring checklist rows</span>
          <span class="stat${result.conflictCount ? " flag" : ""}">${result.conflictCount} conflicts</span>
          ${run.messy ? '<span class="stat flag">messy input</span>' : ""}
        </div>
      </div>
      <h3 class="section-label">Conflict flags</h3>
      ${conflicts}
      <h3 class="section-label">Checklist</h3>
      <div class="checklist">${checklist}</div>
    </article>
  `;
}

document.getElementById("run1Btn").addEventListener("click", () => runSample("run1"));
document.getElementById("run2Btn").addEventListener("click", () => runSample("run2"));
document.getElementById("customBtn").addEventListener("click", () =>
  analyze({ text: customEl.value, label: "Custom run", messy: true })
);
document.getElementById("resetBtn").addEventListener("click", async () => {
  await fetch("/api/reset", { method: "POST" });
  resultsEl.innerHTML = "";
  msgEl.textContent = "Run history cleared. Use the sample buttons to demonstrate both runs again.";
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

boot();
