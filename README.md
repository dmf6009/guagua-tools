# Guagua Bench — Live 1-Shot Visual AI Coding Benchmarks

Side-by-side visual AI model evaluations for **<https://guagua-alvin.top>** and **<https://games.guagua-alvin.top>**.

- **Production Bench:** <https://guagua-alvin.top/> (7 suites · 78 real unedited 1-shot captures · 18 frontier models)
- **NEW — Suite 07: Black Hole Gravitational Lensing (Native WebGL / GLSL):**
  - [Black Hole Gravitational Lensing WebGL Shader (7 Frontier Models Live)](https://guagua-alvin.top/black-hole-shader)
- **Google Gemini Helium (Dec 19 Launch · 7/7 Suites, 0 JS Errors):**
  - [Gemini Helium (Gemini 4 Helium) Full 7-Suite Profile](https://guagua-alvin.top/models/gemini-helium)
  - [Gemini Helium vs GPT-6.3 Astra (6-Suite Showdown)](https://guagua-alvin.top/compare/gemini-helium-vs-gpt-6-3-astra)
  - [Gemini Helium vs DeepSeek V4.1-Flash-1214](https://guagua-alvin.top/compare/gemini-helium-vs-deepseek-v4-1-flash-1214)
  - [Gemini Helium vs Claude Opus 5.5](https://guagua-alvin.top/compare/gemini-helium-vs-claude-opus-5-5)
  - [Gemini Helium vs Gemini 4 Neon](https://guagua-alvin.top/compare/gemini-helium-vs-gemini-4-neon)
- **Suite 06: Christmas Night Red Supercar (3D & Native WebGL):**
  - [Red Supercar Driving Home on Christmas Night (8 Frontier Models Live)](https://guagua-alvin.top/christmas-supercar)
- **DeepSeek V4.1-Flash-1214 (Dec 14 Release):**
  - [DeepSeek V4.1-Flash-1214 Benchmark Profile (6/6 Suites)](https://guagua-alvin.top/models/deepseek-v4-1-flash-1214)
  - [DeepSeek V4.1-Flash-1214 vs Previous V4.1-Flash (1v1 Upgrade Test)](https://guagua-alvin.top/compare/deepseek-v4-1-flash-1214-vs-deepseek-v4-1-flash)
  - [DeepSeek V4.1-Flash-1214 vs Claude Opus 5.5](https://guagua-alvin.top/compare/deepseek-v4-1-flash-1214-vs-claude-opus-5-5)
  - [DeepSeek V4.1-Flash-1214 vs GPT-6.3 Astra](https://guagua-alvin.top/compare/deepseek-v4-1-flash-1214-vs-gpt-6-3-astra)
  - [DeepSeek V4.1-Flash-1214 vs Gemini 4 Neon](https://guagua-alvin.top/compare/deepseek-v4-1-flash-1214-vs-gemini-4-neon)
  - [DeepSeek V4.1-Flash-1214 vs Qwen4-Max](https://guagua-alvin.top/compare/deepseek-v4-1-flash-1214-vs-qwen4-max)
- **Featured Guides & Showdowns:**
  - [Best Open-Source LLM for Coding Benchmark](https://guagua-alvin.top/best-open-source-coding-llm)
  - [Pure SVG Precision & Qwen SVG Mechanical Clock Benchmark](https://guagua-alvin.top/svg-precision)
  - [Guagua AI Arcade (Playable AI-Built Mini-Games)](https://games.guagua-alvin.top/)
- **Cloudflare Pages project:** `guagua-tools` (production branch `main`, build output `.`)

The site is pure static HTML, CSS, and vanilla JavaScript. Every model output lives as an isolated single-file HTML document rendered inside a restricted `<iframe sandbox="allow-scripts">`.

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

## How to Add a Real Model Output

1. Run the exact frozen prompt from `data/benchmarks.json` against your target LLM.
2. Save the model's single-file HTML output directly into `benchmarks/<suite-id>/<model-id>.html`.
3. Register the run in `data/benchmarks.json` with `"status": "captured"` and objective telemetry (`codeLines`, `latencySec`, `tech`, `artifactTitle`).
4. Sync all pre-rendered HTML pages, model portfolios, 1v1 comparisons, `sitemap.xml`, and `llms.txt`:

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
