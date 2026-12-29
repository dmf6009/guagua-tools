(() => {
  "use strict";

  // Mobile navigation toggle (shared across all pages)
  const navToggle = document.querySelector("[data-nav-toggle]");
  const siteNav = document.querySelector("#site-nav");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const open = siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        siteNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const arenaRoot = document.querySelector("[data-arena]");

  // Support Inspect modal & Restart on static Model Profile / Compare pages
  const modalBackdrop = document.querySelector("#inspect-modal");
  const modalTitle = document.querySelector("#modal-title");
  const modalMeta = document.querySelector("#modal-meta");
  const modalFrame = document.querySelector("#modal-frame");
  const modalCode = document.querySelector("#modal-code");
  const modalNotes = document.querySelector("#modal-notes");
  const modalFileLabel = document.querySelector("#modal-file-label");
  const modalCloseBtn = document.querySelector("#modal-close-btn");
  const modalRestartBtn = document.querySelector("#modal-restart-btn");
  const modalCopyBtn = document.querySelector("#modal-copy-btn");
  const staticSourceCache = new Map();

  function reloadFrame(frame) {
    const base = frame?.dataset?.src;
    if (!base) return;
    frame.src = `${base}?t=${Date.now()}`;
  }

  function closeStaticModal() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    if (modalFrame) modalFrame.src = "about:blank";
    document.body.style.overflow = "";
  }

  if (!arenaRoot) {
    document.querySelectorAll("[data-static-card]").forEach((card) => {
      const frame = card.querySelector("iframe.stage-frame");
      card.querySelector('[data-action="restart"]')?.addEventListener("click", () => {
        reloadFrame(frame);
      });
      card.querySelector('[data-action="inspect"]')?.addEventListener("click", async () => {
        if (!modalBackdrop) return;
        const file = card.dataset.file || "";
        modalTitle.textContent = card.dataset.title || "Inspect Output";
        modalMeta.textContent = card.dataset.meta || "";
        modalFileLabel.textContent = file;
        modalNotes.textContent = card.dataset.note || "";
        modalFrame.dataset.src = file;
        modalFrame.src = "about:blank";
        modalCode.textContent = "Loading standalone HTML source…";
        modalBackdrop.hidden = false;
        document.body.style.overflow = "hidden";
        requestAnimationFrame(() => {
          if (!modalBackdrop.hidden && modalFrame.dataset.src === file) {
            modalFrame.src = file;
          }
        });
        try {
          let txt = staticSourceCache.get(file);
          if (!txt) {
            const res = await fetch(file);
            txt = await res.text();
            staticSourceCache.set(file, txt);
          }
          modalCode.textContent = txt;
        } catch {
          modalCode.textContent = "Unable to load source file.";
        }
      });
    });
    modalCloseBtn?.addEventListener("click", closeStaticModal);
    modalBackdrop?.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeStaticModal();
    });
    modalRestartBtn?.addEventListener("click", () => reloadFrame(modalFrame));
    modalCopyBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(modalCode.textContent || "");
        const prev = modalCopyBtn.textContent;
        modalCopyBtn.textContent = "✓ Copied";
        setTimeout(() => { modalCopyBtn.textContent = prev; }, 1600);
      } catch {
        // ignore
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) closeStaticModal();
    });
    return;
  }

  const fixedSuiteId = arenaRoot.dataset.suite || "";
  const isHome = arenaRoot.dataset.mode === "home";

  const state = {
    data: null,
    activeSuiteId: fixedSuiteId || "pelican-bicycle",
    provider: "all",
    layout: "3", // "3", "2", "duel"
    duelLeft: "",
    duelRight: "",
    paused: false,
    blind: false,
    blindOrder: [],
    votes: loadVotes(),
    sourceCache: new Map(),
    modalModel: null,
  };

  function loadVotes() {
    try {
      return JSON.parse(localStorage.getItem("guagua-bench-votes") || "{}");
    } catch {
      return {};
    }
  }

  function saveVotes() {
    try {
      localStorage.setItem("guagua-bench-votes", JSON.stringify(state.votes));
    } catch {
      // ignore storage errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getActiveSuite() {
    if (!state.data) return null;
    return (
      state.data.suites.find((s) => s.id === state.activeSuiteId) ||
      state.data.suites[0]
    );
  }

  function shuffleIds(models) {
    const ids = models.map((m) => m.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }

  function postToFrames(type) {
    arenaRoot.querySelectorAll("iframe.stage-frame").forEach((frame) => {
      try {
        frame.contentWindow?.postMessage({ type }, "*");
      } catch {
        // sandboxed frame may not be ready yet
      }
    });
  }

  // Modal references already queried above
  // DOM references
  const tabsWrap = document.querySelector("#suite-tabs");
  const permalinkEl = document.querySelector("#suite-permalink");
  const titleEl = document.querySelector("#arena-title");
  const kickerEl = document.querySelector("#arena-kicker");
  const subtitleEl = document.querySelector("#arena-subtitle");
  const countPillEl = document.querySelector("#arena-count-pill");
  const promptBodyEl = document.querySelector("#prompt-body");
  const copyPromptBtn = document.querySelector("#copy-prompt-btn");
  const providerFiltersEl = document.querySelector("#provider-filters");
  const blindBannerEl = document.querySelector("#blind-banner");
  const duelBarEl = document.querySelector("#duel-bar");
  const duelLeftSelect = document.querySelector("#duel-left");
  const duelRightSelect = document.querySelector("#duel-right");
  const gridEl = document.querySelector("#model-grid");
  const rubricListEl = document.querySelector("#rubric-list");
  const pauseBtn = document.querySelector("#pause-all-btn");
  const replayBtn = document.querySelector("#replay-all-btn");
  const blindBtn = document.querySelector("#blind-mode-btn");
  const revealBtn = document.querySelector("#reveal-blind-btn");
  const layoutBtns = [...document.querySelectorAll("[data-layout]")];

  function wireTabs() {
    if (!tabsWrap) return;
    tabsWrap.querySelectorAll("[data-suite-tab]").forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", () => {
        const nextId = btn.dataset.suiteTab;
        if (!nextId || nextId === state.activeSuiteId) return;
        state.activeSuiteId = nextId;
        state.provider = "all";
        state.paused = false;
        state.blind = false;
        const suite = getActiveSuite();
        state.duelLeft = suite.models[0]?.id || "";
        state.duelRight = suite.models[1]?.id || suite.models[0]?.id || "";
        if (isHome && history.replaceState) {
          const url = new URL(window.location.href);
          if (nextId === "pelican-bicycle") {
            url.searchParams.delete("suite");
          } else {
            url.searchParams.set("suite", nextId);
          }
          history.replaceState(null, "", url.toString());
        }
        renderSuite();
      });
    });
  }

  function renderTabs() {
    if (!tabsWrap || !state.data) return;
    tabsWrap.innerHTML = state.data.suites
      .map((suite) => {
        const active = suite.id === state.activeSuiteId;
        return `<button class="suite-tab${active ? " active" : ""}" type="button" role="tab" aria-selected="${active}" data-suite-tab="${suite.id}">
          <code>${suite.number}</code>
          <span>${escapeHtml(suite.shortTitle)}</span>
        </button>`;
      })
      .join("");
    wireTabs();
  }

  function wireProviderFilters(suite) {
    if (!providerFiltersEl) return;
    providerFiltersEl.querySelectorAll("[data-provider]").forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", () => {
        state.provider = btn.dataset.provider || "all";
        renderProviderFilters(suite);
        renderGrid(suite);
      });
    });
  }

  function renderProviderFilters(suite) {
    if (!providerFiltersEl) return;
    if (state.blind || state.layout === "duel") {
      providerFiltersEl.innerHTML = `<span class="meta-pill">${
        state.blind
          ? "Provider filters hidden in Blind Mode"
          : "Pick any two models below for 1v1 Duel"
      }</span>`;
      return;
    }

    const counts = new Map();
    suite.models.forEach((m) => {
      counts.set(m.provider, (counts.get(m.provider) || 0) + 1);
    });

    const pills = [
      `<button class="filter-pill${state.provider === "all" ? " active" : ""}" type="button" data-provider="all">All <span>${String(suite.models.length).padStart(2, "0")}</span></button>`,
    ];
    counts.forEach((count, provider) => {
      pills.push(
        `<button class="filter-pill${state.provider === provider ? " active" : ""}" type="button" data-provider="${escapeHtml(provider)}">${escapeHtml(provider)} <span>${String(count).padStart(2, "0")}</span></button>`
      );
    });

    providerFiltersEl.innerHTML = pills.join("");
    wireProviderFilters(suite);
  }

  function renderDuelPickers(suite) {
    if (!duelBarEl || !duelLeftSelect || !duelRightSelect) return;
    const isDuel = state.layout === "duel";
    duelBarEl.hidden = !isDuel;
    if (!isDuel) return;

    if (!suite.models.some((m) => m.id === state.duelLeft)) {
      state.duelLeft = suite.models[0]?.id || "";
    }
    if (!suite.models.some((m) => m.id === state.duelRight)) {
      state.duelRight = suite.models[1]?.id || suite.models[0]?.id || "";
    }

    const makeOptions = (selectedId) =>
      suite.models
        .map((m, idx) => {
          const label = state.blind
            ? `Model ${String.fromCharCode(65 + idx)}`
            : `${m.name} (${m.provider})`;
          return `<option value="${escapeHtml(m.id)}"${m.id === selectedId ? " selected" : ""}>${escapeHtml(label)}</option>`;
        })
        .join("");

    duelLeftSelect.innerHTML = makeOptions(state.duelLeft);
    duelRightSelect.innerHTML = makeOptions(state.duelRight);
  }

  function renderRubric(suite) {
    if (!rubricListEl) return;
    rubricListEl.innerHTML = suite.rubric
      .map(
        (item, index) => `<li>
          <span>0${index + 1} · ${escapeHtml(item.label)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.desc)}</p>
        </li>`
      )
      .join("");
  }

  function renderMatrix(suite) {
    if (!isHome) return;
    const heading = document.querySelector("#matrix-heading");
    const table = document.querySelector(".bench-table");
    if (!table) return;
    if (heading) {
      heading.textContent = `${suite.shortTitle} (${suite.models.length} Real 1-Shot Captures)`;
    }
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");
    if (thead) {
      thead.innerHTML = `<tr><th>Model</th><th>Provider</th><th>Engine</th><th>Generated Artifact</th><th>Lines</th><th>Latency</th><th>Capture</th></tr>`;
    }
    if (tbody) {
      tbody.innerHTML = suite.models
        .map((m) => {
          const lat = m.latencySec != null ? `${m.latencySec.toFixed(1)}s` : "Direct";
          return `<tr><td><strong>${escapeHtml(m.name)}</strong></td><td>${escapeHtml(m.provider)}</td><td>${escapeHtml(m.tech)}</td><td>${escapeHtml(m.artifactTitle || m.note)}</td><td class="num">${m.codeLines}</td><td class="num">${lat}</td><td class="avg-cell">1-Shot</td></tr>`;
        })
        .join("");
    }
  }

  function renderGrid(suite) {
    if (!gridEl) return;
    let visibleModels = [...suite.models];

    if (state.blind) {
      if (state.blindOrder.length !== suite.models.length) {
        state.blindOrder = shuffleIds(suite.models);
      }
      visibleModels.sort(
        (a, b) => state.blindOrder.indexOf(a.id) - state.blindOrder.indexOf(b.id)
      );
    }

    if (state.layout === "duel") {
      const left = suite.models.find((m) => m.id === state.duelLeft);
      const right = suite.models.find((m) => m.id === state.duelRight);
      visibleModels = [left, right].filter(Boolean);
      gridEl.className = "model-grid cols-2";
    } else {
      if (!state.blind && state.provider !== "all") {
        visibleModels = visibleModels.filter((m) => m.provider === state.provider);
      }
      gridEl.className =
        state.layout === "2" ? "model-grid cols-2" : "model-grid";
    }

    const suiteVote = state.votes[suite.id] || "";

    gridEl.innerHTML = visibleModels
      .map((model, idx) => {
        const letter = String.fromCharCode(65 + idx);
        const providerColor =
          state.data.providers[model.provider]?.color || "#2a5842";
        const displayName = state.blind ? `Anonymous Model ${letter}` : model.name;
        const displayProvider = state.blind ? "Blind Evaluation" : model.provider;
        const dotColor = state.blind ? "#5b6057" : providerColor;
        const isVoted = suiteVote === model.id;
        const statusBadge =
          model.status === "captured"
            ? `<span class="badge badge-verified">1-Shot Capture</span>`
            : `<span class="badge badge-demo">Template Demo</span>`;

        const latencyLabel =
          model.latencySec != null ? `${model.latencySec.toFixed(1)}s` : "Direct";
        const telemetryChips = [
          { label: "Lines", value: String(model.codeLines) },
          { label: "Latency", value: latencyLabel },
          { label: "Engine", value: model.tech.replace("HTML5 ", "") },
          { label: "Mode", value: model.status === "captured" ? "1-Shot" : "Demo" },
        ]
          .map(
            (chip) =>
              `<div class="score-chip"><span>${escapeHtml(chip.label)}</span><strong>${escapeHtml(chip.value)}</strong></div>`
          )
          .join("");

        const runCounts = new Map();
        state.data.suites.forEach((s) =>
          s.models.forEach((m) => runCounts.set(m.id, (runCounts.get(m.id) || 0) + 1))
        );
        const nameHtml =
          !state.blind && (runCounts.get(model.id) || 0) >= 3
            ? `<a class="model-name-link" href="/models/${escapeHtml(model.id)}">${escapeHtml(displayName)}</a>`
            : escapeHtml(displayName);

        return `<article class="model-card${isVoted ? " voted" : ""}" data-model-id="${escapeHtml(model.id)}">
          <div class="model-card-head">
            <div class="model-identity">
              <div class="model-provider-row">
                <span class="provider-dot" style="background:${dotColor}"></span>
                <span>${escapeHtml(displayProvider)}</span>
              </div>
              <h3 class="model-name">${nameHtml}</h3>
            </div>
            <div class="model-badges">
              <span class="badge">${escapeHtml(model.tech)}</span>
              ${statusBadge}
            </div>
          </div>
          <div class="stage-frame-wrap">
            <iframe class="stage-frame" title="${escapeHtml(displayName)} — ${escapeHtml(suite.shortTitle)}" src="${escapeHtml(model.file)}" data-src="${escapeHtml(model.file)}" sandbox="allow-scripts" loading="lazy"></iframe>
            <span class="stage-paused-pill"${state.paused ? "" : " hidden"}>Paused</span>
          </div>
          <div class="model-card-body">
            <p class="model-note">${escapeHtml(model.note)}</p>
            <div class="score-row" aria-label="Capture telemetry">${telemetryChips}</div>
            <div class="model-card-actions">
              <div class="card-btn-group">
                <button class="card-btn" type="button" data-action="restart">↻ Restart</button>
                <button class="card-btn" type="button" data-action="inspect">&lt;/&gt; Inspect</button>
                <button class="card-btn${isVoted ? " voted-btn" : ""}" type="button" data-action="vote">${
                  isVoted ? "★ Picked" : "☆ Pick Best"
                }</button>
              </div>
              <span class="model-metrics">${escapeHtml(model.capturedAt || "2026-12-12")}</span>
            </div>
          </div>
        </article>`;
      })
      .join("");

    wireCards(suite);

    if (state.paused) {
      setTimeout(() => postToFrames("guagua:pause"), 250);
    }
  }

  function wireCards(suite) {
    if (!gridEl) return;
    const suiteVote = state.votes[suite.id] || "";
    gridEl.querySelectorAll(".model-card").forEach((card) => {
      const modelId = card.dataset.modelId;
      const model = suite.models.find((m) => m.id === modelId);
      const frame = card.querySelector("iframe.stage-frame");
      const voteBtn = card.querySelector('[data-action="vote"]');
      const isVoted = suiteVote === modelId;
      card.classList.toggle("voted", isVoted);
      if (voteBtn) {
        voteBtn.classList.toggle("voted-btn", isVoted);
        voteBtn.textContent = isVoted ? "★ Picked" : "☆ Pick Best";
      }
      if (card.dataset.wired) return;
      card.dataset.wired = "1";

      card.querySelector('[data-action="restart"]')?.addEventListener("click", () => {
        if (frame) reloadFrame(frame);
        const pill = card.querySelector(".stage-paused-pill");
        if (pill) pill.hidden = true;
      });

      card.querySelector('[data-action="inspect"]')?.addEventListener("click", () => {
        if (model) openInspectModal(suite, model);
      });

      voteBtn?.addEventListener("click", () => {
        if (!model) return;
        state.votes[suite.id] = state.votes[suite.id] === model.id ? "" : model.id;
        saveVotes();
        wireCards(suite);
      });
    });
  }

  function syncToolbarState() {
    if (pauseBtn) {
      pauseBtn.textContent = state.paused ? "▶ Resume All" : "⏸ Pause All";
      pauseBtn.classList.toggle("active", state.paused);
    }
    if (blindBtn) {
      blindBtn.textContent = state.blind ? "👁 Reveal Models" : "🙈 Blind Mode";
      blindBtn.classList.toggle("active", state.blind);
    }
    if (blindBannerEl) {
      blindBannerEl.hidden = !state.blind;
    }
    layoutBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.layout === state.layout);
    });
  }

  function renderSuite() {
    const suite = getActiveSuite();
    if (!suite) return;
    renderTabs();
    if (kickerEl) kickerEl.textContent = `BENCHMARK ${suite.number} · ${suite.category}`;
    if (titleEl) titleEl.textContent = suite.title;
    if (subtitleEl) subtitleEl.textContent = suite.subtitle;
    if (countPillEl) countPillEl.textContent = `${suite.models.length} Sandboxed Outputs`;
    if (promptBodyEl) promptBodyEl.textContent = suite.prompt;
    if (permalinkEl) {
      permalinkEl.href = suite.permalink;
      permalinkEl.textContent = `Open permalink ${suite.permalink} ↗`;
    }
    syncToolbarState();
    renderProviderFilters(suite);
    renderDuelPickers(suite);
    renderGrid(suite);
    renderMatrix(suite);
    renderRubric(suite);
  }

  async function openInspectModal(suite, model) {
    if (!modalBackdrop) return;
    state.modalModel = model;
    const isBlind = state.blind;
    modalTitle.textContent = isBlind
      ? "Blind Mode Sandbox Inspection"
      : `${model.name} — ${suite.shortTitle}`;
    modalMeta.textContent = isBlind
      ? `${model.tech} · ~${model.codeLines} lines`
      : `${model.provider} · ${model.tech} · ~${model.codeLines} lines`;
    modalFileLabel.textContent = isBlind ? "sandbox.html" : model.file;
    modalNotes.textContent = model.note;
    modalFrame.dataset.src = model.file;
    modalFrame.src = "about:blank";
    modalCode.textContent = "Loading standalone HTML source…";
    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      if (!modalBackdrop.hidden && modalFrame.dataset.src === model.file) {
        modalFrame.src = model.file;
      }
    });

    try {
      let text = state.sourceCache.get(model.file);
      if (!text) {
        const res = await fetch(model.file);
        text = await res.text();
        state.sourceCache.set(model.file, text);
      }
      modalCode.textContent = text;
    } catch {
      modalCode.textContent = "Unable to load source file.";
    }
  }

  function closeInspectModal() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    modalFrame.src = "about:blank";
    document.body.style.overflow = "";
    state.modalModel = null;
  }

  // Global controls
  copyPromptBtn?.addEventListener("click", async () => {
    const suite = getActiveSuite();
    if (!suite) return;
    try {
      await navigator.clipboard.writeText(suite.prompt);
      const prev = copyPromptBtn.textContent;
      copyPromptBtn.textContent = "✓ Prompt Copied";
      setTimeout(() => {
        copyPromptBtn.textContent = prev;
      }, 1800);
    } catch {
      copyPromptBtn.textContent = "Copy failed";
    }
  });

  pauseBtn?.addEventListener("click", () => {
    state.paused = !state.paused;
    postToFrames(state.paused ? "guagua:pause" : "guagua:play");
    arenaRoot.querySelectorAll(".stage-paused-pill").forEach((pill) => {
      pill.hidden = !state.paused;
    });
    syncToolbarState();
  });

  replayBtn?.addEventListener("click", () => {
    state.paused = false;
    syncToolbarState();
    arenaRoot.querySelectorAll("iframe.stage-frame").forEach((frame) => {
      reloadFrame(frame);
    });
    arenaRoot.querySelectorAll(".stage-paused-pill").forEach((pill) => {
      pill.hidden = true;
    });
  });

  function toggleBlind() {
    const suite = getActiveSuite();
    if (!suite) return;
    state.blind = !state.blind;
    if (state.blind) {
      state.blindOrder = shuffleIds(suite.models);
    }
    syncToolbarState();
    renderProviderFilters(suite);
    renderDuelPickers(suite);
    renderGrid(suite);
  }

  blindBtn?.addEventListener("click", toggleBlind);
  revealBtn?.addEventListener("click", toggleBlind);

  layoutBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const suite = getActiveSuite();
      if (!suite) return;
      state.layout = btn.dataset.layout || "3";
      syncToolbarState();
      renderProviderFilters(suite);
      renderDuelPickers(suite);
      renderGrid(suite);
    });
  });

  duelLeftSelect?.addEventListener("change", () => {
    state.duelLeft = duelLeftSelect.value;
    renderGrid(getActiveSuite());
  });

  duelRightSelect?.addEventListener("change", () => {
    state.duelRight = duelRightSelect.value;
    renderGrid(getActiveSuite());
  });

  // Modal events
  modalCloseBtn?.addEventListener("click", closeInspectModal);
  modalBackdrop?.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeInspectModal();
  });
  modalRestartBtn?.addEventListener("click", () => {
    reloadFrame(modalFrame);
  });
  modalCopyBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(modalCode.textContent || "");
      const prev = modalCopyBtn.textContent;
      modalCopyBtn.textContent = "✓ Copied";
      setTimeout(() => {
        modalCopyBtn.textContent = prev;
      }, 1600);
    } catch {
      // ignore
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) {
      closeInspectModal();
    }
  });

  // Bootstrap
  fetch("/data/benchmarks.json")
    .then((r) => r.json())
    .then((data) => {
      state.data = data;
      if (!fixedSuiteId) {
        const param = new URLSearchParams(window.location.search).get("suite");
        if (param && data.suites.some((s) => s.id === param)) {
          state.activeSuiteId = param;
        }
      }
      const suite = getActiveSuite();
      state.duelLeft = suite.models[0]?.id || "";
      state.duelRight = suite.models[1]?.id || suite.models[0]?.id || "";
      if (gridEl && gridEl.dataset.ssrSuite === suite.id && gridEl.children.length === suite.models.length) {
        // Hydrate SSR-rendered suite in place for zero CLS and zero duplicate iframe loads
        wireTabs();
        syncToolbarState();
        wireProviderFilters(suite);
        renderDuelPickers(suite);
        wireCards(suite);
      } else {
        renderSuite();
      }
    })
    .catch(() => {
      if (gridEl) {
        gridEl.innerHTML =
          '<p class="model-note">Failed to load benchmark manifest. Please reload the page.</p>';
      }
    });
})();
