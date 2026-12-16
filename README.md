# Guagua Bench

Side-by-side visual AI model benchmarks for `guagua-alvin.top`.

- **Production:** <https://guagua-alvin.top>
- **Cloudflare Pages project:** `guagua-tools` (production branch `main`, build output `.`)
- **Games subdomain:** <https://games.guagua-alvin.top> (served from `/games/` via `ops/worker-proxy.js`)

The site is pure static HTML, CSS, and vanilla JavaScript. Every model output lives as an isolated single-file HTML document rendered inside a restricted `<iframe sandbox="allow-scripts">`.

## Benchmark Suites

| Suite | Route | Directory |
|---|---|---|
| Pelican Riding a Bicycle (2D Animation) | `/pelican-bicycle` | `benchmarks/pelican-bicycle/` |
| Bouncing Balls in a Spinning Hexagon (2D Physics) | `/spinning-hexagon` | `benchmarks/spinning-hexagon/` |
| One-Shot Playable Arcade Games | `/one-shot-arcade` | `benchmarks/one-shot-arcade/` |
| Interactive UI Craft | `/ui-dashboard` | `benchmarks/ui-dashboard/` |

## How to Add a Real Model Output (30 Seconds)

1. Run the exact prompt shown in `data/benchmarks.json` against your target LLM.
2. Save the model's single-file HTML output directly into `benchmarks/<suite-id>/<model-id>.html` (for example, `benchmarks/pelican-bicycle/claude-opus-5-5.html`).
3. Add or update the entry in `data/benchmarks.json` and set `"status": "captured"` so the card displays the **1-Shot Capture** badge:

```json
{
  "id": "claude-opus-5-5",
  "name": "Claude Opus 5.5",
  "provider": "Anthropic",
  "release": "2026",
  "tech": "SVG + JS",
  "status": "captured",
  "file": "/benchmarks/pelican-bicycle/claude-opus-5-5.html",
  "codeLines": 195,
  "note": "First-try capture at default temperature.",
  "scores": { "anatomy": 9.5, "kinematics": 9.3, "craft": 9.6, "adherence": 9.7 }
}
```

4. Run the zero-dependency SEO sync script to refresh pre-rendered comparison tables, JSON-LD structured data, `sitemap.xml`, and `llms.txt`:

```bash
python3 scripts/sync-seo.py
```

5. Optional: To support the parent toolbar's **Pause All / Resume All** buttons inside a custom capture, listen for `window.addEventListener("message", e => ...)` with `e.data.type === "guagua:pause"` and `"guagua:play"`. (**Replay All** and per-card **Restart** work automatically on any raw HTML file!)
6. Commit and push to `main` — Cloudflare Pages deploys automatically.
7. Push updated URLs immediately to Bing / Yandex / IndexNow search engines:

```bash
python3 scripts/push-indexnow.py
```

## Guagua AI Arcade (`games.guagua-alvin.top`)

The `/games/` directory powers **Guagua AI Arcade** (<https://games.guagua-alvin.top/>), served via `ops/worker-proxy.js`. Every game is a playable, single-file HTML5 Canvas mini-game built 1-shot by frontier AI models from the exact same prompt (starting with **Pixel Brick Breaker**).

- Game catalog & metadata: `games/data/games.json`
- Sandboxed single-file model builds: `games/builds/<game-id>/<model-id>.html`
- Deploy worker updates (if `ops/worker-proxy.js` changes): `cd ops && npx wrangler deploy`
