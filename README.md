# Kjetil's Static Library // libksl.a

A CRT terminal portfolio. Each project is presented as a compiled
artifact (`name.a`) in an archive - browsable by mouse, keyboard, or
command line. Check it out at [GitHub Pages](https://kjetilberg.github.io/ksl/).

> **Note:** nothing here is actually compiled or linked. `.a` is the
> aesthetic, not the build system.

## Adding a project

Projects are defined in `projects.json`. They are formatted according to the following schema. Only `title` and `description` are strictly required.

```json
{
  "title": "Your Thing",
  "year":  "2026",
  "tag":   "tool",
  "description": "Short blurb.",
  "repo":  "https://github.com/you/thing",
  "demo":  "https://you.github.io/thing/"
}
```

## Interactions

- **Mouse / touch:** click any tile to open the man-page style detail view.
- **Keyboard:** `← ↑ → ↓` move the cursor, `Enter` opens, `Esc` closes.
- **CLI:** `/` focuses the command line at the bottom. Use `help` for a list of commands. The CLI has a few secrets, so experiment with it! It also supports command history with `↑`/`↓`.
- **Hidden artifact:** one tile in the archive is sealed. The CLI will walk you through resolving it (try `make secret`) - or use the Konami code.

## Running locally

`app.js` fetches `projects.json`, so serve the folder over HTTP:

```bash
python -m http.server 8080
# or: npx serve .
```

Then open `http://localhost:8080/`.