# Mandeep Singh Bhatti: engineering portfolio

A static site (one `index.html` plus a `media/` folder). No build step.

## Publish on GitHub Pages
1. Create a new public repository, e.g. `portfolio` (or `<your-username>.github.io` for a root URL).
2. Upload everything in this folder (keep the `media/` folder structure).
3. In the repo go to **Settings → Pages**, set **Source: Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/portfolio/`.

To update it later, replace `index.html` or files in `media/` and commit.

## Exaggerated 3D version (`3d/`)
A separate scroll-through 3D page. It does not change `index.html`.
- `3d/main.js`: the thirteen scenes, the scroll transitions, the exaggeration dial and the tour buttons.
- `3d/parts.js`: meshes exported from my own STEP files.
- `3d/lib/`: three.js 0.180.0 (MIT), stored here so the page needs no outside server.
