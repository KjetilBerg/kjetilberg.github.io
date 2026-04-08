# Kjetil's Static Library // libksl.a  (alt2)

An alternate take on the static library: a CRT-green terminal with each project
compiled into an "artifact" (`name.a`). Recruiter-friendly up front, with a
small bug-hunting minigame hidden in plain sight.

## Files

```
index.html      // markup: top bar, hero, grid, cli, modal, bug sprite
styles.css      // phosphor / amber palette, CRT scanlines, tile styling
app.js          // tiles, keyboard nav, cli, typing hero, bug game
projects.json   // project list (title / year / tag / description / repo / demo)
```

## Adding a project

Append an object to `projects.json`. Only `title` and `description` are
strictly required.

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

## Interaction map

- **Mouse / touch:** click any tile to open the man-page style detail view.
- **Keyboard:** `← ↑ → ↓` move the cursor, `Enter` opens, `Esc` closes.
- **`/`** focuses the command line at the bottom.
- **Commands:** `help`, `ls`, `whoami`, `cat <name>`, `run <name>`, `hint`,
  `clear`, `make secret`, `sudo`. The cli has `↑`/`↓` history.
- **The bug:** every 10–20 seconds a small amber bug scuttles across the
  screen. Click it to catch it. Three catches unseal the hidden
  `_classified.a` artifact — an easter-egg card that invites the visitor to
  get in touch.

The game is entirely optional. A recruiter who never reads this file still
sees a clean, keyboard-navigable catalogue with clear links out.

## Running locally

`app.js` fetches `projects.json`, so serve the folder over HTTP:

```bash
python -m http.server 8080
# or: npx serve .
```

Then open `http://localhost:8080/`.

## Deploy to GitHub Pages

1. Commit these files to a repo (root or a subfolder).
2. Settings → Pages → **Deploy from a branch**, choose `main` / root.
3. The site publishes at `https://<user>.github.io/<repo>/`.

No build step, no dependencies.
