#!/usr/bin/env python3
"""Generate SEO-optimized static HTML pages (home, 4 suites, /models/*, /compare/*),
JSON-LD structured data, sitemap.xml, and llms.txt from data/benchmarks.json.
Run after editing data/benchmarks.json:
    python3 scripts/sync-seo.py
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_URL = "https://guagua-alvin.top"
OG_IMAGE = f"{SITE_URL}/assets/og-card.png"
ADSENSE_CLIENT = "ca-pub-3191558815455000"
ADSENSE_SLOT = "4147381417"
ADSENSE_SLOTS_ENABLED = False

FLAGSHIP_COMPARE_SLUGS = {
    "claude-opus-5-6-vs-claude-sonnet-5-6",
    "claude-opus-5-6-vs-gpt-6-3-astra",
    "claude-opus-5-6-vs-gemini-helium",
    "gemini-helium-vs-gpt-6-3-astra",
    "kimi-k3-2-flash-vs-claude-sonnet-5-6",
    "deepseek-v4-1-flash-1214-vs-qwen4-max",
}

ARTICLE_URLS = [
    "/articles/",
    "/articles/3d-physics-arena-benchmark",
    "/articles/claude-opus-5-6-vs-sonnet-5-6-webgl",
    "/articles/kimi-k3-2-flash-vs-claude-sonnet-5-6",
    "/articles/open-source-coding-llms-visual-benchmark",
]

COMPARE_MATCHUPS = [
    ("claude-opus-5-6", "claude-sonnet-5-6", "Dec 22 launch showdown: Anthropic Claude Opus 5.6 vs Claude Sonnet 5.6 across all 7 live 1-shot suites — including Sonnet 5.6 outshining Opus 5.6 on Black Hole WebGL and Opus 5.6 dominating Christmas Supercar 3D."),
    ("claude-opus-5-6", "gemini-helium", "Frontier clash: Anthropic Claude Opus 5.6 vs Google Gemini Helium across all 7 zero-CDN visual, pure SVG, 3D supercar, and WebGL black hole suites."),
    ("claude-opus-5-6", "gpt-6-3-astra", "Anthropic Claude Opus 5.6 vs OpenAI GPT-6.3 Astra across all 7 live 1-shot HTML, SVG, Canvas, and WebGL benchmarks."),
    ("claude-opus-5-6", "claude-opus-5-5", "Generational Anthropic upgrade test: Claude Opus 5.6 vs Claude Opus 5.5 across Pelican 2D, Hexagon Physics, Arcade Games, and UI Craft."),
    ("claude-sonnet-5-6", "gemini-helium", "Anthropic Claude Sonnet 5.6 vs Google Gemini Helium across all 7 live 1-shot suites — Black Hole WebGL, Supercar 3D, Pelican 2D, and Pure SVG."),
    ("claude-sonnet-5-6", "gpt-6-3-astra", "Anthropic Claude Sonnet 5.6 vs OpenAI GPT-6.3 Astra across all 7 visual coding & WebGL shader benchmarks."),
    ("gemini-helium", "gpt-6-3-astra", "Launch showdown: brand-new Google Gemini Helium (Gemini 4 Helium) vs OpenAI GPT-6.3 Astra across all 7 live 1-shot visual, pure SVG, and WebGL suites."),
    ("gemini-helium", "deepseek-v4-1-flash-1214", "Google Gemini Helium vs DeepSeek V4.1-Flash-1214 across all 6 live 1-shot suites — Pelican 2D, Hexagon, Arcade, UI Craft, Pure SVG & Christmas Supercar."),
    ("gemini-helium", "claude-opus-5-5", "Google Gemini Helium vs Anthropic Claude Opus 5.5 across 2D animation, spinning hexagon physics, playable arcade, and interactive UI craft."),
    ("gemini-helium", "gemini-4-neon", "Google intra-family showdown: new Gemini Helium vs Gemini 4 Neon across all 6 live HTML, pure SVG, and Canvas suites."),
    ("deepseek-v4-1-flash-1214", "deepseek-v4-1-flash", "Upgrade test: new DeepSeek V4.1-Flash-1214 (Dec 14 release) vs previous DeepSeek-V4.1-Flash across all 5 live suites."),
    ("deepseek-v4-1-flash-1214", "claude-opus-5-5", "New DeepSeek V4.1-Flash-1214 vs Anthropic Claude Opus 5.5 across animation, physics, arcade, and UI."),
    ("deepseek-v4-1-flash-1214", "gpt-6-3-astra", "New DeepSeek V4.1-Flash-1214 vs OpenAI GPT-6.3 Astra across all 5 visual & pure SVG coding suites."),
    ("deepseek-v4-1-flash-1214", "gemini-4-neon", "New DeepSeek V4.1-Flash-1214 vs Google Gemini 4 Neon side by side across all 5 suites."),
    ("deepseek-v4-1-flash-1214", "qwen4-max", "Open-weights showdown: DeepSeek V4.1-Flash-1214 vs Alibaba Qwen4-Max across pure SVG, games, physics, and UI."),
    ("claude-opus-5-5", "gpt-6-3-astra", "Anthropic Claude Opus 5.5 vs OpenAI GPT-6.3 Astra (Astra 6.3 benchmark) across all shared visual coding suites."),
    ("claude-opus-5-5", "gemini-4-neon", "Gemini 4 Neon vs Claude Opus 5.5 (Gemini Neon vs Opus 5.5 benchmark) across animation, physics, arcade, and UI."),
    ("gpt-6-3-astra", "gemini-4-neon", "OpenAI GPT-6.3 Astra vs Google Gemini 4 Neon across all 5 visual & SVG coding benchmarks."),
    ("gpt-6-3-astra", "gpt-6-2-astra", "Generational OpenAI comparison: GPT-6.3 Astra vs GPT-6.2 Astra across 5 live suites."),
    ("claude-opus-5-5", "qwen4-max", "Claude Opus 5.5 vs Alibaba Qwen4-Max across animation, physics, arcade, and interactive UI."),
    ("qwen4-max", "deepseek-v4-1-flash", "Alibaba Qwen4-Max vs DeepSeek-V4.1-Flash across all 5 live visual & SVG coding suites."),
    ("glm-5-4", "gemini-4-neon", "Z.ai GLM-5.4 benchmark vs Google Gemini 4 Neon across 5 live HTML, SVG, and Canvas tests."),
    ("glm-5-4", "gpt-6-3-astra", "Z.ai GLM-5.4 benchmark vs OpenAI GPT-6.3 Astra across all 5 visual coding suites."),
    ("glm-5-4", "qwen4-max", "Z.ai GLM-5.4 vs Alibaba Qwen4-Max — open-weights flagship coding & SVG showdown across 5 suites."),
    ("minimax-m4", "glm-5-4", "MiniMax-M4 benchmark vs Z.ai GLM-5.4 across shared visual coding & physics suites."),
    ("kimi-k3-1-pro", "qwen4-max", "Moonshot Kimi K3.1 Pro vs Alibaba Qwen4-Max across all 5 live visual & SVG suites."),
    ("kimi-k3-2-flash", "claude-sonnet-5-6", "Moonshot Kimi K3.2 Flash vs Anthropic Claude Sonnet 5.6 across shared live 1-shot visual coding suites (Pelican, Hexagon, UI Craft)."),
    ("gemini-4-argon", "claude-opus-5-5", "Google Gemini 4 Argon benchmark vs Claude Opus 5.5 across 4 visual coding challenges."),
]

MODEL_SEO_ALIASES = {
    "claude-opus-5-6": "Claude Opus 5.6 Benchmark (Dec 22 Launch · All 7 Suites)",
    "claude-sonnet-5-6": "Claude Sonnet 5.6 Benchmark (Dec 22 Launch · All 7 Suites)",
    "gemini-helium": "Gemini Helium Benchmark (Gemini 4 Helium · Dec 19 Launch)",
    "deepseek-v4-1-flash-1214": "DeepSeek V4.1-Flash-1214 Benchmark (Dec 14 Release)",
    "gemini-4-neon": "Gemini Neon Benchmark",
    "gpt-6-3-astra": "Astra 6.3 Benchmark",
    "claude-opus-5-5": "Opus 5.5 Benchmark",
    "qwen4-max": "Qwen4 Max & Qwen SVG Benchmark",
    "deepseek-v4-1-flash": "DeepSeek V4.1 Flash Benchmark",
    "glm-5-4": "GLM 5.4 Benchmark",
    "kimi-k3-1-pro": "Kimi K3.1 Pro Benchmark",
    "kimi-k3-2-flash": "Kimi K3.2 Flash Benchmark (Dec 2026 Launch)",
    "minimax-m4": "MiniMax M4 Benchmark",
    "gemini-4-argon": "Gemini 4 Argon Benchmark",
    "gpt-6-2-astra": "GPT-6.2 Astra Benchmark",
}

OPEN_SOURCE_IDS = [
    "deepseek-v4-1-flash-1214",
    "qwen4-max",
    "deepseek-v4-1-flash",
    "glm-5-4",
    "kimi-k3-1-pro",
    "kimi-k3-2-flash",
    "minimax-m4",
    "glm-5-3-flash",
]

SUITE_SEO = {
    "pelican-bicycle": {
        "title": "Pelican Riding a Bicycle 2D LLM Benchmark | Guagua Bench",
        "description": "Compare 14 real 1-shot AI captures — Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Qwen4-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro & MiniMax-M3.",
        "h1_html": "Pelican Riding a Bicycle <em>(2D Animation)</em>",
        "rubric_heading": "What makes a pelican on a bicycle hard for LLMs?",
        "rubric_copy": "Drawing a static bird is easy; coordinating biological anatomy (long beak, throat pouch, wing-to-handlebar reach) with mechanical geometry (frame triangle, rotating crank, spoked wheels, and synchronized pedaling) exposes spatial reasoning gaps immediately.",
        "next_href": "/spinning-hexagon",
        "next_label": "Next Suite: Hexagon Physics →",
        "table_heading": "14-Model Pelican 2D Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try outputs captured in December 2026 using the exact same frozen prompt—showing real output line count, generation latency, and rendering engine.",
        "faqs": [
            (
                "What is the Pelican Riding a Bicycle LLM benchmark?",
                "Popularized by Simon Willison as a quick SVG drawing test for language models, the Pelican Riding a Bicycle challenge tests whether an LLM truly understands 2D spatial composition. Guagua Bench extends it into a full 2D animation prompt requiring rotating spoked wheels, crank-to-leg kinematics, recognizable pelican anatomy, and coastal parallax motion in one self-contained HTML file.",
            ),
            (
                "Are these Pelican 2D animations real model outputs?",
                "Yes. All 14 sandboxes on this page are genuine, unedited single-shot (1-Shot) HTML outputs captured from Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Astra, Gemini 4 Argon, Gemini 3.8 Flash, Qwen4-Max, Qwen3.8-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M3.",
            ),
            (
                "How does Blind Mode work in Guagua Bench?",
                "Clicking Blind Mode hides every model name, provider badge, and source path while shuffling the comparison grid. You can watch all animations simultaneously, vote for your favorite output without brand bias, and then click Reveal Models.",
            ),
            (
                "Can I inspect the exact HTML, SVG, and Canvas source code?",
                "Yes. Every card includes an Inspect button that opens an enlarged live sandbox alongside the complete standalone HTML file returned by the model with one-click copy.",
            ),
        ],
    },
    "spinning-hexagon": {
        "title": "Spinning Hexagon 2D Physics LLM Benchmark | Guagua Bench",
        "description": "Real 1-shot 2D physics benchmark comparing Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, Qwen4-Max, DeepSeek-V4.1-Flash, and GLM-5.4 on a rotating hexagon.",
        "h1_html": "Bouncing Balls in a <em>Spinning Hexagon</em>",
        "rubric_heading": "Why spinning polygons break naive LLM physics.",
        "rubric_copy": "Static bounding boxes are trivial, but rotating polygon walls require transforming into edge-normal coordinates, transferring tangential wall velocity at the contact point, and sub-stepping so fast balls never tunnel out.",
        "next_href": "/one-shot-arcade",
        "next_label": "Next Suite: One-Shot Arcade →",
        "table_heading": "8-Model Spinning Hexagon Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try HTML5 Canvas physics simulations captured in December 2026 with objective line count and generation latency.",
        "faqs": [
            (
                "Why is the bouncing ball in a spinning hexagon a classic LLM benchmark?",
                "Because it tests real 2D math rather than memorized boilerplate. A model must compute rotating polygon edge normals, calculate wall surface velocity from angular speed, resolve elastic restitution, and prevent tunneling through moving boundaries.",
            ),
            (
                "Can I interact with the physics simulations directly?",
                "Yes. Click anywhere inside any sandboxed hexagon canvas to spawn additional balls and test whether multi-ball collisions and wall containment remain stable.",
            ),
            (
                "What failure modes commonly appear in weaker models?",
                "Common failures include balls clipping outside the rotating hexagon corners, walls failing to impart tangential spin/friction, energy explosion that shoots balls off-screen, or jittering balls stuck inside edges.",
            ),
        ],
    },
    "one-shot-arcade": {
        "title": "One-Shot Playable Arcade Game LLM Benchmark | Guagua Bench",
        "description": "Play and compare 8 real 1-shot HTML5 arcade games built by Claude Opus 5.5, GPT-6.3 Astra, Gemini 4 Neon, GPT-6.2 Astra, Qwen4-Max, and DeepSeek-V4.1-Flash.",
        "h1_html": "One-Shot Playable <em>Arcade Games</em>",
        "rubric_heading": "Shipping a complete playable game loop in one turn.",
        "rubric_copy": "Playable micro-games combine state machines, responsive pointer or keyboard controls, fair hitboxes, particle juice, and clean restart logic—exposing gameplay bugs that static code benchmarks miss.",
        "next_href": "/ui-dashboard",
        "next_label": "Next Suite: Interactive UI Craft →",
        "table_heading": "8-Model One-Shot Arcade Real Capture Log",
        "table_intro": "Every game below is a single-shot HTML5 Canvas output captured in December 2026—click any card to play live.",
        "faqs": [
            (
                "How do I play the games inside the comparison grid?",
                "Click directly inside any sandboxed canvas to take over from the built-in attract-mode AI. You can also click Inspect to play in a larger modal view or study the complete game loop code.",
            ),
            (
                "Why test LLMs on one-shot playable games?",
                "A working game requires tight coordination across rendering, delta-time physics, collision rules, input handling, and state resets—all inside a single self-contained file with zero external assets.",
            ),
            (
                "Are the game sandboxes safe to run in my browser?",
                'Yes. Each game runs in a restricted iframe with sandbox="allow-scripts" and a strict Content Security Policy blocking network exfiltration and parent-page access.',
            ),
        ],
    },
    "ui-dashboard": {
        "title": "Interactive UI Craft LLM Benchmark | Guagua Bench",
        "description": "Compare 8 real 1-shot zero-framework interactive UI widgets built by Claude Opus 5.5, GPT-6.3 Astra, GPT-6.2 Astra, Gemini 4 Argon, Qwen4-Max, and GLM-5.4.",
        "h1_html": "Interactive UI <em>Craft &amp; Layout</em>",
        "rubric_heading": "Frontend taste cannot be unit-tested.",
        "rubric_copy": "Evaluating spacing, contrast, typographic rhythm, and tactile micro-interactions side by side reveals which models genuinely design cohesive interfaces versus merely stacking generic cards.",
        "next_href": "/svg-precision",
        "next_label": "Next Suite: Pure SVG Precision →",
        "table_heading": "Interactive UI Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try zero-framework web widgets generated in December 2026—from wave synthesizers and audio consoles to focus timers and harmonographs.",
        "faqs": [
            (
                "Why disallow CSS frameworks like Tailwind or Bootstrap in this UI benchmark?",
                "Requiring single-file vanilla HTML, CSS, and JavaScript isolates a model's genuine visual judgment—spacing scale, contrast ratio, layout responsiveness, and micro-interaction craft—without hiding behind external theme defaults.",
            ),
            (
                "What makes a good UI output on this benchmark?",
                "Strong outputs exhibit clear typographic hierarchy, high contrast legibility, genuinely functional controls that update live state, and zero overflow across container sizes.",
            ),
            (
                "How can I submit another model's HTML output to Guagua Bench?",
                'Copy the exact prompt from any suite, save the model\'s unedited single-file HTML output under benchmarks/<suite>/<model>.html, register it in data/benchmarks.json with status "captured", and open a pull request on GitHub.',
            ),
        ],
    },
    "svg-precision": {
        "title": "Pure SVG Clock & Qwen SVG LLM Benchmark | Guagua Bench",
        "description": "Compare pure-SVG mechanical skeleton clocks (zero Canvas) from Qwen4-Max, GPT-6.3 Astra, Claude 5.6, Gemini Helium, DeepSeek 1214 & GLM-5.4 live.",
        "h1_html": "Pure SVG Precision <em>(Mechanical Skeleton Clock)</em>",
        "rubric_heading": "Why pure SVG analog clocks expose spatial math bugs.",
        "rubric_copy": "Drawing a skeleton mechanical clock in pure SVG (zero <canvas>) forces an LLM to compute exact radial coordinates for 12 Roman numerals and 60 minute ticks, construct interlocking gear teeth, align live local-time hands, and layer metallic SVG gradients cleanly.",
        "next_href": "/christmas-supercar",
        "next_label": "Next Suite: Christmas Supercar 3D →",
        "table_heading": "Pure SVG Precision Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try pure-SVG outputs (zero Canvas, zero external assets) captured in December 2026—benchmarking Qwen SVG, Gemini 4 Neon, GPT-6.3 Astra, GLM-5.4, DeepSeek-V4.1-Flash, and Kimi K3.1 Pro side by side.",
        "faqs": [
            (
                "What is the Pure SVG Precision Benchmark?",
                "Inspired by SVG-Bench and visual analog clock evaluations, this suite asks frontier LLMs to generate an intricate Swiss mechanical skeleton clock in 100% pure SVG (zero HTML5 Canvas) with mathematically placed ticks, Roman numerals, rotating brass gears, live local-time hands, and 10:10 / Day-Night controls.",
            ),
            (
                "How does Qwen4-Max perform on pure SVG generation (Qwen SVG)?",
                "You can inspect Qwen4-Max's unedited 1-shot pure-SVG mechanical clock directly inside the live comparison grid above and compare its gear geometry, typography, and SVG code size against GPT-6.3 Astra, Gemini 4 Neon, DeepSeek-V4.1-Flash, GLM-5.4, and Kimi K3.1 Pro.",
            ),
            (
                "Why ban HTML5 Canvas on this SVG benchmark?",
                "Banning Canvas isolates declarative vector geometry: models must author valid SVG paths, transforms, gradients, and filters rather than falling back to imperative 2D drawing loops.",
            ),
        ],
    },
    "christmas-supercar": {
        "title": "Christmas Supercar 3D & WebGL Benchmark | Guagua Bench",
        "description": "Compare 1-shot zero-CDN 3D & WebGL renders of a red supercar on Christmas night from Claude 5.6, GPT-6.3 Astra, Gemini Helium, Qwen4-Max & DeepSeek 1214.",
        "h1_html": "Red Supercar on <em>Christmas Night (3D &amp; WebGL)</em>",
        "rubric_heading": "Why a snowy Christmas night highway exposes 3D lighting & shader gaps.",
        "rubric_copy": "Inspired by viral X 1-shot driving comparisons, rendering a speeding red supercar on a wet winter highway without external libraries tests perspective math, volumetric headlights, taillight road reflections, falling snow depth, and cohesive holiday atmosphere all at once.",
        "next_href": "/black-hole-shader",
        "next_label": "Next Suite: Black Hole Shader →",
        "table_heading": "7-Model Christmas Night Supercar Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try single-file HTML outputs (zero external libraries or CDNs) captured on December 18, 2026 — comparing native WebGL/GLSL and HTML5 Canvas 3D engines side by side.",
        "faqs": [
            (
                "What is the Christmas Night Red Supercar LLM benchmark?",
                "Inspired by popular side-by-side holiday driving tests on X, this suite gives every model the exact same zero-dependency 1-shot prompt: render a sleek red supercar driving home down a snowy pine-lined highway on Christmas night with glowing taillights, headlights, wet road reflections, drifting snow, and festive streetlamps.",
            ),
            (
                "Which model wrote a native WebGL 3D engine without Three.js?",
                "Alibaba Qwen4-Max wrote a complete 350-line zero-library native WebGL / GLSL 3D engine from scratch, creating a striking retro 3D contrast against the stylized high-detail HTML5 Canvas engines from GPT-6.3 Astra, Gemini 4 Neon, DeepSeek V4.1-Flash-1214, GLM-5.4, GPT-6.2 Astra, and Gemini 4 Argon.",
            ),
            (
                "Why did DeepSeek V4.1-Flash-1214 run with thinking disabled on this suite?",
                "On our full-reasoning test (max_tokens=65536), DeepSeek V4.1-Flash-1214 spent over 207,000 characters in internal reasoning and hit the token cap before emitting HTML. With thinking disabled, it returned a complete 862-line animated Christmas Night Drive in 21.8 seconds.",
            ),
        ],
    },
    "black-hole-shader": {
        "title": "Black Hole WebGL Shader LLM Benchmark | Guagua Bench",
        "description": "Compare 9 frontier LLMs — Claude Opus 5.6, Sonnet 5.6, Gemini Helium, GPT-6.3 Astra, Qwen4-Max & DeepSeek 1214 — coding a WebGL/GLSL black hole in 1 shot.",
        "h1_html": "Black Hole <em>Gravitational Lensing (WebGL / GLSL)</em>",
        "rubric_heading": "Why relativistic black hole shaders separate true graphics coders.",
        "rubric_copy": "Raytracing a Schwarzschild black hole in pure native WebGL/GLSL (zero Three.js, zero textures) demands geodesic ray deflection, equatorial disk intersection, relativistic Doppler beaming, photon-ring precision, and filmic tone mapping all in one shot.",
        "next_href": "/cathedral-of-ice",
        "next_label": "Next Suite: Cathedral of Ice 3D →",
        "table_heading": "9-Model Black Hole WebGL / GLSL Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try single-file native WebGL / GLSL fragment shaders (zero libraries, zero textures) captured in December 2026 — including Claude Opus 5.6 & Sonnet 5.6 launch runs.",
        "faqs": [
            (
                "What is the Black Hole Gravitational Lensing WebGL LLM benchmark?",
                "Inspired by popular 1-shot black hole shader tests on X, this suite asks frontier LLMs to write a real-time black hole with relativistic gravitational lensing, Einstein ring starlight bending, a Doppler-beamed accretion disk, and interactive orbit controls in one zero-dependency HTML file.",
            ),
            (
                "Did every model write real native WebGL / GLSL shaders without Three.js?",
                "Yes. All 9 models on this page — Claude Opus 5.6, Claude Sonnet 5.6 (standout Einstein-ring starfield & twin blue lensed arcs), GPT-6.3 Astra, Gemini Helium (1,359-line 6-pass HDR geodesic raytracer), GPT-6.2 Astra, Qwen4-Max, Gemini 4 Neon, Gemini 4 Argon, and DeepSeek V4.1-Flash-1214 — compiled and rendered pure native WebGL/GLSL shaders with zero external scripts or textures.",
            ),
            (
                "Can I interact with the black hole simulations?",
                "Yes. Drag inside any sandbox to orbit around the accretion disk, scroll to zoom where supported, and use the corner HUD buttons to toggle gravitational lensing or adjust accretion spin speed.",
            ),
        ],
    },
    "cathedral-of-ice": {
        "title": "Cathedral of Ice & Whale 3D WebGL Benchmark | Guagua Bench",
        "description": "Compare 5 real 1-shot native WebGL/GLSL & Canvas 3D renders of a Cathedral of Ice with a whale: GPT-6.3 Astra, Gemini Helium, GPT-6.2 Astra & DeepSeek 1214.",
        "h1_html": "Cathedral of Ice <em>&amp; Swimming Whale (3D WebGL)</em>",
        "rubric_heading": "Why gothic glacial architecture + an organic swimming whale breaks 3D shaders.",
        "rubric_copy": "Rendering a vaulted ice cathedral without Three.js forces models to combine procedural gothic arch geometry, mirror floor reflections, volumetric aurora light, and an articulated organic 3D whale mesh inside a single zero-dependency file.",
        "next_href": "/pelican-bicycle",
        "next_label": "Back to Flagship: Pelican 2D →",
        "table_heading": "Cathedral of Ice & Whale Real 1-Shot Capture Log",
        "table_intro": "Unedited first-try single-file HTML outputs (zero external libraries or CDN scripts) captured on December 23, 2026 — pitting pure native WebGL/GLSL engines against HTML5 Canvas 3D projection math.",
        "faqs": [
            (
                "What is the Cathedral of Ice & Whale 3D LLM benchmark?",
                "Inspired by viral December 2026 3D generative shader comparisons on X, this suite tests whether frontier LLMs can build a real-time arctic Cathedral of Ice with vaulted gothic arches, aurora light, reflective frozen floor, and an articulated translucent whale swimming through the nave — using zero external libraries.",
            ),
            (
                "Which models rendered pure native WebGL / GLSL without Three.js?",
                "GPT-6.3 Astra (828 lines with sculpted humpback whale & two-pass mirror reflections), Gemini Helium (2,185-line 9-shader gothic cathedral with rose window & stencil reflections), GPT-6.2 Astra (compact 115-line / 15.8 KB Polar Observatory), and DeepSeek V4.1-Flash-1214 all compiled native WebGL/GLSL shaders from scratch, alongside Gemini 4 Neon's 630-line Canvas 3D engine.",
            ),
            (
                "Can I orbit the camera and toggle Aurora or Whale Speed?",
                "Yes. Drag inside any sandbox to orbit the cathedral nave, and use the corner HUD controls to toggle Aurora intensity, Whale swim speed, or Camera mode.",
            ),
        ],
    },
}

HOME_FAQS = [
    (
        "What is Guagua Bench?",
        "Guagua Bench is an independent visual AI model evaluation site that runs real, unedited single-shot HTML, SVG, and Canvas outputs from frontier LLMs side by side on the exact same prompt—including Pelican Riding a Bicycle 2D animations, spinning hexagon physics, playable arcade games, and interactive UI widgets.",
    ),
    (
        "Are all outputs on Guagua Bench real model generations?",
        "Yes. Every live sandbox across all 8 suites is a real, unedited 1-Shot Capture from frontier models including Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium, Claude Opus 5.5, GPT-6.3 Astra, DeepSeek V4.1-Flash-1214, Gemini 4 Neon, GPT-6.2 Astra, GPT-6.2 Sol, GPT-6 Astra, Gemini 4 Argon, Gemini 3.8 Flash, Qwen4-Max, Qwen3.8-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M3.",
    ),
    (
        "Why don't you display synthetic AI-generated 1-to-10 scores?",
        "Instead of arbitrary numbers, Guagua Bench reports objective capture telemetry (exact line count, real generation latency, and rendering engine) and lets you judge outputs directly with your own eyes—including Blind Mode voting and 1v1 comparison pages.",
    ),
    (
        "How do I compare two specific models head to head?",
        "Browse our dedicated 1v1 comparison pages under /compare/ (such as Claude Opus 5.5 vs GPT-6.3 Astra), or switch the homepage toolbar to 1v1 Duel to place any two models side by side.",
    ),
]


def esc(val: object) -> str:
    return html.escape(str(val), quote=True)


def collect_models(data: dict) -> dict[str, dict]:
    index: dict[str, dict] = {}
    for s in data["suites"]:
        for m in s["models"]:
            entry = index.setdefault(
                m["id"],
                {
                    "id": m["id"],
                    "name": m["name"],
                    "provider": m["provider"],
                    "release": m.get("release", "2026"),
                    "runs": [],
                },
            )
            entry["runs"].append({"suite": s, "model": m})
    return index


def profile_model_ids(models_index: dict[str, dict]) -> list[str]:
    return [mid for mid, info in models_index.items() if len(info["runs"]) >= 3]


def render_head(
    title: str,
    description: str,
    canonical: str,
    json_ld: dict,
    preload_data: bool = False,
    robots: str = "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1",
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
  <meta name="google-adsense-account" content="{ADSENSE_CLIENT}">
  <meta name="msvalidate.01" content="FB56B88BBE7B50A0F8B6343F81F1CA59">
  <meta name="robots" content="{esc(robots)}">
  <meta name="theme-color" content="#f7f5ed">
  <link rel="canonical" href="{esc(canonical)}">
  <link rel="alternate" hreflang="en" href="{esc(canonical)}">
  <link rel="alternate" hreflang="x-default" href="{esc(canonical)}">
  <link rel="sitemap" type="application/xml" href="/sitemap.xml">
  <link rel="alternate" type="application/rss+xml" title="Guagua Bench RSS Feed" href="/feed.xml">
  <link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="/manifest.webmanifest">
{preload}  <style>*{{box-sizing:border-box}}body{{margin:0;background:#f7f5ed;color:#151712;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow-x:hidden}}.skip-link{{position:fixed;top:-80px;left:16px}}.site-header{{position:sticky;top:0;z-index:60;background:rgba(247,245,237,.94);border-bottom:1px solid #d6d3c7}}.header-inner{{max-width:1320px;margin:0 auto;height:74px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;gap:24px}}.site-nav{{display:flex;align-items:center;gap:4px;flex-wrap:wrap}}.nav-toggle{{display:none}}.hero-rings{{position:absolute;width:520px;height:520px;pointer-events:none;opacity:.55}}.model-grid{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}}.stage-frame-wrap{{position:relative;width:100%;aspect-ratio:16/10;background:#121513;overflow:hidden}}.stage-frame{{width:100%;height:100%;border:0;display:block}}@media(max-width:1024px){{.model-grid{{grid-template-columns:repeat(2,minmax(0,1fr))}}}}@media(max-width:680px){{.model-grid{{grid-template-columns:1fr}}}}</style>
  <link rel="stylesheet" href="/styles.css?v=20261226">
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
        ("/spinning-hexagon", "Hexagon"),
        ("/one-shot-arcade", "Arcade"),
        ("/ui-dashboard", "UI Craft"),
        ("/svg-precision", "SVG"),
        ("/christmas-supercar", "Supercar"),
        ("/black-hole-shader", "Black Hole"),
        ("/cathedral-of-ice", "Ice Cathedral"),
        ("/dance-battle", "Dance 3D"),
        ("/snowball-duel", "Snowball 3D"),
        ("/boat-duel", "Boat 3D"),
        ("/quake-duel", "Quake 3D"),
        ("/bumper-duel", "Bumper 3D"),
        ("/hockey-duel", "Air Hockey"),
        ("/curling-duel", "Curling"),
        ("/siege-duel", "Siege 3D"),
        ("/articles/", "Articles"),
        ("/best-open-source-coding-llm", "Open-Source"),
        ("/compare/", "Compare"),
        ("/models/", "Models"),
        ("https://games.guagua-alvin.top/", "Games ↗"),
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


def render_ad_slot(placement: str = "mid") -> str:
    if not ADSENSE_SLOTS_ENABLED:
        return ""
    return f"""  <aside class="ad-slot-wrap" data-ad-pos="{placement}" aria-label="Advertisement">
    <span class="ad-slot-label">Advertisement</span>
    <ins class="adsbygoogle"
         style="display:block"
         data-ad-client="{ADSENSE_CLIENT}"
         data-ad-slot="{ADSENSE_SLOT}"
         data-ad-format="horizontal"
         data-full-width-responsive="true"></ins>
    <script>(adsbygoogle = window.adsbygoogle || []).push({{}});</script>
  </aside>"""


def render_footer(include_ad: bool = True) -> str:
    ad_html = f"{render_ad_slot('footer')}\n\n" if (include_ad and ADSENSE_SLOTS_ENABLED) else ""
    return ad_html + """  <footer class="site-footer">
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
        <a href="/svg-precision">SVG Benchmark</a>
        <a href="/christmas-supercar">Christmas Supercar 3D</a>
        <a href="/black-hole-shader">Black Hole Shader</a>
        <a href="/cathedral-of-ice">Cathedral of Ice 3D</a>
        <a href="/dance-battle">3D Dance Battle</a>
        <a href="/snowball-duel">3D Snowball Duel</a>
        <a href="/boat-duel">3D Boat Duel</a>
        <a href="/quake-duel">3D Quake Tower Duel</a>
        <a href="/bumper-duel">3D Ice Bumper Duel</a>
        <a href="/hockey-duel">Air Hockey AI Duel</a>
        <a href="/curling-duel">Curling AI Duel</a>
        <a href="/siege-duel">3D Trebuchet Duel</a>
        <a href="/articles/">Articles</a>
        <a href="/best-open-source-coding-llm">Best Open-Source LLMs</a>
        <a href="/compare/">1v1 Compare</a>
        <a href="/models/">Models</a>
        <a href="https://games.guagua-alvin.top/">AI Games Arcade</a>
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


def render_suite_tabs_ssr(suites: list[dict], active_id: str) -> str:
    return "\n          ".join(
        f'<button class="suite-tab{" active" if s["id"] == active_id else ""}" type="button" role="tab" '
        f'aria-selected="{"true" if s["id"] == active_id else "false"}" data-suite-tab="{esc(s["id"])}">'
        f'<code>{esc(s["number"])}</code><span>{esc(s["shortTitle"])}</span></button>'
        for s in suites
    )


def render_provider_filters_ssr(suite: dict) -> str:
    counts: dict[str, int] = {}
    for m in suite["models"]:
        counts[m["provider"]] = counts.get(m["provider"], 0) + 1
    pills = [
        f'<button class="filter-pill active" type="button" data-provider="all">All <span>{len(suite["models"]):02d}</span></button>'
    ]
    for provider, count in counts.items():
        pills.append(
            f'<button class="filter-pill" type="button" data-provider="{esc(provider)}">{esc(provider)} <span>{count:02d}</span></button>'
        )
    return "\n          ".join(pills)


def render_arena_cards_ssr(suite: dict, data: dict, p_ids: set[str]) -> str:
    cards = []
    for m in suite["models"]:
        color = data["providers"].get(m["provider"], {}).get("color", "#2a5842")
        lat = f"{m['latencySec']:.1f}s" if m.get("latencySec") is not None else "Direct"
        status_badge = (
            '<span class="badge badge-verified">1-Shot Capture</span>'
            if m.get("status") == "captured"
            else '<span class="badge badge-demo">Template Demo</span>'
        )
        name_html = (
            f'<a class="model-name-link" href="/models/{esc(m["id"])}">{esc(m["name"])}</a>'
            if m["id"] in p_ids
            else esc(m["name"])
        )
        mode_lbl = "1-Shot" if m.get("status") == "captured" else "Demo"
        cards.append(
            f"""<article class="model-card" data-model-id="{esc(m['id'])}">
          <div class="model-card-head">
            <div class="model-identity">
              <div class="model-provider-row">
                <span class="provider-dot" style="background:{color}"></span>
                <span>{esc(m['provider'])}</span>
              </div>
              <h3 class="model-name">{name_html}</h3>
            </div>
            <div class="model-badges">
              <span class="badge">{esc(m['tech'])}</span>
              {status_badge}
            </div>
          </div>
          <div class="stage-frame-wrap">
            <iframe class="stage-frame" title="{esc(m['name'])} — {esc(suite['shortTitle'])}" src="{esc(m['file'])}" data-src="{esc(m['file'])}" sandbox="allow-scripts" loading="lazy"></iframe>
            <span class="stage-paused-pill" hidden>Paused</span>
          </div>
          <div class="model-card-body">
            <p class="model-note">{esc(m['note'])}</p>
            <div class="score-row" aria-label="Capture telemetry">
              <div class="score-chip"><span>Lines</span><strong>{m['codeLines']}</strong></div>
              <div class="score-chip"><span>Latency</span><strong>{lat}</strong></div>
              <div class="score-chip"><span>Engine</span><strong>{esc(m['tech'].replace('HTML5 ', ''))}</strong></div>
              <div class="score-chip"><span>Mode</span><strong>{mode_lbl}</strong></div>
            </div>
            <div class="model-card-actions">
              <div class="card-btn-group">
                <button class="card-btn" type="button" data-action="restart">↻ Restart</button>
                <button class="card-btn" type="button" data-action="inspect">&lt;/&gt; Inspect</button>
                <button class="card-btn" type="button" data-action="vote">☆ Pick Best</button>
              </div>
              <span class="model-metrics">{esc(m.get('capturedAt', '2026-12-12'))}</span>
            </div>
          </div>
        </article>"""
        )
    return "\n        ".join(cards)


def render_static_card(suite: dict, m: dict, data: dict, title_override: str | None = None, link_suite: bool = False) -> str:
    color = data["providers"].get(m["provider"], {}).get("color", "#2a5842")
    lat = f"{m['latencySec']:.1f}s" if m.get("latencySec") is not None else "Direct"
    heading_text = title_override or m["name"]
    heading_html = (
        f'<a class="model-name-link" href="{esc(suite["permalink"])}">{esc(heading_text)}</a>'
        if link_suite
        else f'<a class="model-name-link" href="/models/{esc(m["id"])}">{esc(heading_text)}</a>'
    )
    meta_str = f"{m['provider']} · {m['tech']} · {m['codeLines']} lines · {lat}"
    modal_t = f"{m['name']} — {suite['shortTitle']}"
    return f"""<article class="model-card" data-static-card data-file="{esc(m['file'])}" data-title="{esc(modal_t)}" data-meta="{esc(meta_str)}" data-note="{esc(m['note'])}">
          <div class="model-card-head">
            <div class="model-identity">
              <div class="model-provider-row">
                <span class="provider-dot" style="background:{color}"></span>
                <span>{esc(suite['shortTitle'] if link_suite else m['provider'])}</span>
              </div>
              <h3 class="model-name">{heading_html}</h3>
            </div>
            <div class="model-badges">
              <span class="badge">{esc(m['tech'])}</span>
              <span class="badge badge-verified">1-Shot Capture</span>
            </div>
          </div>
          <div class="stage-frame-wrap">
            <iframe class="stage-frame" title="{esc(modal_t)}" src="{esc(m['file'])}" data-src="{esc(m['file'])}" sandbox="allow-scripts" loading="lazy"></iframe>
          </div>
          <div class="model-card-body">
            <p class="model-note">{esc(m['note'])}</p>
            <div class="score-row" aria-label="Capture telemetry">
              <div class="score-chip"><span>Lines</span><strong>{m['codeLines']}</strong></div>
              <div class="score-chip"><span>Latency</span><strong>{lat}</strong></div>
              <div class="score-chip"><span>Engine</span><strong>{esc(m['tech'].replace('HTML5 ', ''))}</strong></div>
              <div class="score-chip"><span>Mode</span><strong>1-Shot</strong></div>
            </div>
            <div class="model-card-actions">
              <div class="card-btn-group">
                <button class="card-btn" type="button" data-action="restart">↻ Restart</button>
                <button class="card-btn" type="button" data-action="inspect">&lt;/&gt; Inspect</button>
              </div>
              <span class="model-metrics">{esc(m.get('capturedAt', '2026-12-12'))}</span>
            </div>
          </div>
        </article>"""


def render_rubric_items(suite: dict) -> str:
    return "\n          ".join(
        f"<li><span>0{i + 1} · {esc(r['label'])}</span><h3>{esc(r['title'])}</h3><p>{esc(r['desc'])}</p></li>"
        for i, r in enumerate(suite["rubric"])
    )


def render_comparison_table(suite: dict, heading: str, intro: str, p_ids: set[str]) -> str:
    rows = []
    for m in suite["models"]:
        lat = f"{m['latencySec']:.1f}s" if m.get("latencySec") is not None else "Direct"
        artifact = m.get("artifactTitle") or m.get("note", "")
        name_cell = (
            f'<a href="/models/{esc(m["id"])}" style="color:var(--green);text-decoration:underline"><strong>{esc(m["name"])}</strong></a>'
            if m["id"] in p_ids
            else f"<strong>{esc(m['name'])}</strong>"
        )
        rows.append(
            f"<tr><td>{name_cell}</td>"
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
        <p>Browse <a href="/compare/" style="text-decoration:underline;color:var(--green)">1v1 model showdowns</a>, <a href="/models/" style="text-decoration:underline;color:var(--green)">all model profiles</a>, or our <a href="/methodology" style="text-decoration:underline;color:var(--green)">evaluation methodology</a>.</p>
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


def active_matchups(data: dict, models_index: dict[str, dict]) -> list[tuple[str, str, str]]:
    out = []
    for a, b, blurb in COMPARE_MATCHUPS:
        if a not in models_index or b not in models_index:
            continue
        shared = sum(
            1
            for s in data["suites"]
            if any(m["id"] == a for m in s["models"]) and any(m["id"] == b for m in s["models"])
        )
        if shared >= 2:
            out.append((a, b, blurb))
    return out


def build_home(data: dict, models_index: dict[str, dict], p_ids: set[str]) -> str:
    suites = data["suites"]
    flagship = suites[0]
    total_runs = sum(len(s["models"]) for s in suites)
    total_models = len(models_index)
    updated = data["site"]["updated"]
    matchups = active_matchups(data, models_index)

    title = "Guagua Bench: Real 1-Shot AI Coding & Visual LLM Benchmarks"
    description = (
        f"Compare {total_runs} real 1-shot HTML, SVG & WebGL captures from {total_models} LLMs — Claude Opus 5.6, Sonnet 5.6, Gemini Helium, GPT-6.3 Astra & DeepSeek 1214."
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

    matchup_cards = "\n        ".join(
        f"""<a class="related-card" href="/compare/{a}-vs-{b}">
          <span>1v1 Head-to-Head</span>
          <h3>{esc(models_index[a]['name'])} vs {esc(models_index[b]['name'])}</h3>
          <p>{esc(desc)}</p>
          <b>Compare side by side →</b>
        </a>"""
        for a, b, desc in matchups[:6]
    )

    head = render_head(title, description, canonical, json_ld, preload_data=True)
    header = render_header("/")
    table_sec = render_comparison_table(
        flagship,
        f"Flagship {len(flagship['models'])}-Model Pelican 2D Capture Log",
        f"Every frontier model receives the exact same frozen prompt above. All {len(flagship['models'])} sandboxes are unedited first-try outputs captured in December 2026.",
        p_ids,
    )
    faq_sec = render_faq_section(
        "Common Questions",
        "About Guagua Bench",
        "How prompts are standardized, how sandboxes stay safe, and how every run is captured with zero cherry-picking.",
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
          <p class="hero-intro">Leaderboards reduce frontier AI models to a single number. Guagua Bench runs <strong>{total_runs} unedited, first-try 1-shot HTML, pure SVG, Canvas &amp; WebGL captures</strong> from <strong>Anthropic Claude Opus 5.6 &amp; Sonnet 5.6 (Dec 22 launch), Google Gemini Helium, GPT-6.3 Astra, DeepSeek V4.1-Flash-1214, Qwen4-Max, and GLM-5.4</strong> live on one screen.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="/siege-duel">NEW: 3D Trebuchet Siege Duel →</a>
            <a class="btn" href="/curling-duel">AI Curling Duel (240 Hz)</a>
            <a class="btn" href="/hockey-duel">Air Hockey AI Duel (30 Hz)</a>
            <a class="btn" href="/quake-duel">3D Earthquake Tower Duel</a>
          </div>
        </div>
        <div class="hero-stamp" aria-hidden="true">
          <span>LIVE SUITES</span>
          <strong>0{len(suites)}</strong>
          <small>{total_runs} REAL 1-SHOTS</small>
        </div>
      </div>
    </section>

    <section class="suite-tabs-section" aria-label="Switch benchmark suite">
      <div class="suite-tabs-inner">
        <div class="suite-tabs" id="suite-tabs" role="tablist" aria-label="Benchmark suites">
          {render_suite_tabs_ssr(suites, flagship['id'])}
        </div>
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
        <div class="toolbar-group" id="provider-filters" role="group" aria-label="Filter by provider">
          {render_provider_filters_ssr(flagship)}
        </div>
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

      <div class="model-grid" id="model-grid" data-ssr-suite="{esc(flagship['id'])}" aria-live="polite">
        {render_arena_cards_ssr(flagship, data, p_ids)}
      </div>
      <noscript><p class="model-note">Enable JavaScript to switch suites, use Blind Mode, or inspect raw HTML source.</p></noscript>
    </section>

{render_ad_slot()}

{table_sec}

    <section class="seo-section" aria-labelledby="arenas-3d-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Interactive 3D AI Arenas · Three.js</p>
          <h2 id="arenas-3d-heading">Live multi-model 3D physics &amp; strategy duels.</h2>
        </div>
        <p>Beyond single-file 1-shot suites, watch frontier LLMs compete head to head inside shared 3D worlds with real-time camera controls and live sandboxes.</p>
      </div>
      <div class="related-grid">
        <a class="related-card" href="/siege-duel">
          <span>NEW · 3D Ammo.js Demolition</span>
          <h3>3D Trebuchet Wall Demolition Duel</h3>
          <p>Identical Shot 1 (25 blocks each), then GPT-6.3 Astra shifted Shot 2 lower and wider ([-5, 4]) to win 71–65 blocks.</p>
          <b>Watch dual 3D walls collapse →</b>
        </a>
        <a class="related-card" href="/curling-duel">
          <span>NEW · 240 Hz Blind Strategy</span>
          <h3>AI Curling Center-Target Duel</h3>
          <p>Leading after Shot 5, GPT-6.3 Astra’s blind Shot 6 takeout triggered a 3-hit chain reaction that handed Gemini 4 Neon a 16.2 cm win.</p>
          <b>Scrub all 6 shots at 60 Hz →</b>
        </a>
        <a class="related-card" href="/hockey-duel">
          <span>NEW · 30 Hz Real-Time AI Control</span>
          <h3>Air Hockey Real-Time AI Duel</h3>
          <p>Gemini 4 Neon beat GPT-6.3 Astra 2–0 on a 360 Hz table — scoring twin mirrored goals at the exact same 2.053s (739 steps) plus a 20-hit rally.</p>
          <b>Watch &amp; scrub 120 Hz replay →</b>
        </a>
        <a class="related-card" href="/quake-duel">
          <span>NEW · 3D Structural Shake Table</span>
          <h3>3D AI Earthquake Tower Duel</h3>
          <p>16 of 20 timber braces were identical — moving just 4 braces to the base let GPT-6.3 Astra survive 7 shake levels vs Gemini 4 Neon's 4.</p>
          <b>Orbit live shake table in 3D →</b>
        </a>
        <a class="related-card" href="/bumper-duel">
          <span>NEW · 3D Ice Collision Physics</span>
          <h3>3D AI Ice Bumper Car Duel</h3>
          <p>Best-of-5 autonomous steering duel on a slippery 5.4 m ice rink — GPT-6.3 Astra won 3–0 with 0.056 ms and 0.185 ms photo finishes.</p>
          <b>Watch &amp; scrub all 4 rounds →</b>
        </a>
        <a class="related-card" href="/snowball-duel">
          <span>NEW · 3D Strategy Arena</span>
          <h3>3D AI Snowball Fort Duel</h3>
          <p>Gemini 4 Neon vs GPT-6.3 Astra independently built the exact same [0,3,3,2,0] snow fort — then battled 5 rounds judged by DeepSeek V4.1-Flash.</p>
          <b>Watch &amp; orbit live in 3D →</b>
        </a>
        <a class="related-card" href="/boat-duel">
          <span>NEW · 3D Hydrostatic Sandbox</span>
          <h3>3D AI Boat Stability Duel</h3>
          <p>Both AIs carried 10,000 kg with 8 cm freeboard and &lt;1 nm GM delta — GPT-6.3 Astra won by saving 0.00137 mm² of steel. Edit L/W/H hulls live.</p>
          <b>Open 3D harbor simulator →</b>
        </a>
        <a class="related-card" href="/dance-battle">
          <span>3-Way Procedural Three.js</span>
          <h3>3-Way 3D AI Dance Battle</h3>
          <p>Claude Opus 5.6 (1,654L), GPT-6.3 Astra (684L), and Gemini Helium (1,789L) each coded a procedural 3D dancer against one shared contract.</p>
          <b>Launch live 3-way battle →</b>
        </a>
      </div>
    </section>

    <section class="suites-overview" aria-labelledby="suites-heading">
      <div class="section-header-row">
        <div>
          <p class="section-kicker">Benchmark Suites</p>
          <h2 id="suites-heading">Eight visual coding tests that numbers miss.</h2>
        </div>
        <p>Every suite targets a distinct failure mode in frontier coding models—from biological anatomy and pure SVG mechanical geometry to collision math, playable game loops, and typographic taste. Each runs in an isolated sandbox with zero external libraries.</p>
      </div>
      <div class="suite-cards-grid">
        {suite_cards}
      </div>
    </section>

    <section class="seo-section" aria-labelledby="matchups-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Head-to-Head 1v1 Showdowns</p>
          <h2 id="matchups-heading">Popular frontier model matchups.</h2>
        </div>
        <p>Compare two flagship models directly across every shared benchmark suite on one dedicated page. <a href="/compare/" style="color:var(--green);text-decoration:underline">View all {len(matchups)} comparisons →</a></p>
      </div>
      <div class="related-grid">
        {matchup_cards}
      </div>
    </section>

    <section class="rubric-section" aria-labelledby="rubric-heading">
      <div class="rubric-box">
        <div>
          <p class="section-kicker">Active Suite Rubric</p>
          <h2 id="rubric-heading">Transparent rules. Zero cherry-picking.</h2>
          <p>Every sandbox on Guagua Bench is a real <strong>1-Shot Capture</strong> generated directly from the frozen prompt with zero follow-up debugging turns. Use <strong>Blind Mode</strong> to vote without brand bias, or click <strong>Inspect</strong> to audit the raw single-file HTML.</p>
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


def build_suite_page(suite: dict, data: dict, p_ids: set[str]) -> str:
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
    table_sec = render_comparison_table(suite, cfg["table_heading"], cfg["table_intro"], p_ids)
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
        <div class="toolbar-group" id="provider-filters" role="group" aria-label="Filter by provider">
          {render_provider_filters_ssr(suite)}
        </div>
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

      <div class="model-grid" id="model-grid" data-ssr-suite="{esc(suite['id'])}" aria-live="polite">
        {render_arena_cards_ssr(suite, data, p_ids)}
      </div>
      <noscript><p class="model-note">Enable JavaScript to filter providers, use Blind Mode, or inspect raw HTML source.</p></noscript>
    </section>

{render_ad_slot()}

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


def build_models_index(data: dict, models_index: dict[str, dict], p_ids: list[str]) -> str:
    canonical = f"{SITE_URL}/models/"
    total_models = len(models_index)
    total_suites = len(data["suites"])
    title = f"AI Coding Model Directory ({total_models} LLMs) | Guagua Bench"
    description = (
        f"Explore all {total_models} frontier AI coding models on Guagua Bench — Claude 5.6, GPT-6.3 Astra, Gemini Helium, DeepSeek 1214, Qwen4-Max & GLM-5.4."
    )
    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Guagua Bench", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": "Tested Models", "item": canonical},
                ],
            },
            {
                "@type": "ItemList",
                "name": "Frontier AI Models Benchmarked on Guagua Bench",
                "numberOfItems": len(p_ids),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "url": f"{SITE_URL}/models/{mid}",
                        "name": f"{models_index[mid]['name']} ({models_index[mid]['provider']})",
                    }
                    for i, mid in enumerate(p_ids)
                ],
            },
        ],
    }

    cards = []
    for mid in p_ids:
        info = models_index[mid]
        runs = info["runs"]
        avg_lines = round(sum(r["model"]["codeLines"] for r in runs) / len(runs))
        lats = [r["model"]["latencySec"] for r in runs if r["model"].get("latencySec") is not None]
        avg_lat = f"{sum(lats) / len(lats):.1f}s avg" if lats else "Direct 1-Shot"
        color = data["providers"].get(info["provider"], {}).get("color", "#2a5842")
        suites_txt = " · ".join(r["suite"]["shortTitle"] for r in runs)
        cards.append(
            f"""<a class="hub-card" href="/models/{esc(mid)}">
          <div class="model-provider-row"><span class="provider-dot" style="background:{color}"></span><span>{esc(info['provider'])}</span></div>
          <h3>{esc(info['name'])}</h3>
          <p>{esc(suites_txt)}</p>
          <div class="hub-card-meta"><span>{len(runs)}/{total_suites} Suites · ~{avg_lines} lines · {avg_lat}</span><span>Inspect →</span></div>
        </a>"""
        )

    other_rows = []
    for mid, info in models_index.items():
        if mid in p_ids:
            continue
        r = info["runs"][0]
        m = r["model"]
        lat = f"{m['latencySec']:.1f}s" if m.get("latencySec") is not None else "Direct"
        other_rows.append(
            f'<tr><td><strong>{esc(m["name"])}</strong></td><td>{esc(m["provider"])}</td>'
            f'<td><a href="{esc(r["suite"]["permalink"])}" style="color:var(--green);text-decoration:underline">{esc(r["suite"]["shortTitle"])}</a></td>'
            f'<td>{esc(m["tech"])}</td><td class="num">{m["codeLines"]}</td><td class="num">{lat}</td></tr>'
        )

    head = render_head(title, description, canonical, json_ld)
    return f"""{head}
<body>
{render_header("/models/")}
  <main>
    <section class="suite-hero">
      <p class="breadcrumbs"><a href="/">Home</a> / Models</p>
      <p class="section-kicker">MODEL PROFILES · {total_models} FRONTIER LLMS</p>
      <h1>Every tested model, <em>all real 1-shots.</em></h1>
      <p class="suite-hero-desc">Open any multi-suite model portfolio below to inspect all of its unedited HTML, pure SVG, and Canvas captures across Pelican 2D animation, spinning hexagon physics, playable arcade games, interactive UI craft, and pure SVG precision.</p>
    </section>

    <section class="arena-section">
      <div class="hub-cards">
        {"".join(cards)}
      </div>
    </section>

    <section class="seo-section" aria-labelledby="single-suite-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Additional Flagship Captures</p>
          <h2 id="single-suite-heading">Additional tested models.</h2>
        </div>
        <p>These {len(other_rows)} models are also benchmarked live across our flagship <a href="/pelican-bicycle" style="color:var(--green);text-decoration:underline">Pelican Riding a Bicycle</a> and physics suites.</p>
      </div>
      <div class="table-scroll">
        <table class="bench-table">
          <thead><tr><th>Model</th><th>Provider</th><th>Suite</th><th>Engine</th><th>Lines</th><th>Latency</th></tr></thead>
          <tbody>{"".join(other_rows)}</tbody>
        </table>
      </div>
    </section>
  </main>
{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_model_profile(mid: str, info: dict, data: dict, models_index: dict[str, dict]) -> str:
    runs = info["runs"]
    name = info["name"]
    provider = info["provider"]
    canonical = f"{SITE_URL}/models/{mid}"
    avg_lines = round(sum(r["model"]["codeLines"] for r in runs) / len(runs))
    lats = [r["model"]["latencySec"] for r in runs if r["model"].get("latencySec") is not None]
    avg_lat = f"{sum(lats) / len(lats):.1f}s" if lats else "Direct"
    engines = sorted({r["model"]["tech"] for r in runs})
    primary_engine = " / ".join(engines[:2])

    alias = MODEL_SEO_ALIASES.get(mid, f"{name} Benchmark")
    title = f"{name} Benchmark ({len(runs)} Live Tests) | Guagua Bench"
    if len(title) > 64:
        title = f"{name} Benchmark | Guagua Bench"
    description = (
        f"{name} ({provider}) visual coding benchmark: inspect {len(runs)} real 1-shot WebGL, SVG & Canvas sandboxes (~{avg_lines} lines avg) live."
    )
    if len(description) > 158:
        description = (
            f"{name} ({provider}) benchmark: inspect {len(runs)} real 1-shot HTML, SVG & WebGL sandboxes live with raw source code."
        )

    largest_run = max(runs, key=lambda r: r["model"]["codeLines"])
    smallest_run = min(runs, key=lambda r: r["model"]["codeLines"])
    webgl_count = sum(1 for r in runs if "webgl" in r["model"]["tech"].lower())
    svg_count = sum(1 for r in runs if "svg" in r["model"]["tech"].lower())
    canvas_count = len(runs) - webgl_count - svg_count
    timed_runs = [r for r in runs if r["model"].get("latencySec") is not None]
    fastest_clause = ""
    if timed_runs:
        fastest = min(timed_runs, key=lambda r: r["model"]["latencySec"])
        fastest_clause = (
            f" Its fastest timed capture completed in <strong>{fastest['model']['latencySec']:.1f}s</strong> "
            f"on <a href=\"{esc(fastest['suite']['permalink'])}\" style=\"color:var(--green);text-decoration:underline\">{esc(fastest['suite']['shortTitle'])}</a> "
            f"({fastest['model']['codeLines']} lines)."
        )
    engine_bits = []
    if webgl_count:
        engine_bits.append(f"{webgl_count} native WebGL/GLSL")
    if svg_count:
        engine_bits.append(f"{svg_count} pure SVG")
    if canvas_count:
        engine_bits.append(f"{canvas_count} HTML5 Canvas")
    engine_summary = ", ".join(engine_bits)
    model_insights_html = (
        f"Across <strong>{len(runs)} unedited 1-shot benchmarks</strong>, <strong>{esc(name)}</strong> ({esc(provider)}) "
        f"averaged <strong>{avg_lines} lines</strong> of self-contained zero-CDN code ({esc(engine_summary)}). "
        f"Its most ambitious single-file build is <strong>{esc(largest_run['model'].get('artifactTitle') or largest_run['suite']['shortTitle'])}</strong> "
        f"on <a href=\"{esc(largest_run['suite']['permalink'])}\" style=\"color:var(--green);text-decoration:underline\">{esc(largest_run['suite']['shortTitle'])}</a> "
        f"(<strong>{largest_run['model']['codeLines']} lines</strong>), while its leanest passing capture was "
        f"<strong>{smallest_run['model']['codeLines']} lines</strong> on {esc(smallest_run['suite']['shortTitle'])}.{fastest_clause}"
    )

    faqs = [
        (
            f"How many visual benchmarks has {name} completed on Guagua Bench?",
            f"{name} ({provider}) has {len(runs)} verified 1-Shot Captures across {', '.join(r['suite']['shortTitle'] for r in runs)}, averaging {avg_lines} lines of single-file HTML/SVG/Canvas code per prompt.",
        ),
        (
            f"Are {name}'s outputs on this page edited or cherry-picked?",
            f"No. Every sandbox on this page is a single-shot output generated from the exact frozen prompt without follow-up debugging turns. Click Inspect on any card to audit the full standalone HTML source.",
        ),
    ]

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Guagua Bench", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": "Models", "item": f"{SITE_URL}/models/"},
                    {"@type": "ListItem", "position": 3, "name": name, "item": canonical},
                ],
            },
            {
                "@type": "Dataset",
                "name": f"{name} — Real 1-Shot Visual Benchmark Portfolio",
                "description": description,
                "url": canonical,
                "dateModified": data["site"]["updated"],
                "creator": {"@type": "Person", "name": "Alvin Li"},
            },
            build_faq_ld(faqs),
        ],
    }

    cards_html = "\n        ".join(
        render_static_card(r["suite"], r["model"], data, title_override=r["suite"]["shortTitle"], link_suite=True)
        for r in runs
    )

    # Related 1v1 comparisons involving this model
    rel_comps = [
        (a, b, desc) for a, b, desc in active_matchups(data, models_index) if a == mid or b == mid
    ]
    comp_html = ""
    if rel_comps:
        comp_cards = "\n        ".join(
            f"""<a class="related-card" href="/compare/{a}-vs-{b}">
          <span>1v1 Head-to-Head</span>
          <h3>{esc(models_index[a]['name'])} vs {esc(models_index[b]['name'])}</h3>
          <p>{esc(desc)}</p>
          <b>Open side-by-side duel →</b>
        </a>"""
            for a, b, desc in rel_comps[:3]
        )
        comp_html = f"""    <section class="seo-section" aria-labelledby="model-duels-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Head-to-Head Matchups</p>
          <h2 id="model-duels-heading">Compare {esc(name)} directly.</h2>
        </div>
        <p>See how {esc(name)} stacks up side by side against other frontier models on identical prompts.</p>
      </div>
      <div class="related-grid">
        {comp_cards}
      </div>
    </section>"""

    table_rows = "\n            ".join(
        f'<tr><td><a href="{esc(r["suite"]["permalink"])}" style="color:var(--green);text-decoration:underline"><strong>{esc(r["suite"]["shortTitle"])}</strong></a></td>'
        f'<td>{esc(r["model"].get("artifactTitle", ""))}</td>'
        f'<td>{esc(r["model"]["tech"])}</td>'
        f'<td class="num">{r["model"]["codeLines"]}</td>'
        f'<td class="num">{f"{r["model"]["latencySec"]:.1f}s" if r["model"].get("latencySec") is not None else "Direct"}</td>'
        f'<td class="avg-cell">1-Shot</td></tr>'
        for r in runs
    )

    head = render_head(title, description, canonical, json_ld)
    return f"""{head}
<body>
{render_header("/models/")}
  <main>
    <section class="suite-hero">
      <p class="breadcrumbs"><a href="/">Home</a> / <a href="/models/">Models</a> / {esc(name)}</p>
      <p class="section-kicker">{esc(provider)} · {esc(alias.upper())}</p>
      <h1>{esc(name)} <em>Benchmark Results</em></h1>
      <p class="suite-hero-desc">Complete <strong>{esc(alias)}</strong> portfolio with {len(runs)} real single-shot HTML, pure SVG, and Canvas coding outputs generated by <strong>{esc(name)}</strong> ({esc(provider)}). Click <strong>Inspect</strong> on any card to read the standalone source code.</p>
      <div class="stat-strip">
        <div class="stat-box"><span>Suites Tested</span><strong>{len(runs)} / {len(data['suites'])}</strong></div>
        <div class="stat-box"><span>Avg Output</span><strong>{avg_lines} lines</strong></div>
        <div class="stat-box"><span>Avg Latency</span><strong>{avg_lat}</strong></div>
        <div class="stat-box"><span>Engines Used</span><strong style="font-size:18px">{esc(primary_engine)}</strong></div>
      </div>
      <p class="suite-hero-desc" style="margin-top:16px">{model_insights_html}</p>
    </section>

    <section class="arena-section" aria-label="Live model sandboxes">
      <div class="model-grid cols-2">
        {cards_html}
      </div>
    </section>

    <section class="seo-section" aria-labelledby="model-log-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Capture Telemetry</p>
          <h2 id="model-log-heading">{esc(name)} run summary.</h2>
        </div>
        <p>Exact file metrics recorded for each single-shot prompt capture.</p>
      </div>
      <div class="table-scroll">
        <table class="bench-table">
          <thead><tr><th>Benchmark Suite</th><th>Generated Artifact</th><th>Engine</th><th>Lines</th><th>Latency</th><th>Mode</th></tr></thead>
          <tbody>
            {table_rows}
          </tbody>
        </table>
      </div>
    </section>

{comp_html}

{render_faq_section("Model FAQ", f"About {name} on Guagua Bench", f"Quick facts about {name}'s benchmark runs and how to compare it with peer models.", faqs)}
  </main>
{render_modal()}
{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_compare_index(data: dict, models_index: dict[str, dict]) -> str:
    canonical = f"{SITE_URL}/compare/"
    matchups = active_matchups(data, models_index)
    title = f"1v1 AI Coding Benchmarks ({len(matchups)} Duels) | Guagua Bench"
    description = (
        f"Compare {len(matchups)} head-to-head 1v1 AI coding benchmarks side by side: Claude Opus 5.6 vs Sonnet 5.6, GPT-6.3 Astra, Gemini Helium & DeepSeek 1214."
    )
    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Guagua Bench", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": "1v1 Comparisons", "item": canonical},
                ],
            },
            {
                "@type": "ItemList",
                "name": "Head-to-Head Visual AI Model Comparisons",
                "numberOfItems": len(matchups),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "url": f"{SITE_URL}/compare/{a}-vs-{b}",
                        "name": f"{models_index[a]['name']} vs {models_index[b]['name']}",
                    }
                    for i, (a, b, _) in enumerate(matchups)
                ],
            },
        ],
    }

    cards = []
    for a, b, desc in matchups:
        ma, mb = models_index[a], models_index[b]
        shared = sum(
            1
            for s in data["suites"]
            if any(m["id"] == a for m in s["models"]) and any(m["id"] == b for m in s["models"])
        )
        cards.append(
            f"""<a class="hub-card" href="/compare/{a}-vs-{b}">
          <div class="model-provider-row"><span>{esc(ma['provider'])} vs {esc(mb['provider'])}</span></div>
          <h3>{esc(ma['name'])} vs {esc(mb['name'])}</h3>
          <p>{esc(desc)}</p>
          <div class="hub-card-meta"><span>{shared} Shared Live Suites</span><span>Compare 1v1 →</span></div>
        </a>"""
        )

    head = render_head(title, description, canonical, json_ld)
    return f"""{head}
<body>
{render_header("/compare/")}
  <main>
    <section class="suite-hero">
      <p class="breadcrumbs"><a href="/">Home</a> / Compare</p>
      <p class="section-kicker">HEAD-TO-HEAD 1V1 SHOWDOWNS</p>
      <h1>Two models. <em>Every shared prompt side by side.</em></h1>
      <p class="suite-hero-desc">Pick any head-to-head matchup below to watch both frontier models run side by side across Pelican 2D animation, spinning hexagon physics, playable arcade games, and interactive UI craft.</p>
    </section>

    <section class="arena-section">
      <div class="hub-cards">
        {"".join(cards)}
      </div>
    </section>
  </main>
{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_compare_page(a_id: str, b_id: str, blurb: str, data: dict, models_index: dict[str, dict]) -> str:
    ma, mb = models_index[a_id], models_index[b_id]
    slug = f"{a_id}-vs-{b_id}"
    canonical = f"{SITE_URL}/compare/{slug}"

    shared_suites = []
    for s in data["suites"]:
        ra = next((m for m in s["models"] if m["id"] == a_id), None)
        rb = next((m for m in s["models"] if m["id"] == b_id), None)
        if ra and rb:
            shared_suites.append((s, ra, rb))

    def _short_name(n: str) -> str:
        return (
            n.replace("DeepSeek V4.1-Flash-1214", "DeepSeek 1214")
            .replace("DeepSeek-V4.1-Flash", "DeepSeek V4.1")
            .replace("Claude Opus ", "Opus ")
            .replace("Claude Sonnet ", "Sonnet ")
        )

    title = f"{ma['name']} vs {mb['name']} Benchmark | Guagua Bench"
    if len(title) > 64:
        title = f"{ma['name']} vs {mb['name']} | Guagua Bench"
    if len(title) > 64:
        title = f"{_short_name(ma['name'])} vs {_short_name(mb['name'])} Benchmark | Guagua Bench"
    if len(title) > 64:
        title = f"{_short_name(ma['name'])} vs {_short_name(mb['name'])} | Guagua Bench"
    description = (
        f"{ma['name']} vs {mb['name']} benchmark: compare {len(shared_suites)} live 1-shot WebGL, SVG & Canvas captures side by side with raw HTML."
    )
    if len(description) > 158:
        description = (
            f"{_short_name(ma['name'])} vs {_short_name(mb['name'])}: compare {len(shared_suites)} live 1-shot WebGL, SVG & Canvas sandboxes side by side."
        )

    avg_a = round(sum(ra["codeLines"] for _, ra, _ in shared_suites) / len(shared_suites))
    avg_b = round(sum(rb["codeLines"] for _, _, rb in shared_suites) / len(shared_suites))
    lats_a = [ra["latencySec"] for _, ra, _ in shared_suites if ra.get("latencySec") is not None]
    lats_b = [rb["latencySec"] for _, _, rb in shared_suites if rb.get("latencySec") is not None]
    bigger_name = ma["name"] if avg_a >= avg_b else mb["name"]
    smaller_name = mb["name"] if avg_a >= avg_b else ma["name"]
    ratio = round(max(avg_a, avg_b) / max(1, min(avg_a, avg_b)), 1)
    lat_note = ""
    if lats_a and lats_b:
        mean_la = sum(lats_a) / len(lats_a)
        mean_lb = sum(lats_b) / len(lats_b)
        faster_name = ma["name"] if mean_la <= mean_lb else mb["name"]
        lat_note = (
            f" On timed runs, <strong>{esc(faster_name)}</strong> generated faster on average "
            f"(<strong>{mean_la:.1f}s</strong> for {esc(ma['name'])} vs <strong>{mean_lb:.1f}s</strong> for {esc(mb['name'])})."
        )
    top_a = max(shared_suites, key=lambda x: x[1]["codeLines"])
    top_b = max(shared_suites, key=lambda x: x[2]["codeLines"])
    compare_takeaway_html = (
        f"Across <strong>{len(shared_suites)} shared single-shot suites</strong>, <strong>{esc(ma['name'])}</strong> averaged "
        f"<strong>{avg_a} lines</strong> per file versus <strong>{avg_b} lines</strong> for <strong>{esc(mb['name'])}</strong> "
        f"({esc(bigger_name)} writes ~{ratio}x longer single-file builds than {esc(smaller_name)}). "
        f"{esc(ma['name'])}'s largest shared capture is <strong>{top_a[1]['codeLines']} lines</strong> on {esc(top_a[0]['shortTitle'])} "
        f"({esc(top_a[1]['tech'])}), while {esc(mb['name'])} peaked at <strong>{top_b[2]['codeLines']} lines</strong> on "
        f"{esc(top_b[0]['shortTitle'])} ({esc(top_b[2]['tech'])}).{lat_note}"
    )

    faqs = [
        (
            f"How do {ma['name']} and {mb['name']} compare on Guagua Bench?",
            f"Both models were given the exact same {len(shared_suites)} visual coding prompts ({', '.join(s['shortTitle'] for s, _, _ in shared_suites)}). Every sandbox on this page is a real single-shot capture running live side by side so you can compare rendering style, physics accuracy, gameplay feel, and code size directly.",
        ),
        (
            f"Can I inspect the raw code generated by {ma['name']} and {mb['name']}?",
            f"Yes. Click Inspect on any card above to open an enlarged preview alongside the complete standalone HTML document generated by {ma['name']} or {mb['name']}.",
        ),
    ]

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Guagua Bench", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": "Compare", "item": f"{SITE_URL}/compare/"},
                    {"@type": "ListItem", "position": 3, "name": f"{ma['name']} vs {mb['name']}", "item": canonical},
                ],
            },
            {
                "@type": "Dataset",
                "name": f"{ma['name']} vs {mb['name']} — Visual Coding Benchmark",
                "description": description,
                "url": canonical,
                "dateModified": data["site"]["updated"],
                "creator": {"@type": "Person", "name": "Alvin Li"},
            },
            build_faq_ld(faqs),
        ],
    }

    blocks = []
    rows = []
    for s, ra, rb in shared_suites:
        card_a = render_static_card(s, ra, data)
        card_b = render_static_card(s, rb, data)
        blocks.append(
            f"""<section class="compare-block" aria-labelledby="cmp-{esc(s['id'])}">
        <div class="compare-block-head">
          <div>
            <p class="section-kicker">BENCHMARK {esc(s['number'])} · {esc(s['category'])}</p>
            <h2 id="cmp-{esc(s['id'])}">{esc(s['title'])}</h2>
          </div>
          <a class="suite-permalink" href="{esc(s['permalink'])}">Open full {len(s['models'])}-model suite ↗</a>
        </div>
        <div class="compare-pair">
          {card_a}
          {card_b}
        </div>
      </section>"""
        )
        lat_a = f"{ra['latencySec']:.1f}s" if ra.get("latencySec") is not None else "Direct"
        lat_b = f"{rb['latencySec']:.1f}s" if rb.get("latencySec") is not None else "Direct"
        rows.append(
            f'<tr><td><a href="{esc(s["permalink"])}" style="color:var(--green);text-decoration:underline"><strong>{esc(s["shortTitle"])}</strong></a></td>'
            f'<td>{esc(ra["tech"])} · {ra["codeLines"]} lines ({lat_a})</td>'
            f'<td>{esc(rb["tech"])} · {rb["codeLines"]} lines ({lat_b})</td></tr>'
        )

    matchups = active_matchups(data, models_index)
    other_duels = [
        (x, y, d) for x, y, d in matchups if f"{x}-vs-{y}" != slug
    ][:3]
    other_cards = "\n        ".join(
        f"""<a class="related-card" href="/compare/{x}-vs-{y}">
          <span>1v1 Head-to-Head</span>
          <h3>{esc(models_index[x]['name'])} vs {esc(models_index[y]['name'])}</h3>
          <p>{esc(d)}</p>
          <b>Compare side by side →</b>
        </a>"""
        for x, y, d in other_duels
    )

    robots = (
        "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"
        if slug in FLAGSHIP_COMPARE_SLUGS
        else "noindex,follow"
    )
    head = render_head(title, description, canonical, json_ld, robots=robots)
    return f"""{head}
<body>
{render_header("/compare/")}
  <main>
    <section class="suite-hero">
      <p class="breadcrumbs"><a href="/">Home</a> / <a href="/compare/">Compare</a> / {esc(ma['name'])} vs {esc(mb['name'])}</p>
      <p class="section-kicker">1V1 HEAD-TO-HEAD · {len(shared_suites)} SHARED SUITES</p>
      <h1>{esc(ma['name'])} <em>vs</em> {esc(mb['name'])}</h1>
      <p class="suite-hero-desc">{esc(blurb)} Every pair below runs live from the exact same frozen single-shot prompt—inspect either sandbox or view full portfolios for <a href="/models/{esc(a_id)}" style="color:var(--green);text-decoration:underline">{esc(ma['name'])}</a> and <a href="/models/{esc(b_id)}" style="color:var(--green);text-decoration:underline">{esc(mb['name'])}</a>.</p>
      <p class="suite-hero-desc" style="margin-top:12px">{compare_takeaway_html}</p>
    </section>

    <section class="arena-section">
      {"".join(blocks)}
    </section>

    <section class="seo-section" aria-labelledby="cmp-summary-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Telemetry Comparison</p>
          <h2 id="cmp-summary-heading">{esc(ma['name'])} vs {esc(mb['name'])} at a glance.</h2>
        </div>
        <p>Objective engine choice, code length, and real generation latency across all shared suites.</p>
      </div>
      <div class="table-scroll">
        <table class="bench-table">
          <thead><tr><th>Benchmark Suite</th><th>{esc(ma['name'])} ({esc(ma['provider'])})</th><th>{esc(mb['name'])} ({esc(mb['provider'])})</th></tr></thead>
          <tbody>{"".join(rows)}</tbody>
        </table>
      </div>
    </section>

{render_faq_section("Comparison FAQ", f"{ma['name']} vs {mb['name']} FAQ", "How this 1v1 visual benchmark is conducted and verified.", faqs)}

    <section class="seo-section" aria-labelledby="more-duels-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">More Showdowns</p>
          <h2 id="more-duels-heading">Explore other 1v1 matchups.</h2>
        </div>
        <p><a href="/compare/" style="color:var(--green);text-decoration:underline">Browse all {len(matchups)} comparisons →</a></p>
      </div>
      <div class="related-grid">
        {other_cards}
      </div>
    </section>
  </main>
{render_modal()}
{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_open_source_page(data: dict, models_index: dict[str, dict], p_ids: set[str]) -> str:
    canonical = f"{SITE_URL}/best-open-source-coding-llm"
    oss_models = [models_index[mid] for mid in OPEN_SOURCE_IDS if mid in models_index]
    oss_names = ", ".join(m["name"] for m in oss_models)
    total_oss_runs = sum(len(m["runs"]) for m in oss_models)

    title = "Best Open-Source Coding LLM Benchmark (2026) | Guagua Bench"
    description = (
        f"Compare {total_oss_runs} real 1-shot WebGL, SVG & Canvas coding captures from open-weights LLMs: DeepSeek 1214, Qwen4-Max, GLM-5.4, Kimi K3.1 & MiniMax-M4."
    )

    faqs = [
        (
            "Which is the best open-source LLM for coding right now?",
            f"Instead of trusting static leaderboard percentages, Guagua Bench puts {oss_names} head to head on identical single-shot visual coding prompts—pure SVG precision clocks, 2D animations, rotating physics simulations, playable Canvas arcade games, and framework-free UI widgets.",
        ),
        (
            "How does Qwen4-Max compare to DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M4?",
            "Every model runs live in an isolated browser sandbox on this page and on dedicated 1v1 showdown pages (/compare/qwen4-max-vs-deepseek-v4-1-flash, /compare/glm-5-4-vs-qwen4-max, and /compare/kimi-k3-1-pro-vs-qwen4-max) with full single-file HTML inspection.",
        ),
        (
            "Are these open-source coding benchmark outputs unedited 1-shots?",
            "Yes. Every sandbox is a genuine first-try single-shot HTML file with zero external libraries or manual debugging fixes.",
        ),
    ]

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Guagua Bench", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": "Best Open-Source Coding LLMs", "item": canonical},
                ],
            },
            {
                "@type": "Dataset",
                "name": "Best Open-Source LLM for Coding — Live Visual Benchmark",
                "description": description,
                "url": canonical,
                "dateModified": data["site"]["updated"],
                "creator": {"@type": "Person", "name": "Alvin Li"},
                "keywords": [
                    "best open source llm for coding",
                    "deepseek v4.1-flash-1214",
                    "deepseek v4.1 flash 1214 benchmark",
                    "ai coding benchmark",
                    "qwen svg",
                    "glm 5.4 benchmark",
                    "minimax m4 benchmark",
                    "deepseek v4.1 flash",
                    "kimi k3.1 pro",
                ],
            },
            {
                "@type": "ItemList",
                "name": "Compared Open-Weights Coding LLMs",
                "numberOfItems": len(oss_models),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": i + 1,
                        "name": f"{m['name']} ({m['provider']})",
                        "url": f"{SITE_URL}/models/{m['id']}" if m["id"] in p_ids else canonical,
                    }
                    for i, m in enumerate(oss_models)
                ],
            },
            build_faq_ld(faqs),
        ],
    }

    # Showcase live sandboxes grouped by our top coding suites (Cathedral of Ice, Black Hole Shader, Christmas Supercar, SVG Precision, Pelican 2D)
    featured_suite_ids = ["cathedral-of-ice", "black-hole-shader", "christmas-supercar", "svg-precision", "pelican-bicycle"]
    suite_map = {s["id"]: s for s in data["suites"]}
    oss_set = set(OPEN_SOURCE_IDS)
    sections_html = []
    for sid in featured_suite_ids:
        s = suite_map.get(sid)
        if not s:
            continue
        cards = [
            render_static_card(s, m, data)
            for m in s["models"]
            if m["id"] in oss_set
        ]
        if not cards:
            continue
        sections_html.append(
            f"""<section class="compare-block" aria-labelledby="oss-{esc(sid)}">
        <div class="compare-block-head">
          <div>
            <p class="section-kicker">BENCHMARK {esc(s['number'])} · {esc(s['category'])}</p>
            <h2 id="oss-{esc(sid)}">{esc(s['title'])}</h2>
          </div>
          <a class="suite-permalink" href="{esc(s['permalink'])}">Compare all {len(s['models'])} models ↗</a>
        </div>
        <div class="model-grid cols-2">
          {"".join(cards)}
        </div>
      </section>"""
        )

    rows = []
    for info in oss_models:
        runs = info["runs"]
        avg_lines = round(sum(r["model"]["codeLines"] for r in runs) / len(runs))
        lats = [r["model"]["latencySec"] for r in runs if r["model"].get("latencySec") is not None]
        avg_lat = f"{sum(lats) / len(lats):.1f}s" if lats else "Direct"
        suites_txt = ", ".join(r["suite"]["shortTitle"] for r in runs)
        name_cell = (
            f'<a href="/models/{esc(info["id"])}" style="color:var(--green);text-decoration:underline"><strong>{esc(info["name"])}</strong></a>'
            if info["id"] in p_ids
            else f'<strong>{esc(info["name"])}</strong>'
        )
        rows.append(
            f'<tr><td>{name_cell}</td><td>{esc(info["provider"])}</td>'
            f'<td class="num">{len(runs)} / {len(data["suites"])}</td>'
            f'<td>{esc(suites_txt)}</td><td class="num">{avg_lines}</td><td class="num">{avg_lat}</td></tr>'
        )

    head = render_head(title, description, canonical, json_ld)
    return f"""{head}
<body>
{render_header("/best-open-source-coding-llm")}
  <main>
    <section class="suite-hero">
      <p class="breadcrumbs"><a href="/">Home</a> / Best Open-Source Coding LLMs</p>
      <p class="section-kicker">AI CODING BENCHMARK · OPEN-WEIGHTS SHOWDOWN</p>
      <h1>Best Open-Source LLM for <em>Coding</em></h1>
      <p class="suite-hero-desc">Stop guessing from synthetic benchmark charts. Test <strong>{esc(oss_names)}</strong> side by side across <strong>{total_oss_runs} unedited 1-shot HTML, pure SVG, and Canvas coding captures</strong> — including pure SVG mechanical clocks, 2D animations, physics engines, playable games, and interactive UI craft.</p>
      <div class="hero-actions" style="margin-top:18px">
        <a class="btn btn-primary" href="/models/deepseek-v4-1-flash-1214">DeepSeek V4.1-Flash-1214 Profile →</a>
        <a class="btn" href="/compare/deepseek-v4-1-flash-1214-vs-deepseek-v4-1-flash">1214 vs Previous V4.1-Flash</a>
        <a class="btn" href="/compare/deepseek-v4-1-flash-1214-vs-qwen4-max">1214 vs Qwen4-Max</a>
        <a class="btn" href="/svg-precision">Pure SVG Benchmark</a>
      </div>
    </section>

    <section class="seo-section" aria-labelledby="oss-table-heading">
      <div class="seo-head">
        <div>
          <p class="section-kicker">Objective Telemetry</p>
          <h2 id="oss-table-heading">Open-weights coding models at a glance.</h2>
        </div>
        <p>Coverage, average single-file output size, and measured generation latency across our December 2026 1-shot captures.</p>
      </div>
      <div class="table-scroll">
        <table class="bench-table">
          <thead><tr><th>Model</th><th>Provider</th><th>Suites</th><th>Tested Challenges</th><th>Avg Lines</th><th>Avg Latency</th></tr></thead>
          <tbody>{"".join(rows)}</tbody>
        </table>
      </div>
    </section>

    <section class="arena-section">
      {"".join(sections_html)}
    </section>

{render_faq_section("Open-Source Coding FAQ", "Best Open-Source LLM for Coding FAQ", "How we benchmark open-weights coding models fairly without synthetic scores.", faqs)}
  </main>
{render_modal()}
{render_footer()}
  <script src="/script.js" defer></script>
</body>
</html>
"""


def build_sitemap(data: dict, p_ids: list[str], matchups: list[tuple[str, str, str]]) -> str:
    updated = data["site"]["updated"]
    urls = [
        (f"{SITE_URL}/", "1.0", "weekly"),
        (f"{SITE_URL}/siege-duel", "0.95", "weekly"),
        (f"{SITE_URL}/curling-duel", "0.95", "weekly"),
        (f"{SITE_URL}/hockey-duel", "0.95", "weekly"),
        (f"{SITE_URL}/quake-duel", "0.95", "weekly"),
        (f"{SITE_URL}/bumper-duel", "0.95", "weekly"),
        (f"{SITE_URL}/snowball-duel", "0.95", "weekly"),
        (f"{SITE_URL}/boat-duel", "0.95", "weekly"),
        (f"{SITE_URL}/dance-battle", "0.95", "weekly"),
        *[(f"{SITE_URL}{s['permalink']}", "0.95" if s.get("featured") else "0.9", "weekly") for s in data["suites"]],
        (f"{SITE_URL}/articles/", "0.92", "weekly"),
        *[(f"{SITE_URL}{p}", "0.90", "monthly") for p in ARTICLE_URLS[1:]],
        (f"{SITE_URL}/best-open-source-coding-llm", "0.92", "weekly"),
        (f"{SITE_URL}/compare/", "0.85", "weekly"),
        *[(f"{SITE_URL}/compare/{a}-vs-{b}", "0.85", "weekly") for a, b, _ in matchups if f"{a}-vs-{b}" in FLAGSHIP_COMPARE_SLUGS],
        (f"{SITE_URL}/models/", "0.85", "weekly"),
        *[(f"{SITE_URL}/models/{mid}", "0.8", "weekly") for mid in p_ids],
        (f"{SITE_URL}/methodology", "0.75", "monthly"),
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


def build_llms_txt(data: dict, models_index: dict[str, dict], p_ids: list[str], matchups: list[tuple[str, str, str]]) -> str:
    total_runs = sum(len(s["models"]) for s in data["suites"])
    lines = [
        "# Guagua Bench",
        "",
        f"> Independent visual AI coding & LLM benchmarks comparing {len(models_index)} frontier models side by side via {total_runs} real, unedited 1-shot HTML, pure SVG, and Canvas captures.",
        "",
        f"Canonical URL: {SITE_URL}/",
        f"Last updated: {data['site']['updated']}",
        "",
        "## Featured Landing Pages",
        "",
        f"- [3D Trebuchet Wall Demolition AI Duel (GPT-6.3 Astra 71–65 Gemini 4 Neon)]({SITE_URL}/siege-duel): 3D Ammo.js + Three.js rigid-body duel judged by DeepSeek V4.1-Flash — identical Shot 1 (25–25 blocks), then Astra's Shot 2 [-5, 4] scored +26 vs +17 to win 71–65 out of 81 blocks.",
        f"- [AI Curling Center-Target Duel (Gemini 4 Neon vs GPT-6.3 Astra)]({SITE_URL}/curling-duel): Blind-submission 240 Hz curling physics duel judged by DeepSeek V4.1-Flash — leading after Shot 5, Astra's Shot 6 takeout triggered a 3-hit chain reaction that knocked out its own leaders, handing Neon a 16.2 cm win (1.607 m vs 1.769 m).",
        f"- [Air Hockey Real-Time AI Duel (Gemini 4 Neon vs GPT-6.3 Astra)]({SITE_URL}/hockey-duel): Real-time 30 Hz JS paddle controllers on a 360 Hz physics table judged by DeepSeek V4.1-Flash — Gemini 4 Neon won 2–0 with twin 2.053s mirrored goals (exact 739 steps) and a 20-hit rally.",
        f"- [3D AI Earthquake Tower Duel (Gemini 4 Neon vs GPT-6.3 Astra)]({SITE_URL}/quake-duel): Interactive Three.js 8-level shake-table duel judged by DeepSeek V4.1-Flash where moving 4 of 20 timber braces to the base let GPT-6.3 Astra survive 7 levels vs Gemini 4 Neon's 4.",
        f"- [3D AI Ice Bumper Car Duel (Gemini 4 Neon vs GPT-6.3 Astra)]({SITE_URL}/bumper-duel): Best-of-5 Three.js circular ice rink collision duel judged by DeepSeek V4.1-Flash where GPT-6.3 Astra won 3–0 with 0.056 ms and 0.185 ms photo finishes.",
        f"- [3D AI Snowball Fort Duel (Gemini 4 Neon vs GPT-6.3 Astra)]({SITE_URL}/snowball-duel): Interactive Three.js 5-round tactical fort & throwing duel judged by DeepSeek V4.1-Flash where both models independently designed the identical [0,3,3,2,0] snow wall.",
        f"- [3D AI Boat Stability Duel (Gemini 4 Neon vs GPT-6.3 Astra)]({SITE_URL}/boat-duel): Dual-lane Three.js hydrostatic loading simulator where both models tied at 10,000 kg and 8 cm freeboard before GPT-6.3 Astra won by saving 0.00137 mm² of steel plate — includes live editable L/W/H hull sandbox.",
        f"- [3-Way 3D AI Dance Battle Arena (Opus 5.6 vs GPT-6.3 Astra vs Gemini Helium)]({SITE_URL}/dance-battle): Interactive shared Three.js arena (4,127 lines total) where Claude Opus 5.6 (1,654L Metronome Conductor), GPT-6.3 Astra (684L Neon Lion), and Google Gemini Helium (1,789L Zero-G Orbital Prism) battle turn by turn.",
        f"- [Best Open-Source LLM for Coding Benchmark]({SITE_URL}/best-open-source-coding-llm): Live visual coding comparison of Qwen4-Max, DeepSeek-V4.1-Flash, GLM-5.4, Kimi K3.1 Pro, and MiniMax-M4.",
        f"- [Guagua AI Arcade](https://games.guagua-alvin.top/): Playable AI-built mini-games including Pixel Brick Breaker (Gemini 4 Neon, GPT-6.3 Astra, Qwen4-Max) and Pixel Ore Spirits (Claude Opus 5.5).",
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

    lines.extend(["## Head-to-Head 1v1 Comparisons", ""])
    for a, b, desc in matchups:
        lines.append(f"- [{models_index[a]['name']} vs {models_index[b]['name']}]({SITE_URL}/compare/{a}-vs-{b}): {desc}")

    lines.extend(["", "## Model Portfolios", ""])
    for mid in p_ids:
        info = models_index[mid]
        lines.append(f"- [{info['name']} ({info['provider']})]({SITE_URL}/models/{mid}): {len(info['runs'])} real 1-shot captures")

    lines.extend([
        "",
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


def build_rss_feed(data: dict) -> str:
    updated = data["site"]["updated"]
    items = [
        (
            "3D Trebuchet Wall Demolition AI Duel: GPT-6.3 Astra 71–65 Gemini 4 Neon",
            f"{SITE_URL}/siege-duel",
            "Ammo.js + Three.js rigid-body demolition duel judged by DeepSeek V4.1-Flash — identical Shot 1 [4, 5] (25–25), Astra's lower wider Shot 2 [-5, 4] decided a 71–65 win out of 81 blocks.",
            "Thu, 31 Dec 2026 02:35:00 GMT",
        ),
        (
            "AI Curling Duel: GPT-6.3 Astra Knocked Out Its Own Winning Stones",
            f"{SITE_URL}/curling-duel",
            "Blind-submission 240 Hz curling duel judged by DeepSeek V4.1-Flash — leading 0.69 m vs 1.76 m after Shot 5, Astra's final power takeout triggered a 3-hit chain reaction giving Gemini 4 Neon a 16.2 cm win.",
            "Wed, 30 Dec 2026 02:35:00 GMT",
        ),
        (
            "Air Hockey Real-Time AI Duel (30 Hz): Gemini 4 Neon 2–0 GPT-6.3 Astra",
            f"{SITE_URL}/hockey-duel",
            "Two frontier LLMs write real-time 30 Hz air hockey controllers on a 360 Hz physics table — Gemini 4 Neon wins 2–0 with twin 2.053s mirrored goals (exact 739 steps) and a 20-hit rally.",
            "Tue, 29 Dec 2026 03:00:00 GMT",
        ),
        (
            "3D AI Earthquake Tower Duel: 4 Moved Braces = +3 Shake Levels",
            f"{SITE_URL}/quake-duel",
            "Gemini 4 Neon vs GPT-6.3 Astra on a 3D Three.js shake table judged by DeepSeek V4.1-Flash — 16 of 20 braces identical, Astra's base bracing cleared 7 levels vs Neon's 4.",
            "Fri, 25 Dec 2026 07:10:00 GMT",
        ),
        (
            "3D AI Ice Bumper Car Duel (Best-of-5): Decided by 0.056 ms & 0.185 ms",
            f"{SITE_URL}/bumper-duel",
            "Autonomous JS bumper-car controllers battle on a 5.4 m Three.js circular ice rink judged by DeepSeek V4.1-Flash — GPT-6.3 Astra wins 3–0 with sub-millisecond ring-outs.",
            "Fri, 25 Dec 2026 07:05:00 GMT",
        ),
        (
            "3D AI Snowball Fort Duel: Gemini 4 Neon vs GPT-6.3 Astra",
            f"{SITE_URL}/snowball-duel",
            "Both frontier LLMs independently designed the exact same [0,3,3,2,0] 8-brick snow fort before battling 5 rounds in Three.js judged by DeepSeek V4.1-Flash.",
            "Thu, 24 Dec 2026 09:00:00 GMT",
        ),
        (
            "3D AI Boat Stability Duel: 10-Ton Tie Decided by 0.00137 mm² of Steel",
            f"{SITE_URL}/boat-duel",
            "Interactive dual-lane Three.js hydrostatic harbor simulator comparing Gemini 4 Neon vs GPT-6.3 Astra under 10,000 kg cargo loading, with live editable L/W/H hulls.",
            "Thu, 24 Dec 2026 08:30:00 GMT",
        ),
        (
            "Cathedral of Ice & Whale (3D WebGL) — Suite 08 Launch",
            f"{SITE_URL}/cathedral-of-ice",
            "5 unedited 1-shot native WebGL & Canvas 3D renders from GPT-6.3 Astra, Gemini Helium (9 shaders), GPT-6.2 Astra (15.8 KB), DeepSeek V4.1-Flash-1214 & Gemini 4 Neon.",
            "Wed, 23 Dec 2026 08:00:00 GMT",
        ),
        (
            "3-Way 3D AI Dance Battle Arena: Opus 5.6 vs GPT-6.3 Astra vs Gemini Helium",
            f"{SITE_URL}/dance-battle",
            "Interactive shared Three.js arena (4,127 lines of pure procedural code, zero 3D assets) pitting Claude Opus 5.6, GPT-6.3 Astra & Google Gemini Helium live on stage.",
            "Tue, 22 Dec 2026 16:00:00 GMT",
        ),
        (
            "Claude Opus 5.6 vs Claude Sonnet 5.6 Benchmark (7/7 Real 1-Shot Suites)",
            f"{SITE_URL}/compare/claude-opus-5-6-vs-claude-sonnet-5-6",
            "14 real unedited 1-shot captures comparing Anthropic Claude Opus 5.6 and Sonnet 5.6 across Black Hole WebGL, Christmas Supercar 3D, Pelican 2D, and Pure SVG.",
            "Tue, 22 Dec 2026 06:00:00 GMT",
        ),
        (
            "Black Hole Gravitational Lensing WebGL Shader Benchmark (9 Frontier LLMs)",
            f"{SITE_URL}/black-hole-shader",
            "Zero-CDN native WebGL/GLSL black hole raytracers from Claude 5.6, GPT-6.3 Astra, Gemini Helium (6-pass HDR), Qwen4-Max, and DeepSeek 1214.",
            "Mon, 21 Dec 2026 08:00:00 GMT",
        ),
        (
            "Google Gemini Helium (Gemini 4 Helium) Full 8-Suite Visual Benchmark Profile",
            f"{SITE_URL}/models/gemini-helium",
            "Inspect all 8 unedited 1-shot HTML, pure SVG, Canvas & multi-pass WebGL captures from Google Gemini Helium (High).",
            "Sat, 19 Dec 2026 10:00:00 GMT",
        ),
        (
            "Best Open-Source LLM for Coding Benchmark (DeepSeek 1214, Qwen4-Max, GLM-5.4)",
            f"{SITE_URL}/best-open-source-coding-llm",
            "Head-to-head real 1-shot visual coding evaluations for open-weights LLMs with live browser sandboxes and raw single-file HTML inspection.",
            "Wed, 16 Dec 2026 10:00:00 GMT",
        ),
    ]
    item_xml = "\n".join(
        f"""    <item>
      <title>{esc(t)}</title>
      <link>{esc(u)}</link>
      <guid isPermaLink="true">{esc(u)}</guid>
      <description>{esc(d)}</description>
      <pubDate>{pub}</pubDate>
    </item>"""
        for t, u, d, pub in items
    )
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Guagua Bench — Visual AI Coding Benchmarks</title>
    <link>{SITE_URL}/</link>
    <description>Real unedited 1-shot HTML, SVG, Canvas &amp; WebGL benchmarks comparing frontier AI coding models side by side.</description>
    <language>en-us</language>
    <lastBuildDate>{updated}</lastBuildDate>
    <atom:link href="{SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
{item_xml}
  </channel>
</rss>
"""


def sync_static_chrome() -> None:
    """Keep header/footer navigation and RSS link synchronized across standalone static HTML pages."""
    static_pages = [
        ("siege-duel.html", "/siege-duel"),
        ("curling-duel.html", "/curling-duel"),
        ("hockey-duel.html", "/hockey-duel"),
        ("quake-duel.html", "/quake-duel"),
        ("bumper-duel.html", "/bumper-duel"),
        ("snowball-duel.html", "/snowball-duel"),
        ("boat-duel.html", "/boat-duel"),
        ("dance-battle.html", "/dance-battle"),
        ("methodology.html", "/methodology"),
        ("about.html", "/about"),
        ("contact.html", "/contact"),
        ("privacy.html", "/privacy"),
        ("terms.html", "/terms"),
        ("cookies.html", "/cookies"),
        ("articles/index.html", "/articles/"),
        ("articles/3d-physics-arena-benchmark.html", "/articles/"),
        ("articles/claude-opus-5-6-vs-sonnet-5-6-webgl.html", "/articles/"),
        ("articles/kimi-k3-2-flash-vs-claude-sonnet-5-6.html", "/articles/"),
        ("articles/open-source-coding-llms-visual-benchmark.html", "/articles/"),
    ]
    duel_cards = [
        ("/siege-duel", "3D AMMO.JS", "3D Trebuchet Duel", "Astra 71–65 Neon · Shot 2 [-5, 4] swung +9 blocks"),
        ("/curling-duel", "240 Hz BLIND", "AI Curling Duel", "Astra’s 3-hit backfire handed Neon a 16.2 cm win"),
        ("/hockey-duel", "30 Hz REAL-TIME", "Air Hockey AI Duel", "Neon 2–0 Astra · Twin 2.053s mirrored goals"),
        ("/quake-duel", "3D SHAKE TABLE", "Earthquake Tower Duel", "4 moved braces = +3 shake levels (7 vs 4)"),
        ("/bumper-duel", "3D ICE RINK", "Ice Bumper Car Duel", "Astra 3–0 · 0.056 ms & 0.185 ms photo finishes"),
        ("/snowball-duel", "3D STRATEGY", "Snowball Fort Duel", "Both LLMs built identical [0,3,3,2,0] forts"),
        ("/boat-duel", "HYDROSTATIC 3D", "Boat Stability Duel", "10-ton tie broken by 0.00137 mm² of steel"),
        ("/dance-battle", "3-WAY THREE.JS", "3D AI Dance Battle", "Opus 5.6 vs Astra 6.3 vs Gemini Helium (4,127L)"),
    ]

    def render_duel_next_strip(active_path: str) -> str:
        cards_html = "\n".join(
            f'      <a class="duel-next-card" href="{href}">'
            f'<span class="duel-next-tag">{tag}</span>'
            f'<strong>{title}</strong>'
            f'<span>{desc}</span></a>'
            for href, tag, title, desc in duel_cards
            if href != active_path
        )
        return (
            '  <section class="duel-next-strip" aria-label="More AI Physics Duels">\n'
            '    <div class="duel-next-head">\n'
            '      <h2>More Live AI Physics Duels</h2>\n'
            '      <a href="/">Explore all benchmarks →</a>\n'
            '    </div>\n'
            '    <div class="duel-next-grid">\n'
            f'{cards_html}\n'
            '    </div>\n'
            '  </section>'
        )

    ad_enabled_static = {
        "siege-duel.html",
        "curling-duel.html",
        "hockey-duel.html",
        "quake-duel.html",
        "bumper-duel.html",
        "snowball-duel.html",
        "boat-duel.html",
        "dance-battle.html",
    }
    adsense_tag = (
        f'  <meta name="google-adsense-account" content="{ADSENSE_CLIENT}">\n'
        f'  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADSENSE_CLIENT}" crossorigin="anonymous"></script>'
    )
    for fname, active in static_pages:
        fp = ROOT / fname
        if not fp.exists():
            continue
        txt = fp.read_text(encoding="utf-8")
        txt = re.sub(r"  <header class=\"site-header\">.*?</header>", render_header(active), txt, count=1, flags=re.S)
        strip_prefix = f"{render_duel_next_strip(active)}\n\n" if fname in ad_enabled_static else ""
        txt = re.sub(
            r"(?:  <section class=\"duel-next-strip\"[^>]*>(?:(?!<section|</main>).)*?</section>\s*)?(?:  <aside class=\"ad-slot-wrap\"[^>]*>(?:(?!</aside>|<section|</main>).)*?</aside>\s*)?  <footer class=\"site-footer\">.*?</footer>",
            strip_prefix + render_footer(include_ad=(fname in ad_enabled_static)),
            txt,
            count=1,
            flags=re.S,
        )
        if 'href="/feed.xml"' not in txt and "</head>" in txt:
            txt = txt.replace(
                "</head>",
                '  <link rel="alternate" type="application/rss+xml" title="Guagua Bench RSS Feed" href="/feed.xml">\n</head>',
                1,
            )
        if fname in ad_enabled_static:
            mid_slot = f"\n{render_ad_slot('mid')}\n\\1" if ADSENSE_SLOTS_ENABLED else r"\1"
            txt = re.sub(
                r"(?:  <aside class=\"ad-slot-wrap\"[^>]*>(?:(?!</aside>|<section).)*?</aside>\s*)?(\s*<section class=\"fighters?-grid\")",
                mid_slot,
                txt,
                count=1,
                flags=re.S,
            )
        if fname in ad_enabled_static and "pagead2.googlesyndication.com/pagead/js/adsbygoogle.js" not in txt and "</head>" in txt:
            txt = txt.replace("</head>", f"{adsense_tag}\n</head>", 1)
        fp.write_text(txt, encoding="utf-8")


def main() -> None:
    data = json.loads((ROOT / "data" / "benchmarks.json").read_text(encoding="utf-8"))
    models_index = collect_models(data)
    p_ids = profile_model_ids(models_index)
    p_id_set = set(p_ids)
    matchups = active_matchups(data, models_index)

    (ROOT / "index.html").write_text(build_home(data, models_index, p_id_set), encoding="utf-8")
    for suite in data["suites"]:
        (ROOT / f"{suite['id']}.html").write_text(build_suite_page(suite, data, p_id_set), encoding="utf-8")

    (ROOT / "best-open-source-coding-llm.html").write_text(
        build_open_source_page(data, models_index, p_id_set), encoding="utf-8"
    )

    models_dir = ROOT / "models"
    models_dir.mkdir(exist_ok=True)
    (models_dir / "index.html").write_text(build_models_index(data, models_index, p_ids), encoding="utf-8")
    for mid in p_ids:
        (models_dir / f"{mid}.html").write_text(build_model_profile(mid, models_index[mid], data, models_index), encoding="utf-8")

    compare_dir = ROOT / "compare"
    compare_dir.mkdir(exist_ok=True)
    (compare_dir / "index.html").write_text(build_compare_index(data, models_index), encoding="utf-8")
    for a, b, blurb in matchups:
        (compare_dir / f"{a}-vs-{b}.html").write_text(build_compare_page(a, b, blurb, data, models_index), encoding="utf-8")

    (ROOT / "sitemap.xml").write_text(build_sitemap(data, p_ids, matchups), encoding="utf-8")
    (ROOT / "llms.txt").write_text(build_llms_txt(data, models_index, p_ids, matchups), encoding="utf-8")
    (ROOT / "feed.xml").write_text(build_rss_feed(data), encoding="utf-8")
    sync_static_chrome()
    total_pages = 1 + 3 + len(data["suites"]) + 1 + 1 + len(p_ids) + 1 + len(matchups) + 6
    print(f"Synced {total_pages} sitemap pages + feed.xml + 9 static page headers/footers: home, 3 3D arenas, {len(data['suites'])} suites, open-source page, {len(p_ids)} model profiles, {len(matchups)} 1v1 comparisons, sitemap.xml, and llms.txt.")


if __name__ == "__main__":
    main()
