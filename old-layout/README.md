# TISS old (classic) layout — snapshot for reconstruction

Captured 2026-12-16 from `https://tiss.tuwien.ac.at/education/favorites.xhtml`
(Chrome via CDP 9222, tiss-piss extension **disabled**: no `data-theme`, no
`[data-piss-star]` elements, no injected styles in either capture).
Session-specific values (`ViewState`, `ClientWindow`, `jfwid`, `dsrid`) are
scrubbed in the saved HTML. Page was left in classic layout afterwards.

## How the layout switch works (server-side, no JS)

- Toggle = two submit buttons in `<form id="design-toggle" method=post>`:
  `Neues Design` (`input[id^="design-toggle"][value="Neues Design"]`) and
  `Altes Design`. The `j_id_NN` suffix changes per render — never hard-code it.
- Click POSTs the form (`design-toggle_SUBMIT=1`, JSF `ViewState`) →
  `302 /education/favorites.xhtml` with
  `Set-Cookie: TISS_LAYOUT=redesign|classic; Max-Age=31536000; Path=/; HttpOnly; Secure`.
- Every page render reads that cookie and picks the template/CSS set below.

## Reconstruction options, cheapest first

1. **Just force classic:** from an extension content script, click
   `input[id^="design-toggle"][value="Altes Design"]` on a redesign page
   (full-page POST + reload), or set the `TISS_LAYOUT=classic` cookie via
   `chrome.cookies` (HttpOnly works there, not from page JS).
2. **Synthetic old chrome** (if the server drops classic): on a redesign page,
   remove `header`, `footer`, `#sidebar-menu`; insert the saved classic
   fragments (`classic/supNav.html`, toggle form) where the old `#supNav` sat;
   wrap `#content`'s children in
   `<div id="contentInnerWrapper" class="clearfix"><div id="contentInner">…`
   (redesign drops exactly these two wrappers); set `body.class = "lehre de"`;
   inject the saved classic CSS in place of the `2.6.3-tare` set.

Cross-check against `classic/full-page.html` + `classic/screenshot.png`.

## Layout diff (observed)

| | classic (`TISS_LAYOUT=classic`) | redesign (`=redesign`) |
|---|---|---|
| `body` class | `lehre de` | `tl-skin--education lehre` |
| Core CSS | `static/2.6.3/global/css/{reset,basic,content,widgets,print,mobile,statusMessage}.css` | same names under `static/2.6.3-tare/global/css/` |
| Extra CSS | `static/3.0.0/global_tare/css/design-toggle-legacy.css` | `static/3.0.0/global_tare/css/frame.css` (+ `windowHandler.css`) |
| Extra JS | `static/2.6.3/global/js/{statusMessage,busyCursor}.js` | `static/2.6.3-tare/…` equivalents + `global_tare/js/{frame,button-select,dev}.js` |
| Outer chrome | `#supNav > #supNavBody` top nav, `#mainNav`; no `<header>`/`<footer>` | `<header>`, `<footer>`, `nav#sidebar-menu.tl-sidebar__menu` |
| Toggle container | `div.tl-design-toggle`, active btn `primaryButton` | `div.tl-sidebar__design-toggle > div.tl-btn__segmented`, active `tl-btn__segmented--active` |
| `#content` | wrapped in `#contentInnerWrapper.clearfix > #contentInner` | wrappers absent; inner tag+class sequence **identical** (522/522 from `tiss-system-message`) |

Shared by both: PrimeFaces/FontAwesome CSS, `favorites.css`,
`tiss-components.css`, `workarounds.css`, `rtiss_web_components.{css,js}`,
`view-transition.css`.

## Contents

- `classic/full-page.html` — complete classic DOM (scrubbed).
- `classic/content.html`, `classic/supNav.html`, `classic/design-toggle-form.html` — fragments.
- `classic/meta.json` — url, body/html attrs, stylesheet + script URLs, `#content` sha256.
- `classic/screenshot.png` — classic render.
- `classic/css/…` — all 20 stylesheets of the classic page, mirrored by URL path
  (`__ln=…&v=…` suffix = original query string). Classic-specific:
  `static/2.6.3/global/css/*`, `static/3.0.0/global_tare/css/design-toggle-legacy.css`.
- `classic/assets/…` — 216 images/fonts (mirrored paths): everything the
  classic CSS references (173 `url()` refs, all resolving to saved files),
  everything actually loaded on the page (network capture incl. widget icons
  in `static/2.6.3/global/icons/`, logos, favicon, apple-touch-icon), plus the
  icon fonts PrimeIcons + FontAwesome (woff2/woff/ttf/eot/svg) and PrimeFaces
  widget sprites (`messages.png`, `rating.png`, `tree/images/line.gif`,
  `datascroller/images/loading.gif`, `forms/password-meter.png`) — these are
  only fetched by the browser when their widget is on the page, so they were
  fetched explicitly with their `?ln=…&v=…` JSF URLs. No inline `<svg>` in
  the classic DOM.
- `classic/assets/static/{2.6.3,2.6.3-tare}/global/icons/` — 54 + 28 icons.
  Directory listing is 403; the extra names beyond page/CSS references were
  found by probing guessed filenames (`tick`, `cross`, `magnifier`, `printer`,
  `user`, `lock`, `key`, `eye`, `database`, `gear`, `wrench`, `medal`, `crown`,
  `pin`, `undo`, `redo`, `external`, `flag`, `hourglass`, `arrow-{left,right}`,
  `plus-circle`, `minus-circle`, `cross-circle`, `star-cross`, `flag-yellow`,
  `info_grey`, `redo-green`, …; nonsense names correctly 404). A second
  probing round of ~2,200 color/underscore/German variants found only
  `redo-green`, so coverage is likely near-complete for this naming scheme.
- STEOP page (`/steop/…` context, captured later): byte-identical JSF
  resources under `/steop/` were de-duplicated against the `/education/` ones;
  `css/steop/…/steop.css` (STEOP-only) and 4 context-variant CSS files kept.
- `redesign/…` — same set for redesign (incl. extracted `header.html`/`footer.html`,
  `sidebar-menu.html`) for diffing; CSS not duplicated (only the 8 `-tare` files +
  `frame.css` differ by URL prefix — see `meta.json`).

Limits: one page (`favorites.xhtml`), one logged-in session, de locale.
Other facets of TISS (course pages etc.) were not captured; their
`#content` should follow the same pattern but is unverified.
