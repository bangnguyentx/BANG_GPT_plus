/* ============================================================================
   API AI v6.4 ENGINE — AAA LIQUID GLASS & AUTONOMOUS INTELLIGENCE LAYER
   - Part 1.1: Multi-Model Selector Pill (Brand Icons, Search, 2-Model Parallel Compare)
   - Part 1.2: Glowing Plasma Energy Effort Slider (60fps High-DPI Canvas + 5 Tiers + Haptics)
   - Part 1.3: Boost Pill (» 1x / » 1.5x / » 2x Self-Verification Pass)
   - Part 2.1: Isolated Parallel Subagents (Browser / Research-Codebase / Image-Vision)
   - Part 2.2: /teamwork 4-Phase Autonomous Engine (Planner, File Boundary Lock,
               Staggered Parallel Execution, Cross-Critique, Unified Diff, .bak 1-Tap Undo)
   - Part 3:   Unified Google OAuth One-Time Code Exchange + Native APK Pull + Admin Diagnostics
   - Part 4:   Smart 4-Platform APK Download + Offline SVG QR Code + In-App Update Pulse Dot
   - Part 5:   Real Per-Model /context Window Caps, Direct Model Reading Helper,
               Upper-Half Antigravity Folder Browser + Zero-Copy Binary Slice Inspector,
               and Global Timer/Memory Lifecycle Cleanup
   ============================================================================ */
(function () {
  "use strict";
  if (window.__V64_LOADED__) return;
  window.__V64_LOADED__ = true;

  const isNativeApk = () => Boolean(window.Capacitor?.isNativePlatform?.());
  const natPlugin = () => window.Capacitor?.Plugins?.ApiAiBackground || null;
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isAndroidWeb = () => /Android/i.test(navigator.userAgent) && !isNativeApk();

  const V64 = (window.V64 = {
    effortVal: 0.58,
    effortDisplayVal: 0.58,
    effortLevelIdx: 2,
    effortDragging: false,
    effortRafId: null,
    effortPhase: 0,
    effortSparks: [],
    modelSearchQuery: "",
    modelSearchComposing: false,
    teamworkMode: false,
    latestApkInfo: null,
    hasApkUpdate: false,
    authCodeExchanging: false,
    teamworkRunStore: new Map()
  });

  function fmtBytes(bytes) {
    const b = Number(bytes || 0);
    if (b >= 1073741824) return (b / 1073741824).toFixed(2) + " GB";
    if (b >= 1048576) return (b / 1048576).toFixed(1) + " MB";
    if (b >= 1024) return Math.max(1, Math.round(b / 1024)) + " KB";
    return b + " B";
  }

  function getActiveChat() {
    return (S.chats || []).find(c => c.id === S.activeChatId) || null;
  }
  window.getActiveChat = getActiveChat;

  function ensureActiveChat(titleHint = "Đoạn chat mới") {
    let chat = getActiveChat();
    if (!chat) {
      chat = {
        id: "c-" + Date.now(),
        title: String(titleHint || "Đoạn chat mới").slice(0, 48),
        pinned: false,
        mode: S.cfg?.workMode || "chat",
        teamId: null,
        tutorId: null,
        contextId: S.activeContextId || null,
        nbId: S.activeNbId || null,
        workspaceFiles: [],
        pinnedProvider: null,
        pinnedKeyIndex: null,
        pinnedSlotLabel: "",
        updatedAt: Date.now(),
        messages: []
      };
      S.chats = S.chats || [];
      S.chats.unshift(chat);
      S.activeChatId = chat.id;
      if (typeof renderChatsList === "function") renderChatsList();
    }
    return chat;
  }

  /* =========================================================================
     PART 5 #9 & #10 HELPERS: DIRECT MODEL READING + REAL PER-MODEL CONTEXT CAP
     ========================================================================= */
  window.getEffectiveDigestModelId = function (mainModel) {
    if (S.cfg?.economyFileFilter) {
      return S.cfg.repoReaderModel || "gpt-6.2-sol";
    }
    const id = mainModel?.id || S.cfg?.selectedModel || "gpt-6.2-sol";
    if (id === "auto") return "gpt-6.2-sol";
    return id;
  };

  window.getModelContextWindowCap = function (modelId) {
    const id = String(modelId || S.cfg?.selectedModel || "gpt-6.2-sol").toLowerCase();
    const mObj = (S.models || []).find(m => m.id === id);
    if (mObj && Number(mObj.context_window) >= 32000) return Number(mObj.context_window);
    if (id.includes("gpt-6.2-sol")) return 500000;
    if (id.includes("gpt-6.2-astra") || id.includes("gpt-6-luna")) return 272000;
    if (/claude|sonnet|opus|haiku|fable/.test(id)) return 200000;
    if (id === "auto") return 272000;
    return 200000;
  };

  window.estimateChatContextBreakdown = function (chat) {
    const activeModelId = S.cfg?.selectedModel || "gpt-6.2-sol";
    const activeModel = (S.models || []).find(m => m.id === activeModelId);
    const windowCap = window.getModelContextWindowCap(activeModelId);
    if (!chat) {
      return { totalTok: 0, chatTok: 0, toolTok: 0, skillTok: 0, pct: 0, windowCap, modelTitle: activeModel?.short || activeModelId };
    }
    const startIdx = chat.compactedUpToIndex || 0;
    const msgs = (chat.messages || []).slice(startIdx);
    let chatChars = (chat.compactSummary || "").length;
    let imgTokens = 0;
    let toolChars = 0;
    msgs.forEach(m => {
      chatChars += (m.text || "").length;
      if (m.pipeline?.steps) m.pipeline.steps.forEach(st => { chatChars += (st.text || "").length; });
      if (m.compare) chatChars += (m.compare.a?.text || "").length + (m.compare.b?.text || "").length;
      (m.attachments || []).forEach(a => {
        if (a.dataUrl) imgTokens += 1100;
        if (a.text) toolChars += a.text.length;
      });
      (m.toolSteps || []).forEach(s => { toolChars += (s.raw || "").length; });
    });
    let skillsChars = (S.cfg.projectContextMd || "").length;
    const ctx = S.contexts.find(c => c.id === chat.contextId);
    if (ctx) skillsChars += (ctx.content || "").length;
    S.skills.filter(sk => sk.enabled).forEach(sk => { skillsChars += Math.min(5000, (sk.content || "").length); });
    S.memories.filter(m => m.enabled !== false).forEach(m => { skillsChars += (m.content || "").length; });
    const proj = window.v63GetActiveProject?.();
    if (proj?.instructions) skillsChars += proj.instructions.length;

    const chatTok = Math.round(chatChars / 3.5) + imgTokens;
    const toolTok = Math.round(toolChars / 3.5);
    const skillTok = Math.round(skillsChars / 3.5) + 450;
    const totalTok = chatTok + toolTok + skillTok;
    const pct = Math.min(100, Math.round((totalTok / windowCap) * 100));
    return {
      totalTok, chatTok, toolTok, skillTok, pct, windowCap,
      modelTitle: activeModel?.short || activeModel?.title || activeModelId
    };
  };

  window.openContextInspectorModal = function () {
    const chat = getActiveChat();
    const b = window.estimateChatContextBreakdown(chat);
    const capK = Math.round(b.windowCap / 1000);
    const cPct = Math.max(1, Math.round((b.chatTok / Math.max(1, b.totalTok)) * b.pct));
    const tPct = Math.round((b.toolTok / Math.max(1, b.totalTok)) * b.pct);
    const sPct = Math.max(1, b.pct - cPct - tPct);
    const freeTok = Math.max(0, b.windowCap - b.totalTok);
    openModal(`<h3 style="font-size:17px;font-weight:600;margin-bottom:4px;">Kiểm tra Ngữ cảnh (/context)</h3>
      <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">
        Model: <b>${esc(b.modelTitle)}</b> · Đã dùng <b class="num">${b.totalTok.toLocaleString("vi-VN")}</b> / <b class="num">${capK}K</b> token (<b class="num">${b.pct}%</b>)
      </p>
      <div class="ctx-meter-bar">
        <div class="ctx-seg-chat" style="width:${cPct}%;"></div>
        <div class="ctx-seg-tools" style="width:${tPct}%;"></div>
        <div class="ctx-seg-skills" style="width:${sPct}%;"></div>
      </div>
      <div class="ctx-legend">
        <div class="ctx-leg-item"><span class="ctx-swatch" style="background:var(--accent);"></span><div><div>Hội thoại &amp; Ảnh</div><b class="num">${b.chatTok.toLocaleString("vi-VN")}</b></div></div>
        <div class="ctx-leg-item"><span class="ctx-swatch" style="background:var(--ok);"></span><div><div>Tệp, Web &amp; Subagent</div><b class="num">${b.toolTok.toLocaleString("vi-VN")}</b></div></div>
        <div class="ctx-leg-item"><span class="ctx-swatch" style="background:var(--warn);"></span><div><div>Kỹ năng, Trí nhớ &amp; Project</div><b class="num">${b.skillTok.toLocaleString("vi-VN")}</b></div></div>
        <div class="ctx-leg-item"><span class="ctx-swatch" style="background:var(--surface-3);"></span><div><div>Trống còn lại</div><b class="num">${freeTok.toLocaleString("vi-VN")}</b></div></div>
      </div>
      <div style="margin-top:10px;padding:9px 11px;border-radius:12px;background:var(--surface-0);border:1px solid var(--rim);font-size:11.5px;color:var(--ink-2);line-height:1.5;">
        Chuẩn cửa sổ thật v6.4: <b>GPT 6.2 Sol = 500K</b> · <b>Astra &amp; Luna = 272K</b> · <b>Claude Sonnet/Opus = 200K</b>.
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap;">
        <button type="button" class="btn-s tap" onclick="closeModal();openProjectContextEditor()">Sửa boi-canh.md</button>
        <button type="button" class="btn-blue tap" onclick="closeModal();runLosslessCompactSession()">Nén giữ nguyên ý (/compact)</button>
        <button type="button" class="btn-p tap" onclick="closeModal()">Đóng</button>
      </div>`);
  };

  /* =========================================================================
     PART 1.1: MULTI-MODEL SELECTOR PILL (BRAND ICONS, SEARCH, 2-MODEL COMPARE)
     ========================================================================= */
  function getModelBrandKey(modelId) {
    const id = String(modelId || "").toLowerCase();
    if (id === "auto") return "auto";
    if (/claude|sonnet|opus|haiku|fable|anthropic/.test(id)) return "claude";
    if (/gpt|o1|o3|o4|openai|luna|sol|astra/.test(id)) return "gpt";
    return "other";
  }

  function getBrandIconSvg(brandKey) {
    if (brandKey === "claude") {
      // Anthropic Sparkburst monochrome icon
      return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2 13.7 9l6.1-3.3-3.5 5.9L22 14.4l-6.8.8 2 6.5-5.2-4.4-5.2 4.4 2-6.5L2 14.4l5.7-2.8-3.5-5.9L10.3 9 12 2.2Z"/></svg>`;
    }
    if (brandKey === "gpt") {
      // OpenAI Hexagonal Knot monochrome icon
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.1"/><path d="M12 3.2a4.4 4.4 0 0 1 4.1 2.8l2.5 1.4a4.4 4.4 0 0 1 1.6 6l-.4.7a4.4 4.4 0 0 1-5.6 5.6l-.7.4a4.4 4.4 0 0 1-6-1.6l-2.5-1.4a4.4 4.4 0 0 1-1.6-6l.4-.7a4.4 4.4 0 0 1 5.6-5.6L12 3.2Z"/></svg>`;
    }
    if (brandKey === "auto") {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8 12h8M12 8v8"/></svg>`;
  }

  window.v64GetBrandIconSvg = getBrandIconSvg;

  window.v64SyncModelPill = function () {
    const models = S.models || [];
    const primary = models.find(m => m.id === S.cfg.selectedModel) || models[0];
    let second = S.cfg.secondModel ? models.find(m => m.id === S.cfg.secondModel && m.allowed && m.id !== "auto" && m.id !== primary?.id) : null;
    if (S.cfg.secondModel && !second) {
      S.cfg.secondModel = "";
    }

    const trigger = document.getElementById("btn-model-trigger");
    const iconsWrap = document.getElementById("v64-model-icons");
    const txtEl = document.getElementById("top-model-text");
    const promptIn = document.getElementById("prompt-in");

    if (second && primary) {
      trigger?.classList.add("is-dual");
      if (iconsWrap) {
        iconsWrap.innerHTML = `<span class="v64-brand-ico">${getBrandIconSvg(getModelBrandKey(primary.id))}</span><span class="v64-brand-ico">${getBrandIconSvg(getModelBrandKey(second.id))}</span>`;
      }
      if (txtEl) txtEl.textContent = "2 models";
      if (promptIn && !V64.teamworkMode) promptIn.placeholder = "Hỏi 2 models...";
    } else {
      trigger?.classList.remove("is-dual");
      if (iconsWrap) {
        iconsWrap.innerHTML = `<span class="v64-brand-ico">${getBrandIconSvg(getModelBrandKey(primary?.id || "gpt-6.2-sol"))}</span>`;
      }
      if (txtEl) {
        const shortName = primary ? (primary.short || primary.title || primary.id) : "GPT 6.2 Sol";
        if (S.cfg.thinkingLevel === "max") {
          txtEl.innerHTML = `${esc(shortName)} <span class="v62-max-badge">MAX</span>`;
        } else {
          txtEl.textContent = shortName;
        }
      }
      if (promptIn && !V64.teamworkMode) {
        const chat = typeof getActiveChat === "function" ? getActiveChat() : null;
        if (!chat?.teamId) promptIn.placeholder = "Hỏi API AI bất cứ điều gì...";
      }
    }
  };

  window.v64ToggleSecondModel = function (modelId, ev) {
    if (ev) ev.stopPropagation();
    const target = (S.models || []).find(m => m.id === modelId);
    if (!target || !target.allowed || target.id === "auto") {
      showToast("Model này cần nâng cấp gói để chọn so sánh song song.", "warn");
      return;
    }
    if (S.cfg.selectedModel === "auto") {
      // Promote first allowed non-auto model as primary so 2-model comparison uses 2 real models
      const firstReal = (S.models || []).find(m => m.allowed && m.id !== "auto" && m.id !== modelId);
      if (firstReal) S.cfg.selectedModel = firstReal.id;
    }
    if (S.cfg.selectedModel === modelId) {
      showToast("Đây đang là Model chính. Bấm + ở model khác để so sánh 2 models.", "warn");
      return;
    }
    if (S.cfg.secondModel === modelId) {
      S.cfg.secondModel = "";
      haptic("tap");
      showToast("Đã tắt chế độ 2 models song song");
    } else {
      S.cfg.secondModel = modelId;
      haptic("switch");
      const m1 = (S.models || []).find(m => m.id === S.cfg.selectedModel);
      showToast(`Đã chọn 2 models: ${m1?.short || S.cfg.selectedModel} + ${target.short || target.title}`, "ok");
    }
    dbPut("kv", S.cfg).catch(() => {});
    window.renderModelDropdown();
  };

  window.v64ClearSecondModel = function (ev) {
    if (ev) ev.stopPropagation();
    S.cfg.secondModel = "";
    dbPut("kv", S.cfg).catch(() => {});
    haptic("tap");
    window.renderModelDropdown();
  };

  window.v64OnModelSearchInput = function (el) {
    if (V64.modelSearchComposing) return;
    V64.modelSearchQuery = el.value || "";
    renderModelDropdownListOnly();
  };

  function renderModelDropdownListOnly() {
    const listWrap = document.getElementById("v64-ms-list");
    if (!listWrap) return;
    const q = (V64.modelSearchQuery || "").trim().toLowerCase();
    const models = (S.models || []).filter(m => {
      if (!q) return true;
      const hay = `${m.title || ""} ${m.short || ""} ${m.sub || ""} ${m.id || ""} ${m.badge || ""}`.toLowerCase();
      return hay.includes(q);
    });

    const groups = [
      { key: "auto", label: "Tự động thông minh", items: [] },
      { key: "claude", label: "Claude · Anthropic", items: [] },
      { key: "gpt", label: "ChatGPT · OpenAI", items: [] },
      { key: "other", label: "Mô hình khác", items: [] }
    ];
    models.forEach(m => {
      const bk = getModelBrandKey(m.id);
      const grp = groups.find(g => g.key === bk) || groups[3];
      grp.items.push(m);
    });

    const renderRow = m => {
      const sel = m.id === S.cfg.selectedModel;
      const isSecond = Boolean(S.cfg.secondModel && S.cfg.secondModel === m.id);
      const locked = !m.allowed;
      const bk = getModelBrandKey(m.id);
      const capK = Math.round(window.getModelContextWindowCap(m.id) / 1000);
      const canAddSecond = !locked && m.id !== "auto" && !sel;
      return `<div class="v64-ms-row">
        <button type="button" class="drop-opt ${sel ? "selected" : ""} ${locked ? "locked" : ""}" onclick="pickModel('${esc(m.id)}')">
          <span class="v64-brand-ico">${getBrandIconSvg(bk)}</span>
          <div class="opt-main">
            <div class="opt-title">
              <span>${esc(m.title)}</span>
              ${m.cost_label ? `<span class="tag-quiet num">${esc(m.cost_label)}</span>` : ""}
              ${m.id !== "auto" ? `<span class="tag-quiet num">${capK}K</span>` : ""}
            </div>
            <div class="opt-sub">${locked ? `Yêu cầu hạng ${esc(m.min_tier_label || "cao hơn")}` : esc(m.sub || "")}</div>
          </div>
          <span class="opt-check">${sel ? `<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>` : (locked ? `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>` : "")}</span>
        </button>
        ${canAddSecond
          ? `<button type="button" class="v64-ms-add ${isSecond ? "is-on" : ""}" title="${isSecond ? "Bỏ model thứ 2" : "Thêm so sánh song song 2 models"}" aria-label="${isSecond ? "Bỏ model so sánh" : "Thêm model so sánh"}" onclick="v64ToggleSecondModel('${esc(m.id)}', event)">${isSecond ? "✓" : "+"}</button>`
          : ""}
      </div>`;
    };

    const html = groups.filter(g => g.items.length > 0).map(g => `
      <div class="v64-ms-group">
        <span class="v64-brand-ico" style="width:15px;height:15px;">${getBrandIconSvg(g.key)}</span>
        <span>${esc(g.label)}</span>
      </div>
      ${g.items.map(renderRow).join("")}
    `).join("");

    listWrap.innerHTML = html || `<div style="padding:14px;text-align:center;font-size:12.5px;color:var(--ink-3);">Không tìm thấy model phù hợp</div>`;
  }

  window.renderModelDropdown = function () {
    const modelBox = document.getElementById("model-opts");
    const thinkBox = document.getElementById("thinking-opts");
    if (!modelBox) return;

    const m1 = (S.models || []).find(m => m.id === S.cfg.selectedModel);
    const m2 = S.cfg.secondModel ? (S.models || []).find(m => m.id === S.cfg.secondModel && m.allowed) : null;

    modelBox.innerHTML = `
      <div class="v64-ms-search-wrap">
        <input id="v64-ms-search" type="search" class="v64-ms-search" placeholder="Tìm nhanh model (Claude, GPT, Sol, Opus...)"
          value="${esc(V64.modelSearchQuery)}"
          oncompositionstart="window.V64.modelSearchComposing=true"
          oncompositionend="window.V64.modelSearchComposing=false;v64OnModelSearchInput(this)"
          oninput="v64OnModelSearchInput(this)" />
      </div>
      ${m2 && m1 ? `<div class="v64-dual-banner">
        <span><b>2 models song song:</b> ${esc(m1.short || m1.title)} + ${esc(m2.short || m2.title)}</span>
        <button type="button" class="btn-s tap" style="height:24px;padding:0 9px;font-size:11px;" onclick="v64ClearSecondModel(event)">Tắt</button>
      </div>` : ""}
      <div id="v64-ms-list"></div>`;

    renderModelDropdownListOnly();

    if (thinkBox) {
      const levels = [
        { id: "low", label: "Lite" },
        { id: "medium", label: "Balanced" },
        { id: "high", label: "High" },
        { id: "xhigh", label: "xHigh" },
        { id: "max", label: "Mega" }
      ];
      const curLv = S.cfg.thinkingLevel || "high";
      thinkBox.innerHTML = `<div class="v62-think-pills">
        ${levels.map(l => `<button type="button" class="v62-think-btn ${l.id === "max" ? "is-max" : ""} ${curLv === l.id ? "active" : ""}" onclick="v64PickThinkFromDropdown('${l.id}')">${l.label}</button>`).join("")}
      </div>`;
    }

    window.v64SyncModelPill();
    window.v64SyncEffortFromThinking();
    if (typeof window.v60SyncSheetLabels === "function") window.v60SyncSheetLabels();
  };

  window.v64PickThinkFromDropdown = function (lv) {
    if (typeof window.pickThink === "function") window.pickThink(lv);
    window.v64SyncEffortFromThinking();
    window.v64SyncModelPill();
  };

  const _origPickModelV64 = window.pickModel;
  window.pickModel = function (id) {
    if (S.cfg.secondModel === id) S.cfg.secondModel = "";
    if (typeof _origPickModelV64 === "function") _origPickModelV64(id);
    window.v64SyncModelPill();
    window.v64SyncEffortFromThinking();
  };

  /* =========================================================================
     PART 1.2: GLOWING PLASMA ENERGY EFFORT SLIDER (HIGH-DPI 60FPS CANVAS)
     ========================================================================= */
  const EFFORT_LEVELS = [
    { id: "low", label: "Lite", min: 0.00, max: 0.20, center: 0.10 },
    { id: "medium", label: "Balanced", min: 0.21, max: 0.45, center: 0.33 },
    { id: "high", label: "High", min: 0.46, max: 0.70, center: 0.58 },
    { id: "xhigh", label: "xHigh", min: 0.71, max: 0.88, center: 0.80 },
    { id: "max", label: "Mega", min: 0.89, max: 1.00, center: 0.95 }
  ];

  function effortValToIdx(v) {
    const val = Math.max(0, Math.min(1, Number(v) || 0));
    if (val <= 0.20) return 0;
    if (val <= 0.45) return 1;
    if (val <= 0.70) return 2;
    if (val <= 0.88) return 3;
    return 4;
  }

  function thinkingToEffortIdx(lv) {
    const idx = EFFORT_LEVELS.findIndex(x => x.id === lv);
    return idx >= 0 ? idx : 2;
  }

  function updateEffortLabelUI(idx, animate = true) {
    const meta = EFFORT_LEVELS[idx] || EFFORT_LEVELS[2];
    const lbl = document.getElementById("v64-effort-level");
    const track = document.getElementById("v64-effort-track");
    const staticFill = document.getElementById("v64-effort-static-fill");
    if (track) {
      track.setAttribute("aria-valuenow", String(Math.round(V64.effortVal * 100)));
      track.setAttribute("aria-valuetext", meta.label);
    }
    if (staticFill) {
      staticFill.style.width = `${Math.max(12, Math.round(V64.effortVal * 100))}%`;
    }
    if (lbl && lbl.textContent !== meta.label) {
      if (animate) {
        lbl.classList.add("is-swap");
        setTimeout(() => {
          lbl.textContent = meta.label;
          lbl.classList.remove("is-swap");
        }, 75);
      } else {
        lbl.textContent = meta.label;
      }
    }
  }

  window.v64SyncEffortFromThinking = function () {
    const idx = thinkingToEffortIdx(S.cfg?.thinkingLevel || "high");
    V64.effortLevelIdx = idx;
    if (!V64.effortDragging) {
      V64.effortVal = EFFORT_LEVELS[idx].center;
    }
    updateEffortLabelUI(idx, false);
  };

  function commitEffortLevel(idx, silent = false) {
    const meta = EFFORT_LEVELS[idx] || EFFORT_LEVELS[2];
    if (S.cfg.thinkingLevel !== meta.id) {
      S.cfg.thinkingLevel = meta.id;
      S.cfg.modelThinkingMap = S.cfg.modelThinkingMap || {};
      if (S.cfg.selectedModel) S.cfg.modelThinkingMap[S.cfg.selectedModel] = meta.id;
      dbPut("kv", S.cfg).catch(() => {});
      if (!silent) haptic("tick");
      window.v64SyncModelPill();
      if (typeof window.v60SyncSheetLabels === "function") window.v60SyncSheetLabels();
    }
    updateEffortLabelUI(idx, !silent);
  }

  function initEffortSparks() {
    V64.effortSparks = [];
    for (let i = 0; i < 16; i++) {
      V64.effortSparks.push({
        t: Math.random(),
        yOff: (Math.random() - 0.5) * 16,
        vx: 0.004 + Math.random() * 0.008,
        size: 0.8 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function renderEffortCanvasFrame(forceStatic = false) {
    const canvas = document.getElementById("v64-effort-canvas");
    const track = document.getElementById("v64-effort-track");
    if (!canvas || !track) return;

    const rect = track.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Smooth interpolation of displayed value
    V64.effortDisplayVal += (V64.effortVal - V64.effortDisplayVal) * (forceStatic ? 1 : 0.24);
    const val = Math.max(0.02, Math.min(1, V64.effortDisplayVal));
    const isLight = document.body.dataset.surface === "light";

    // Track horizontal geometry: orb moves from left margin to right margin
    const padL = Math.min(96, w * 0.34);
    const padR = 16;
    const minOrbX = Math.max(24, Math.min(padL, w * 0.28));
    const orbX = minOrbX + (w - padR - minOrbX) * val;
    const cy = h * 0.5;

    // 1. Draw 8 subtle fading tick dots across the track
    const tickCount = 8;
    for (let i = 0; i < tickCount; i++) {
      const tx = minOrbX + ((w - padR - minOrbX) * i) / (tickCount - 1);
      const distPast = tx - orbX;
      if (distPast < -4) continue;
      const alpha = Math.max(0.10, Math.min(0.42, 0.16 + (distPast / Math.max(1, w)) * 0.32));
      ctx.fillStyle = isLight ? `rgba(15, 23, 42, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(tx, cy, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Volumetric Ambient Plasma Fill (clipped inside active progress region)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(1, 1, Math.max(18, orbX + 12), h - 2, h / 2) : ctx.rect(0, 0, orbX + 12, h);
    ctx.clip();

    const auraGrad = ctx.createLinearGradient(0, 0, orbX + 14, 0);
    if (val <= 0.22) {
      auraGrad.addColorStop(0, isLight ? "rgba(255, 122, 102, 0.10)" : "rgba(255, 122, 102, 0.14)");
      auraGrad.addColorStop(1, isLight ? "rgba(255, 158, 125, 0.34)" : "rgba(255, 158, 125, 0.42)");
    } else if (val <= 0.72) {
      auraGrad.addColorStop(0, "rgba(255, 122, 102, 0.08)");
      auraGrad.addColorStop(0.55, "rgba(255, 138, 91, 0.24)");
      auraGrad.addColorStop(1, "rgba(255, 195, 113, 0.52)");
    } else {
      auraGrad.addColorStop(0, "rgba(255, 122, 102, 0.12)");
      auraGrad.addColorStop(0.45, "rgba(255, 158, 100, 0.34)");
      auraGrad.addColorStop(0.82, "rgba(255, 212, 135, 0.58)");
      auraGrad.addColorStop(1, "rgba(255, 244, 217, 0.74)");
    }
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, orbX + 14, h);

    // 3. Multi-Tier Optical Plasma Waves
    const phaseStep = val <= 0.20 ? 0.025 : (val <= 0.45 ? 0.04 : (val <= 0.70 ? 0.058 : (val <= 0.88 ? 0.074 : 0.095)));
    if (!forceStatic) V64.effortPhase += phaseStep;

    const strandCount = val <= 0.20 ? 1 : (val <= 0.45 ? 2 : (val <= 0.70 ? 3 : (val <= 0.88 ? 4 : 6)));
    const isMega = val >= 0.88;
    const startX = 6;
    const spanX = Math.max(16, orbX - startX);

    for (let s = 0; s < strandCount; s++) {
      const ratio = strandCount === 1 ? 0.5 : s / (strandCount - 1);
      const ampBase = (2.4 + val * 6.8) * (0.55 + 0.45 * Math.sin(ratio * Math.PI + 0.4));
      const freq = (0.028 + s * 0.009) * (0.85 + val * 0.55);
      const phase = V64.effortPhase * (1 + s * 0.22) + s * 1.35;

      const traceWave = () => {
        ctx.beginPath();
        const stepPx = 3;
        for (let x = startX; x <= orbX; x += stepPx) {
          const u = (x - startX) / spanX; // 0..1 envelope
          // Envelope tapers smoothly at left & focuses tightly into the glowing orb
          const env = Math.sin(Math.pow(u, 0.75) * Math.PI);
          const harmonic = isMega ? Math.sin(x * freq * 1.9 - phase * 1.4) * 2.2 : 0;
          const y = cy + (Math.sin(x * freq + phase) * ampBase + harmonic) * (0.35 + 0.65 * env);
          if (x === startX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(orbX, cy);
      };

      // Pass 1: Volumetric Additive Bloom Glow
      ctx.save();
      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";
      const waveGrad = ctx.createLinearGradient(startX, 0, orbX, 0);
      if (isMega) {
        waveGrad.addColorStop(0, "rgba(255, 122, 102, 0.15)");
        waveGrad.addColorStop(0.5, "rgba(255, 178, 92, 0.72)");
        waveGrad.addColorStop(0.88, "rgba(255, 244, 217, 0.96)");
        waveGrad.addColorStop(1, "#FFF8F0");
      } else if (val > 0.45) {
        waveGrad.addColorStop(0, "rgba(255, 122, 102, 0.10)");
        waveGrad.addColorStop(0.6, "rgba(255, 138, 91, 0.62)");
        waveGrad.addColorStop(1, "rgba(255, 195, 113, 0.92)");
      } else {
        waveGrad.addColorStop(0, "rgba(255, 122, 102, 0.08)");
        waveGrad.addColorStop(1, "rgba(255, 158, 125, 0.78)");
      }
      ctx.strokeStyle = waveGrad;
      ctx.lineWidth = isMega ? 3.2 : (1.9 + val * 1.2);
      ctx.shadowColor = isMega ? "#FFC371" : "#FF8A5B";
      ctx.shadowBlur = isMega ? 18 : Math.round(6 + val * 10);
      traceWave();
      ctx.stroke();
      ctx.restore();

      // Pass 2: Crisp 1.2px Hot White Optical Core (High -> Mega)
      if (val >= 0.46) {
        ctx.save();
        ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";
        ctx.strokeStyle = isMega ? "rgba(255, 252, 242, 0.92)" : "rgba(255, 244, 217, 0.45)";
        ctx.lineWidth = isMega ? 1.2 : 0.85;
        ctx.shadowBlur = 0;
        traceWave();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Drifting Hot Micro-Sparks on xHigh / Mega
    if (val >= 0.71) {
      const sparkAlphaScale = isMega ? 1 : 0.45;
      ctx.save();
      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";
      for (const sp of V64.effortSparks) {
        if (!forceStatic) {
          sp.t += sp.vx * (isMega ? 1.45 : 0.85);
          if (sp.t > 1) {
            sp.t = 0.05 + Math.random() * 0.25;
            sp.yOff = (Math.random() - 0.5) * (h * 0.55);
          }
        }
        const sx = startX + sp.t * spanX;
        const sy = cy + sp.yOff * Math.sin(sp.t * Math.PI) + Math.sin(V64.effortPhase * 2 + sp.phase) * 2;
        const sa = Math.sin(sp.t * Math.PI) * 0.9 * sparkAlphaScale;
        ctx.fillStyle = `rgba(255, 248, 240, ${sa.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // 5. Glowing Orb Thumb (#FFF8F0 core + dynamic bloom)
    ctx.save();
    const orbR = V64.effortDragging ? 7.2 : 6.0;
    const haloGrad = ctx.createRadialGradient(orbX, cy, 1, orbX, cy, orbR * 2.5);
    haloGrad.addColorStop(0, "rgba(255, 248, 240, 0.95)");
    haloGrad.addColorStop(0.45, val >= 0.88 ? "rgba(255, 224, 150, 0.72)" : "rgba(255, 158, 125, 0.55)");
    haloGrad.addColorStop(1, "rgba(255, 138, 91, 0)");
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(orbX, cy, orbR * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = val >= 0.88 ? "#FFF4D9" : "#FF8A5B";
    ctx.shadowBlur = Math.round(8 + val * 14);
    ctx.fillStyle = "#FFF8F0";
    ctx.beginPath();
    ctx.arc(orbX, cy, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function startEffortLoop() {
    if (V64.effortRafId) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      renderEffortCanvasFrame(true);
      return;
    }
    const tick = () => {
      if (document.hidden || document.body.dataset.view !== "chat") {
        V64.effortRafId = null;
        return;
      }
      renderEffortCanvasFrame(false);
      V64.effortRafId = requestAnimationFrame(tick);
    };
    V64.effortRafId = requestAnimationFrame(tick);
  }

  function stopEffortLoop() {
    if (V64.effortRafId) {
      cancelAnimationFrame(V64.effortRafId);
      V64.effortRafId = null;
    }
  }

  function initEffortSliderEvents() {
    const track = document.getElementById("v64-effort-track");
    if (!track || track.dataset.v64Bound) return;
    track.dataset.v64Bound = "1";
    initEffortSparks();

    const setFromClientX = (clientX, isClick = false) => {
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      const minX = Math.max(24, Math.min(96, rect.width * 0.28));
      const maxX = rect.width - 16;
      const rel = Math.max(0, Math.min(1, (clientX - rect.left - minX) / Math.max(10, maxX - minX)));
      V64.effortVal = rel;
      const nextIdx = effortValToIdx(rel);
      if (nextIdx !== V64.effortLevelIdx || isClick) {
        V64.effortLevelIdx = nextIdx;
        commitEffortLevel(nextIdx, false);
      } else {
        updateEffortLabelUI(nextIdx, false);
      }
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
        renderEffortCanvasFrame(true);
      }
    };

    track.addEventListener("pointerdown", e => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      V64.effortDragging = true;
      track.classList.add("is-dragging");
      try { track.setPointerCapture(e.pointerId); } catch {}
      setFromClientX(e.clientX, true);
      startEffortLoop();
    });

    track.addEventListener("pointermove", e => {
      if (!V64.effortDragging) return;
      setFromClientX(e.clientX, false);
    });

    const endDrag = e => {
      if (!V64.effortDragging) return;
      V64.effortDragging = false;
      track.classList.remove("is-dragging");
      try { if (e.pointerId !== undefined) track.releasePointerCapture(e.pointerId); } catch {}
    };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);

    track.addEventListener("keydown", e => {
      let next = V64.effortLevelIdx;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(4, next + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(0, next - 1);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 4;
      else return;
      e.preventDefault();
      V64.effortLevelIdx = next;
      V64.effortVal = EFFORT_LEVELS[next].center;
      commitEffortLevel(next, false);
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) renderEffortCanvasFrame(true);
    });

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => renderEffortCanvasFrame(true));
      ro.observe(track);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopEffortLoop();
      else startEffortLoop();
    });

    window.v64SyncEffortFromThinking();
    startEffortLoop();
  }

  /* =========================================================================
     PART 1.3: BOOST PILL (» 1x / » 1.5x / » 2x)
     ========================================================================= */
  const BOOST_OPTIONS = [
    { id: "1x", badge: "» 1x", title: "Tiêu chuẩn (1x)", sub: "Dùng đúng mức Effort bạn đang kéo trên thanh trượt." },
    { id: "1.5x", badge: "» 1.5x", title: "Tăng tốc thông minh (1.5x)", sub: "Tự động nâng mức suy luận +1 nấc khi gửi (VD: High → xHigh)." },
    { id: "2x", badge: "» 2x", title: "Tối đa + Tự kiểm định 2 lượt (2x)", sub: "Ép mức Mega (max) và chạy thêm lượt tự rà lỗi trước khi chốt · Tiêu thụ token cao hơn." }
  ];

  window.v64SyncBoostUi = function () {
    const mode = ["1x", "1.5x", "2x"].includes(S.cfg?.boostMode) ? S.cfg.boostMode : "1x";
    const btn = document.getElementById("btn-boost-trigger");
    const lbl = document.getElementById("v64-boost-lbl");
    if (lbl) lbl.textContent = `» ${mode}`;
    if (btn) btn.classList.toggle("is-boosted", mode !== "1x");
  };

  window.v64ToggleBoostPopover = function (ev) {
    if (ev) ev.stopPropagation();
    const pop = document.getElementById("boost-popover");
    const optsBox = document.getElementById("boost-opts");
    if (!pop || !optsBox) return;
    const isOpen = pop.classList.contains("open");
    if (typeof closePopovers === "function") closePopovers();
    if (isOpen) return;

    const cur = S.cfg?.boostMode || "1x";
    optsBox.innerHTML = BOOST_OPTIONS.map(o => `
      <button type="button" class="v64-boost-opt ${cur === o.id ? "sel" : ""}" onclick="v64PickBoostMode('${o.id}')">
        <div>
          <div class="v64-boost-opt-title"><span class="num">${o.badge}</span><span>${esc(o.title)}</span></div>
          <div class="v64-boost-opt-sub">${esc(o.sub)}</div>
        </div>
        <span class="opt-check">${cur === o.id ? "✓" : ""}</span>
      </button>`).join("");
    pop.classList.add("open");
    haptic("tap");
  };

  window.v64PickBoostMode = function (mode) {
    S.cfg.boostMode = ["1x", "1.5x", "2x"].includes(mode) ? mode : "1x";
    dbPut("kv", S.cfg).catch(() => {});
    document.getElementById("boost-popover")?.classList.remove("open");
    window.v64SyncBoostUi();
    haptic("switch");
    if (S.cfg.boostMode === "2x") {
      showToast("Boost 2x bật: Tự động Mega + Tự kiểm định 2 lượt (tốn token hơn)", "warn");
    } else if (S.cfg.boostMode === "1.5x") {
      showToast("Boost 1.5x bật: Tự nâng Effort +1 nấc khi gửi", "ok");
    } else {
      showToast("Đã chuyển về Boost 1x tiêu chuẩn");
    }
  };

  window.v64GetEffectiveThinkingLevel = function (baseLevel) {
    const order = ["low", "medium", "high", "xhigh", "max"];
    const baseIdx = Math.max(0, order.indexOf(baseLevel || S.cfg?.thinkingLevel || "high"));
    const boost = S.cfg?.boostMode || "1x";
    if (boost === "2x") return "max";
    if (boost === "1.5x") return order[Math.min(order.length - 1, baseIdx + 1)];
    return order[baseIdx];
  };

  /* =========================================================================
     PART 2.1: ISOLATED PARALLEL SUBAGENTS (BROWSER / CODEBASE / VISION)
     ========================================================================= */
  window.v64RenderSubagentCard = function (m) {
    if (!m || !Array.isArray(m.subagentRuns) || !m.subagentRuns.length) return "";
    const total = m.subagentRuns.length;
    const doneCnt = m.subagentRuns.filter(r => r.status === "done").length;
    const running = m.subagentRuns.some(r => r.status === "running");
    const expanded = Boolean(m.subagentsExpanded);
    return `<div class="v64-subagent-card" data-sa-msg="${esc(m.id)}">
      <button type="button" class="v64-sa-head tap-soft" onclick="v64ToggleSubagentExpand('${esc(m.id)}')">
        <span class="v64-sa-head-l">
          <span class="v64-sa-status-ico ${running ? "running" : "done"}">${running ? `<span class="v64-sa-spin"></span>` : "✓"}</span>
          <span>Subagents song song (${doneCnt}/${total})${running ? " · Đang chạy cô lập..." : " · Đã tổng hợp sạch"}</span>
        </span>
        <span style="font-size:11.5px;color:var(--ink-3);">${expanded ? "Thu gọn ▲" : "Chi tiết ▼"}</span>
      </button>
      <div class="v64-sa-list">
        ${m.subagentRuns.map(r => `
          <div class="v64-sa-row">
            <div class="v64-sa-row-top">
              <span class="v64-sa-role">
                <span class="v64-sa-status-ico ${r.status}">${r.status === "running" ? `<span class="v64-sa-spin"></span>` : (r.status === "done" ? "✓" : "!")}</span>
                <span>${esc(r.title)}</span>
              </span>
              <span class="num" style="font-size:11px;color:var(--ink-3);">${r.status === "running" ? "Đang xử lý..." : `${Math.max(0.1, (r.elapsedMs || 0) / 1000).toFixed(1)}s`}</span>
            </div>
            ${expanded && r.summary ? `<div class="v64-sa-summary">${esc(r.summary)}</div>` : ""}
          </div>`).join("")}
      </div>
    </div>`;
  };

  window.v64ToggleSubagentExpand = function (msgId) {
    const chat = getActiveChat();
    const m = chat?.messages?.find(x => x.id === msgId);
    if (!m) return;
    m.subagentsExpanded = !m.subagentsExpanded;
    renderMessages();
  };

  window.v64RunIsolatedSubagents = async function (userText, aiMsg, activeProj, opts = {}) {
    const txt = String(userText || "").trim();
    if (!txt || txt.length < 6) return { contextPacket: "", count: 0 };

    const urls = [...new Set((txt.match(/https?:\/\/[^\s)>"']+/gi) || []).slice(0, 2))];
    const needWeb = urls.length > 0
      || S.activeTool === "web_search"
      || S.activeTool === "deep_research"
      || /\b(mới nhất|hôm nay|tin tức|giá hiện tại|tìm kiếm web|tra cứu web|thời tiết|cập nhật 202[567])\b/i.test(txt);

    const needCodebase = Boolean(activeProj && (activeProj.files || []).length > 0)
      && /\b(code|tệp|file|hàm|function|class|lỗi|bug|kiến trúc|quét|tìm|grep|refactor|import|route|api|repo|dự án|sửa|phân tích)\b/i.test(txt);

    const imgs = Array.isArray(opts.images) ? opts.images : [];
    const needVision = imgs.length > 0 && /\b(phân tích|ocr|đọc chữ|trích xuất|so sánh|chi tiết|kiểm tra|layout|ui|ảnh)\b/i.test(txt);

    const jobs = [];
    if (needWeb) jobs.push({ id: "sa-browser", role: "browser", title: "Browser Subagent · Tra cứu & Đọc Web" });
    if (needCodebase) jobs.push({ id: "sa-research", role: "research", title: `Codebase Subagent · Quét ${activeProj.name}` });
    if (needVision) jobs.push({ id: "sa-vision", role: "vision", title: `Vision Subagent · Trích xuất ${imgs.length} ảnh` });

    // Only spawn subagents when at least 1 specialized task is warranted (max 3 parallel)
    const selected = jobs.slice(0, 3);
    if (!selected.length) return { contextPacket: "", count: 0 };

    aiMsg.subagentRuns = selected.map(j => ({ ...j, status: "running", elapsedMs: 0, summary: "" }));
    renderMessages();

    const results = await Promise.allSettled(selected.map(async (job, idx) => {
      const t0 = Date.now();
      const rec = aiMsg.subagentRuns[idx];
      try {
        let out = "";
        if (job.role === "browser") {
          const snippets = [];
          for (const u of urls) {
            const r = await apiFetch("/ai/fetch-url", { method: "POST", body: { url: u } });
            if (r.ok) {
              const d = await r.json();
              snippets.push(`[URL: ${d.title || u}]\n${String(d.content || "").slice(0, 2600)}`);
            }
          }
          if (!urls.length || S.activeTool === "web_search" || S.activeTool === "deep_research") {
            const sr = await apiFetch("/ai/web-search", { method: "POST", body: { query: txt.slice(0, 200) } });
            if (sr.ok) {
              const sd = await sr.json();
              const list = (sd.results || []).slice(0, 5);
              if (list.length) {
                snippets.push(list.map((x, i) => `${i + 1}. ${x.title} (${x.url})\n   ${x.snippet}`).join("\n"));
              }
            }
          }
          out = snippets.join("\n\n") || "Không tìm thấy nguồn web bổ sung.";
        } else if (job.role === "research") {
          const keywords = (txt.match(/[a-zA-Z_][a-zA-Z0-9_.-]{2,}/g) || [])
            .filter(w => !/^(the|and|for|with|this|that|from|have|what|code|file)$/i.test(w))
            .slice(0, 3);
          const hits = [];
          const nat = natPlugin();
          if (activeProj.sourceType === "native_dir" && nat && typeof nat.grepDirectory === "function" && keywords[0]) {
            try {
              const gr = await nat.grepDirectory({ rootPath: activeProj.localPath, query: keywords[0], maxMatches: 18 });
              (gr.matches || []).forEach(hm => hits.push(`${hm.relPath || hm.path}:${hm.line} | ${hm.snippet || hm.text}`));
            } catch {}
          }
          if (!hits.length) {
            const matchedFiles = (activeProj.files || [])
              .filter(f => !f.isDir && (keywords.some(k => (f.relPath || f.name || "").toLowerCase().includes(k.toLowerCase())) || /\.(js|ts|py|html|css|json|md|java|kt)$/i.test(f.name || "")))
              .slice(0, 5);
            for (const f of matchedFiles) {
              let preview = f.content || "";
              if (!preview && typeof window.v63ReadProjectFileText === "function") {
                try { preview = await window.v63ReadProjectFileText(activeProj, f.relPath || f.name); } catch {}
              }
              if (preview) hits.push(`[FILE ${f.relPath || f.name}]\n${String(preview).slice(0, 1400)}`);
            }
          }
          out = hits.length ? hits.join("\n\n").slice(0, 4800) : `Dự án "${activeProj.name}" có ${(activeProj.files || []).length} tệp sẵn sàng.`;
        } else if (job.role === "vision") {
          const readerId = window.getEffectiveDigestModelId((S.models || []).find(m => m.id === S.cfg.selectedModel));
          const vr = await apiFetch("/ai/digest", {
            method: "POST",
            body: {
              readerModelId: readerId,
              digestMode: "vision_style",
              instruction: "Trích xuất đầy đủ văn bản OCR, cấu trúc UI, số liệu và chi tiết quan trọng trong ảnh (ngắn gọn, chính xác 100%).",
              content: txt.slice(0, 400),
              imageDataUrl: imgs[0].dataUrl
            }
          });
          if (vr.ok) {
            const vd = await vr.json();
            out = vd.digest || "Đã phân tích ảnh đính kèm.";
          } else {
            out = "Ảnh gốc đã được chuyển thẳng cho Model chính đọc trực tiếp.";
          }
        }
        rec.status = "done";
        rec.elapsedMs = Date.now() - t0;
        rec.summary = out.slice(0, 900);
        renderMessages();
        return { role: job.title, content: out };
      } catch (err) {
        rec.status = "err";
        rec.elapsedMs = Date.now() - t0;
        rec.summary = err?.message || "Tác tử gặp lỗi tạm thời";
        renderMessages();
        return null;
      }
    }));

    const valid = results
      .filter(r => r.status === "fulfilled" && r.value && r.value.content)
      .map(r => `### [${r.value.role}]\n${r.value.content}`);
    const contextPacket = valid.length
      ? `[BÁO CÁO TỔNG HỢP TỪ CÁC SUBAGENT CÔ LẬP]\n${valid.join("\n\n")}\n[HẾT BÁO CÁO SUBAGENT — HÃY TỔNG HỢP VÀ TRẢ LỜI CHÍNH XÁC CHO NGƯỜI DÙNG]`
      : "";
    return { contextPacket, count: valid.length };
  };

  /* =========================================================================
     PART 2.2: /teamwork 4-PHASE AUTONOMOUS ENGINE (STRICT FILE LOCK + .BAK UNDO)
     ========================================================================= */
  window.v64ToggleTeamworkMode = function (forceState) {
    V64.teamworkMode = typeof forceState === "boolean" ? forceState : !V64.teamworkMode;
    const pill = document.getElementById("btn-teamwork-pill");
    const sub = document.getElementById("v64-sheet-tw-sub");
    const promptIn = document.getElementById("prompt-in");
    if (pill) pill.classList.toggle("on", V64.teamworkMode);
    if (sub) sub.textContent = V64.teamworkMode ? "ĐANG BẬT · Gửi yêu cầu để chia việc song song" : "Chia tệp song song · Khóa ranh giới · Tự kiểm chéo";
    if (promptIn) {
      if (V64.teamworkMode) promptIn.placeholder = "Nhập yêu cầu /teamwork (AI sẽ tự chia gói tệp, khóa ranh giới & kiểm chéo)...";
      else window.v64SyncModelPill();
    }
    haptic("switch");
    showToast(V64.teamworkMode ? "Đã bật chế độ /teamwork (4 pha · Khóa tệp · Hoàn tác 1 chạm)" : "Đã tắt chế độ /teamwork", V64.teamworkMode ? "ok" : "");
  };

  function normalizeRelPath(p) {
    return String(p || "").trim().replace(/^\/+/, "").replace(/\\/g, "/").replace(/\.\.+/g, "");
  }

  // Phase 2: Strict File Boundary Lock (Map<relPath, workerId>) + Automatic Overlap Merge!
  function buildFileBoundaryLocks(rawWorkers) {
    const fileLocks = new Map(); // relPath -> workerId
    const workersById = new Map();
    const mergeLog = [];

    for (let i = 0; i < rawWorkers.length; i++) {
      const w = rawWorkers[i];
      const files = [...new Set((w.files || []).map(normalizeRelPath).filter(Boolean))];
      let targetOwner = null;
      for (const f of files) {
        if (fileLocks.has(f)) {
          targetOwner = fileLocks.get(f);
          break;
        }
      }
      if (targetOwner && workersById.has(targetOwner)) {
        const owner = workersById.get(targetOwner);
        mergeLog.push(`Tự gộp "${w.role || w.id}" vào "${owner.role}" vì trùng phạm vi tệp (${files.join(", ")})`);
        owner.goal = `${owner.goal}\n+ ${w.goal || ""}`.trim();
        for (const f of files) {
          if (!owner.files.includes(f)) owner.files.push(f);
          fileLocks.set(f, owner.id);
        }
      } else {
        const cleanId = w.id || `worker-${workersById.size + 1}`;
        const entry = {
          id: cleanId,
          role: w.role || `Worker ${workersById.size + 1}`,
          goal: w.goal || "Triển khai phần việc được giao",
          files: files.length ? files : [`module_${workersById.size + 1}.js`],
          status: "pending",
          summary: "",
          rejectedWrites: []
        };
        entry.files.forEach(f => fileLocks.set(f, entry.id));
        workersById.set(entry.id, entry);
      }
    }
    return { workers: [...workersById.values()], fileLocks, mergeLog };
  }

  function extractFilePatchesFromText(text) {
    const patches = [];
    const re = /<<<FILE_PATCH\s+path=["']([^"']+)["']>>>([\s\S]*?)<<<END_FILE_PATCH>>>/g;
    let m;
    while ((m = re.exec(text || "")) !== null) {
      patches.push({ path: normalizeRelPath(m[1]), content: m[2].replace(/^\n/, "") });
    }
    return patches;
  }

  function buildUnifiedDiffPreview(oldText, newText) {
    const oLines = String(oldText || "").split("\n");
    const nLines = String(newText || "").split("\n");
    const out = [];
    const maxCheck = Math.min(Math.max(oLines.length, nLines.length), 60);
    let adds = 0, dels = 0;
    for (let i = 0; i < maxCheck; i++) {
      const a = oLines[i], b = nLines[i];
      if (a === b) {
        if (out.length < 18 && a !== undefined) out.push(`  ${a}`);
      } else {
        if (a !== undefined) { dels++; if (out.length < 30) out.push(`- ${a}`); }
        if (b !== undefined) { adds++; if (out.length < 30) out.push(`+ ${b}`); }
      }
    }
    if (nLines.length > oLines.length && nLines.length > maxCheck) adds += (nLines.length - maxCheck);
    if (oLines.length > nLines.length && oLines.length > maxCheck) dels += (oLines.length - maxCheck);
    return { preview: out.join("\n") || "+ (Tệp mới)", adds, dels };
  }

  async function readProjectFileSafe(proj, relPath) {
    if (!proj) return "";
    if (typeof window.v63ReadProjectFileText === "function") {
      try {
        const t = await window.v63ReadProjectFileText(proj, relPath);
        if (typeof t === "string") return t;
      } catch {}
    }
    const f = (proj.files || []).find(x => normalizeRelPath(x.relPath || x.name) === normalizeRelPath(relPath));
    return f?.content || "";
  }

  async function writeProjectFileSafe(proj, relPath, content) {
    const cleanRel = normalizeRelPath(relPath);
    if (!proj) return { mode: "memory" };
    const nat = natPlugin();
    if (proj.sourceType === "native_dir" && isNativeApk() && nat && typeof nat.writeProjectFile === "function") {
      await nat.writeProjectFile({ rootPath: proj.localPath, relPath: cleanRel, content: String(content ?? "") });
      return { mode: "native_disk" };
    }
    const handle = window.V63?.webDirHandles?.get(proj.id);
    if (proj.sourceType === "web_fs_handle" && handle) {
      const parts = cleanRel.split("/").filter(Boolean);
      let dir = handle;
      for (let i = 0; i < parts.length - 1; i++) {
        dir = await dir.getDirectoryHandle(parts[i], { create: true });
      }
      const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
      const wr = await fh.createWritable();
      await wr.write(String(content ?? ""));
      await wr.close();
      return { mode: "web_fs_handle" };
    }
    // In-app project storage fallback (IDB)
    proj.files = proj.files || [];
    const hit = proj.files.find(x => normalizeRelPath(x.relPath || x.name) === cleanRel);
    if (hit) {
      hit.content = String(content ?? "");
      hit.size = hit.content.length;
    } else {
      proj.files.push({
        id: "twf-" + Math.random().toString(36).slice(2, 8),
        name: cleanRel, relPath: cleanRel, isDir: false,
        ext: (cleanRel.includes(".") ? cleanRel.split(".").pop() : "TXT").toUpperCase().slice(0, 6),
        size: String(content ?? "").length, content: String(content ?? "")
      });
    }
    proj.updatedAt = Date.now();
    await dbPut("projects", proj).catch(() => {});
    return { mode: "project_idb" };
  }

  window.v64RunTeamworkPipeline = async function (rawRequest) {
    const reqText = String(rawRequest || "").trim();
    if (!reqText) {
      showToast("Nhập yêu cầu sau lệnh /teamwork (VD: /teamwork Tái cấu trúc auth & UI)", "warn");
      return;
    }
    const chat = ensureActiveChat("Teamwork: " + reqText);

    const activeProj = window.v63GetActiveProject?.();
    const modelObj = (S.models || []).find(m => m.id === S.cfg.selectedModel && m.allowed && m.id !== "auto")
      || (S.models || []).find(m => m.allowed && m.id !== "auto")
      || { id: "gpt-6.2-sol", title: "GPT 6.2 Sol" };

    const userMsg = { id: "u-" + Date.now(), role: "user", text: `/teamwork ${reqText}`, ts: Date.now() };
    const aiMsg = {
      id: "a-" + (Date.now() + 1),
      role: "assistant",
      modelLabel: `${modelObj.title} · Teamwork`,
      text: "",
      ts: Date.now(),
      teamwork: {
        request: reqText,
        projectId: activeProj?.id || "",
        projectName: activeProj?.name || "Workspace ảo",
        phase: 1, // 1=Planner, 2=FileLock, 3=Parallel, 4=CrossCritique, 5=Done
        mergeLog: [],
        workers: [],
        critiqueNote: "",
        autoFixRan: false,
        patches: [], // { path, workerRole, oldContent, newContent, adds, dels, diffPreview, applied }
        backups: [], // { path, bakPath, oldContent }
        applied: false,
        undone: false
      }
    };
    chat.messages.push(userMsg, aiMsg);
    if (chat.title === "Đoạn chat mới") chat.title = ("Teamwork: " + reqText).slice(0, 42);
    chat.updatedAt = Date.now();
    renderMessages();
    scrollToBottom(true);

    const ctrl = new AbortController();
    if (typeof window.setChatRun === "function") {
      window.setChatRun(chat.id, { abort: ctrl, label: "Teamwork", type: "teamwork", startedAt: Date.now() });
    }

    const tw = aiMsg.teamwork;
    const fileInventory = (activeProj?.files || []).filter(f => !f.isDir).slice(0, 50).map(f => f.relPath || f.name);
    const extractText = r => (typeof r === "string" ? r : (r?.text || ""));

    try {
      // ===== PHASE 1: PLANNER =====
      const planPrompt = `Bạn là Kiến trúc sư Điều phối (Planner) trong chế độ /teamwork.
Hãy phân rã yêu cầu thành 2 đến 3 gói công việc độc lập (KHÔNG trùng tệp giữa các worker).
${fileInventory.length ? `Danh sách tệp hiện có trong dự án "${activeProj.name}":\n${fileInventory.join("\n")}` : "Chưa gắn thư mục máy; hãy đặt tên tệp logic rõ ràng."}
Yêu cầu người dùng: ${reqText}

TRẢ VỀ ĐÚNG ĐỊNH DẠNG JSON TRONG THẺ SAU (không thêm chữ ngoài thẻ):
<<<PLAN_JSON>>>
{"workers":[{"id":"w1","role":"Backend / Logic","goal":"...","files":["file1.js"]},{"id":"w2","role":"UI / Styles","goal":"...","files":["file2.css"]}]}
<<<END_PLAN>>>`;

      const planRes = await callStatelessAgent(chat, modelObj.id, "teamwork_planner", "Bạn là Planner kỹ thuật chính xác tuyệt đối.", planPrompt, () => {}, [], ctrl.signal);
      const planRaw = extractText(planRes);
      let parsedWorkers = [];
      const pm = planRaw.match(/<<<PLAN_JSON>>>([\s\S]*?)<<<END_PLAN>>>/);
      if (pm) {
        try {
          const obj = JSON.parse(pm[1].trim());
          if (Array.isArray(obj.workers)) parsedWorkers = obj.workers;
        } catch {}
      }
      if (!parsedWorkers.length) {
        parsedWorkers = [
          { id: "w1", role: "Core Logic Worker", goal: `Xử lý logic chính cho: ${reqText}`, files: [fileInventory[0] || "src/core.js"] },
          { id: "w2", role: "UI & Integration Worker", goal: `Xử lý giao diện & tích hợp cho: ${reqText}`, files: [fileInventory[1] || "src/ui.js"] }
        ];
      }

      // ===== PHASE 2: STRICT FILE BOUNDARY LOCK =====
      tw.phase = 2;
      const locked = buildFileBoundaryLocks(parsedWorkers.slice(0, 4));
      tw.workers = locked.workers;
      tw.mergeLog = locked.mergeLog;
      renderMessages();

      // ===== PHASE 3: STAGGERED PARALLEL EXECUTION WITH BOUNDARY WRITE GUARD =====
      tw.phase = 3;
      renderMessages();
      const workerOutputs = new Map();

      await Promise.all(tw.workers.map(async (w, idx) => {
        // Rate-limit-safe 350ms stagger per worker
        if (idx > 0) await new Promise(r => setTimeout(r, idx * 350));
        if (ctrl.signal.aborted) return;
        w.status = "running";
        renderMessages();

        const fileCtxParts = [];
        for (const fp of w.files) {
          const cur = await readProjectFileSafe(activeProj, fp);
          fileCtxParts.push(`--- FILE HIỆN TẠI: ${fp} ---\n${cur ? cur.slice(0, 8000) : "(Tệp mới chưa tồn tại)"}`);
        }

        const wPrompt = `Bạn là Worker "${w.role}" trong chế độ /teamwork.
RANH GIỚI TỆP ĐỘC QUYỀN CỦA BẠN (CẤM SỬA TỆP NGOÀI DANH SÁCH NÀY): ${w.files.join(", ")}
Nhiệm vụ của bạn: ${w.goal}
Yêu cầu gốc: ${reqText}

${fileCtxParts.join("\n\n")}

Hãy xuất:
1) Bản tóm tắt ngắn các hàm/interface bạn export (tối đa 5 dòng).
2) Mỗi tệp thay đổi đặt trong thẻ:
<<<FILE_PATCH path="ten-tep-trong-danh-sach">>>
...toàn bộ nội dung tệp mới...
<<<END_FILE_PATCH>>>`;

        const outRes = await callStatelessAgent(chat, modelObj.id, "teamwork_worker", `Bạn là ${w.role}. Tuân thủ tuyệt đối ranh giới tệp được khóa.`, wPrompt, () => {}, [], ctrl.signal);
        const out = extractText(outRes);
        const patches = extractFilePatchesFromText(out);
        const accepted = [];
        for (const p of patches) {
          const owner = locked.fileLocks.get(p.path);
          if (owner !== w.id) {
            w.rejectedWrites.push(p.path);
            continue;
          }
          accepted.push(p);
        }
        w.status = "done";
        w.summary = out.replace(/<<<FILE_PATCH[\s\S]*?<<<END_FILE_PATCH>>>/g, "").trim().slice(0, 380) || `Hoàn tất ${accepted.length} tệp`;
        workerOutputs.set(w.id, { worker: w, patches: accepted });
        renderMessages();
      }));

      // ===== PHASE 4: CROSS-CRITIQUE LOOP (MAX 1 AUTO-FIX ROUND) =====
      tw.phase = 4;
      renderMessages();

      const summaryBoard = [...workerOutputs.values()].map(x =>
        `Worker [${x.worker.id} · ${x.worker.role}] (Files: ${x.worker.files.join(", ")}):\n${x.worker.summary}\nPatches: ${x.patches.map(p => p.path).join(", ") || "(không có)"}`
      ).join("\n\n");

      const critiquePrompt = `Bạn là Kỹ sư Kiểm định Chéo (Cross-Critique) cho /teamwork.
Kiểm tra xung đột import/export, tên hàm, cú pháp giữa các Worker sau:
${summaryBoard}

Nếu mọi thứ khớp và không có xung đột, bắt đầu bằng "STATUS: PASS" và tóm tắt ngắn.
Nếu phát hiện xung đột cần sửa 1 vòng, bắt đầu bằng "STATUS: FIX_NEEDED", dòng 2 ghi "TARGET: <worker_id>", dòng 3 mô tả lỗi cụ thể.`;

      const critiqueRes = await callStatelessAgent(chat, modelObj.id, "teamwork_critique", "Kiểm định chéo chặt chẽ, súc tích.", critiquePrompt, () => {}, [], ctrl.signal);
      const critiqueRaw = extractText(critiqueRes);
      tw.critiqueNote = (critiqueRaw || "STATUS: PASS").trim().slice(0, 460);

      if (/STATUS:\s*FIX_NEEDED/i.test(critiqueRaw) && !ctrl.signal.aborted) {
        const tgtMatch = critiqueRaw.match(/TARGET:\s*([a-zA-Z0-9_-]+)/i);
        const tgtWorker = tw.workers.find(w => w.id === (tgtMatch?.[1] || "")) || tw.workers[0];
        if (tgtWorker) {
          tw.autoFixRan = true;
          tgtWorker.status = "running";
          renderMessages();
          const fixPrompt = `Vòng tự sửa duy nhất (Cross-Critique Auto-Fix) cho Worker "${tgtWorker.role}".
Phản hồi kiểm định chéo:\n${critiqueRaw}\n
Ranh giới tệp độc quyền của bạn: ${tgtWorker.files.join(", ")}.
Xuất lại <<<FILE_PATCH path="...">>>...<<<END_FILE_PATCH>>> đã khắc phục triệt để xung đột.`;
          const fixRes = await callStatelessAgent(chat, modelObj.id, "teamwork_autofix", `Tự sửa xung đột trong phạm vi tệp độc quyền của ${tgtWorker.role}.`, fixPrompt, () => {}, [], ctrl.signal);
          const fixOut = extractText(fixRes);
          const fixedPatches = extractFilePatchesFromText(fixOut).filter(p => locked.fileLocks.get(p.path) === tgtWorker.id);
          if (fixedPatches.length) {
            const curRec = workerOutputs.get(tgtWorker.id) || { worker: tgtWorker, patches: [] };
            fixedPatches.forEach(fp => {
              const i = curRec.patches.findIndex(x => x.path === fp.path);
              if (i >= 0) curRec.patches[i] = fp;
              else curRec.patches.push(fp);
            });
            workerOutputs.set(tgtWorker.id, curRec);
          }
          tgtWorker.status = "done";
        }
      }

      // Build unified diff table
      const unifiedPatches = [];
      for (const rec of workerOutputs.values()) {
        for (const p of rec.patches) {
          const oldContent = await readProjectFileSafe(activeProj, p.path);
          const diff = buildUnifiedDiffPreview(oldContent, p.content);
          unifiedPatches.push({
            path: p.path,
            workerRole: rec.worker.role,
            oldContent,
            newContent: p.content,
            adds: diff.adds,
            dels: diff.dels,
            diffPreview: diff.preview,
            applied: false
          });
        }
      }
      tw.patches = unifiedPatches;
      tw.phase = 5;
      aiMsg.text = `Đã hoàn tất **/teamwork** qua 4 pha (${tw.workers.length} worker khóa ranh giới độc quyền${tw.autoFixRan ? ", đã tự sửa 1 vòng kiểm chéo" : ", kiểm chéo PASS"}). Tổng cộng **${unifiedPatches.length} tệp** sẵn sàng trong bảng Unified Diff bên trên.`;

      V64.teamworkMode = false;
      document.getElementById("btn-teamwork-pill")?.classList.remove("on");
      window.v64SyncModelPill();
      await dbPut("chats", chat).catch(() => {});
      apiFetch("/sync/chats", { method: "POST", body: chat }).catch(() => {});
      haptic("ok");
      renderMessages();
      scrollToBottom(false);
    } catch (e) {
      if (e?.name === "AbortError") {
        aiMsg.text = "*(Đã dừng tiến trình /teamwork)*";
      } else {
        aiMsg.text = `Lỗi /teamwork: ${e?.message || "Không xác định"}`;
      }
      renderMessages();
    } finally {
      if (typeof window.clearChatRun === "function") window.clearChatRun(chat.id);
    }
  };

  window.v64ApplyAllTeamworkPatches = async function (msgId) {
    const chat = getActiveChat();
    const m = chat?.messages?.find(x => x.id === msgId);
    const tw = m?.teamwork;
    if (!tw || !tw.patches?.length) return showToast("Không có bản vá tệp để áp dụng", "warn");
    const proj = (window.V62?.projects || []).find(p => p.id === tw.projectId) || window.v63GetActiveProject?.();
    try {
      tw.backups = [];
      for (const p of tw.patches) {
        const bakPath = `${p.path}.bak`;
        const current = await readProjectFileSafe(proj, p.path);
        tw.backups.push({ path: p.path, bakPath, oldContent: current });
        // Write real .bak backup before overwriting!
        if (proj) await writeProjectFileSafe(proj, bakPath, current).catch(() => {});
        await writeProjectFileSafe(proj, p.path, p.newContent);
        p.applied = true;
      }
      tw.applied = true;
      tw.undone = false;
      await dbPut("chats", chat).catch(() => {});
      haptic("ok");
      showToast(`Đã tạo bản sao lưu .bak & áp dụng ${tw.patches.length} tệp thành công!`, "ok");
      renderMessages();
    } catch (e) {
      haptic("err");
      showToast("Lỗi khi ghi tệp: " + e.message, "err");
    }
  };

  window.v64UndoAllTeamworkPatches = async function (msgId) {
    const chat = getActiveChat();
    const m = chat?.messages?.find(x => x.id === msgId);
    const tw = m?.teamwork;
    if (!tw || !tw.backups?.length) return showToast("Chưa có bản sao lưu .bak để hoàn tác", "warn");
    const proj = (window.V62?.projects || []).find(p => p.id === tw.projectId) || window.v63GetActiveProject?.();
    try {
      for (const bk of tw.backups) {
        await writeProjectFileSafe(proj, bk.path, bk.oldContent);
      }
      tw.patches.forEach(p => { p.applied = false; });
      tw.applied = false;
      tw.undone = true;
      await dbPut("chats", chat).catch(() => {});
      haptic("ok");
      showToast(`Đã hoàn tác nguyên trạng ${tw.backups.length} tệp từ bản .bak!`, "ok");
      renderMessages();
    } catch (e) {
      haptic("err");
      showToast("Lỗi khi hoàn tác: " + e.message, "err");
    }
  };

  window.v64RenderTeamworkCard = function (m) {
    const tw = m?.teamwork;
    if (!tw) return "";
    const phases = [
      { n: 1, label: "1. Planner" },
      { n: 2, label: "2. Khóa tệp" },
      { n: 3, label: "3. Song song" },
      { n: 4, label: "4. Kiểm chéo" }
    ];
    return `<div class="v64-tw-card">
      <div class="v64-tw-head">
        <span class="v64-tw-title">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4.5 4.5 0 0 1 6 0"/></svg>
          <span>/teamwork · ${esc(tw.projectName)}</span>
        </span>
        <span class="tag-st ${tw.phase >= 5 ? "st-active" : "st-pending"}">${tw.phase >= 5 ? "Hoàn tất 4 pha" : `Pha ${tw.phase}/4`}</span>
      </div>
      <div class="v64-tw-phases">
        ${phases.map(ph => `<div class="v64-tw-phase ${tw.phase > ph.n ? "done" : (tw.phase === ph.n ? "active" : "")}">${tw.phase > ph.n ? "✓ " : ""}${ph.label}</div>`).join("")}
      </div>
      ${tw.mergeLog?.length ? `<div class="v64-tw-critique" style="color:var(--warn-ink);">🔒 Khóa ranh giới: ${esc(tw.mergeLog.join(" · "))}</div>` : ""}
      ${tw.workers?.length ? `<div class="v64-tw-workers">
        ${tw.workers.map(w => `
          <div class="v64-tw-worker">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:12.5px;">${esc(w.role)}</strong>
              <span class="tag-st ${w.status === "done" ? "st-active" : "st-pending"}">${w.status === "done" ? "Xong" : (w.status === "running" ? "Đang chạy" : "Chờ")}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">
              ${(w.files || []).map(f => `<span class="v64-tw-lock-pill" title="Khóa độc quyền bởi ${esc(w.role)}">🔒 ${esc(f)}</span>`).join("")}
            </div>
            ${w.rejectedWrites?.length ? `<div style="font-size:11px;color:var(--danger-ink);">Đã chặn ghi ngoài ranh giới: ${esc(w.rejectedWrites.join(", "))}</div>` : ""}
            ${w.summary ? `<div style="font-size:11.5px;color:var(--ink-2);line-height:1.4;">${esc(w.summary.slice(0, 180))}</div>` : ""}
          </div>`).join("")}
      </div>` : ""}
      ${tw.critiqueNote ? `<div class="v64-tw-critique"><b>Kiểm định chéo:</b> ${esc(tw.critiqueNote)}</div>` : ""}
      ${tw.patches?.length ? `
        <div style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
          ${tw.patches.map(p => `
            <div class="v63-patch-card">
              <div class="v63-patch-head">
                <span class="v63-patch-path">${esc(p.path)}</span>
                <span style="font-size:11px;font-family:var(--font-mono);color:var(--ink-2);">
                  <span style="color:var(--ok-ink);">+${p.adds}</span> / <span style="color:var(--danger-ink);">-${p.dels}</span> · ${esc(p.workerRole)}
                </span>
              </div>
              <pre class="v63-diff-pre">${esc(p.diffPreview)}</pre>
            </div>`).join("")}
        </div>
        <div class="v64-tw-diff-bar">
          <span style="font-size:12px;color:var(--ink-2);">${tw.applied ? "Đã áp dụng kèm sao lưu .bak" : (tw.undone ? "Đã hoàn tác nguyên trạng" : `${tw.patches.length} tệp sẵn sàng áp dụng`)}</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${tw.applied
              ? `<button type="button" class="btn-danger tap" onclick="v64UndoAllTeamworkPatches('${esc(m.id)}')">Hoàn tác 1 chạm (.bak)</button>`
              : `<button type="button" class="btn-blue tap" style="height:36px;" onclick="v64ApplyAllTeamworkPatches('${esc(m.id)}')">Áp dụng tất cả (Tự backup .bak)</button>`}
          </div>
        </div>` : ""}
    </div>`;
  };

  /* =========================================================================
     DUAL-MODEL PARALLEL DISPATCH RIGHT FROM MAIN COMPOSER (PART 1.1)
     ========================================================================= */
  window.v64SendDualModelPrompt = async function (rawText) {
    const m1 = (S.models || []).find(m => m.id === S.cfg.selectedModel && m.allowed && m.id !== "auto")
      || (S.models || []).find(m => m.allowed && m.id !== "auto");
    const m2 = (S.models || []).find(m => m.id === S.cfg.secondModel && m.allowed && m.id !== "auto" && m.id !== m1?.id);
    if (!m1 || !m2) return false;

    const chat = ensureActiveChat(rawText);
    const userMsg = { id: "u-" + Date.now(), role: "user", text: rawText, ts: Date.now() };
    const aiMsg = {
      id: "cmp-" + (Date.now() + 1),
      role: "assistant",
      modelLabel: `${m1.short || m1.title} vs ${m2.short || m2.title}`,
      text: "",
      ts: Date.now(),
      compare: {
        activeTab: "a",
        a: { modelId: m1.id, label: m1.short || m1.title, title: m1.short || m1.title, text: "", done: false, ms: 0 },
        b: { modelId: m2.id, label: m2.short || m2.title, title: m2.short || m2.title, text: "", done: false, ms: 0 }
      }
    };
    chat.messages.push(userMsg, aiMsg);
    if (chat.title === "Đoạn chat mới") chat.title = rawText.slice(0, 42);
    chat.updatedAt = Date.now();
    renderMessages();
    scrollToBottom(true);

    const ctrl = new AbortController();
    if (typeof window.setChatRun === "function") {
      window.setChatRun(chat.id, { abort: ctrl, label: "2 Models", type: "compare", startedAt: Date.now() });
    }

    const runSide = async (sideKey, mod) => {
      const t0 = Date.now();
      let lastPaint = 0;
      try {
        const sys = typeof buildSystemPrompt === "function" ? buildSystemPrompt(chat) : "Bạn là trợ lý AI chính xác.";
        const res = await callStatelessAgent(chat, mod.id, `compare_${sideKey}`, sys, rawText, chunk => {
          aiMsg.compare[sideKey].text = chunk;
          if (Date.now() - lastPaint > 110) { lastPaint = Date.now(); renderMessages(); }
        }, [], ctrl.signal);
        aiMsg.compare[sideKey].text = (typeof res === "string" ? res : res?.text) || aiMsg.compare[sideKey].text;
      } catch (e) {
        aiMsg.compare[sideKey].text = e?.name === "AbortError" ? "*(Đã dừng)*" : `Lỗi: ${e?.message || "Thất bại"}`;
      } finally {
        aiMsg.compare[sideKey].done = true;
        aiMsg.compare[sideKey].ms = Date.now() - t0;
        renderMessages();
      }
    };

    try {
      await Promise.all([runSide("a", m1), runSide("b", m2)]);
      aiMsg.text = aiMsg.compare.a.text || aiMsg.compare.b.text || "";
      await dbPut("chats", chat).catch(() => {});
      apiFetch("/sync/chats", { method: "POST", body: chat }).catch(() => {});
    } finally {
      if (typeof window.clearChatRun === "function") window.clearChatRun(chat.id);
    }
    return true;
  };

  /* =========================================================================
     PART 3: UNIFIED GOOGLE OAUTH ONE-TIME CODE EXCHANGE + NATIVE PULL + ADMIN DIAGNOSTICS
     ========================================================================= */
  const _v65ProcessedCodes = new Set();

  function v65ShowAuthBanner(kind, text) {
    if (typeof window.v65SetAuthStatus === "function") {
      window.v65SetAuthStatus(kind, text);
      return;
    }
    const el = document.getElementById("v65-auth-status");
    if (!el) return;
    if (!text || kind === "clear") {
      el.style.display = "none";
      el.textContent = "";
      el.className = "v65-auth-status";
      return;
    }
    el.style.display = "block";
    el.className = `v65-auth-status is-${kind}`;
    el.textContent = text;
  }

  async function exchangeOneTimeAuthCode(code, isNew = false) {
    const cleanCode = String(code || "").trim();
    if (!cleanCode) return false;
    if (_v65ProcessedCodes.has(cleanCode) || V64.authCodeExchanging) return false;
    V64.authCodeExchanging = true;
    window.__V65_OAUTH_HANDLING__ = true;
    _v65ProcessedCodes.add(cleanCode);
    try {
      // Wait for boot() to load S.cfg (serverUrl + persistent deviceId) before exchanging!
      await (window.__APIAI_BOOT_READY__ || Promise.resolve());
      v65ShowAuthBanner("loading", "Đang xác thực mã đăng nhập Google...");
      showToast("Đang xác thực đăng nhập Google...");

      const r = await apiFetch("/auth/google/exchange", {
        method: "POST",
        auth: false,
        body: {
          code: cleanCode,
          deviceId: S.cfg.deviceId || "dev-v65",
          deviceName: typeof window.getClientDeviceLabel === "function" ? window.getClientDeviceLabel() : undefined,
          platform: typeof window.getClientPlatform === "function" ? window.getClientPlatform() : (isNativeApk() ? "apk" : "web")
        }
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.token) {
        _v65ProcessedCodes.delete(cleanCode);
        throw new Error(d.error || `Mã đăng nhập Google không hợp lệ hoặc đã hết hạn (HTTP ${r.status}). Vui lòng thử lại.`);
      }

      S.cfg.token = d.token;
      await dbPut("kv", S.cfg).catch(() => {});
      document.getElementById("web-landing")?.classList.remove("open");

      // Ack native pending auth ONLY after token is secured locally
      const nat = natPlugin();
      if (isNativeApk() && nat && typeof nat.ackPendingAuth === "function") {
        nat.ackPendingAuth({ kind: "auth" }).catch(() => {});
      }

      // Use user/models/system directly from exchange payload (zero wasted roundtrip, zero fake toast!)
      if (d.user && typeof onSessionReady === "function") {
        if (d.github && window.V65) window.V65.githubStatus = d.github;
        if (d.sessionId && window.V65) window.V65.currentSessionId = d.sessionId;
        await onSessionReady(d.user, d.models, d.system);
      } else {
        const ok = await refreshSession();
        if (!ok || !S.user) {
          throw new Error("Đã đổi mã Google nhưng không tải được thông tin phiên. Vui lòng kiểm tra kết nối mạng và thử lại.");
        }
      }

      v65ShowAuthBanner("clear", "");
      const manBtn = document.getElementById("btn-google-manual-code");
      if (manBtn) manBtn.style.display = "none";
      haptic("ok");
      showToast(d.isNew || isNew ? "Chào mừng bạn! Đăng nhập Google thành công" : `Đã đăng nhập ${S.user?.email || "bằng Google"}`, "ok");
      return true;
    } catch (e) {
      haptic("err");
      const errMsg = e?.message || "Đăng nhập Google thất bại. Vui lòng thử lại.";
      v65ShowAuthBanner("error", errMsg);
      const manBtn = document.getElementById("btn-google-manual-code");
      if (manBtn) manBtn.style.display = "block";
      showToast(errMsg, "err");
      return false;
    } finally {
      V64.authCodeExchanging = false;
      window.__V65_OAUTH_HANDLING__ = false;
    }
  }
  window.v65ExchangeAuthCode = exchangeOneTimeAuthCode;

  window.__ON_NATIVE_GOOGLE_AUTH_CODE__ = function (code, isNew = false) {
    if (code) return exchangeOneTimeAuthCode(code, Boolean(isNew));
    return Promise.resolve(false);
  };

  window.__ON_NATIVE_GOOGLE_AUTH_ERROR__ = function (errText) {
    const msg = String(errText || "Đăng nhập Google không thành công. Vui lòng thử lại.").trim();
    v65ShowAuthBanner("error", msg);
    const manBtn = document.getElementById("btn-google-manual-code");
    if (manBtn) manBtn.style.display = "block";
    showToast(msg, "err");
    const nat = natPlugin();
    if (isNativeApk() && nat && typeof nat.ackPendingAuth === "function") {
      nat.ackPendingAuth({ kind: "auth" }).catch(() => {});
    }
  };

  window.__ON_NATIVE_GITHUB_CALLBACK__ = function (ok, login, error) {
    if (typeof window.v65HandleGithubCallback === "function") {
      window.v65HandleGithubCallback({ ok: Boolean(ok), login: String(login || ""), error: String(error || "") });
    }
    const nat = natPlugin();
    if (isNativeApk() && nat && typeof nat.ackPendingAuth === "function") {
      nat.ackPendingAuth({ kind: "github" }).catch(() => {});
    }
  };

  window.v64PullNativeAuthCode = async function () {
    await (window.__APIAI_BOOT_READY__ || Promise.resolve());

    // 1. Check URL ?auth_error= / ?auth_code= / ?auth_token= / ?github_linked= captured early in index.html
    if (window.__V65_PENDING_AUTH_ERROR__) {
      const err = window.__V65_PENDING_AUTH_ERROR__;
      window.__V65_PENDING_AUTH_ERROR__ = "";
      try { history.replaceState({}, document.title, window.location.pathname); } catch {}
      window.__ON_NATIVE_GOOGLE_AUTH_ERROR__(err);
      return;
    }
    if (window.__V64_PENDING_AUTH_CODE__) {
      const code = window.__V64_PENDING_AUTH_CODE__;
      const isNew = Boolean(window.__V64_PENDING_AUTH_NEW__);
      window.__V64_PENDING_AUTH_CODE__ = "";
      try { history.replaceState({}, document.title, window.location.pathname); } catch {}
      await exchangeOneTimeAuthCode(code, isNew);
      return;
    }
    if (window.__V65_PENDING_AUTH_TOKEN__ && typeof window.__ON_NATIVE_GOOGLE_AUTH__ === "function") {
      const tok = window.__V65_PENDING_AUTH_TOKEN__;
      const isNew = Boolean(window.__V65_EARLY_PARAMS__?.isNew);
      window.__V65_PENDING_AUTH_TOKEN__ = "";
      try { history.replaceState({}, document.title, window.location.pathname); } catch {}
      await window.__ON_NATIVE_GOOGLE_AUTH__(tok, isNew);
      return;
    }
    if (window.__V65_EARLY_PARAMS__ && (window.__V65_EARLY_PARAMS__.ghLinked || window.__V65_EARLY_PARAMS__.ghError)) {
      const gh = {
        ok: Boolean(window.__V65_EARLY_PARAMS__.ghLinked),
        login: window.__V65_EARLY_PARAMS__.ghLogin || "",
        error: window.__V65_EARLY_PARAMS__.ghError || ""
      };
      window.__V65_EARLY_PARAMS__.ghLinked = false;
      window.__V65_EARLY_PARAMS__.ghError = "";
      try { history.replaceState({}, document.title, window.location.pathname); } catch {}
      if (typeof window.v65HandleGithubCallback === "function") window.v65HandleGithubCallback(gh);
    }

    // 2. Non-destructive peek of Native Android MainActivity / SharedPreferences pending callbacks
    const nat = natPlugin();
    if (isNativeApk() && nat) {
      const peekFn = typeof nat.peekPendingAuth === "function" ? nat.peekPendingAuth.bind(nat)
        : (typeof nat.getPendingAuthCode === "function" ? nat.getPendingAuthCode.bind(nat) : null);
      if (peekFn) {
        try {
          const res = await peekFn({ peek: true });
          if (res?.code) {
            window.__V65_AWAITING_APK_OAUTH__ = false;
            await exchangeOneTimeAuthCode(res.code, Boolean(res.isNew));
          } else if (res?.token && typeof window.__ON_NATIVE_GOOGLE_AUTH__ === "function") {
            window.__V65_AWAITING_APK_OAUTH__ = false;
            const ok = await window.__ON_NATIVE_GOOGLE_AUTH__(res.token, Boolean(res.isNew));
            if (ok && typeof nat.ackPendingAuth === "function") nat.ackPendingAuth({ kind: "auth" }).catch(() => {});
          } else if (res?.error) {
            window.__V65_AWAITING_APK_OAUTH__ = false;
            window.__ON_NATIVE_GOOGLE_AUTH_ERROR__(res.error);
          } else if (!S.user && window.__V65_AWAITING_APK_OAUTH__ && (Date.now() - (window.__V65_APK_OAUTH_STARTED_AT__ || 0)) > 1500) {
            window.__V65_AWAITING_APK_OAUTH__ = false;
            v65ShowAuthBanner("error", "Chưa nhận được kết quả từ trình duyệt. Nếu trình duyệt chưa tự chuyển về app, hãy bấm 'Dán mã dự phòng' hoặc 'Thử đăng nhập lại'.");
          }
          if (res?.ghOk || res?.ghError) {
            window.__ON_NATIVE_GITHUB_CALLBACK__(Boolean(res.ghOk), res.ghLogin || "", res.ghError || "");
          }
        } catch (bridgeErr) {
          if (!S.user && window.__V65_AWAITING_APK_OAUTH__) {
            window.__V65_AWAITING_APK_OAUTH__ = false;
            v65ShowAuthBanner("error", "Không thể đọc kết quả từ trình duyệt. Hãy bấm 'Dán mã đăng nhập' bên dưới hoặc thử lại.");
          }
        }
      }
    }
  };

  // Unify triggerGoogleSignIn for BOTH Web and APK via /auth/google/start (Server Auth Code -> One-Time Code Exchange!)
  window.triggerGoogleSignIn = async function () {
    haptic("tap");
    await (window.__APIAI_BOOT_READY__ || Promise.resolve());
    v65ShowAuthBanner("loading", "Đang chuẩn bị kết nối Google...");
    let authCfg = window.V50?.publicAuthCfg || {};
    if (!authCfg.googleRedirectReady) {
      try {
        const r = await apiFetch("/public/auth-config", { auth: false });
        if (r.ok && window.V50) {
          window.V50.publicAuthCfg = await r.json();
          authCfg = window.V50.publicAuthCfg;
        }
      } catch (e) {
        v65ShowAuthBanner("error", "Không thể kết nối máy chủ xác thực. Vui lòng kiểm tra mạng và thử lại.");
        showToast("Lỗi kết nối máy chủ: " + (e?.message || ""), "err");
        return;
      }
    }
    const base = typeof getApiBase === "function" ? getApiBase() : "";
    if (!base || !authCfg.googleRedirectReady) {
      v65ShowAuthBanner("error", "Đăng nhập bằng Google hiện đang tạm bảo trì. Bạn vui lòng đăng nhập bằng Email và Mật khẩu.");
      showToast("Đăng nhập bằng Google hiện đang tạm bảo trì. Vui lòng đăng nhập bằng Email và Mật khẩu.", "warn");
      return;
    }
    const devId = encodeURIComponent(S.cfg.deviceId || "dev-v65");
    const devName = encodeURIComponent(typeof window.getClientDeviceLabel === "function" ? window.getClientDeviceLabel() : (isNativeApk() ? "Android APK" : "Web"));
    if (isNativeApk()) {
      window.__V65_AWAITING_APK_OAUTH__ = true;
      window.__V65_APK_OAUTH_STARTED_AT__ = Date.now();
      const manBtn = document.getElementById("btn-google-manual-code");
      if (manBtn) manBtn.style.display = "block";
      v65ShowAuthBanner("loading", "Đang mở trình duyệt chọn tài khoản Google... Sau khi xác nhận, ứng dụng sẽ tự đăng nhập.");
      const startUrl = `${base}/auth/google/start?platform=apk&deviceId=${devId}&deviceName=${devName}`;
      const nat = natPlugin();
      if (nat && typeof nat.openExternalAuth === "function") {
        nat.openExternalAuth({ url: startUrl }).catch(() => { window.open(startUrl, "_system"); });
      } else {
        window.open(startUrl, "_blank");
      }
      showToast("Đang mở trình duyệt chọn tài khoản Google...");
      return;
    }
    const origin = encodeURIComponent(window.location.origin);
    window.location.href = `${base}/auth/google/start?platform=web&deviceId=${devId}&deviceName=${devName}&origin=${origin}`;
  };

  // Admin 1-Tap Diagnostics Button in Billing Tab
  const _origRenderAdminBodyV64 = window.renderAdminBody;
  window.renderAdminBody = function () {
    if (typeof _origRenderAdminBodyV64 === "function") _origRenderAdminBodyV64();
    if (S.adminTab === "billing") {
      const box = document.getElementById("admin-body");
      if (!box || box.querySelector("#v64-diag-card-wrap")) return;
      const diagWrap = document.createElement("div");
      diagWrap.id = "v64-diag-card-wrap";
      diagWrap.className = "card-item";
      diagWrap.innerHTML = `
        <strong style="font-size:15px;display:block;margin-bottom:4px;">Chẩn đoán Google OAuth &amp; Email GAS (1 chạm)</strong>
        <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5;margin-bottom:10px;">
          Kiểm tra tự động định dạng Client ID, Client Secret, chuẩn hóa Redirect URI (không thừa dấu <code>/</code>) và gửi thử 1 Email thực tế về hộp thư Admin của bạn.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="btn-v64-diag" class="btn-blue tap" onclick="v64RunAuthEmailDiagnostics(true)">Chẩn đoán Google OAuth &amp; Email GAS</button>
          <button type="button" class="btn-s tap" onclick="v64RunAuthEmailDiagnostics(false)">Chỉ kiểm tra cấu hình (không gửi thư)</button>
        </div>
        <div id="v64-diag-result"></div>`;
      box.appendChild(diagWrap);
    }
  };

  window.v64RunAuthEmailDiagnostics = async function (sendTest = true) {
    const btn = document.getElementById("btn-v64-diag");
    const resBox = document.getElementById("v64-diag-result");
    if (btn) { btn.disabled = true; btn.textContent = "Đang chẩn đoán..."; }
    try {
      const payload = {
        sendTest,
        google_oauth: {
          client_id: (document.getElementById("ab-gid")?.value || document.getElementById("ad-g-cid")?.value || "").trim() || undefined,
          client_secret: (document.getElementById("ab-gsec")?.value || document.getElementById("ad-g-csec")?.value || "").trim() || undefined
        },
        email_config: {
          provider: document.getElementById("ae-prov")?.value || document.getElementById("ad-em-prov")?.value || undefined,
          api_key: (document.getElementById("ae-key")?.value || document.getElementById("ad-em-key")?.value || "").trim() || undefined,
          from_email: (document.getElementById("ae-from")?.value || document.getElementById("ad-em-from")?.value || "").trim() || undefined
        }
      };
      const r = await apiFetch("/admin/diagnostics/auth-email", { method: "POST", body: payload });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      const c = d.checks || {};
      const row = (label, item) => `<div class="v64-diag-row">
        <div><b>${esc(label)}</b><div style="font-size:11.5px;color:var(--ink-2);margin-top:2px;">${esc(item?.detail || "")}</div></div>
        <span class="${item?.ok ? "v64-diag-ok" : (item?.skipped ? "v64-diag-skip" : "v64-diag-err")}">${item?.ok ? "ĐẠT" : (item?.skipped ? "BỎ QUA" : "LỖI")}</span>
      </div>`;
      if (resBox) {
        resBox.innerHTML = `<div class="v64-diag-card">
          ${row("Google Client ID", c.googleClientId)}
          ${row("Google Client Secret", c.googleClientSecret)}
          <div class="v64-diag-row">
            <div style="min-width:0;flex:1;">
              <b>Redirect URI chuẩn (Google Cloud Console)</b>
              <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--accent-ink);word-break:break-all;margin-top:2px;">${esc(d.redirectUri || "")}</div>
            </div>
            <button type="button" class="btn-s tap" style="height:28px;padding:0 10px;font-size:11px;" onclick="copyText('${esc(d.redirectUri || "")}')">Sao chép</button>
          </div>
          ${row("Cấu hình Email / GAS", c.emailConfig)}
          ${row("Gửi thử Email thực tế", c.emailLiveTest)}
        </div>`;
      }
      haptic("ok");
      showToast("Đã hoàn tất chẩn đoán OAuth & Email!", "ok");
    } catch (e) {
      haptic("err");
      showToast("Lỗi chẩn đoán: " + e.message, "err");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Chẩn đoán Google OAuth & Email GAS"; }
    }
  };

  /* =========================================================================
     PART 4: SMART 4-PLATFORM APK DOWNLOADER + OFFLINE SVG QR + IN-APP UPDATER
     ========================================================================= */
  // Pure-JS ISO/IEC 18004 Byte-Mode QR Code Encoder (Zero CDN, 100% Offline, Versions 1-8 ECC Level L)
  const QRGen = (function () {
    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
    function rsPoly(deg) {
      let p = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(p.length + 1).fill(0);
        for (let j = 0; j < p.length; j++) { next[j] ^= p[j]; next[j + 1] ^= gfMul(p[j], EXP[i]); }
        p = next;
      }
      return p;
    }
    function rsEncode(data, ecLen) {
      const gen = rsPoly(ecLen);
      const res = new Uint8Array(data.length + ecLen);
      res.set(data);
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
        }
      }
      return res.slice(data.length);
    }
    // Version specs (ECC Level L): [version, dataCodewords, ecPerBlock, numBlocks, alignCoords]
    const SPECS = [
      [1, 19, 7, 1, []],
      [2, 34, 10, 1, [6, 18]],
      [3, 55, 15, 1, [6, 22]],
      [4, 80, 20, 1, [6, 26]],
      [5, 108, 26, 1, [6, 30]],
      [6, 136, 18, 2, [6, 34]],
      [7, 156, 20, 2, [6, 22, 38]],
      [8, 194, 24, 2, [6, 24, 42]],
      [9, 232, 30, 2, [6, 26, 46]],
      [10, 274, 18, 4, [6, 28, 50]]
    ];
    function encodeToSvg(text) {
      const bytes = new TextEncoder().encode(String(text || ""));
      const spec = SPECS.find(s => bytes.length + 3 <= s[1]) || SPECS[SPECS.length - 1];
      const [ver, dataCap, ecLen, blocks, align] = spec;
      const size = 17 + ver * 4;
      const bits = [];
      const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
      pushBits(4, 4); // Byte mode
      pushBits(Math.min(bytes.length, dataCap - 3), ver < 10 ? 8 : 16);
      for (let i = 0; i < Math.min(bytes.length, dataCap - 3); i++) pushBits(bytes[i], 8);
      for (let i = 0; i < 4 && bits.length < dataCap * 8; i++) bits.push(0);
      while (bits.length % 8) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b);
      }
      const pad = [0xec, 0x11]; let pi = 0;
      while (cw.length < dataCap) { cw.push(pad[pi++ % 2]); }

      // Split into blocks & interleave
      const baseLen = Math.floor(dataCap / blocks);
      const longCnt = dataCap % blocks;
      const dBlocks = [], eBlocks = [];
      let off = 0;
      for (let b = 0; b < blocks; b++) {
        const len = baseLen + (b >= blocks - longCnt ? 1 : 0);
        const slice = cw.slice(off, off + len);
        off += len;
        dBlocks.push(slice);
        eBlocks.push([...rsEncode(slice, ecLen)]);
      }
      const stream = [];
      const maxD = baseLen + (longCnt ? 1 : 0);
      for (let i = 0; i < maxD; i++) for (let b = 0; b < blocks; b++) if (i < dBlocks[b].length) stream.push(dBlocks[b][i]);
      for (let i = 0; i < ecLen; i++) for (let b = 0; b < blocks; b++) stream.push(eBlocks[b][i]);

      const mat = Array.from({ length: size }, () => new Int8Array(size));
      const res = Array.from({ length: size }, () => new Uint8Array(size));
      const setMod = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v ? 1 : 0; res[r][c] = 1; } };

      // Finder patterns + separators
      [[0, 0], [0, size - 7], [size - 7, 0]].forEach(([r0, c0]) => {
        for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r, c, dark);
        }
      });
      // Alignment patterns
      for (const r of align) for (const c of align) {
        if (res[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
          setMod(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
      // Timing patterns & dark module
      for (let i = 8; i < size - 8; i++) {
        if (!res[6][i]) setMod(6, i, i % 2 === 0);
        if (!res[i][6]) setMod(i, 6, i % 2 === 0);
      }
      setMod(size - 8, 8, 1);

      // Reserve format info + version info (>=7)
      for (let i = 0; i < 9; i++) { if (!res[8][i]) res[8][i] = 1; if (!res[i][8]) res[i][8] = 1; }
      for (let i = 0; i < 8; i++) { res[8][size - 1 - i] = 1; res[size - 1 - i][8] = 1; }
      if (ver >= 7) {
        let vInfo = ver << 12;
        for (let i = 5; i >= 0; i--) if ((vInfo >> (i + 12)) & 1) vInfo ^= (0x1f25 << i);
        vInfo = (ver << 12) | vInfo;
        for (let i = 0; i < 18; i++) {
          const bit = (vInfo >> i) & 1;
          setMod(Math.floor(i / 3), size - 11 + (i % 3), bit);
          setMod(size - 11 + (i % 3), Math.floor(i / 3), bit);
        }
      }

      // Place data bits (Mask 0: (r + c) % 2 === 0)
      let bitIdx = 0, up = true;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let i = 0; i < size; i++) {
          const r = up ? (size - 1 - i) : i;
          for (let dc = 0; dc < 2; dc++) {
            const c = col - dc;
            if (res[r][c]) continue;
            const byteIdx = bitIdx >> 3;
            const bit = byteIdx < stream.length ? ((stream[byteIdx] >> (7 - (bitIdx & 7))) & 1) : 0;
            bitIdx++;
            mat[r][c] = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
          }
        }
        up = !up;
      }

      // Format info: ECC Level L (01) + Mask 0 (000) -> 01000 -> BCH 15-bit = 0x77c4
      const fmt = 0x77c4;
      const fCoords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
      const fCoords2 = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
      for (let i = 0; i < 15; i++) {
        const b = (fmt >> (14 - i)) & 1;
        mat[fCoords1[i][0]][fCoords1[i][1]] = b;
        mat[fCoords2[i][0]][fCoords2[i][1]] = b;
      }

      const quiet = 3, full = size + quiet * 2;
      let path = "";
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (mat[r][c]) path += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" role="img" aria-label="Mã QR tải ứng dụng"><rect width="${full}" height="${full}" fill="#ffffff"/><path d="${path}" fill="#09090b"/></svg>`;
    }
    return { encodeToSvg };
  })();

  window.v64RenderQrSvg = QRGen.encodeToSvg;

  window.v64FetchLatestApkInfo = async function (force = false) {
    if (V64.latestApkInfo && !force) return V64.latestApkInfo;
    const dlCfg = window.V50?.publicAuthCfg?.appDownload || {};
    const repo = (dlCfg.github_repo || META.repo || "bangnguyentx/BANG_GPT_plus").trim();
    try {
      const r = await apiFetch(`/public/latest-apk?repo=${encodeURIComponent(repo)}`, { auth: false });
      if (r.ok) {
        const info = await r.json();
        V64.latestApkInfo = info;
        V64.hasApkUpdate = Boolean(isNativeApk() && info.versionCode && info.versionCode > Number(META.verCode || 0));
        return info;
      }
    } catch {}
    // Graceful direct GitHub fallback if Worker URL is unset
    const fallback = {
      version: "", versionCode: 0, apkUrl: dlCfg.apk_url || `https://github.com/${repo}/releases/latest`,
      sizeBytes: 0, notes: dlCfg.version_note || "", repo
    };
    try {
      const gr = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=5`);
      if (gr.ok) {
        const rels = await gr.json();
        for (const rel of (rels || [])) {
          if (rel.draft) continue;
          const a = (rel.assets || []).find(x => /\.apk$/i.test(x.name || ""));
          if (a) {
            const ver = String(rel.tag_name || "").replace(/^v/i, "");
            const runM = ver.match(/(\d+)$/);
            fallback.version = ver;
            fallback.versionCode = runM ? (10 + parseInt(runM[1], 10)) : 0;
            fallback.apkUrl = dlCfg.apk_url || a.browser_download_url;
            fallback.sizeBytes = Number(a.size || 0);
            break;
          }
        }
      }
    } catch {}
    V64.latestApkInfo = fallback;
    V64.hasApkUpdate = Boolean(isNativeApk() && fallback.versionCode && fallback.versionCode > Number(META.verCode || 0));
    return fallback;
  };

  window.v64OpenApkDownloadLink = async function (url) {
    if (!url) return;
    haptic("tap");
    const nat = natPlugin();
    if (isNativeApk() && nat && typeof nat.openExternalUrl === "function") {
      try {
        await nat.openExternalUrl({ url });
        showToast("Đang mở trình duyệt tải bản cập nhật APK...", "ok");
        return;
      } catch {}
    }
    window.open(url, "_blank", "noopener");
  };

  window.v63OpenDownloadApp = async function () {
    haptic("tap");
    if (isIOS() && !isNativeApk()) {
      openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="font-size:17px;font-weight:600;margin:0;">Cài API AI lên iPhone / iPad</h3>
          <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
        </div>
        <p style="font-size:13px;color:var(--ink-2);line-height:1.55;margin-bottom:12px;">Trên iOS, bạn cài bản ứng dụng toàn màn hình qua Safari chỉ với 2 chạm:</p>
        <div class="card-item" style="font-size:13px;line-height:1.65;">
          <b>Bước 1:</b> Bấm biểu tượng <b>Chia sẻ (↑)</b> ở thanh dưới cùng Safari.<br/>
          <b>Bước 2:</b> Chọn <b>Thêm vào MH chính (Add to Home Screen)</b> → <b>Thêm</b>.
        </div>
        <button type="button" class="btn-p tap" style="width:100%;margin-top:12px;" onclick="closeModal()">Đã hiểu</button>`);
      return;
    }

    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">${isNativeApk() ? "Cập nhật ứng dụng Android APK" : "Tải ứng dụng API AI"}</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
      </div>
      <div id="v64-dl-body" style="font-size:13px;color:var(--ink-2);padding:8px 0;">Đang lấy thông tin bản phát hành APK mới nhất...</div>`);

    const info = await window.v64FetchLatestApkInfo(true);
    const bodyEl = document.getElementById("v64-dl-body");
    if (!bodyEl) return;

    const apkUrl = info.apkUrl || `https://github.com/${info.repo || "bangnguyentx/BANG_GPT_plus"}/releases/latest`;
    const sizeText = info.sizeBytes ? fmtBytes(info.sizeBytes) : "";
    const verLabel = info.version ? `v${info.version}` : "Mới nhất";
    const isApk = isNativeApk();
    const isDesktop = !isAndroidWeb() && !isApk;
    const hasUpd = Boolean(isApk && info.versionCode && info.versionCode > Number(META.verCode || 0));

    bodyEl.innerHTML = `
      <div class="card-item" style="background:var(--surface-0);margin-bottom:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:14px;color:var(--ink);">API AI Android ${esc(verLabel)}</strong>
          ${hasUpd ? `<span class="tag-st st-active">Có bản mới</span>` : (isApk ? `<span class="tag-st st-unused">Đang dùng v${esc(META.verName)}</span>` : "")}
        </div>
        <div style="font-size:12.5px;color:var(--ink-2);margin-top:5px;line-height:1.5;">
          ${sizeText ? `Dung lượng: <b class="num">${esc(sizeText)}</b> · ` : ""}Chạy nền bền bỉ, mở trực tiếp <code>/storage/emulated/0/</code>, đăng nhập Google 1 chạm.
          ${info.notes ? `<br/>${esc(String(info.notes).slice(0, 180))}` : ""}
        </div>
      </div>
      ${isDesktop ? `
        <div style="text-align:center;margin:8px 0 10px;">
          <div class="v64-apk-qr-wrap">${QRGen.encodeToSvg(apkUrl)}</div>
          <div style="font-size:11.5px;color:var(--ink-3);">Quét mã QR bằng điện thoại Android để tải trực tiếp tệp .apk</div>
        </div>` : ""}
      <button type="button" class="btn-p tap" style="width:100%;height:46px;" onclick="v64OpenApkDownloadLink('${esc(apkUrl)}')">
        ${isApk ? (hasUpd ? `Cập nhật ngay (${esc(verLabel)})` : `Tải lại bản cài đặt (${esc(verLabel)})`) : `Tải xuống tệp APK (${esc(verLabel)}${sizeText ? ` · ${esc(sizeText)}` : ""})`}
      </button>
      ${isDesktop && window.V63?.pwaPrompt ? `<button type="button" class="btn-s tap" style="width:100%;margin-top:8px;" onclick="v63InstallDesktopPwa()">Cài App Web lên máy tính (PWA)</button>` : ""}
      <button type="button" class="btn-s tap" style="width:100%;margin-top:8px;" onclick="closeModal()">Đóng</button>`;
  };

  window.checkAppUpdate = async function (silent = true) {
    const info = await window.v64FetchLatestApkInfo(!silent);
    const hasUpd = Boolean(isNativeApk() && info?.versionCode && info.versionCode > Number(META.verCode || 0));
    V64.hasApkUpdate = hasUpd;
    const row = document.getElementById("v63-download-app-row");
    if (row && hasUpd && !row.querySelector(".v64-apk-dot")) {
      const rSpan = row.querySelector(".cx-row-r");
      if (rSpan) {
        const dot = document.createElement("span");
        dot.className = "v64-apk-dot";
        rSpan.insertBefore(dot, rSpan.firstChild);
      }
    }
    if (!silent) {
      window.v63OpenDownloadApp();
    } else if (hasUpd) {
      showToast(`Có bản cập nhật mới API AI v${info.version}! Mở Cài đặt để cập nhật.`, "ok");
    }
  };

  const _origRenderSettingsV64 = window.renderCentrixSettingsPage;
  window.renderCentrixSettingsPage = function () {
    if (typeof _origRenderSettingsV64 === "function") _origRenderSettingsV64();
    if (V64.hasApkUpdate) {
      const row = document.getElementById("v63-download-app-row");
      const rSpan = row?.querySelector(".cx-row-r");
      if (rSpan && !rSpan.querySelector(".v64-apk-dot")) {
        const dot = document.createElement("span");
        dot.className = "v64-apk-dot";
        rSpan.insertBefore(dot, rSpan.firstChild);
      }
    }
  };

  /* =========================================================================
     PART 5 #11: UPPER-HALF ANTIGRAVITY LOCAL FOLDER BROWSER + ZERO-COPY BINARY INSPECTOR
     ========================================================================= */
  const FOLDER_SVG = `<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
  const FILE_SVG = `<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  const AG_SHORTCUTS = [
    { label: "Root", path: "/storage/emulated/0" },
    { label: "Download", path: "/storage/emulated/0/Download" },
    { label: "Documents", path: "/storage/emulated/0/Documents" },
    { label: "DCIM", path: "/storage/emulated/0/DCIM" }
  ];
  let _agFilterComposing = false;

  function renderAgBrowserList(filterQuery = "") {
    const listEl = document.getElementById("v64-ag-list");
    if (!listEl) return;
    const q = String(filterQuery || "").trim().toLowerCase();
    const curPath = window.V63?.browserPath || "/storage/emulated/0";
    const parentPath = curPath !== "/storage/emulated/0" ? curPath.replace(/\/[^/]+$/, "") || "/storage/emulated/0" : "";
    const items = (window.V63?.browserItems || []).filter(it => !q || String(it.name || "").toLowerCase().includes(q));

    listEl.innerHTML = `
      ${parentPath && !q ? `<button type="button" class="v63-ag-item tap-soft" onclick="v64LoadNativeDirUpper('${esc(parentPath)}')">${FOLDER_SVG}<span class="v63-ag-item-name">.. (Thư mục cha)</span></button>` : ""}
      ${items.map(it => {
        if (it.isDir) {
          return `<button type="button" class="v63-ag-item tap-soft" onclick="v64LoadNativeDirUpper('${esc(it.path)}')">${FOLDER_SVG}<span class="v63-ag-item-name">${esc(it.name)}</span></button>`;
        }
        const isBin = /\.(xapk|apk|so|co|zip|obb|bin)$/i.test(it.name || "");
        return `<div class="v63-ag-item" style="opacity:0.86;">
          ${FILE_SVG}
          <span class="v63-ag-item-name">${esc(it.name)}</span>
          <span class="v63-ag-item-sub">${fmtBytes(it.size)}</span>
          ${isBin ? `<button type="button" class="btn-s tap" style="height:26px;padding:0 8px;font-size:10.5px;" onclick="v64InspectBinaryFile('${esc(it.path)}','${esc(it.name)}',${Number(it.size || 0)})">Soi Header</button>` : ""}
        </div>`;
      }).join("") || `<div style="padding:16px;text-align:center;font-size:12.5px;color:var(--ink-3);">Không có mục nào khớp</div>`}`;
  }

  window.v64FilterAgBrowser = function (el) {
    if (_agFilterComposing) return;
    const val = el.value || "";
    const basePrefix = (window.V63?.browserPath || "/storage/emulated/0").replace(/\/+$/, "") + "/";
    // Extract trailing typed filter segment after current directory slash for instant live filtering
    let q = "";
    if (val.startsWith(basePrefix)) {
      q = val.slice(basePrefix.length).replace(/\/.*/, "");
    } else if (!val.startsWith("/")) {
      q = val;
    }
    renderAgBrowserList(q);
  };

  window.v64LoadNativeDirUpper = async function (dirPath) {
    const nat = natPlugin();
    if (!nat || typeof nat.listDirectory !== "function") return;
    const cleanPath = String(dirPath || "/storage/emulated/0").trim().replace(/\/+$/, "") || "/storage/emulated/0";
    try {
      const res = await nat.listDirectory({ path: cleanPath });
      window.V63.browserPath = res.path || cleanPath;
      window.V63.browserItems = res.items || [];
      const displayPath = window.V63.browserPath.endsWith("/") ? window.V63.browserPath : (window.V63.browserPath + "/");

      openModal(`<div class="v63-ag-browser">
        <div class="v64-ag-shortcuts">
          ${AG_SHORTCUTS.map(sc => `<button type="button" class="v64-ag-chip ${window.V63.browserPath === sc.path ? "active" : ""}" onclick="v64LoadNativeDirUpper('${sc.path}')">${sc.label}</button>`).join("")}
        </div>
        <div class="v63-ag-path-row">
          <input id="v63-ag-path-in" class="v63-ag-path-in" value="${esc(displayPath)}" placeholder="/storage/emulated/0/"
            oncompositionstart="window.__V64_AG_COMP__=true"
            oncompositionend="window.__V64_AG_COMP__=false;v64FilterAgBrowser(this)"
            oninput="if(!window.__V64_AG_COMP__) v64FilterAgBrowser(this)"
            onkeydown="if(event.key==='Enter'){event.preventDefault();v64LoadNativeDirUpper(this.value);}" />
          <button type="button" class="v63-ag-ok-btn tap" onclick="v63ConfirmFolderBrowser()">OK</button>
        </div>
        <div id="v64-ag-list" class="v63-ag-list"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;color:var(--ink-3);">
          <span>Gõ để lọc tức thì · Chạm thư mục mở · Bấm <b>OK</b> chọn Project</span>
          <button type="button" class="btn-s tap" style="height:32px;padding:0 12px;" onclick="closeModal()">Hủy</button>
        </div>
      </div>`);

      // Anchor modal in UPPER HALF above virtual keyboard!
      document.getElementById("modal-bg")?.classList.add("v64-modal-top");
      renderAgBrowserList("");
    } catch (e) {
      showToast("Không mở được thư mục: " + e.message, "err");
    }
  };

  // Zero-Copy Binary / Archive Header Inspector for multi-GB .xapk / .apk / .so / .co files!
  window.v64InspectBinaryFile = async function (absPath, fileName, totalBytes) {
    const nat = natPlugin();
    if (!nat || typeof nat.readFileSlice !== "function") {
      return showToast("Tính năng Zero-Copy readFileSlice yêu cầu bản Android APK.", "warn");
    }
    try {
      const head = await nat.readFileSlice({ path: absPath, offset: 0, maxBytes: 4096, length: 4096, asBase64: true });
      const rawBin = atob(head.base64 || head.content || "");
      const bytes = new Uint8Array(rawBin.length);
      for (let i = 0; i < rawBin.length; i++) bytes[i] = rawBin.charCodeAt(i);
      const magicHex = [...bytes.slice(0, 16)].map(b => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
      let kind = "Binary / Custom Blob";
      if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) kind = "ZIP / APK / XAPK Archive (PK\\x03\\x04)";
      else if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
        const cls = bytes[4] === 2 ? "ELF64" : "ELF32";
        kind = `Native Shared Library (${cls} .so)`;
      }
      const asciiStrings = (rawBin.match(/[A-Za-z0-9_./:-]{5,60}/g) || []).slice(0, 16);
      const realTotal = head.size || head.totalSize || totalBytes;
      const summary = `[ZERO-COPY HEADER INSPECT: ${fileName}]\nĐường dẫn: ${absPath}\nDung lượng gốc: ${fmtBytes(realTotal)} (đã đọc chỉ 4KB đầu, 0MB tràn RAM)\nĐịnh dạng: ${kind}\nMagic Bytes: ${magicHex}\nChuỗi nổi bật: ${asciiStrings.join(", ") || "(nhị phân nén)"}`;

      const inp = document.getElementById("prompt-in");
      if (inp) {
        inp.value = `${summary}\n\nHãy phân tích cấu trúc tệp này giúp tôi:`;
        inp.dispatchEvent(new Event("input"));
      }
      closeModal();
      haptic("ok");
      showToast(`Đã đọc Zero-Copy Header của ${fileName} (${fmtBytes(realTotal)})!`, "ok");
    } catch (e) {
      showToast("Không đọc được lát cắt tệp: " + e.message, "err");
    }
  };

  // Override v63OpenAntigravityFolderBrowser on native APK to use our upper-anchored v64 browser
  const _origOpenAgV64 = window.v63OpenAntigravityFolderBrowser;
  window.v63OpenAntigravityFolderBrowser = async function (startPath = "") {
    const nat = natPlugin();
    if (isNativeApk() && nat && typeof nat.listDirectory === "function") {
      try {
        const perm = await nat.hasStoragePermission();
        if (perm?.granted) {
          const p = (startPath || window.V63?.browserPath || perm.rootPath || "/storage/emulated/0").replace(/\/+$/, "") || "/storage/emulated/0";
          await window.v64LoadNativeDirUpper(p);
          return;
        }
      } catch {}
    }
    if (typeof _origOpenAgV64 === "function") return _origOpenAgV64(startPath);
  };
  window.v63NavNativeDir = function (path) { haptic("tap"); window.v64LoadNativeDirUpper(path); };

  /* =========================================================================
     PART 5 #12: GLOBAL TIMER & MODAL LIFECYCLE CLEANUP
     ========================================================================= */
  window.v64CleanupTimers = function (isLogout = false) {
    if (typeof window.stopQrPolling === "function") window.stopQrPolling();
    if (isLogout) {
      if (window.V62?.bgPollTimer) { clearInterval(window.V62.bgPollTimer); window.V62.bgPollTimer = null; }
      if (typeof window.stopTimedExam === "function") { try { window.stopTimedExam(true); } catch {} }
    }
  };

  const _origCloseModalV64 = window.closeModal;
  window.closeModal = function () {
    document.getElementById("modal-bg")?.classList.remove("v64-modal-top");
    if (typeof window.stopQrPolling === "function") window.stopQrPolling();
    if (typeof _origCloseModalV64 === "function") _origCloseModalV64();
    const box = document.getElementById("modal-box");
    if (box) box.innerHTML = "";
  };

  const _origClosePopoversV64 = window.closePopovers;
  window.closePopovers = function () {
    document.getElementById("boost-popover")?.classList.remove("open");
    if (typeof _origClosePopoversV64 === "function") _origClosePopoversV64();
  };

  const _origSwitchViewV64 = window.switchView;
  window.switchView = function (v) {
    if (typeof _origSwitchViewV64 === "function") _origSwitchViewV64(v);
    if (v === "chat") startEffortLoop();
    else {
      stopEffortLoop();
      window.v64CleanupTimers(false);
    }
  };

  const _origLogoutV64 = window.logoutUser;
  window.logoutUser = function () {
    window.v64CleanupTimers(true);
    stopEffortLoop();
    _v65ProcessedCodes.clear();
    window.__V65_AWAITING_APK_OAUTH__ = false;
    if (typeof _origLogoutV64 === "function") return _origLogoutV64();
  };

  /* =========================================================================
     HOOK SENDPROMPT FOR /TEAMWORK + 2-MODEL PARALLEL + BOOST 2X VERIFICATION
     ========================================================================= */
  const _origSendPromptV64 = window.sendPrompt;
  window.sendPrompt = async function (overrideText, opts = {}) {
    const inp = document.getElementById("prompt-in");
    const raw = (overrideText !== undefined ? String(overrideText) : (inp?.value || "")).trim();

    // 1. Intercept /teamwork command or active Teamwork toggle mode
    if (/^\/teamwork(\s+|$)/i.test(raw) || (V64.teamworkMode && raw && !raw.startsWith("/"))) {
      const req = raw.replace(/^\/teamwork\s*/i, "").trim();
      if (inp && overrideText === undefined) { inp.value = ""; inp.style.height = "auto"; }
      if (typeof updateOrbButton === "function") updateOrbButton();
      return window.v64RunTeamworkPipeline(req);
    }

    // 2. Intercept Dual-Model Parallel Mode (when user clicked + on a 2nd model)
    if (S.cfg?.secondModel && raw && !raw.startsWith("/") && !opts.forceSingle) {
      if (inp && overrideText === undefined) { inp.value = ""; inp.style.height = "auto"; }
      if (typeof updateOrbButton === "function") updateOrbButton();
      const ran = await window.v64SendDualModelPrompt(raw);
      if (ran) return;
    }

    // 3. Normal sendPrompt flow (v37-engine.js calls v64RunIsolatedSubagents + v64GetEffectiveThinkingLevel + Boost 2x pass!)
    if (typeof _origSendPromptV64 === "function") {
      return _origSendPromptV64(overrideText, opts);
    }
  };

  /* =========================================================================
     BOOTSTRAP ON LOAD + RESUME LISTENERS
     ========================================================================= */
  function bootV64() {
    initEffortSliderEvents();
    window.v64SyncBoostUi();
    window.v64SyncModelPill();

    // Pull pending OAuth/GitHub callbacks cleanly right after boot() initializes S.cfg
    (window.__APIAI_BOOT_READY__ || Promise.resolve()).then(() => {
      window.v64PullNativeAuthCode();
    });

    // Check APK update silently on native APK
    if (isNativeApk()) {
      setTimeout(() => window.checkAppUpdate(true), 3200);
    }

    // Listen to native Capacitor retained events (oauthCallback & githubCallback) from ApiAiBackgroundPlugin
    const nat = natPlugin();
    if (isNativeApk() && nat && typeof nat.addListener === "function") {
      try {
        nat.addListener("oauthCallback", ev => {
          if (ev?.code) exchangeOneTimeAuthCode(ev.code, Boolean(ev.isNew));
          else if (ev?.token && typeof window.__ON_NATIVE_GOOGLE_AUTH__ === "function") {
            window.__ON_NATIVE_GOOGLE_AUTH__(ev.token, Boolean(ev.isNew)).then(ok => {
              if (ok && typeof nat.ackPendingAuth === "function") nat.ackPendingAuth({ kind: "auth" }).catch(() => {});
            });
          } else if (ev?.error) {
            window.__ON_NATIVE_GOOGLE_AUTH_ERROR__(ev.error);
          }
        });
        nat.addListener("githubCallback", ev => {
          window.__ON_NATIVE_GITHUB_CALLBACK__(Boolean(ev?.ok), ev?.login || "", ev?.error || "");
        });
      } catch {}
    }

    // Re-pull pending OAuth/GitHub code whenever app resumes from Brave/Chrome Custom Tabs
    window.addEventListener("focus", () => window.v64PullNativeAuthCode());
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) window.v64PullNativeAuthCode();
    });
    if (window.Capacitor?.Plugins?.App?.addListener) {
      try {
        window.Capacitor.Plugins.App.addListener("appStateChange", st => {
          if (st?.isActive) window.v64PullNativeAuthCode();
        });
      } catch {}
    }

    // Close boost popover when clicking outside
    document.addEventListener("click", e => {
      const bp = document.getElementById("boost-popover");
      const bb = document.getElementById("btn-boost-trigger");
      if (bp?.classList.contains("open") && !bp.contains(e.target) && !bb?.contains(e.target)) {
        bp.classList.remove("open");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootV64);
  } else {
    bootV64();
  }
})();
