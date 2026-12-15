# Manual finder

Search UK gas boiler manuals by make, model or GC number. Save the PDFs you download to your phone, note the useful pages, and keep notes per boiler.

Open it at the GitHub Pages address, then in Safari tap Share → Add to Home Screen.

Saved manuals, page shortcuts and notes are kept on the phone (browser storage), not in this repo. GC numbers are taken from manufacturers' manuals and websites; each boiler page links to its source. Always check the boiler's data badge.

## Figures from the manuals

Each boiler page shows, where its official installation and servicing manual gives them: how to put the boiler into high fire and low fire (max and min rate) for combustion checks, with a shortcut at the top of the page and a button that opens the manual at that page; the fan pressure test (Worcester: the reading at which the heat exchanger needs cleaning, for each size), analyser limits (natural gas; the service CO limit first, commissioning limit underneath), gas rate and inlet pressure, a How to service button that opens the manual at the servicing section (`#page=N`), what to replace on a service, a tick-list checklist, gasket and seal part numbers, and the fault code table. Anything a manual doesn't give says "not stated in manual". The Fault search chip finds every boiler that uses a code.

- `data/sources/<id>.json`: one file per range, naming the manual (link, edition), the pages each figure came from and verbatim quotes, so every figure can be checked.
- `figures.json`: what the app loads, built from the sources. It's saved on the phone with the app, so it works with no signal.

To add a brand or fix a figure: edit or add the source file, then run `python3 tools/build_figures.py` (it also adds new ranges and missing GC numbers to the index in `index.html`).
