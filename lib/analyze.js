const TOPICS = [
  {
    id: "thesis",
    label: "Thesis / claim",
    keywords: ["thesis", "claim", "argument"],
  },
  {
    id: "introduction",
    label: "Introduction",
    keywords: ["introduction", "intro", "opening"],
  },
  {
    id: "examples",
    label: "Examples",
    keywords: ["example", "examples", "case study"],
  },
  {
    id: "citations",
    label: "Citations",
    keywords: ["citation", "citations", "cite", "citaiton", "citaitons", "reference", "references"],
  },
  {
    id: "grammar",
    label: "Grammar",
    keywords: ["grammar", "grammer", "spelling", "subject-verb", "typo"],
  },
  {
    id: "tone",
    label: "Tone",
    keywords: ["tone", "formally", "formal", "casual", "casually"],
  },
  {
    id: "conclusion",
    label: "Conclusion",
    keywords: ["conclusion", "ending"],
  },
  {
    id: "headings",
    label: "Headings",
    keywords: ["heading", "headings", "methods"],
  },
];

const INCREASE = [
  "add",
  "more",
  "include",
  "expand",
  "increase",
  "keep",
  "need",
  "needed",
  "missing",
  "fix",
  "check",
  "clearer",
  "another",
  "at least",
  "still vague",
  "still wrong",
  "formally",
  "formal",
];

const DECREASE = [
  "remove",
  "cut",
  "drop",
  "less",
  "fewer",
  "delete",
  "too many",
  "too long",
  "dont",
  "don't",
  "do not",
  "no citations",
  "not needed",
  "leave",
  "ignore",
  "fine",
  "casual",
  "casually",
];

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[’]/g, "'");
}

function splitComments(text) {
  const rawLines = String(text || "").replace(/\r/g, "").split("\n");
  const comments = [];
  for (const raw of rawLines) {
    let line = raw.trim();
    if (!line) continue;
    const lowered = normalize(line);
    if (
      /^(essay draft|ok so um|feedback dump|tutor comments)/.test(lowered) &&
      line.length < 90
    ) {
      continue;
    }
    line = line.replace(/^[-*•\d.)\s]+/, "").trim();
    if (line.length < 8) continue;
    comments.push(line);
  }
  return comments;
}

function topicsFor(comment) {
  const text = normalize(comment);
  return TOPICS.filter((topic) => topic.keywords.some((keyword) => text.includes(keyword)));
}

function polarityFor(comment, topicId) {
  const text = normalize(comment);
  let up = INCREASE.some((word) => text.includes(word));
  let down = DECREASE.some((word) => text.includes(word));

  if (topicId === "tone") {
    if (/\bformal/.test(text)) up = true;
    if (/\bcasual/.test(text)) down = true;
  }
  if (topicId === "introduction" && /too long/.test(text)) down = true;
  if (topicId === "examples" && /keep them/.test(text)) up = true;
  if (topicId === "citations" && /no citations/.test(text)) down = true;
  if (topicId === "conclusion" && /(dont|don't|do not) touch/.test(text)) down = true;
  if (topicId === "headings" && /already there|ignore/.test(text)) down = true;
  if (topicId === "grammar") {
    up = true;
    down = false;
  }
  if (topicId === "thesis") {
    up = true;
    down = false;
  }

  if (up && down) {
    if (topicId === "tone" && /\bformal/.test(text) && !/\bcasual/.test(text)) return "up";
    if (topicId === "tone" && /\bcasual/.test(text) && !/\bformal/.test(text)) return "down";
    if (down && !/\b(add|include|expand|keep)\b/.test(text)) return "down";
    if (up && !/\b(remove|cut|drop|delete)\b/.test(text)) return "up";
  }
  if (down && !up) return "down";
  if (up && !down) return "up";
  if (up && down) return "mixed";
  return "neutral";
}

function questionFor(topic, upComments, downComments) {
  const left = upComments[0];
  const right = downComments[0];
  return `Tutor notes disagree on ${topic.label.toLowerCase()}: “${left}” vs “${right}”. Which instruction should the next draft follow?`;
}

function analyze(text) {
  const comments = splitComments(text);
  const tagged = comments.map((comment, index) => {
    const topics = topicsFor(comment);
    return {
      id: "c" + (index + 1),
      text: comment,
      topics: topics.map((topic) => topic.id),
      polarities: Object.fromEntries(topics.map((topic) => [topic.id, polarityFor(comment, topic.id)])),
    };
  });

  const checklist = [];
  const conflicts = [];
  const other = [];

  for (const topic of TOPICS) {
    const related = tagged.filter((comment) => comment.topics.includes(topic.id));
    if (!related.length) continue;
    const up = related.filter((comment) => comment.polarities[topic.id] === "up");
    const down = related.filter((comment) => comment.polarities[topic.id] === "down");
    const recurring = related.length >= 2;

    if (up.length && down.length) {
      conflicts.push({
        topic: topic.id,
        label: topic.label,
        up: up.map((comment) => comment.text),
        down: down.map((comment) => comment.text),
        comments: related.map((comment) => comment.text),
        question: questionFor(
          topic,
          up.map((comment) => comment.text),
          down.map((comment) => comment.text)
        ),
      });
      checklist.push({
        topic: topic.id,
        label: topic.label,
        action: `Hold: resolve the ${topic.label.toLowerCase()} conflict before editing.`,
        recurring,
        blockedByConflict: true,
        sources: related.map((comment) => comment.text),
      });
      continue;
    }

    const direction = down.length ? "reduce or drop" : "revise";
    checklist.push({
      topic: topic.id,
      label: topic.label,
      action: recurring
        ? `Recurring: ${direction} ${topic.label.toLowerCase()} (${related.length} comments).`
        : `Check ${topic.label.toLowerCase()}.`,
      recurring,
      blockedByConflict: false,
      sources: related.map((comment) => comment.text),
    });
  }

  for (const comment of tagged) {
    if (!comment.topics.length) other.push(comment.text);
  }

  return {
    commentCount: comments.length,
    comments: tagged,
    checklist,
    conflicts,
    other,
    conflictCount: conflicts.length,
    recurringCount: checklist.filter((item) => item.recurring).length,
  };
}

module.exports = { analyze, splitComments };
