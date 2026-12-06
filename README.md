# Whose priorities?

An interactive report on who builds Earth observation tools for African
agriculture. We picked 31 organisations at random out of 299. One of them is
based in Africa.

**Live:** https://xylem-lab.github.io/eo-sector-mapping/

Built for Catherine Nakalembe, Xylem Lab, University of Maryland, to accompany
*Whose Priorities? Examining Inequities in Earth Observation Advancements
Across Africa* (Nakalembe, Devereux & Alana G., The Geographical Review).

## What is here

| | |
| :--- | :--- |
| `index.html` | the five sections of the report, plus the presentation stage |
| `data/edges.json` | 31 organisations and their 88 recorded country links, read from `EOaforgs_geo.csv` |
| `js/` | no framework and no build step; plain scripts the browser runs as they are |
| `img/flags/` | 47 flags from flagcdn.com, public domain |
| `img/logos/` | organisation marks, see `img/logos/CREDITS.md` |
| `img/CREDITS.md` | the three NASA photographs on the cover, public domain |

## Running it

No build. Any static server will do:

    python3 -m http.server 8000

Then open http://127.0.0.1:8000/

Press **Present** in the top right for the full-screen version to screen-share.

## Data

Every figure on the page is read at load time from `data/edges.json`, which comes
from the published dataset at https://doi.org/10.5281/zenodo.13145805 (CC-BY-4.0).
Nothing is typed into the page by hand, so the page cannot disagree with the data.
