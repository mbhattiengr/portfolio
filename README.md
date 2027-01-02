# Mandeep Singh Bhatti: engineering portfolio

A static site with no build step. Live at https://mbhattiengr.github.io/portfolio/

## Pages
- `index.html`: Home. A 3D cutter engraves the name, then the intro and stats, then the 19-stop tour, career path and contact. Stops are 3D scenes, large real photos, or both, and each links to its write-up.
- `work.html`: Work. Every project, from shop jobs to my own builds and the bike. Each one has its own link, such as `work.html#rfq`.
- `labs.html`: Labs. The SAE aircraft material study and three mechanical tests, with data and charts.

## Shared files
- `assets/site.css`: colors, type, grid and layout for Work and Labs.
- `assets/site.js`: sliders, the RFQ calculator, the wing spar chart, photo zoom.
- `assets/charts.js`: the impact, creep and bend charts, with the lab readings.
- `assets/home.js`, `assets/home.css`: the Home page. 3D scenes, scroll transitions, exaggeration dial and tour buttons.
- `assets/parts.js`: meshes exported from my own STEP files.
- `assets/lib/`: three.js 0.180.0 (MIT), stored here so the page needs no outside server. Fonts are in `assets/fonts/`.
- `media/`: photos, videos and `resume.pdf`. Index thumbnails are in `media/thumb/`.
- `preview.png`: the image shown when the site is shared on LinkedIn and elsewhere (1200 × 627).

## Making changes
- The nav and footer are repeated in all three pages. Change them in each one.
- To update the resume, replace `media/resume.pdf` and raise the number after `?v=` in the resume links so browsers fetch the new file.
- After editing a file in `assets/`, raise its `?v=` number in the pages too.
- GitHub Pages publishes the `main` branch about a minute after each change.
- To see the site locally, run `python3 -m http.server` in this folder. The 3D scenes can't load if you open the files directly.
