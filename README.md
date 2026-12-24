# Guagua Bench — Live 1-Shot Visual AI Coding Benchmarks

Side-by-side visual AI model evaluations for **<https://guagua-alvin.top>** and **<https://games.guagua-alvin.top>**.

- **Production Bench:** <https://guagua-alvin.top/> (**8 suites · 97 real unedited 1-shot captures · 20 frontier models · Zero-CLS SSR**)
- **NEW — Interactive 3D AI Arenas (Three.js Live Replay & Physics Sandboxes):**
  - [3D AI Snowball Fort Duel: Gemini 4 Neon vs GPT-6.3 Astra (5 Rounds · Referee: DeepSeek V4.1-Flash)](https://guagua-alvin.top/snowball-duel)
  - [3D AI Boat Stability Duel: 10-Ton Hydrostatic Tie Decided by 0.00137 mm² + Editable L/W/H Sandbox](https://guagua-alvin.top/boat-duel)
  - [3-Way 3D AI Dance Battle: Opus 5.6 vs GPT-6.3 Astra vs Gemini Helium (4,127 Lines Pure Code)](https://guagua-alvin.top/dance-battle)
- **Suite 08: Cathedral of Ice & Whale (Pure Native WebGL / Canvas 3D):**
  - [Cathedral of Ice & Whale 3D WebGL Benchmark (5 Frontier Models Live)](https://guagua-alvin.top/cathedral-of-ice)
- **Anthropic Claude Opus 5.6 & Sonnet 5.6 (Dec 22 Launch · 14/14 Captures):**
  - [Claude Opus 5.6 vs Claude Sonnet 5.6 (7-Suite 1v1 Showdown)](https://guagua-alvin.top/compare/claude-opus-5-6-vs-claude-sonnet-5-6)
  - [Claude Opus 5.6 vs GPT-6.3 Astra (7-Suite Showdown)](https://guagua-alvin.top/compare/claude-opus-5-6-vs-gpt-6-3-astra)
  - [Claude Opus 5.6 Benchmark Portfolio](https://guagua-alvin.top/models/claude-opus-5-6) · [Claude Sonnet 5.6 Benchmark Portfolio](https://guagua-alvin.top/models/claude-sonnet-5-6)
- **Google Gemini Helium (Dec 19 Launch · 8/8 Suites, 0 JS Errors):**
  - [Gemini Helium (Gemini 4 Helium) Full 8-Suite Profile](https://guagua-alvin.top/models/gemini-helium)
  - [Gemini Helium vs GPT-6.3 Astra (8-Suite Showdown)](https://guagua-alvin.top/compare/gemini-helium-vs-gpt-6-3-astra)
  - [Gemini Helium vs DeepSeek V4.1-Flash-1214](https://guagua-alvin.top/compare/gemini-helium-vs-deepseek-v4-1-flash-1214)
- **Suite 07: Black Hole Gravitational Lensing (Native WebGL / GLSL):**
  - [Black Hole Gravitational Lensing WebGL Shader (9 Frontier Models Live)](https://guagua-alvin.top/black-hole-shader)
- **Open-Weights & DeepSeek V4.1-Flash-1214:**
  - [Best Open-Source LLM for Coding Benchmark](https://guagua-alvin.top/best-open-source-coding-llm)
  - [DeepSeek V4.1-Flash-1214 Full 8-Suite Profile](https://guagua-alvin.top/models/deepseek-v4-1-flash-1214)
  - [DeepSeek V4.1-Flash-1214 vs Qwen4-Max](https://guagua-alvin.top/compare/deepseek-v4-1-flash-1214-vs-qwen4-max)
- **Featured Guides & Feeds:**
  - [Pure SVG Precision & Qwen SVG Mechanical Clock Benchmark](https://guagua-alvin.top/svg-precision)
  - [Guagua AI Arcade (Playable AI-Built Mini-Games)](https://games.guagua-alvin.top/)
  - [RSS Feed](https://guagua-alvin.top/feed.xml) · [LLMs.txt](https://guagua-alvin.top/llms.txt) · [XML Sitemap](https://guagua-alvin.top/sitemap.xml)
- **Cloudflare Pages project:** `guagua-tools` (production branch `main`, build output `.`)

The site is pure static HTML, CSS, and vanilla JavaScript with SSR-pre-rendered cards (0.00 CLS). Every model output lives as an isolated single-file HTML document rendered inside a restricted `<iframe sandbox="allow-scripts">`.

## Benchmark Suites

| Suite | Live URL | Directory |
|---|---|---|
| 01 · Pelican Riding a Bicycle (2D Animation) | <https://guagua-alvin.top/pelican-bicycle> | `benchmarks/pelican-bicycle/` |
| 02 · Bouncing Balls in a Spinning Hexagon (2D Physics) | <https://guagua-alvin.top/spinning-hexagon> | `benchmarks/spinning-hexagon/` |
| 03 · One-Shot Playable Arcade Games | <https://guagua-alvin.top/one-shot-arcade> | `benchmarks/one-shot-arcade/` |
| 04 · Interactive UI Craft (Zero-Framework) | <https://guagua-alvin.top/ui-dashboard> | `benchmarks/ui-dashboard/` |
| 05 · Pure SVG Precision Mechanical Clock (Zero Canvas) | <https://guagua-alvin.top/svg-precision> | `benchmarks/svg-precision/` |
| 06 · Red Supercar on Christmas Night (3D & Native WebGL) | <https://guagua-alvin.top/christmas-supercar> | `benchmarks/christmas-supercar/` |
| 07 · Black Hole Gravitational Lensing (Native WebGL / GLSL) | <https://guagua-alvin.top/black-hole-shader> | `benchmarks/black-hole-shader/` |
| 08 · Cathedral of Ice & Whale (3D Native WebGL / Canvas) | <https://guagua-alvin.top/cathedral-of-ice> | `benchmarks/cathedral-of-ice/` |

## How to Add a Real Model Output

1. Run the exact frozen prompt from `data/benchmarks.json` against your target LLM.
2. Save the model's single-file HTML output directly into `benchmarks/<suite-id>/<model-id>.html`.
3. Register the run in `data/benchmarks.json` with `"status": "captured"` and objective telemetry (`codeLines`, `latencySec`, `tech`, `artifactTitle`).
4. Sync all pre-rendered HTML pages, model portfolios, 1v1 comparisons, `sitemap.xml`, `feed.xml`, and `llms.txt`:

```bash
python3 scripts/sync-seo.py
```

5. Commit and push to `main` — Cloudflare Pages deploys automatically.
6. Push updated URLs immediately via IndexNow (Bing, Yandex, Naver, Seznam, Yep):

```bash
python3 scripts/push-indexnow.py
```

## Guagua AI Arcade (`games.guagua-alvin.top`)

The `/games/` directory powers **Guagua AI Arcade** (<https://games.guagua-alvin.top/>), served via `ops/worker-proxy.js`:

- **Game 01 · Pixel Brick Breaker**: 4 real 1-shot builds from the exact same prompt — **Gemini 4 Neon**, **GPT-6.3 Astra**, **Qwen4-Max**, and **DeepSeek V4.1-Flash-1214** (with Arcade Cabinet switcher, Side-by-Side mode, Blind Play, and View Source).
- **Game 02 · Pixel Ore Spirits**: Falling-sand swarm digger built by **Claude Opus 5.5** (<https://games.guagua-alvin.top/?game=pixel-ore-spirits>).
