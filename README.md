# My Black Belt Journey

A single-student progress tracker for the academy's path from Guest Program through
White, Gold, and Purple Belt to First Degree Black Belt.

No build step, no backend. All progress is stored in your browser's `localStorage`.
Use the **Export** / **Import** buttons to back up your progress or move it to another
device/browser.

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
