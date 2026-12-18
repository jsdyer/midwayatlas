# Midway Atlas

[Explore the map and plan an outing](https://coolcode.ca/midwayatlas/) · [CoolCode](https://coolcode.ca/)

Find Canadian amusement parks, water parks and fair midways, then compare the cost of visiting them with your group. Open a park’s website for its current calendar, admission options and access information. No account or installation is required.

<!-- coolcode:guide -->
Search Edmonton to compare Galaxyland with World Waterpark. Add each to your plan, enter the ticket rates for your group and include shared costs such as parking or lockers. Print the plan before you leave. Check the operator’s calendar for your date. The map groups nearby places, including permanently closed parks marked for historical interest.
<!-- /coolcode:guide -->

## Plan your day

1. Search by name or place. Filter by province or experience. Map numbers count matching records, including any closed sites. Select a pin and use the list below to choose a park in that group. **Show all matches** restores the full filtered list.
2. Open the operator’s link to confirm dates, conditions, ride access and prices. **Copy link** shares just the selected record, for example [Playland](https://coolcode.ca/midwayatlas/#park=playland). Former parks link to coverage of the closure and cannot be added to a plan.
3. Use **Add to plan** on each option. The two group sizes apply to every option. For three visitors paying one rate and a fourth paying a different rate, enter 3 in A and 1 in B. For one family pass, enter the pass price as a shared extra and use 0 for ticket rates. Include everyone in the group sizes so the average covers the whole party.
4. Enter prices in Canadian dollars including fees and tax. Each total equals the number in A times its rate plus the number in B times its rate plus that outing’s extras. Blank extras count as zero. The cost per visitor rounds the total divided by both groups combined to the nearest cent. The gap compares the lowest and highest completed estimates.
5. Pick a date, fill in notes and use the checklist, then print or save a PDF from your browser. The date is a reminder and does not check availability. Puzzle Press offers a [printable midway word search](https://coolcode.ca/puzzlepress/#theme=midway&seed=1997) for the trip.

## Sources, coverage and privacy

The directory in [web/parks.json](web/parks.json) was manually reviewed on 18 December 2026. It covers selected examples in all ten provinces. Each record has its own source. Operators and municipalities describe possible visits. Global News reported the closures of [Crystal Palace](https://globalnews.ca/news/1484928/monctons-crystal-palace-amusement-park-to-close-sept-1/) and [Fun Mountain](https://globalnews.ca/news/9821561/fun-mountain-waterslide-park-building-burns-down/). Parks and fairs often operate for only part of the year. The review date identifies the directory edition. Live hours, inventory, ticket prices and road routes are outside its scope.

[Observatory Atlas](https://github.com/jsdyer/observatoryatlas) supplied the southern Canada outline and projection. The public-domain [Natural Earth 1:50m Admin 1 layer](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-1-states-provinces/) uses a spherical Lambert conformal conic projection with standard parallels 49° and 77° N and central meridian 94° W in this map. Points approximate a town or venue area. Clusters anchor on a member and adjust to screen size. Use operator directions for travel.

Searches, visit dates, prices, notes and checklist entries stay in the tab. Reloading resets the plan. The tool includes the shared CoolCode visit counter and navigation. Explicit park links put only a public ID in the URL fragment. Opening a source visits that external site. No third-party map requests, keys, account or scheduled feed are required.

## Expand or customize

1. Edit [web/parks.json](web/parks.json). Copy one object in `parks` and set a unique lowercase, hyphenated `id`, `name`, `city`, two-letter `province`, approximate decimal `lat` and `lon` (negative west), `kinds`, a plain-language `tip`, source `url` over HTTPS and search `aliases`. Use `rides`, `water`, `fair` and `indoor` as appropriate. Preserve stable IDs. Add `closed` only for a documented permanent closure, retaining the historical entry and linking the evidence.
2. Check each link, place, type and planning hint against the source. Keep prices and dated hours out of the directory. Review the full set before changing `reviewed` (YYYY-MM-DD) and the date above. Adjust `compareLimit` to change the number of comparisons. Counts, available filters, pins, links and the plain directory come from the file. For a place outside the map crop, regenerate the SVG and update `position` in [web/model.mjs](web/model.mjs) together.
3. Run the checks below with Python 3 and Node.js. The build is offline. The browser checks need the test-only dependencies in [tests/browser-requirements.txt](tests/browser-requirements.txt) and Playwright Chromium. Preview `dist/` over HTTP using `python3 -m http.server 8000 --directory dist`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
```

4. Review the desktop and phone images in `browser-checks/`. Commit the source, documentation and tests only. Push the tested changes to `main` for the Pages workflow. Check the live map, an operator link and a comparison. Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for the catalogue, guide, curated source review, monitoring, generated files and release verification. Retain the build’s navigation pass after generating all public pages.
