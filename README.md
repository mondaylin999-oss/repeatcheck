# RepeatCheck

RepeatCheck turns recurring tutor feedback into a checklist and flags conflicting comments instead of quietly picking one side. It runs locally with no paid API key.

WEFARO asks for a tool that works twice, with messy input on the second run. This prototype includes both sample inputs and shows conflict flags on run 2.

## Layout

After you unzip `05-wefaro-repeatcheck.zip`, the project root folder is `repeatcheck/`:

```
repeatcheck/
  README.md
  package.json
  server.js
  lib/analyze.js
  samples/run1-clean.txt
  samples/run2-messy.txt
  scripts/run-demos.js
  data/seed.json
  public/
```

## Run locally

Requires Node.js 18 or newer.

```
cd repeatcheck
npm install
npm start
```

There is no separate build step. Open:

- URL: http://localhost:3105
- Port: 3105

The server prints `RepeatCheck running at http://localhost:3105`.

Optional terminal demo of both runs:

```
cd repeatcheck
npm run demo
```

## Demo workflow

1. The page loads both sample inputs.
2. Click **Run 1: clean sample**. RepeatCheck groups recurring comments into a checklist (thesis, examples, grammar, citations).
3. Click **Run 2: messy sample**. The second input has typos, mixed notes, and contradictions.
4. Confirm the conflict panel flags pairs such as:
   - cut the introduction vs expand the introduction
   - add citations vs remove citations
   - keep examples vs cut examples
   - formal tone vs casual tone
   - fix the conclusion vs leave the conclusion
5. Each conflict drafts one question to ask the tutor. The checklist does not silently choose a side.

Sample files:

- `samples/run1-clean.txt`
- `samples/run2-messy.txt`

## Limits

RepeatCheck uses local keyword and polarity rules. It does not call a cloud model. Unusual phrasing outside the topic list may land in “other comments” instead of a checklist row.

## Stop

Press Ctrl+C in the terminal that is running `npm start`.
