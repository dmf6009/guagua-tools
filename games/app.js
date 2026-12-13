(() => {
  "use strict";

  const state = {
    data: null,
    gameId: null,
    activeModelId: null,
    viewMode: "cabinet", // "cabinet" | "grid"
    blind: false,
    blindOrder: [],
    votes: loadVotes(),
    sourceCache: new Map(),
    bustCounter: 1
  };

  function loadVotes() {
    try {
      return JSON.parse(localStorage.getItem("guagua_arcade_votes") || "{}");
    } catch (_) {
      return {};
    }
  }
  function saveVotes() {
    try {
      localStorage.setItem("guagua_arcade_votes", JSON.stringify(state.votes));
    } catch (_) {}
  }

  function qs(sel, root = document) { return root.querySelector(sel); }
  function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

  function getGame() {
    if (!state.data || !state.data.games.length) return null;
    return state.data.games.find((g) => g.id === state.gameId) || state.data.games[0];
  }

  function getOrderedModels(game) {
    if (!state.blind || game.models.length < 2) return game.models;
    const byId = new Map(game.models.map((m) => [m.id, m]));
    return state.blindOrder.map((id) => byId.get(id)).filter(Boolean);
  }

  function labelFor(model, idx) {
    if (!state.blind) return model.name;
    return `Mystery Build ${String.fromCharCode(65 + idx)}`;
  }

  function providerFor(model) {
    if (!state.blind) return model.provider;
    return "Hidden in Blind Play";
  }

  function frameSrc(file, bust = false) {
    if (!bust) return file;
    state.bustCounter += 1;
    const sep = file.includes("?") ? "&" : "?";
    return `${file}${sep}r=${state.bustCounter}`;
  }

  function shuffleIds(models) {
    const arr = models.map((m) => m.id);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function syncUrlParam(gameId) {
    try {
      const url = new URL(window.location.href);
      if (state.data && state.data.games[0] && gameId === state.data.games[0].id) {
        url.searchParams.delete("game");
      } else {
        url.searchParams.set("game", gameId);
      }
      window.history.replaceState(null, "", url.toString());
    } catch (_) {}
  }

  function renderGamePills() {
    const wrap = qs("#game-pills");
    if (!wrap || !state.data) return;
    wrap.innerHTML = "";
    state.data.games.forEach((g, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "game-pill" + (g.id === state.gameId ? " active" : "");
      btn.innerHTML = `<span class="pill-num">0${idx + 1}</span><span>${escapeHtml(g.shortTitle)}</span>`;
      btn.addEventListener("click", () => {
        if (state.gameId === g.id) return;
        state.gameId = g.id;
        state.activeModelId = g.models[0]?.id || null;
        state.blindOrder = shuffleIds(g.models);
        if (g.models.length < 2) {
          state.blind = false;
          state.viewMode = "cabinet";
        }
        syncUrlParam(g.id);
        renderAll();
      });
      wrap.appendChild(btn);
    });

    (state.data.upcoming || []).forEach((label) => {
      const span = document.createElement("span");
      span.className = "game-pill upcoming";
      span.textContent = label;
      wrap.appendChild(span);
    });
  }

  function renderHeaderMeta(game) {
    const kicker = qs("#arcade-kicker");
    const title = qs("#arcade-title");
    const subtitle = qs("#arcade-subtitle");
    const promptBody = qs("#prompt-body");
    const promptLabel = qs("#prompt-label-text");
    const controlsHint = qs("#controls-hint");
    const countLabel = game.models.length === 1 ? "1 Featured Build" : `${game.models.length} Real 1-Shot Builds`;
    if (kicker) kicker.textContent = `${game.kicker} · ${countLabel}`;
    if (title) title.textContent = game.title;
    if (subtitle) subtitle.textContent = game.subtitle;
    if (promptBody) promptBody.textContent = game.prompt;
    if (promptLabel) promptLabel.textContent = game.promptLabel || "Exact Shared Prompt";
    if (controlsHint && game.controlsHint) controlsHint.textContent = game.controlsHint;
  }

  function renderCabinet(game) {
    const wrap = qs("#cabinet-wrap");
    const grid = qs("#sbs-grid");
    const arcadeControls = qs(".arcade-controls");
    if (!wrap || !grid) return;

    const multiModel = game.models.length > 1;
    if (!multiModel) {
      state.viewMode = "cabinet";
      state.blind = false;
    }
    if (arcadeControls) {
      arcadeControls.hidden = !multiModel;
    }

    const models = getOrderedModels(game);
    if (!models.some((m) => m.id === state.activeModelId)) {
      state.activeModelId = models[0]?.id || null;
    }

    const isCabinet = state.viewMode === "cabinet";
    wrap.hidden = !isCabinet;
    grid.hidden = isCabinet;

    qsa("[data-view-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.viewMode === state.viewMode);
    });

    const blindBtn = qs("#blind-play-btn");
    const blindBanner = qs("#blind-banner");
    if (blindBtn) blindBtn.classList.toggle("active", state.blind);
    if (blindBanner) blindBanner.hidden = !state.blind;

    if (isCabinet) {
      renderCabinetView(game, models);
    } else {
      renderSideBySideView(game, models);
    }
  }

  function renderCabinetView(game, models) {
    const switcher = qs("#model-switcher");
    const stage = qs("#cabinet-stage");
    const iframe = qs("#cabinet-iframe");
    const telemetry = qs("#cabinet-telemetry");
    const voteBtn = qs("#vote-active-btn");
    const sourceBtn = qs("#source-active-btn");

    if (stage) {
      stage.classList.toggle("portrait", game.aspect === "portrait");
    }

    const activeIdx = Math.max(0, models.findIndex((m) => m.id === state.activeModelId));
    const active = models[activeIdx];
    if (!active) return;

    if (switcher) {
      switcher.innerHTML = "";
      models.forEach((m, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "model-tab" + (m.id === active.id ? " active" : "");
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", m.id === active.id ? "true" : "false");
        btn.innerHTML = `<span class="dot" aria-hidden="true"></span><span>${escapeHtml(labelFor(m, idx))}</span><span class="provider-chip">${escapeHtml(providerFor(m))}</span>`;
        btn.addEventListener("click", () => {
          state.activeModelId = m.id;
          renderCabinetView(game, models);
        });
        switcher.appendChild(btn);
      });
    }

    if (iframe && iframe.dataset.loadedFile !== active.file) {
      iframe.dataset.loadedFile = active.file;
      iframe.src = active.file;
      iframe.title = `${labelFor(active, activeIdx)} — ${game.shortTitle}`;
    }

    if (telemetry) {
      const pills = [
        `<span class="t-pill real">${escapeHtml(active.badge || "1-Shot Capture")}</span>`,
        `<span class="t-pill">${escapeHtml(active.codeLines)} lines</span>`
      ];
      if (!state.blind && active.latencySec != null) {
        pills.push(`<span class="t-pill">${escapeHtml(String(active.latencySec))}s gen</span>`);
      }
      if (!state.blind && active.artifactTitle) {
        pills.push(`<span class="t-pill">${escapeHtml(active.artifactTitle)}</span>`);
      }
      if (state.blind) {
        pills.push(`<span class="t-pill">Identity hidden until Reveal</span>`);
      }
      telemetry.innerHTML = pills.join("");
    }

    const votedId = state.votes[game.id];
    if (voteBtn) {
      const isVoted = votedId === active.id;
      voteBtn.classList.toggle("voted", isVoted);
      voteBtn.textContent = isVoted ? "★ Picked Favorite" : "☆ Vote Favorite";
    }

    if (sourceBtn) {
      sourceBtn.disabled = state.blind;
      sourceBtn.title = state.blind ? "Reveal models to inspect source code" : "Inspect single-file HTML source";
      sourceBtn.style.opacity = state.blind ? "0.45" : "1";
    }
  }

  function renderSideBySideView(game, models) {
    const grid = qs("#sbs-grid");
    if (!grid) return;
    grid.innerHTML = "";
    const votedId = state.votes[game.id];

    models.forEach((m, idx) => {
      const card = document.createElement("article");
      card.className = "sbs-card";
      const displayName = labelFor(m, idx);
      const isVoted = votedId === m.id;
      card.innerHTML = `
        <div class="sbs-head">
          <div>
            <h3>${escapeHtml(displayName)}</h3>
            <div class="sbs-provider">${escapeHtml(providerFor(m))}</div>
          </div>
          <span class="badge-real">${escapeHtml(m.codeLines)} lines</span>
        </div>
        <div class="sbs-frame">
          <iframe src="${escapeHtml(m.file)}" title="${escapeHtml(displayName)} — ${escapeHtml(game.shortTitle)}" sandbox="allow-scripts" loading="lazy"></iframe>
        </div>
        <div class="sbs-foot">
          <span class="sbs-meta">${state.blind ? "Blind Play · Vote below" : escapeHtml(m.artifactTitle || "1-Shot HTML5 Canvas")}</span>
          <div class="sbs-btns">
            <button type="button" class="btn btn-sm" data-sbs-restart>↻ Restart</button>
            <button type="button" class="btn btn-sm ${isVoted ? "btn-lime" : ""}" data-sbs-vote>${isVoted ? "★ Picked" : "☆ Vote"}</button>
            <button type="button" class="btn btn-sm btn-primary" data-sbs-play>Play Big</button>
            ${state.blind ? "" : `<button type="button" class="btn btn-sm" data-sbs-source>&lt;/&gt;</button>`}
          </div>
        </div>
      `;

      const frame = qs("iframe", card);
      qs("[data-sbs-restart]", card).addEventListener("click", () => {
        frame.src = frameSrc(m.file, true);
      });
      qs("[data-sbs-vote]", card).addEventListener("click", () => {
        state.votes[game.id] = state.votes[game.id] === m.id ? null : m.id;
        saveVotes();
        renderSideBySideView(game, models);
      });
      qs("[data-sbs-play]", card).addEventListener("click", () => {
        state.activeModelId = m.id;
        state.viewMode = "cabinet";
        const cabFrame = qs("#cabinet-iframe");
        if (cabFrame) cabFrame.dataset.loadedFile = "";
        renderCabinet(game);
        qs("#cabinet-wrap")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      const srcBtn = qs("[data-sbs-source]", card);
      if (srcBtn) {
        srcBtn.addEventListener("click", () => openSourceModal(m));
      }
      grid.appendChild(card);
    });
  }

  async function openSourceModal(model) {
    const modal = qs("#source-modal");
    const title = qs("#source-modal-title");
    const codeEl = qs("#source-modal-code");
    if (!modal || !title || !codeEl) return;

    title.textContent = `${model.name} — Single-File HTML (${model.codeLines} lines)`;
    codeEl.textContent = "Loading source...";
    modal.hidden = false;

    try {
      let text = state.sourceCache.get(model.file);
      if (!text) {
        const res = await fetch(model.file);
        text = await res.text();
        state.sourceCache.set(model.file, text);
      }
      codeEl.textContent = text;
    } catch (err) {
      codeEl.textContent = `Could not load ${model.file}: ${err.message}`;
    }
  }

  function closeSourceModal() {
    const modal = qs("#source-modal");
    if (modal) modal.hidden = true;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderAll() {
    const game = getGame();
    if (!game) return;
    renderGamePills();
    renderHeaderMeta(game);
    renderCabinet(game);
  }

  function wireStaticControls() {
    const navBtn = qs("[data-nav-toggle]");
    const nav = qs("#site-nav");
    if (navBtn && nav) {
      navBtn.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        navBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    qsa("[data-view-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewMode = btn.dataset.viewMode;
        const game = getGame();
        if (game) renderCabinet(game);
      });
    });

    const blindBtn = qs("#blind-play-btn");
    if (blindBtn) {
      blindBtn.addEventListener("click", () => {
        const game = getGame();
        if (!game || game.models.length < 2) return;
        state.blind = !state.blind;
        if (state.blind) state.blindOrder = shuffleIds(game.models);
        renderCabinet(game);
      });
    }

    const revealBtn = qs("#reveal-blind-btn");
    if (revealBtn) {
      revealBtn.addEventListener("click", () => {
        const game = getGame();
        if (!game) return;
        state.blind = false;
        renderCabinet(game);
      });
    }

    const restartBtn = qs("#restart-active-btn");
    if (restartBtn) {
      restartBtn.addEventListener("click", () => {
        const game = getGame();
        const iframe = qs("#cabinet-iframe");
        if (!game || !iframe) return;
        const active = game.models.find((m) => m.id === state.activeModelId);
        if (active) {
          iframe.src = frameSrc(active.file, true);
          iframe.focus();
        }
      });
    }

    const fsBtn = qs("#fullscreen-active-btn");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => {
        const stage = qs("#cabinet-stage");
        if (!stage) return;
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen().catch(() => {});
        }
      });
    }

    const voteBtn = qs("#vote-active-btn");
    if (voteBtn) {
      voteBtn.addEventListener("click", () => {
        const game = getGame();
        if (!game || !state.activeModelId) return;
        state.votes[game.id] = state.votes[game.id] === state.activeModelId ? null : state.activeModelId;
        saveVotes();
        renderCabinet(game);
      });
    }

    const sourceBtn = qs("#source-active-btn");
    if (sourceBtn) {
      sourceBtn.addEventListener("click", () => {
        if (state.blind) return;
        const game = getGame();
        const active = game?.models.find((m) => m.id === state.activeModelId);
        if (active) openSourceModal(active);
      });
    }

    const copyPromptBtn = qs("#copy-prompt-btn");
    if (copyPromptBtn) {
      copyPromptBtn.addEventListener("click", async () => {
        const text = qs("#prompt-body")?.textContent || "";
        try {
          await navigator.clipboard.writeText(text);
          copyPromptBtn.textContent = "Copied ✓";
          setTimeout(() => { copyPromptBtn.textContent = "Copy Prompt"; }, 1600);
        } catch (_) {}
      });
    }

    qs("#close-source-modal")?.addEventListener("click", closeSourceModal);
    qs("#source-modal")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeSourceModal();
    });
    qs("#copy-source-btn")?.addEventListener("click", async () => {
      const text = qs("#source-modal-code")?.textContent || "";
      const btn = qs("#copy-source-btn");
      try {
        await navigator.clipboard.writeText(text);
        if (btn) {
          btn.textContent = "Copied ✓";
          setTimeout(() => { btn.textContent = "Copy HTML"; }, 1600);
        }
      } catch (_) {}
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSourceModal();
    });
  }

  async function init() {
    wireStaticControls();
    try {
      const res = await fetch("./data/games.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      const params = new URLSearchParams(window.location.search);
      const requested = params.get("game");
      const initialGame = state.data.games.find((g) => g.id === requested) || state.data.games[0];
      if (initialGame) {
        state.gameId = initialGame.id;
        state.activeModelId = initialGame.models[0]?.id || null;
        state.blindOrder = shuffleIds(initialGame.models);
      }
      renderAll();
    } catch (err) {
      const subtitle = qs("#arcade-subtitle");
      if (subtitle) subtitle.textContent = `Could not load arcade catalog: ${err.message}`;
    }
  }

  init();
})();
