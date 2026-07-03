# QR Code Generator

[![CI/CD — build & deploy](https://github.com/vladislavtaran/qr-code-generator/actions/workflows/deploy.yml/badge.svg)](https://github.com/vladislavtaran/qr-code-generator/actions/workflows/deploy.yml)

A fast, text‑to‑QR generator with full visual customisation — module & eye
shapes, colours, a center logo, frames, and PNG/SVG export. **100 % client‑side:**
everything runs in the browser, nothing is uploaded.

**Live demo:** https://chrome.net.ua/qr/

## CI/CD

Every push to `main` runs a GitHub Actions pipeline that checks the code and
**auto‑deploys** to the live server over SSH (scoped to `/qr/` only, no service
restart). The deploy stamps a provenance file — verify the running build at
[`/qr/version.json`](https://chrome.net.ua/qr/version.json), whose `short`
commit matches the latest green run in
[Actions](https://github.com/vladislavtaran/qr-code-generator/actions).

## Features

- **Content** — any text / URL / note, with a live preview that updates as you type
- **Module shape** — Square, Rounded, Dots, Classy, Classy+, Extra‑rounded
- **Corner shape** (finder *eye frame*) — Square, Rounded, Dot
- **Center shape** (finder *eye ball*) — Square, Dot
- **Colours** — foreground & background pickers, plus a transparent‑background option
- **Center logo** — upload any image; it embeds in the middle, clears the dots
  behind it, and automatically raises the error‑correction level so the code
  still scans. Logo size is adjustable.
- **Frames** — None / Border / Ribbon / Tag, with a customizable label and colour
- **Export** — size slider (256–1024 px), **PNG** (frame composited onto a canvas)
  and **SVG** (bare vector QR)
- Light / dark theme

## Usage

It's a static site — no build step:

```bash
# any static server works, e.g.
python3 -m http.server 8000
# then open http://localhost:8000/
```

Or just open `index.html` directly in a browser.

## Files

| File | Purpose |
|------|---------|
| `index.html` | markup & controls |
| `qr.css` | styling (light/dark "engineering console" theme) |
| `qr.js` | all logic — rendering, frame compositing, downloads |
| `qr-code-styling.js` | vendored QR rendering engine (see credits) |

## Credits

QR rendering is powered by
[**qr-code-styling**](https://github.com/kozakdenys/qr-code-styling) by Denys Kozak
(MIT). The frame compositing, UI, and export logic are original.

## License

[MIT](LICENSE) © 2026 Vladyslav Taran
