# Mandeep Singh Bhatti: engineering portfolio

A static site with no build step. Live at https://mbhattiengr.github.io/portfolio/

## Pages
- `index.html`: Home. Intro, selected work, a look at the lab, career path, contact.
- `work.html`: Work. Every project, from shop jobs to my own builds and the bike. Each one has its own link, such as `work.html#rfq`.
- `labs.html`: Labs. The SAE aircraft material study and three mechanical tests, with data and charts.
- `tour.html`: Field tour. Eight stops. It opens write-ups straight from `work.html` and `labs.html`, so there is only one copy of each.

## Shared files
- `assets/site.css`: colors, type, grid and layout for every page.
- `assets/site.js`: sliders, the RFQ calculator, the wing spar chart, photo zoom.
- `assets/charts.js`: the impact, creep and bend charts, with the lab readings.
- `assets/tour.js`: tour stops, drawings and pins.
- `media/`: photos, videos and `resume.pdf`. Index thumbnails are in `media/thumb/`.
- `preview.png`: the image shown when the site is shared on LinkedIn and elsewhere (1200 × 627).

## Making changes
- The nav and footer are repeated in all four pages. Change them in each one.
- To update the resume, replace `media/resume.pdf` and raise the number after `?v=` in the resume links so browsers fetch the new file.
- After editing a file in `assets/`, raise its `?v=` number in the pages too.
- GitHub Pages publishes the `main` branch about a minute after each change.
- To see the site locally, run `python3 -m http.server` in this folder. The tour can't load write-ups if you open the files directly.
