# CoSpatial-Bench project page

The site is static and has no build step. From this folder, run `python3 -m http.server 48137 --directory docs`, then open `http://localhost:48137/`. Use an HTTP server for the cover's JavaScript module; opening the HTML file directly displays the static cover fallback instead. All runtime libraries, fonts and map data are hosted locally with the site.

## GitHub Pages

Copy the `docs/` folder into the root of `zhouzjj/CoSpatial-Bench` on `main`. In the repository's **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/docs**, then save. The expected project URL after deployment is `https://zhouzjj.github.io/CoSpatial-Bench/`.

## Editing the page

- `docs/index.html` contains the paper title, authors, affiliations, task definition, data statistics, construction pipeline, findings and citation.
- `docs/data.js` contains the five examples from the paper appendix, their answer keys, and the published scores from Tables 2, 3, 12 and 14–17.
- `docs/assets/` contains the original teaser, scene-source distribution and pipeline figures as PDFs, their WebP previews, and the five example scenes.
- `docs/app.js` controls the reading-progress bar, question gallery, answer checking and citation copying. It also switches the task-definition relation graph between one valid description and the complete set from the teaser. `docs/benchmark.js` draws answer-set composition from the values in the coverage table, links the four construction stages across the benchmark and training tracks, while the original construction diagram is displayed at full content width directly in the page. `docs/evaluation.js` implements the searchable leaderboard and the Figure 1 metric simulator, including the selected/omitted/false-option display and signed PEFC reward scale. The special none-of-the-above option is displayed separately from ordinary false selections. `docs/charts.js` draws the default results view from the same data: Base/Augmented comparisons, staged caption retries, error-category breakdowns and post-training comparisons. The full tables remain in the separate Leaderboard tab. The responsive layout is in `docs/styles.css`.
- `docs/space-scene.js` renders the wide Earth backdrop and the separate floating relation logo. Five distinct reference objects orbit one gold target cube on three inclined planes; their depth, occlusion and relative heights illustrate multiple spatial relations to the same target. `docs/assets/earth-backdrop.png` and `docs/assets/logo-space.png` provide static fallbacks when WebGL is unavailable.

## Artwork

The CoSpatial-Bench mark uses one gold cube and five blue/green reference objects on inclined orbits. `docs/assets/mark.svg` supplies the navigation, footer and browser icon; `docs/assets/hero-mark.svg` is the same transparent vector artwork for reuse. The animated cover version is built from 3D geometry in `docs/space-scene.js`. Its ocean-blue, teal and violet palette matches the Earth backdrop and animated aurora glow, with a gold target as the focal point. The same palette carries through section headings, statistics, task cards, metric tiles, charts and selected tabs. A restrained coordinate lattice and reference-object network (`assets/relation-field.svg`) fill the outer reading margins. The task-definition relation graph uses schematic positions, with the teaser’s actual target, reference objects and answer letters; it does not reconstruct scene geometry. Its light traces pause offscreen and respect reduced-motion settings. The arXiv link icon comes from [Academicons](https://github.com/jpswalsh/academicons) (SIL Open Font License 1.1). The Hugging Face brand icon comes from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT). The GitHub link uses the GitHub mark.

The cover uses a local copy of Three.js 0.170.0, with its MIT license in `docs/vendor/three-LICENSE.txt`. The coastline geometry is the 110m land topology from World Atlas 2.0.2, derived from Natural Earth; its license is in `docs/vendor/world-atlas-LICENSE.txt` and the data is in `docs/assets/earth-land.json`.

The composition chart supports pointer, keyboard and touch inspection. Pipeline stages support arrow keys, Home and End. The original construction diagram is shown inline at full content width and scales proportionally on smaller screens; it requires no click or zoom dialog. All additions use the same violet, ocean-blue and teal palette.

The site uses a locally hosted DM Sans variable font. Its license is included in `docs/assets/dm-sans-OFL.txt`. Cover motion follows the visitor’s reduced-motion preference and pauses when the cover is out of view or the browser tab is hidden. On desktop, the Earth and logo respond subtly to pointer movement. No external map service or texture requests are required.

## Updating and checking the website

Keep affiliations and citation metadata in `docs/index.html` in sync. When changing scripts, styles or score data, also update their `?v=` values in that file so returning visitors load the new assets. Keep published score values unchanged unless the evaluation data itself has been updated.

The section navigation highlights the current reading position. Sample-answer feedback distinguishes correct selections, missed valid options and false selections; the dialog also supports previous/next examples. Leaderboard ranks follow the active sorting column and direction, share tied ranks, and retain those ranks when searching. In the retry chart, select a model in the legend to bring its points forward and inspect all three stage scores; curves also support pointer and keyboard inspection.

The share preview uses the existing local logo PNG at the GitHub Pages project URL. The project page includes author and arXiv citation metadata, without assigning a new code or dataset license.
