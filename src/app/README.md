# The Crawl, in parts

The app is one page, kept here in slices so each area can be read and changed on its own.
`ORDER` lists the files; `src/site-build/build.py` joins them with a newline, in that order, into `index.html`.

- `head.html`: title, fonts, opening `<style>`.
- `css/`: the stylesheet in six slices (later slices win: the Tarot table and newer overrides are in `05`, the Parchment light look and calendar settings in `06`).
- `markup.html`: closes the style, the page's HTML, opens `<script>`.
- `js/`: the script in sixteen slices. `01-icons.js` is top-level; `02-rules.js` opens the app's
  `(function(){"use strict"; ...` and `16-party-boot.js` closes it, so the slices are not separate modules:
  they only work joined. Keep a function inside the slice named for its area; anything can still call anything.

Edit the parts, never a built `index.html`. `python3 src/site-build/build.py OUT` builds; `python3 tests/smoke.py` tests.
