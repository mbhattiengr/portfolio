# Mandeep Singh Bhatti: engineering portfolio

A static site with no build step. Live at https://mbhattiengr.github.io/portfolio/

## Pages
- `index.html`: Home. A 3D cutter engraves the name, then the intro and stats, then the 19-stop tour, career path and contact. Stops are 3D scenes, large real photos, or both, and each links to its write-up.
- `work.html`: Work. One big section per employer, with a tile for each job. Old links such as `work.html#rfq` still work and go to the new page.
- `work/`: one page per job, such as `work/rfq.html`, plus `work/lessons.html`.
- `labs.html` and `labs/`: a preview of each lab, and one page per lab with the data and charts.

## Shared files
- `assets/nav.css`: the fonts and the top bar, used by every page.
- `assets/site.css`: colors, type, grid and layout for Work and Labs.
- `assets/site.js`: sliders, the RFQ calculator, the wing spar chart, photo zoom.
- `assets/charts.js`: the impact, creep and bend charts, with the lab readings.
- `assets/home.js`, `assets/home.css`: the Home page. 3D scenes, scroll transitions, exaggeration dial and tour buttons.
- `assets/parts.js`: meshes exported from my own STEP files.
- `assets/lib/`: three.js 0.180.0 (MIT), stored here so the page needs no outside server. Fonts are in `assets/fonts/`.
- `media/`: photos, videos and `resume.pdf`. Large versions are in `media/big/`, tile pictures in `media/tile/`, and Creative Commons machine photos that aren't mine in `media/found/` (credited in their captions).
- `preview.png`: the image shown when the site is shared on LinkedIn and elsewhere (1200 × 627).

## Making changes
- The nav and footer are repeated in every page. Change them in each one.
- To update the resume, replace `media/resume.pdf` and raise the number after `?v=` in the resume links so browsers fetch the new file.
- After editing a file in `assets/`, raise its `?v=` number in the pages too.
- GitHub Pages publishes the `main` branch about a minute after each change.
- To see the site locally, run `python3 -m http.server` in this folder. The 3D scenes can't load if you open the files directly.
