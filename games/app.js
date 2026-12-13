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
    if (!state.blind) return game.models;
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
        state.gameId = g.id;
        state.activeModelId = g.models[0]?.id || null;
        state.blindOrder = shuffleIds(g.models);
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
    if (kicker) kicker.textContent = `${game.kicker} · ${game.models.length} Real 1-Shot Builds`;
    if (title) title.textContent = game.title;
    if (subtitle) subtitle.textContent = game.subtitle;
    if (promptBody) promptBody.textContent = game.prompt;
  }

  function renderCabinet(game) {
    const wrap = qs("#cabinet-wrap");
    const grid = qs("#sbs-grid");
    if (!wrap || !grid) return;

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
    const iframe = qs("#cabinet-iframe");
    const telemetry = qs("#cabinet-telemetry");
    const voteBtn = qs("#vote-active-btn");
    const sourceBtn = qs("#source-active-btn");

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
        `<span class="t-pill real">1-Shot Capture</span>`,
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
    // Mobile nav toggle
    const navBtn = qs("[data-nav-toggle]");
    const nav = qs("#site-nav");
    if (navBtn && nav) {
      navBtn.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        navBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    // View mode toggle
    qsa("[data-view-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewMode = btn.dataset.viewMode;
        const game = getGame();
        if (game) renderCabinet(game);
      });
    });

    // Blind Play toggle
    const blindBtn = qs("#blind-play-btn");
    if (blindBtn) {
      blindBtn.addEventListener("click", () => {
        const game = getGame();
        if (!game) return;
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

    // Cabinet actions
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

    // Copy Prompt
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

    // Source modal controls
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
      const firstGame = state.data.games[0];
      if (firstGame) {
        state.gameId = firstGame.id;
        state.activeModelId = firstGame.models[0]?.id || null;
        state.blindOrder = shuffleIds(firstGame.models);
      }
      renderAll();
    } catch (err) {
      const subtitle = qs("#arcade-subtitle");
      if (subtitle) subtitle.textContent = `Could not load arcade catalog: ${err.message}`;
    }
  }

  init();
})();
