# My Black Belt Journey

A single-student progress tracker for the academy's path from Guest Program through
White, Gold, and Purple Belt to First Degree Black Belt.

No build step, no backend. All progress is stored in your browser's `localStorage`.
Use the **Export** / **Import** buttons to move your current belt and graduation journal
between browsers. The journal includes stripe counts, graduation dates, notes and
any historical practice snapshots. New exports omit the standalone practice
checklist. Older progress backups can still be imported.

## Running locally

Just open `index.html` in a browser — double-click it, no server required.

To mirror how it'll behave when hosted, you can also serve it locally:

```
npx serve .
# or
python3 -m http.server
```

## Deploying

- **GitHub Pages**: push this folder to a repo and enable Pages for the root of the
  default branch (or `/docs` if you move the files there). No build command needed.
- **Vercel**: import the repo as a project. Framework preset: "Other" / static — no
  build command or output directory override needed.

## Data

Your progress lives only in the browser you're using — clearing site data or switching
browsers/devices means starting over unless you've exported a backup first.

## Site version

The initial version is 0.7.0, based on seven commits. In a new clone, run
`git config --local core.hooksPath .githooks` once to enable automatic versioning.
The pre-commit hook counts staged additions plus deletions, excluding the generated
`version.js`. Under 20 lines bumps the patch, 20–100 bumps the minor, and over
100 bumps the major. Lower numbers reset to zero. Binary changes contribute
zero lines. Commits made through GitHub or with hooks disabled skip the bump.
