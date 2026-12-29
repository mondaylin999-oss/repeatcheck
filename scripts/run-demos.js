const fs = require("fs");
const path = require("path");
const { analyze } = require("../lib/analyze");

function show(title, file) {
  const text = fs.readFileSync(path.join(__dirname, "..", "samples", file), "utf8");
  const result = analyze(text);
  console.log("\n=== " + title + " ===");
  console.log("Comments parsed:", result.commentCount);
  console.log("Checklist items:", result.checklist.length);
  for (const item of result.checklist) {
    console.log("-", item.action);
  }
  console.log("Conflicts:", result.conflictCount);
  for (const conflict of result.conflicts) {
    console.log("!", conflict.label);
    console.log("  Q:", conflict.question);
  }
}

show("Run 1: clean sample", "run1-clean.txt");
show("Run 2: messy sample", "run2-messy.txt");
