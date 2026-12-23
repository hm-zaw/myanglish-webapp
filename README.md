# Myanglish → Burmese Unicode

A small static web app: type romanized Burmese (Myanglish), get Burmese
Unicode text you can copy anywhere.

The UI is Htet's own design from
[hm-zaw/myanglish-translit](https://github.com/hm-zaw/myanglish-translit) —
brutalist white/black, Space Grotesk + Padauk, giant က watermark, and the
two-panel workspace (gray input panel, black output header) — translated
from Tailwind/React to plain HTML/CSS, no build step. Elements tied to that
app's dictionary (direction swap, virtual keyboard, add-word modal) are not
included; this app's engine is the Burglish IME instead.

## How it works

```
Myanglish typing ──► Burglish IME ──► Zawgyi text ──► Rabbit zg2uni ──► Burmese Unicode
```

1. **Burglish** is a phonetic input method: you type syllable by syllable
   (e.g. `min ga lar par`), a candidate menu appears, `Space` cycles
   candidates, and `Enter` / number keys / click selects one. Its output
   encoding is Zawgyi.
2. **Rabbit Converter** (`Rabbit.zg2uni`) converts that Zawgyi text to
   standard Burmese Unicode, live, in the output box.

The left (input) panel is badged **Zawgyi** and renders with the Zawgyi-One
webfont (runtime-loaded via jsDelivr, not vendored); the right (output)
panel is badged **Unicode** — copy from that side.

Example buttons auto-type the phrase syllable by syllable and accept the top
candidate each time, so tones can occasionally be off (e.g. `nay kaung lar`
→ နေကောင်လာ instead of နေကောင်းလား). When typing yourself, pick the right
candidate from the menu for exact results.

## Credits and licences

- **Burglish** — © 2006–2009 Burglish.com, 2007–2009 MMGeeks.org,
  2004–2009 Soe Min. The original site states the engine is
  **closed source**, so this app does **not** copy or bundle its code:
  the engine scripts and styles are loaded at runtime from the original
  site, <https://burglish.my-mm.org/latest/trunk/web/testarea.htm>.
  If that site goes down, the input box will not convert.
- **Rabbit Converter** by saturngod — <https://www.rabbit-converter.org/>,
  source at <https://github.com/Rabbit-Converter/Rabbit>, released under the
  **WTFPL** licence. Loaded via the jsDelivr CDN
  (`cdn.jsdelivr.net/gh/Rabbit-Converter/Rabbit@master/rabbit.js`).
  Rabbit's own docs note conversion cannot be promised 100% correct.

This app's own code (HTML/CSS/JS in this repo) is a thin wrapper around
those two projects; all conversion credit belongs to them.

## Run locally

No build step. Serve the folder with any static server (opening
`index.html` as a `file://` URL may block the cross-origin engine scripts
in some browsers):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

An internet connection is required at runtime for the Burglish engine and
Rabbit Converter scripts.

## Deploy on GitHub Pages

1. Push this folder to a GitHub repository (files at the repo root, or in
   a `docs/` folder).
2. In the repo: **Settings → Pages → Build and deployment → Deploy from a
   branch**, choose the branch (and `/ (root)` or `/docs`).
3. The site appears at `https://<username>.github.io/<repo>/`.

## Files

- `index.html` — page structure, engine script/style links, credits footer
- `css/style.css` — myanglish-translit brutalist UI in plain CSS
  (mobile-friendly; light theme, as in the original)
- `js/app.js` — loads Burglish via its own `hH()` loader, attaches the IME
  with `gZ()`, polls the textarea, runs `Rabbit.zg2uni`, example auto-typing,
  copy/clear buttons
