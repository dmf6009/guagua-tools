#!/usr/bin/env python3
"""Generate SEO-optimized static HTML pages, JSON-LD, sitemap.xml, and llms.txt
from data/benchmarks.json. Run after editing data/benchmarks.json:
    python3 scripts/sync-seo.py
"""
from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_URL = "https://guagua-alvin.top"
OG_IMAGE = f"{SITE_URL}/assets/og-card.png"
ADSENSE_CLIENT = "ca-pub-3191558815455000"

SUITE_SEO = {
    "pelican-bicycle": {
        "title": "Pelican Riding a Bicycle 2D Benchmark (12 LLMs) | Guagua Bench",
        "description": "Compare 12 real 1-shot AI model captures — GPT-6.2 Astra, GPT-6.2 Sol, Gemini 4 Neon & Argon, Qwen4-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro & MiniMax-M3.",
        "h1_html": "Pelican Riding a Bicycle <em>(2D Animation)</em>",
        "rubric_heading": "What makes a pelican on a bicycle hard for LLMs?",
        "rubric_copy": "Drawing a static bird is easy; coordinating biological anatomy (long beak, throat pouch, wing-to-handlebar reach) with mechanical geometry (frame triangle, rotating crank, spoked wheels, and synchronized pedaling) exposes spatial reasoning gaps immediately.",
        "next_href": "/spinning-hexagon",
        "next_label": "Next Suite: Hexagon Physics →",
        "table_heading": "12-Model Pelican 2D Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try outputs captured on December 12, 2026 using the exact same frozen prompt—showing real output line count, generation latency, and rendering engine.",
        "faqs": [
            (
                "What is the Pelican Riding a Bicycle LLM benchmark?",
                "Popularized by Simon Willison as a quick SVG drawing test for language models, the Pelican Riding a Bicycle challenge tests whether an LLM truly understands 2D spatial composition. Guagua Bench extends it into a full 2D animation prompt requiring rotating spoked wheels, crank-to-leg kinematics, recognizable pelican anatomy, and coastal parallax motion in one self-contained HTML file."
            ),
            (
                "Are these Pelican 2D animations real model outputs?",
                "Yes. All 12 sandboxes on this page are genuine, unedited single-shot (1-Shot) HTML outputs captured on December 12, 2026 from GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Astra, Gemini 4 Neon, Gemini 4 Argon, Gemini 3.8 Flash, Qwen4-Max, Qwen3.8-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M3."
            ),
            (
                "How does Blind Mode work in Guagua Bench?",
                "Clicking Blind Mode hides every model name, provider badge, and source path while shuffling the comparison grid. You can watch all animations simultaneously, vote for your favorite output without brand bias, and then click Reveal Models."
            ),
            (
                "Can I inspect the exact HTML, SVG, and Canvas source code?",
                "Yes. Every card includes an Inspect button that opens an enlarged live sandbox alongside the complete standalone HTML file returned by the model with one-click copy."
            ),
        ],
    },
    "spinning-hexagon": {
        "title": "Spinning Hexagon 2D Physics LLM Benchmark | Guagua Bench",
        "description": "Real 1-shot 2D physics benchmark comparing GPT-6.2 Astra, Gemini 4 Neon, Gemini 4 Argon, Qwen4-Max, DeepSeek-V4.1-Flash, and GLM-5.4 on a rotating hexagon.",
        "h1_html": "Bouncing Balls in a <em>Spinning Hexagon</em>",
        "rubric_heading": "Why spinning polygons break naive LLM physics.",
        "rubric_copy": "Static bounding boxes are trivial, but rotating polygon walls require transforming into edge-normal coordinates, transferring tangential wall velocity at the contact point, and sub-stepping so fast balls never tunnel out.",
        "next_href": "/one-shot-arcade",
        "next_label": "Next Suite: One-Shot Arcade →",
        "table_heading": "6-Model Spinning Hexagon Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try HTML5 Canvas physics simulations captured on December 12, 2026 with objective line count and generation latency.",
        "faqs": [
            (
                "Why is the bouncing ball in a spinning hexagon a classic LLM benchmark?",
                "Because it tests real 2D math rather than memorized boilerplate. A model must compute rotating polygon edge normals, calculate wall surface velocity from angular speed, resolve elastic restitution, and prevent tunneling through moving boundaries."
            ),
            (
                "Can I interact with the physics simulations directly?",
                "Yes. Click anywhere inside any sandboxed hexagon canvas to spawn additional balls and test whether multi-ball collisions and wall containment remain stable."
            ),
            (
                "What failure modes commonly appear in weaker models?",
                "Common failures include balls clipping outside the rotating hexagon corners, walls failing to impart tangential spin/friction, energy explosion that shoots balls off-screen, or jittering balls stuck inside edges."
            ),
        ],
    },
    "one-shot-arcade": {
        "title": "One-Shot Playable Arcade Game LLM Benchmark | Guagua Bench",
        "description": "Play and compare 6 real 1-shot HTML5 arcade games built by GPT-6.2 Astra, GPT-6.2 Sol, Gemini 4 Neon, Gemini 4 Argon, Qwen4-Max, and DeepSeek-V4.1-Flash.",
        "h1_html": "One-Shot Playable <em>Arcade Games</em>",
        "rubric_heading": "Shipping a complete playable game loop in one turn.",
        "rubric_copy": "Playable micro-games combine state machines, responsive pointer or keyboard controls, fair hitboxes, particle juice, and clean restart logic—exposing gameplay bugs that static code benchmarks miss.",
        "next_href": "/ui-dashboard",
        "next_label": "Next Suite: Interactive UI Craft →",
        "table_heading": "6-Model One-Shot Arcade Real Capture Log",
        "table_intro": "Every game below is an unedited single-shot HTML5 Canvas output captured on December 12, 2026—click any card to play live.",
        "faqs": [
            (
                "How do I play the games inside the comparison grid?",
                "Click directly inside any sandboxed canvas to take over from the built-in attract-mode AI. You can also click Inspect to play in a larger modal view or study the complete game loop code."
            ),
            (
                "Why test LLMs on one-shot playable games?",
                "A working game requires tight coordination across rendering, delta-time physics, collision rules, input handling, and state resets—all inside a single self-contained file with zero external assets."
            ),
            (
                "Are the game sandboxes safe to run in my browser?",
                "Yes. Each game runs in a restricted iframe with sandbox=\"allow-scripts\" and a strict Content Security Policy blocking network exfiltration and parent-page access."
            ),
        ],
    },
    "ui-dashboard": {
        "title": "Interactive UI Craft LLM Benchmark | Guagua Bench",
        "description": "Compare 6 real 1-shot zero-framework interactive UI widgets built by GPT-6.2 Astra, GPT-6.2 Sol, Gemini 4 Argon, Qwen4-Max, DeepSeek-V4.1-Flash, and GLM-5.4.",
        "h1_html": "Interactive UI <em>Craft &amp; Layout</em>",
        "rubric_heading": "Frontend taste cannot be unit-tested.",
        "rubric_copy": "Evaluating spacing, contrast, typographic rhythm, and tactile micro-interactions side by side reveals which models genuinely design cohesive interfaces versus merely stacking generic cards.",
        "next_href": "/pelican-bicycle",
        "next_label": "Back to Flagship: Pelican 2D →",
        "table_heading": "6-Model Interactive UI Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try zero-framework web widgets generated on December 12, 2026—from wave synthesizers and acoustic engines to focus timers and harmonographs.",
        "faqs": [
            (
                "Why disallow CSS frameworks like Tailwind or Bootstrap in this UI benchmark?",
                "Requiring single-file vanilla HTML, CSS, and JavaScript isolates a model's genuine visual judgment—spacing scale, contrast ratio, layout responsiveness, and micro-interaction craft—without hiding behind external theme defaults."
            ),
            (
                "What makes a good UI output on this benchmark?",
                "Strong outputs exhibit clear typographic hierarchy, high contrast legibility, genuinely functional controls that update live state, and zero overflow across container sizes."
            ),
            (
                "How can I submit another model's HTML output to Guagua Bench?",
                "Copy the exact prompt from any suite, save the model's unedited single-file HTML output under benchmarks/<suite>/<model>.html, register it in data/benchmarks.json with status \"captured\", and open a pull request on GitHub."
            ),
        ],
    },
}

HOME_FAQS = [
    (
        "What is Guagua Bench?",
        "Guagua Bench is an independent visual AI model evaluation site that runs real, unedited single-shot HTML, SVG, and Canvas outputs from frontier LLMs side by side on the exact same prompt—including Pelican Riding a Bicycle 2D animations, spinning hexagon physics, playable arcade games, and interactive UI widgets."
    ),
    (
        "Are all outputs on Guagua Bench real model generations?",
        "Yes. Every single one of the 30 live sandboxes across all 4 suites is a real, unedited 1-Shot Capture collected on December 12, 2026 from frontier models including GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Astra, Gemini 4 Neon, Gemini 4 Argon, Gemini 3.8 Flash, Qwen4-Max, Qwen3.8-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M3."
    ),
    (
        "Why don't you display synthetic AI-generated 1-to-10 scores?",
        "Instead of arbitrary numbers, Guagua Bench reports objective capture telemetry (exact line count, real generation latency, and rendering engine) and lets you judge outputs directly with your own eyes—including Blind Mode voting."
    ),
    (
        "How do I compare two specific models head to head?",
        "Switch the layout toolbar to 1v1 Duel to place any two models side by side in oversized stages, or toggle Blind Mode to hide model names and vote without brand bias."
    ),
]


def esc(val: object) -> str:
    return html.escape(str(val), quote=True)


def avg_score(model: dict, rubric: list[dict]) -> float:
    vals = [model["scores"][r["key"]] for r in rubric if r["key"] in model.get("scores", {})]
    return sum(vals) / len(vals) if vals else 0.0


def render_head(
    title: str,
    description: str,
    canonical: str,
    json_ld: dict,
    preload_data: bool = True,
) -> str:
    preload = (
        '  <link rel="preload" href="/data/benchmarks.json" as="fetch" crossorigin>\n'
        if preload_data
        else ""
    )
    ld_str = json.dumps(json_ld, ensure_ascii=False, separators=(",", ":"))
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  <meta name="author" content="Alvin Li">
  <meta name="google-site-verification" content="LP4CPN1hKLMTRqXOPiwMDHMQBn-6vQaYhPSXW1wifWw">
  <meta name="msvalidate.01" content="FB56B88BBE7B50A0F8B6343F81F1CA59">
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
  <meta name="theme-color" content="#f7f5ed">
  <link rel="canonical" href="{esc(canonical)}">
  <link rel="alternate" hreflang="en" href="{esc(canonical)}">
  <link rel="alternate" hreflang="x-default" href="{esc(canonical)}">
  <link rel="sitemap" type="application/xml" href="/sitemap.xml">
  <link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="/manifest.webmanifest">
{preload}  <link rel="stylesheet" href="/styles.css">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADSENSE_CLIENT}" crossorigin="anonymous"></script>
  <meta property="og:site_name" content="Guagua Bench">
  <meta property="og:locale" content="en_US">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(description)}">
  <meta property="og:url" content="{esc(canonical)}">
  <meta property="og:image" content="{OG_IMAGE}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Guagua Bench — Visual AI Model Benchmarks Side by Side">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{esc(title)}">
  <meta name="twitter:description" content="{esc(description)}">
  <meta name="twitter:image" content="{OG_IMAGE}">
  <meta name="twitter:image:alt" content="Guagua Bench — Visual AI Model Benchmarks Side by Side">
  <script type="application/ld+json">{ld_str}</script>
</head>"""


def render_header(active_path: str) -> str:
    links = [
        ("/pelican-bicycle", "Pelican 2D"),
        ("/spinning-hexagon", "Hexagon Physics"),
        ("/one-shot-arcade", "Arcade Games"),
        ("/ui-dashboard", "UI Craft"),
        ("/methodology", "Methodology"),
        ("/about", "About"),
    ]
    nav_html = "\n        ".join(
        f'<a href="{href}"{" aria-current=\"page\"" if href == active_path else ""}>{label}</a>'
        for href, label in links
    )
    return f"""  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="Guagua Bench home">
        <span class="brand-mark" aria-hidden="true">G</span>
        <span>GUAGUA <b>BENCH</b></span>
      </a>
      <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav">Menu ☰</button>
      <nav class="site-nav" id="site-nav" aria-label="Main navigation">
        {nav_html}
      </nav>
    </div>
  </header>"""


def render_modal() -> str:
    return """  <div class="modal-backdrop" id="inspect-modal" hidden role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-panel">
      <div class="modal-head">
        <div>
          <h3 id="modal-title">Inspect Output</h3>
          <div class="modal-head-meta" id="modal-meta"></div>
        </div>
        <button class="btn btn-sm" id="modal-close-btn" type="button">Close ✕</button>
      </div>
      <div class="modal-body">
        <div class="modal-stage-col">
          <iframe id="modal-frame" title="Enlarged sandbox preview" sandbox="allow-scripts"></iframe>
          <div class="modal-stage-bar">
            <span id="modal-file-label">sandbox.html</span>
            <button class="btn btn-sm" id="modal-restart-btn" type="button">↻ Restart Sandbox</button>
          </div>
        </div>
        <div class="modal-code-col">
          <div class="modal-code-tabs">
            <span class="prompt-label">Standalone HTML Source</span>
            <button class="btn btn-sm" id="modal-copy-btn" type="button">Copy Code</button>
          </div>
          <pre class="modal-code-pre"><code id="modal-code"></code></pre>
          <div class="modal-notes" id="modal-notes"></div>
        </div>
      </div>
    </div>
  </div>"""


def render_footer() -> str:
    return """  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="brand" href="/"><span class="brand-mark" aria-hidden="true">G</span><span>GUAGUA <b>BENCH</b></span></a>
        <p>Independent visual AI model evaluations comparing frontier LLMs side by side on identical single-file prompts.</p>
      </div>
      <div class="footer-links" aria-label="Benchmarks">
        <a href="/pelican-bicycle">Pelican 2D</a>
        <a href="/spinning-hexagon">Hexagon Physics</a>
        <a href="/one-shot-arcade">Arcade Games</a>
        <a href="/ui-dashboard">UI Craft</a>
        <a href="/methodology">Methodology</a>
        <a href="https://github.com/dmf6009/guagua-tools" rel="noopener">GitHub</a>
        <a href="/sitemap.xml">Sitemap</a>
      </div>
      <div class="footer-links" aria-label="Site policies">
        <a href="/about">About</a>
        <a href="/contact">Contact</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/cookies">Cookies</a>
      </div>
      <div class="footer-meta">
        <span>© 2026 Guagua Bench · Maintained by Alvin Li</span>
        <span>All model outputs run inside sandboxed iframes</span>
      </div>
    </div>
  </footer>"""


def render_rubric_items(suite: dict) -> str:
    return "\n          ".join(
        f"<li><span>0{i + 1} · {esc(r['label'])}</span><h3>{esc(r['title'])}</h3><p>{esc(r['desc'])}</p></li>"
        for i, r in enumerate(suite["rubric"])
    )


def render_comparison_table(suite: dict, heading: str, intro: str) -> str:
    rows = []
    for m in suite["models"]:
        lat = f"{m['latencySec']:.1f}s" if m.get("latencySec") is not None else "Direct"
        artifact = m.get("artifactTitle") or m.get("note", "")
        rows.append(
            f"<tr><td><strong>{esc(m['name'])}</strong></td>"
            f"<td>{esc(m['provider'])}</td>"
            f"<td>{esc(m['tech'])}</td>"
            f"<td>{esc(artifact)}</td>"
            f'<td class="num">{m["codeLines"]}</td>'
            f'<td class="num">{lat}</td>'
            f'<td class="avg-cell">1-Shot</td></tr>'
        )
    rows_html = "\n            ".join(rows)
    return f"""    <section class="seo-section" aria-labelledby="matrix-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Verified 1-Shot Capture Log</p>
          <h2 id="matrix-heading">{esc(heading)}</h2>
        </div>
        <p>{esc(intro)}</p>
      </div>
      <div class="table-scroll">
        <table class="bench-table">
          <thead>
            <tr>
              <th>Model</th>
              <th>Provider</th>
              <th>Engine</th>
              <th>Generated Artifact</th>
              <th>Lines</th>
              <th>Latency</th>
              <th>Capture</th>
            </tr>
          </thead>
          <tbody>
            {rows_html}
          </tbody>
        </table>
      </div>
    </section>"""


def render_faq_section(kicker: str, heading: str, intro: str, faqs: list[tuple[str, str]]) -> str:
    items = "\n          ".join(
        f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>"
        for q, a in faqs
    )
    return f"""    <section class="seo-section" aria-labelledby="faq-heading">
      <div class="faq-grid">
        <div>
          <p class="section-kicker">{esc(kicker)}</p>
          <h2 id="faq-heading">{esc(heading)}</h2>
          <p>{esc(intro)}</p>
        </div>
        <div class="faq-list">
          {items}
        </div>
      </div>
    </section>"""


def render_related_suites(current_id: str, suites: list[dict]) -> str:
    others = [s for s in suites if s["id"] != current_id]
    cards = "\n        ".join(
        f"""<a class="related-card" href="{esc(s['permalink'])}">
          <span>{esc(s['number'])} · {len(s['models'])} Models</span>
          <h3>{esc(s['shortTitle'])}</h3>
          <p>{esc(s['subtitle'][:145].rsplit(' ', 1)[0])}…</p>
          <b>Open benchmark →</b>
        </a>"""
        for s in others
    )
    return f"""    <section class="seo-section" aria-labelledby="related-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Continue Comparing</p>
          <h2 id="related-heading">Explore other visual benchmarks.</h2>
        </div>
        <p>Every suite uses the same isolated sandbox architecture, blind voting mode, and full HTML source inspection. Read the <a href="/methodology" style="text-decoration:underline;color:var(--green)">evaluation methodology</a>.</p>
      </div>
      <div class="related-grid">
        {cards}
      </div>
    </section>"""


def build_faq_ld(faqs: list[tuple[str, str]]) -> dict:
    return {
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
            for q, a in faqs
        ],
    }


def build_home(data: dict) -> str:
    suites = data["suites"]
    flagship = suites[0]
    total_runs = sum(len(s["models"]) for s in suites)
    updated = data["site"]["updated"]

    title = "Guagua Bench: Real 1-Shot Visual AI Model Benchmarks"
    description = (
        "Watch 30 unedited 1-shot HTML/SVG/Canvas captures from 12 frontier LLMs side by side: Pelican 2D animation, spinning hexagon physics, arcade games, and UI."
    )
    canonical = f"{SITE_URL}/"

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": f"{SITE_URL}/#website",
                "url": canonical,
                "name": "Guagua Bench",
                "description": description,
                "inLanguage": "en",
            },
            {
                "@type": "Organization",
                "@id": f"{SITE_URL}/#organization",
                "name": "Guagua Bench",
                "url": canonical,
                "logo": {"@type": "ImageObject", "url": f"{SITE_URL}/assets/favicon.svg"},
                "founder": {"@type": "Person", "name": "Alvin Li", "url": "https://github.com/dmf6009"},
            },
            {
                "@type": ["CollectionPage", "ItemList"],
                "@id": f"{SITE_URL}/#suites",
                "url": canonical,
                "name": "Visual AI Model Benchmark Suites",
                "dateModified": updated,
                "isPartOf": {"@id": f"{SITE_URL}/#website"},
                "numberOfItems": len(suites),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "url": f"{SITE_URL}{s['permalink']}",
                        "name": s["title"],
                    }
                    for i, s in enumerate(suites)
                ],
            },
            build_faq_ld(HOME_FAQS),
        ],
    }

    suite_cards = "\n        ".join(
        f"""<a class="suite-card{" featured" if s.get("featured") else ""}" href="{esc(s['permalink'])}">
          <span class="suite-card-num">{esc(s['number'])} · {"Flagship · " if s.get("featured") else ""}{len(s['models'])} Models</span>
          <h3>{esc(s['shortTitle'])}</h3>
          <p>{esc(s['subtitle'][:155].rsplit(' ', 1)[0])}…</p>
          <b>Open full comparison →</b>
        </a>"""
        for s in suites
    )

    head = render_head(title, description, canonical, json_ld, preload_data=True)
    header = render_header("/")
    table_sec = render_comparison_table(
        flagship,
        "Flagship 12-Model Pelican 2D Capture Log",
        "Every frontier model receives the exact same frozen prompt above. All 12 sandboxes are unedited first-try outputs captured on December 12, 2026.",
    )
    faq_sec = render_faq_section(
        "Common Questions",
        "About Guagua Bench",
        "How prompts are standardized, how sandboxes stay safe, and how Template Demos transition into raw 1-Shot Captures.",
        HOME_FAQS,
    )

    return f"""{head}
<body>
  <a class="skip-link" href="#arena">Skip to live comparison</a>
{header}

  <main data-arena data-mode="home">
    <section class="hero" aria-labelledby="hero-title">
      <svg class="hero-rings" viewBox="0 0 520 520" aria-hidden="true">
        <circle cx="260" cy="260" r="240" fill="none" stroke="#d6d3c7" stroke-width="1"/>
        <circle cx="260" cy="260" r="190" fill="none" stroke="#d6d3c7" stroke-width="1"/>
        <circle cx="260" cy="260" r="140" fill="none" stroke="#d6d3c7" stroke-width="1"/>
      </svg>
      <div class="hero-inner">
        <div>
          <p class="eyebrow"><span></span> Live Visual LLM Benchmark · Sandboxed Side-by-Side</p>
          <h1 id="hero-title">One prompt.<br><em>Every model side by side.</em></h1>
          <p class="hero-intro">Leaderboards reduce frontier AI models to a single number. Guagua Bench runs <strong>30 unedited, first-try 1-shot HTML, SVG, and Canvas captures</strong> from <strong>GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Astra, Gemini 4 Neon, Gemini 4 Argon, Gemini 3.8 Flash, Qwen4-Max, Qwen3.8-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M3</strong> live on one screen.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#arena">Watch Live Comparison ↓</a>
            <a class="btn" href="/methodology">How We Evaluate</a>
          </div>
        </div>
        <div class="hero-stamp" aria-hidden="true">
          <span>LIVE SUITES</span>
          <strong>0{len(suites)}</strong>
          <small>{total_runs} SANDBOXED RUNS</small>
        </div>
      </div>
    </section>

    <section class="suite-tabs-section" aria-label="Switch benchmark suite">
      <div class="suite-tabs-inner">
        <div class="suite-tabs" id="suite-tabs" role="tablist" aria-label="Benchmark suites"></div>
        <a class="suite-permalink" id="suite-permalink" href="{esc(flagship['permalink'])}">Open permalink {esc(flagship['permalink'])} ↗</a>
      </div>
    </section>

    <section class="arena-section" id="arena" aria-labelledby="arena-title">
      <div class="arena-header">
        <div class="arena-title-wrap">
          <p class="section-kicker" id="arena-kicker">BENCHMARK {esc(flagship['number'])} · {esc(flagship['category'])}</p>
          <h2 id="arena-title">{esc(flagship['title'])}</h2>
          <p class="arena-subtitle" id="arena-subtitle">{esc(flagship['subtitle'])}</p>
        </div>
        <div class="arena-meta-pills">
          <span class="meta-pill" id="arena-count-pill">{len(flagship['models'])} Sandboxed Outputs</span>
          <span class="meta-pill demo-note">100% Real 1-Shot Captures · Dec 2026</span>
        </div>
      </div>

      <div class="prompt-card">
        <div class="prompt-head">
          <span class="prompt-label"><span class="prompt-dot"></span> Exact Shared Prompt</span>
          <button class="btn btn-sm" id="copy-prompt-btn" type="button">Copy Prompt</button>
        </div>
        <p class="prompt-body" id="prompt-body">{esc(flagship['prompt'])}</p>
      </div>

      <div class="arena-toolbar">
        <div class="toolbar-group" id="provider-filters" role="group" aria-label="Filter by provider"></div>
        <div class="toolbar-group">
          <button class="control-btn" id="replay-all-btn" type="button">↻ Replay All</button>
          <button class="control-btn" id="pause-all-btn" type="button">⏸ Pause All</button>
          <button class="control-btn" id="blind-mode-btn" type="button">🙈 Blind Mode</button>
          <div class="layout-group" role="group" aria-label="Grid layout">
            <button type="button" data-layout="3" class="active">3-Col</button>
            <button type="button" data-layout="2">2-Col</button>
            <button type="button" data-layout="duel">1v1 Duel</button>
          </div>
        </div>
      </div>

      <div class="blind-banner" id="blind-banner" hidden>
        <span><strong>Blind Mode Active:</strong> Model identities are hidden and card order is shuffled. Pick your favorite without brand bias, then reveal.</span>
        <button class="btn btn-sm btn-primary" id="reveal-blind-btn" type="button">Reveal Models</button>
      </div>

      <div class="duel-bar" id="duel-bar" hidden>
        <div class="duel-picker">
          <label for="duel-left">Left Contender</label>
          <select id="duel-left"></select>
        </div>
        <div class="duel-vs">vs</div>
        <div class="duel-picker">
          <label for="duel-right">Right Contender</label>
          <select id="duel-right"></select>
        </div>
      </div>

      <div class="model-grid" id="model-grid" aria-live="polite"></div>
      <noscript><p class="model-note">Enable JavaScript to run the live interactive sandboxes, or review the complete pre-rendered comparison table below.</p></noscript>
    </section>

{table_sec}

    <section class="suites-overview" aria-labelledby="suites-heading">
      <div class="section-header-row">
        <div>
          <p class="section-kicker">Benchmark Suites</p>
          <h2 id="suites-heading">Four visual tests that numbers miss.</h2>
        </div>
        <p>Every suite targets a distinct failure mode in frontier coding models—from biological anatomy and crank kinematics to collision math, playable game loops, and typographic taste. Each runs in an isolated sandbox with zero external libraries.</p>
      </div>
      <div class="suite-cards-grid">
        {suite_cards}
      </div>
    </section>

    <section class="rubric-section" aria-labelledby="rubric-heading">
      <div class="rubric-box">
        <div>
          <p class="section-kicker">Active Suite Rubric</p>
          <h2 id="rubric-heading">Transparent rules. Zero cherry-picking.</h2>
          <p>Every sandbox on Guagua Bench is an unedited <strong>1-Shot Capture</strong> generated directly from the frozen prompt with zero follow-up debugging or hand fixes. Use <strong>Blind Mode</strong> to vote without brand bias, or click <strong>Inspect</strong> to audit the raw single-file HTML.</p>
          <a class="btn btn-primary" href="/methodology">Read Full Methodology →</a>
        </div>
        <ol class="rubric-list" id="rubric-list">
          {render_rubric_items(flagship)}
        </ol>
      </div>
    </section>

{faq_sec}
  </main>

{render_modal()}

{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_suite_page(suite: dict, data: dict) -> str:
    cfg = SUITE_SEO[suite["id"]]
    canonical = f"{SITE_URL}{suite['permalink']}"
    updated = data["site"]["updated"]

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Guagua Bench", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": suite["title"], "item": canonical},
                ],
            },
            {
                "@type": "Dataset",
                "name": suite["title"],
                "description": cfg["description"],
                "url": canonical,
                "dateModified": updated,
                "inLanguage": "en",
                "creator": {"@type": "Person", "name": "Alvin Li", "url": "https://github.com/dmf6009"},
                "keywords": [
                    "AI model benchmark",
                    "LLM visual evaluation",
                    suite["shortTitle"],
                    *[m["name"] for m in suite["models"]],
                ],
            },
            {
                "@type": "ItemList",
                "name": f"{suite['shortTitle']} — Compared Frontier Models",
                "numberOfItems": len(suite["models"]),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "name": f"{m['name']} ({m['provider']}) — {m['tech']}",
                        "description": m["note"],
                    }
                    for i, m in enumerate(suite["models"])
                ],
            },
            build_faq_ld(cfg["faqs"]),
        ],
    }

    head = render_head(cfg["title"], cfg["description"], canonical, json_ld, preload_data=True)
    header = render_header(suite["permalink"])
    table_sec = render_comparison_table(suite, cfg["table_heading"], cfg["table_intro"])
    faq_sec = render_faq_section(
        "Suite FAQ",
        f"Questions about {suite['shortTitle']}",
        "How this benchmark tests frontier coding models and how to interpret the live sandbox results.",
        cfg["faqs"],
    )
    related_sec = render_related_suites(suite["id"], data["suites"])

    return f"""{head}
<body>
  <a class="skip-link" href="#arena">Skip to comparison grid</a>
{header}

  <main data-arena data-suite="{esc(suite['id'])}">
    <section class="suite-hero">
      <p class="breadcrumbs"><a href="/">Home</a> / Benchmark {esc(suite['number'])} · {esc(suite['shortTitle'])}</p>
      <p class="section-kicker" id="arena-kicker">BENCHMARK {esc(suite['number'])} · {esc(suite['category'])}</p>
      <h1 id="arena-title">{cfg['h1_html']}</h1>
      <p class="suite-hero-desc" id="arena-subtitle">{esc(suite['subtitle'])}</p>
    </section>

    <section class="arena-section" id="arena" aria-label="Live benchmark arena">
      <div class="prompt-card">
        <div class="prompt-head">
          <span class="prompt-label"><span class="prompt-dot"></span> Exact Shared Prompt</span>
          <button class="btn btn-sm" id="copy-prompt-btn" type="button">Copy Prompt</button>
        </div>
        <p class="prompt-body" id="prompt-body">{esc(suite['prompt'])}</p>
      </div>

      <div class="arena-toolbar">
        <div class="toolbar-group" id="provider-filters" role="group" aria-label="Filter by provider"></div>
        <div class="toolbar-group">
          <button class="control-btn" id="replay-all-btn" type="button">↻ Replay All</button>
          <button class="control-btn" id="pause-all-btn" type="button">⏸ Pause All</button>
          <button class="control-btn" id="blind-mode-btn" type="button">🙈 Blind Mode</button>
          <div class="layout-group" role="group" aria-label="Grid layout">
            <button type="button" data-layout="3" class="active">3-Col</button>
            <button type="button" data-layout="2">2-Col</button>
            <button type="button" data-layout="duel">1v1 Duel</button>
          </div>
        </div>
      </div>

      <div class="blind-banner" id="blind-banner" hidden>
        <span><strong>Blind Mode Active:</strong> Model identities are hidden and shuffled. Pick your favorite without bias, then reveal.</span>
        <button class="btn btn-sm btn-primary" id="reveal-blind-btn" type="button">Reveal Models</button>
      </div>

      <div class="duel-bar" id="duel-bar" hidden>
        <div class="duel-picker"><label for="duel-left">Left Contender</label><select id="duel-left"></select></div>
        <div class="duel-vs">vs</div>
        <div class="duel-picker"><label for="duel-right">Right Contender</label><select id="duel-right"></select></div>
      </div>

      <div class="model-grid" id="model-grid" aria-live="polite"></div>
      <noscript><p class="model-note">Enable JavaScript to run the live interactive sandboxes, or review the complete pre-rendered comparison table below.</p></noscript>
    </section>

{table_sec}

    <section class="rubric-section" aria-labelledby="rubric-heading">
      <div class="rubric-box">
        <div>
          <p class="section-kicker">Scoring Rubric</p>
          <h2 id="rubric-heading">{esc(cfg['rubric_heading'])}</h2>
          <p>{esc(cfg['rubric_copy'])}</p>
          <a class="btn btn-primary" href="{esc(cfg['next_href'])}">{esc(cfg['next_label'])}</a>
        </div>
        <ol class="rubric-list" id="rubric-list">
          {render_rubric_items(suite)}
        </ol>
      </div>
    </section>

{faq_sec}

{related_sec}
  </main>

{render_modal()}

{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_sitemap(data: dict) -> str:
    updated = data["site"]["updated"]
    urls = [
        (f"{SITE_URL}/", "1.0", "weekly"),
        *[(f"{SITE_URL}{s['permalink']}", "0.95" if s.get("featured") else "0.9", "weekly") for s in data["suites"]],
        (f"{SITE_URL}/methodology", "0.8", "monthly"),
        (f"{SITE_URL}/about", "0.6", "monthly"),
        (f"{SITE_URL}/contact", "0.5", "monthly"),
        (f"{SITE_URL}/privacy", "0.3", "yearly"),
        (f"{SITE_URL}/terms", "0.3", "yearly"),
        (f"{SITE_URL}/cookies", "0.3", "yearly"),
    ]
    entries = "\n".join(
        f"  <url><loc>{loc}</loc><lastmod>{updated}</lastmod><changefreq>{freq}</changefreq><priority>{prio}</priority></url>"
        for loc, prio, freq in urls
    )
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{entries}
</urlset>
"""


def build_llms_txt(data: dict) -> str:
    lines = [
        "# Guagua Bench",
        "",
        "> Independent visual AI model benchmarks comparing frontier LLMs side by side on identical single-file HTML/SVG/Canvas prompts.",
        "",
        f"Canonical URL: {SITE_URL}/",
        f"Last updated: {data['site']['updated']}",
        "",
        "## Benchmark Suites",
        "",
    ]
    for s in data["suites"]:
        models_str = ", ".join(f"{m['name']} ({m['provider']})" for m in s["models"])
        lines.append(f"### {s['number']}. [{s['title']}]({SITE_URL}{s['permalink']})")
        lines.append(f"- Category: {s['category']}")
        lines.append(f"- Compared models ({len(s['models'])}): {models_str}")
        lines.append(f"- Exact shared prompt: {s['prompt']}")
        lines.append("")

    lines.extend([
        "## Reference & Policies",
        "",
        f"- [Evaluation Methodology]({SITE_URL}/methodology)",
        f"- [About]({SITE_URL}/about)",
        f"- [Contact]({SITE_URL}/contact)",
        f"- [Privacy Policy]({SITE_URL}/privacy)",
        f"- [Terms of Use]({SITE_URL}/terms)",
        f"- [Cookie Policy]({SITE_URL}/cookies)",
        f"- [XML Sitemap]({SITE_URL}/sitemap.xml)",
        "",
    ])
    return "\n".join(lines)


def main() -> None:
    data = json.loads((ROOT / "data" / "benchmarks.json").read_text(encoding="utf-8"))
    (ROOT / "index.html").write_text(build_home(data), encoding="utf-8")
    for suite in data["suites"]:
        out = ROOT / f"{suite['id']}.html"
        out.write_text(build_suite_page(suite, data), encoding="utf-8")
    (ROOT / "sitemap.xml").write_text(build_sitemap(data), encoding="utf-8")
    (ROOT / "llms.txt").write_text(build_llms_txt(data), encoding="utf-8")
    print(f"Synced index.html, {len(data['suites'])} suite pages, sitemap.xml, and llms.txt.")


if __name__ == "__main__":
    main()
