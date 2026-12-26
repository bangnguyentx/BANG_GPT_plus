/* ============================================================================
   API AI v6.5 ENGINE
   1. Zero-Silent-Failure Google OAuth Status Banner + Manual Code Fallback
   2. Multi-Device Concurrent Sessions Manager (Web + Android APK + Per-Device/All Revoke)
   3. Pure-JS Zero-CDN UTF-8 ZIP Builder (PKZIP 2.0 STORE + CRC-32 + UTF-8 Flag 0x0800)
   4. Resilient Auto-Fallback Local Exporter (.zip / .md) for Web & Android APK
   5. GitHub Account Link (1-Click OAuth + AES-256 PAT) -> Repo/Branch Picker ->
      Repo-to-Project Import -> Direct Atomic Push with Preview & Automatic Fallback
   ============================================================================ */
(function () {
  "use strict";
  if (window.__V65_LOADED__) return;
  window.__V65_LOADED__ = true;

  const isNativeApk = () => Boolean(window.Capacitor?.isNativePlatform?.());
  const natPlugin = () => window.Capacitor?.Plugins?.ApiAiBackground || null;

  const V65 = (window.V65 = {
    currentSessionId: null,
    sessions: [],
    maxSessions: 2,
    githubStatus: null,
    repos: [],
    repoQuery: "",
    branches: [],
    isEmptyRepo: false,
    selectedRepo: "",
    selectedBranch: "",
    pushDraft: null
  });

  function fmtTimeVn(ts) {
    if (!ts) return "-";
    try { return new Date(ts).toLocaleString("vi-VN", { hour12: false }); } catch { return String(ts); }
  }
  function fmtSize(bytes) {
    const n = Number(bytes || 0);
    if (n >= 1048576) return (n / 1048576).toFixed(1) + " MB";
    if (n >= 1024) return Math.max(1, Math.round(n / 1024)) + " KB";
    return n + " B";
  }
  function slugifyName(raw, fallback = "tai-lieu") {
    const s = String(raw || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d").replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    return s || fallback;
  }
  function sanitizeRelativePath(raw, fallback = "file.txt") {
    let p = String(raw || "").trim().replace(/\\/g, "/").replace(/^\/+/, "").replace(/\/+/g, "/");
    const segs = p.split("/").filter(seg => seg && seg !== "." && seg !== "..");
    const clean = segs.map(seg => seg.replace(/[:*?"<>|\r\n\0]/g, "_")).join("/");
    return clean || fallback;
  }
  function uint8ToBase64(u8) {
    let bin = "";
    const chunk = 8192;
    for (let i = 0; i < u8.length; i += chunk) {
      const slice = u8.subarray(i, Math.min(i + chunk, u8.length));
      bin += String.fromCharCode.apply(null, slice);
    }
    return btoa(bin);
  }
  function openExternalSafe(url) {
    if (!url || !/^https?:\/\//i.test(url)) return;
    const nat = natPlugin();
    if (isNativeApk() && nat && typeof nat.openExternalUrl === "function") {
      nat.openExternalUrl({ url }).catch(() => window.open(url, "_blank"));
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  /* =========================================================================
     PART 1: ZERO-SILENT-FAILURE OAUTH STATUS BANNER & MANUAL CODE FALLBACK
     ========================================================================= */
  window.v65SetAuthStatus = function (kind, text) {
    const el = document.getElementById("v65-auth-status");
    if (!el) return;
    if (!text || kind === "clear") {
      el.style.display = "none";
      el.innerHTML = "";
      el.className = "v65-auth-status";
      return;
    }
    el.style.display = "block";
    el.className = `v65-auth-status is-${kind}`;
    const safeTxt = typeof esc === "function" ? esc(text) : String(text);
    if (kind === "error") {
      el.innerHTML = `<div>${safeTxt}</div>
        <div class="v65-auth-actions">
          <button type="button" class="btn-s tap" style="height:30px;padding:0 10px;font-size:12px;" onclick="triggerGoogleSignIn()">Thử đăng nhập lại</button>
          <button type="button" class="btn-s tap" style="height:30px;padding:0 10px;font-size:12px;" onclick="v65OpenManualAuthCodeModal()">Dán mã dự phòng</button>
        </div>`;
    } else {
      el.innerHTML = `<div>${safeTxt}</div>`;
    }
  };

  window.v65OpenManualAuthCodeModal = function () {
    haptic("tap");
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">Hoàn tất đăng nhập Google bằng mã</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${typeof ICON_X !== "undefined" ? ICON_X : "✕"}</button>
      </div>
      <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5;margin-bottom:10px;">
        Nếu trình duyệt (Brave/Chrome) không tự chuyển về ứng dụng, hãy bấm <b>"Sao chép mã đăng nhập dự phòng"</b> trên trang xác nhận Google rồi dán vào ô bên dưới.
      </p>
      <label class="f-lbl" for="v65-manual-code-in">Mã đăng nhập một lần</label>
      <input id="v65-manual-code-in" class="field" placeholder="Dán mã đăng nhập tại đây..." style="font-family:var(--font-mono);" autocomplete="off" />
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
        <button type="button" class="btn-s tap" onclick="closeModal()">Hủy</button>
        <button type="button" class="btn-p tap" onclick="v65SubmitManualAuthCode()">Xác nhận đăng nhập</button>
      </div>`);
    setTimeout(() => document.getElementById("v65-manual-code-in")?.focus(), 60);
  };

  window.v65SubmitManualAuthCode = async function () {
    const raw = (document.getElementById("v65-manual-code-in")?.value || "").trim();
    if (!raw) return showToast("Vui lòng dán mã đăng nhập", "warn");
    closeModal();
    if (typeof window.v65ExchangeAuthCode === "function") {
      await window.v65ExchangeAuthCode(raw, false);
    }
  };

  /* =========================================================================
     PART 2: MULTI-DEVICE CONCURRENT SESSIONS MANAGER
     ========================================================================= */
  window.v65OpenSessionsModal = async function () {
    haptic("tap");
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">Thiết bị &amp; Phiên đăng nhập</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${typeof ICON_X !== "undefined" ? ICON_X : "✕"}</button>
      </div>
      <div id="v65-sess-body" style="font-size:13px;color:var(--ink-2);padding:12px 0;">Đang tải danh sách thiết bị đang hoạt động...</div>`);
    await window.v65RefreshSessionsModal();
  };

  window.v65RefreshSessionsModal = async function () {
    const body = document.getElementById("v65-sess-body");
    if (!body) return;
    try {
      const r = await apiFetch("/auth/sessions");
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      V65.sessions = d.sessions || [];
      V65.maxSessions = d.maxSessions || 2;
      V65.currentSessionId = d.currentSessionId || V65.currentSessionId;

      const listHtml = V65.sessions.length ? V65.sessions.map(s => {
        const isApk = s.platform === "apk";
        const ico = isApk
          ? `<svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 18h.01"/></svg>`
          : `<svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`;
        return `<div class="v65-sess-card">
          <div class="v65-sess-ico">${ico}</div>
          <div class="v65-sess-meta">
            <div class="v65-sess-title">
              <span>${esc(s.deviceName || (isApk ? "Android APK" : "Trình duyệt Web"))}</span>
              ${s.isCurrent ? `<span class="v65-pill ok">Thiết bị hiện tại</span>` : `<span class="v65-pill">${isApk ? "APK" : "Web"}</span>`}
            </div>
            <div class="v65-sess-sub">Hoạt động: ${esc(fmtTimeVn(s.lastSeenAt))}${s.ipHint ? ` · IP: ${esc(s.ipHint)}` : ""}</div>
          </div>
          <button type="button" class="btn-s tap" style="height:30px;padding:0 10px;font-size:12px;flex-shrink:0;" onclick="v65RevokeSession('${esc(s.id)}', ${s.isCurrent ? "true" : "false"})">Đăng xuất</button>
        </div>`;
      }).join("") : `<div style="padding:12px;text-align:center;color:var(--ink-3);">Chưa có phiên nào được ghi nhận.</div>`;

      const otherCount = V65.sessions.filter(x => !x.isCurrent).length;
      body.innerHTML = `
        <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5;margin-bottom:10px;">
          Tài khoản của bạn hỗ trợ dùng song song <b>tối đa ${V65.maxSessions} thiết bị</b> (Web &amp; Android APK) và dùng chung hạn mức ngày.
          Hiện đang mở <b>${V65.sessions.length}/${V65.maxSessions}</b> phiên.
        </p>
        <div class="v65-list">${listHtml}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
          ${otherCount > 0 ? `<button type="button" class="btn-s tap" style="flex:1;" onclick="v65RevokeAllSessions(true)">Đăng xuất ${otherCount} máy khác</button>` : ""}
          <button type="button" class="btn-danger tap" style="flex:1;" onclick="v65RevokeAllSessions(false)">Đăng xuất tất cả thiết bị</button>
        </div>`;
    } catch (e) {
      body.innerHTML = `<div class="v65-auth-status is-error">Không tải được danh sách thiết bị: ${esc(e.message)}</div>`;
    }
  };

  window.v65RevokeSession = async function (sessionId, isCurrent = false) {
    haptic("tap");
    if (isCurrent) {
      closeModal();
      return logoutUser();
    }
    try {
      const r = await apiFetch("/auth/sessions/revoke", { method: "POST", body: { sessionId } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Thu hồi phiên thất bại");
      haptic("ok");
      showToast("Đã đăng xuất thiết bị khỏi tài khoản", "ok");
      await window.v65RefreshSessionsModal();
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65RevokeAllSessions = async function (keepCurrent = false) {
    haptic("tap");
    try {
      const r = await apiFetch("/auth/sessions/revoke-all", { method: "POST", body: { keepCurrent } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Thu hồi toàn bộ phiên thất bại");
      haptic("ok");
      if (keepCurrent) {
        showToast("Đã đăng xuất tất cả thiết bị khác", "ok");
        await window.v65RefreshSessionsModal();
      } else {
        closeModal();
        showToast("Đã thu hồi toàn bộ thiết bị. Vui lòng đăng nhập lại.", "ok");
        await logoutUser();
      }
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  /* =========================================================================
     PART 3: PURE-JS ZERO-CDN UTF-8 ZIP BUILDER (PKZIP 2.0 STORE + CRC-32)
     Supports Vietnamese UTF-8 filenames & contents offline on Web & APK!
     ========================================================================= */
  const CRC32_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32Bytes(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC32_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function toDosDateTime(date = new Date()) {
    const yr = Math.max(1980, Math.min(2107, date.getFullYear()));
    const dosTime = ((date.getHours() & 0x1F) << 11) | ((date.getMinutes() & 0x3F) << 5) | ((date.getSeconds() >> 1) & 0x1F);
    const dosDate = (((yr - 1980) & 0x7F) << 9) | (((date.getMonth() + 1) & 0x0F) << 5) | (date.getDate() & 0x1F);
    return { dosTime, dosDate };
  }

  const V65Zip = (window.V65Zip = {
    crc32: crc32Bytes,
    build(files) {
      const te = new TextEncoder();
      const { dosTime, dosDate } = toDosDateTime(new Date());
      const usedPaths = new Set();
      const entries = [];

      for (let i = 0; i < (files || []).length; i++) {
        const f = files[i];
        let p = sanitizeRelativePath(f?.path || f?.name || `file-${i + 1}.txt`, `file-${i + 1}.txt`);
        let suffix = 2;
        while (usedPaths.has(p)) {
          const dot = p.lastIndexOf(".");
          p = dot > p.lastIndexOf("/") ? `${p.slice(0, dot)}-${suffix}${p.slice(dot)}` : `${p}-${suffix}`;
          suffix++;
        }
        usedPaths.add(p);
        const nameBytes = te.encode(p);
        const dataBytes = f?.bytes instanceof Uint8Array ? f.bytes : te.encode(String(f?.content ?? ""));
        const crc = crc32Bytes(dataBytes);
        entries.push({ nameBytes, dataBytes, crc });
      }

      let offset = 0;
      const localParts = [];
      const cdParts = [];

      for (const e of entries) {
        // Local File Header (30 bytes + name)
        const lh = new Uint8Array(30 + e.nameBytes.length);
        const lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034B50, true); // signature
        lv.setUint16(4, 20, true);         // version needed (2.0)
        lv.setUint16(6, 0x0800, true);     // UTF-8 filename flag (Bit 11)
        lv.setUint16(8, 0, true);          // compression: STORE (0)
        lv.setUint16(10, dosTime, true);
        lv.setUint16(12, dosDate, true);
        lv.setUint32(14, e.crc, true);
        lv.setUint32(18, e.dataBytes.length, true);
        lv.setUint32(22, e.dataBytes.length, true);
        lv.setUint16(26, e.nameBytes.length, true);
        lv.setUint16(28, 0, true);         // extra len
        lh.set(e.nameBytes, 30);

        // Central Directory Header (46 bytes + name)
        const ch = new Uint8Array(46 + e.nameBytes.length);
        const cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014B50, true); // signature
        cv.setUint16(4, 20, true);         // version made by
        cv.setUint16(6, 20, true);         // version needed
        cv.setUint16(8, 0x0800, true);     // UTF-8 flag
        cv.setUint16(10, 0, true);         // STORE
        cv.setUint16(12, dosTime, true);
        cv.setUint16(14, dosDate, true);
        cv.setUint32(16, e.crc, true);
        cv.setUint32(20, e.dataBytes.length, true);
        cv.setUint32(24, e.dataBytes.length, true);
        cv.setUint16(28, e.nameBytes.length, true);
        cv.setUint16(30, 0, true);         // extra len
        cv.setUint16(32, 0, true);         // comment len
        cv.setUint16(34, 0, true);         // disk start
        cv.setUint16(36, 0, true);         // internal attrs
        cv.setUint32(38, 0, true);         // external attrs
        cv.setUint32(42, offset, true);    // local header offset
        ch.set(e.nameBytes, 46);

        localParts.push(lh, e.dataBytes);
        cdParts.push(ch);
        offset += lh.length + e.dataBytes.length;
      }

      const cdStart = offset;
      let cdSize = 0;
      for (const c of cdParts) cdSize += c.length;

      // End of Central Directory Record (22 bytes)
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054B50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, entries.length, true);
      ev.setUint16(10, entries.length, true);
      ev.setUint32(12, cdSize, true);
      ev.setUint32(16, cdStart, true);
      ev.setUint16(20, 0, true);

      const out = new Uint8Array(cdStart + cdSize + 22);
      let pos = 0;
      for (const p of localParts) { out.set(p, pos); pos += p.length; }
      for (const p of cdParts) { out.set(p, pos); pos += p.length; }
      out.set(eocd, pos);
      return out;
    }
  });

  /* =========================================================================
     PART 4: RESILIENT AUTO-FALLBACK LOCAL EXPORTER (.zip / .md) FOR WEB & APK
     ========================================================================= */
  window.v65ExportLocalFallback = async function (files, reasonText = "", opts = {}) {
    const cleanFiles = (Array.isArray(files) ? files : []).filter(f => f && (f.content !== undefined || f.bytes instanceof Uint8Array));
    if (!cleanFiles.length) {
      showToast("Không có nội dung tệp nào để xuất", "warn");
      return { ok: false, error: "EMPTY_FILES" };
    }

    const te = new TextEncoder();
    const hasNestedPath = cleanFiles.some(f => sanitizeRelativePath(f.path || f.name || "").includes("/"));
    const isMulti = cleanFiles.length >= 2 || hasNestedPath || Boolean(opts.forceZip);

    let format, fileName, mimeType, bytes;
    if (isMulti) {
      format = "zip";
      const baseTitle = slugifyName(opts.titleHint || V65.selectedRepo?.split("/")[1] || "api-ai-project", "api-ai-project");
      fileName = `${baseTitle}.zip`;
      mimeType = "application/zip";
      bytes = V65Zip.build(cleanFiles);
    } else {
      const f0 = cleanFiles[0];
      const rawPath = sanitizeRelativePath(f0.path || f0.name || "tai-lieu.md", "tai-lieu.md");
      const isDoc = /\.md$/i.test(rawPath) || f0.kind === "doc" || !/\.[a-z0-9]{1,8}$/i.test(rawPath);
      format = isDoc ? "md" : (rawPath.split(".").pop()?.toLowerCase() || "md");
      fileName = isDoc ? (rawPath.toLowerCase().endsWith(".md") ? rawPath : `${rawPath.replace(/\.[^.]+$/, "")}.md`) : rawPath;
      mimeType = isDoc ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
      bytes = f0.bytes instanceof Uint8Array ? f0.bytes : te.encode(String(f0.content ?? ""));
    }

    let channel = "web";
    let savedPath = fileName;
    const nat = natPlugin();

    if (isNativeApk() && nat && typeof nat.saveAndOpenFile === "function") {
      channel = "apk";
      try {
        const b64 = uint8ToBase64(bytes);
        const res = await nat.saveAndOpenFile({
          base64: b64,
          fileName,
          mimeType,
          mode: opts.apkMode || "save"
        });
        savedPath = res?.savedPath || `Downloads/API-AI/${fileName}`;
      } catch (apkErr) {
        // Fallback inside APK to Blob download if native bridge rejects
        channel = "web-fallback";
        try {
          const blob = new Blob([bytes], { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url; a.download = fileName;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2500);
        } catch {}
      }
    } else if (typeof document !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      const blob = new Blob([bytes], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    } else {
      channel = "buffer";
    }

    if (!opts.silent) {
      const reasonPrefix = reasonText ? `${reasonText} · ` : "";
      showToast(`${reasonPrefix}Đã tự xuất ${fileName} (${fmtSize(bytes)})`, "ok");
    }
    return { ok: true, format, fileName, mimeType, bytes, size: bytes.length, savedPath, channel };
  };

  /* =========================================================================
     PART 5: SMART DELIVERABLE EXTRACTOR FROM AI MESSAGES & TEAMWORK PIPELINE
     ========================================================================= */
  const LANG_EXT = {
    js: "js", javascript: "js", mjs: "mjs", cjs: "cjs",
    ts: "ts", typescript: "ts", tsx: "tsx", jsx: "jsx",
    py: "py", python: "py", html: "html", htm: "html",
    css: "css", scss: "scss", json: "json", sql: "sql",
    md: "md", markdown: "md", sh: "sh", bash: "sh",
    yml: "yml", yaml: "yml", xml: "xml", java: "java",
    kt: "kt", kotlin: "kt", go: "go", rs: "rs", rust: "rs",
    c: "c", cpp: "cpp", cs: "cs", php: "php", rb: "rb",
    swift: "swift", dart: "dart", pine: "pine", mq5: "mq5", txt: "txt"
  };

  function guessPathFromContext(langRaw, infoTail, prevLines, codeBody, idx) {
    // 1. Info string path: ```js:src/app.js or ```js file="src/hướng-dẫn.js"
    const mInfo = String(infoTail || "").match(/(?:file|path|title)=["']?([^\s"']+)["']?|^[:\s]+([\p{L}\p{N}_./-]+\.[\p{L}\p{N}]{1,8})/iu);
    if (mInfo && (mInfo[1] || mInfo[2])) return sanitizeRelativePath(mInfo[1] || mInfo[2]);

    // 2. Previous non-empty lines before ``` fence (e.g. **src/xin-chào.js**, ### `docs/hướng-dẫn.md`, Tệp: app.py)
    const lookback = prevLines.slice(-3).join("\n");
    const mPrev = lookback.match(/`([\p{L}\p{N}_./-]+\.[\p{L}\p{N}]{1,8})`|(?:\*\*|###?\s+|file:\s*|tệp:\s*)([\p{L}\p{N}_./-]+\.[\p{L}\p{N}]{1,8})/iu);
    if (mPrev && (mPrev[1] || mPrev[2])) return sanitizeRelativePath(mPrev[1] || mPrev[2]);

    // 3. First comment line inside code block (// src/app.js or # main.py or <!-- index.html -->)
    const firstLine = String(codeBody || "").split("\n")[0] || "";
    const mFirst = firstLine.match(/^(?:\/\/|#|\/\*|<!--)\s*(?:file:\s*)?([\p{L}\p{N}_./-]+\.[\p{L}\p{N}]{1,8})/iu);
    if (mFirst && mFirst[1]) return sanitizeRelativePath(mFirst[1]);

    const ext = LANG_EXT[String(langRaw || "").toLowerCase()] || "txt";
    return `file-${idx + 1}.${ext}`;
  }

  window.v65ExtractDeliverablesFromMessage = function (msg) {
    if (!msg) return [];
    const files = [];
    const seen = new Set();
    const pushFile = (path, content, kind = "code") => {
      const clean = sanitizeRelativePath(path);
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      files.push({ path: clean, content: String(content ?? ""), kind, enabled: true });
    };

    // 1. Structured /teamwork patches
    if (Array.isArray(msg.teamwork?.patches) && msg.teamwork.patches.length) {
      for (const p of msg.teamwork.patches) {
        if (p?.path && p?.content !== undefined) pushFile(p.path, p.content, "code");
      }
      if (files.length) return files;
    }

    const rawText = String(msg.text || msg.pipeline?.finalCode || msg.pipeline?.codeOutput || "").trim();
    if (!rawText) return [];

    // 2. Explicit <<<FILE_PATCH path="...">>> blocks
    const patchRe = /<<<FILE_PATCH\s+path=["']([^"']+)["']>>>\r?\n([\s\S]*?)<<<END_FILE_PATCH>>>/g;
    let pm;
    while ((pm = patchRe.exec(rawText)) !== null) {
      pushFile(pm[1], pm[2], "code");
    }
    if (files.length) return files;

    // 3. Fenced markdown code blocks
    const lines = rawText.split(/\r?\n/);
    const extractedBlocks = [];
    let inFence = false, fenceLang = "", fenceTail = "", fencePre = [], fenceBuf = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (!inFence) {
        const mOpen = ln.match(/^```([a-zA-Z0-9_-]*)(.*)$/);
        if (mOpen) {
          inFence = true;
          fenceLang = mOpen[1] || "";
          fenceTail = (mOpen[2] || "").trim();
          fencePre = lines.slice(Math.max(0, i - 3), i);
          fenceBuf = [];
        }
      } else {
        if (/^```\s*$/.test(ln)) {
          const body = fenceBuf.join("\n");
          if (body.trim()) {
            const path = guessPathFromContext(fenceLang, fenceTail, fencePre, body, extractedBlocks.length);
            extractedBlocks.push({ path, content: body, lang: fenceLang.toLowerCase() });
          }
          inFence = false;
        } else {
          fenceBuf.push(ln);
        }
      }
    }

    // If we found explicit code files (either >=2 blocks, or 1 non-markdown code block with a concrete filename or code lang)
    const codeBlocks = extractedBlocks.filter(b => b.lang !== "markdown" && b.lang !== "md" && b.lang !== "text" && b.lang !== "");
    if (extractedBlocks.length >= 2 || (codeBlocks.length === 1 && (codeBlocks[0].content.length > 60 || !codeBlocks[0].path.startsWith("file-")))) {
      for (const b of extractedBlocks) pushFile(b.path, b.content, "code");
      return files;
    }

    // 4. Otherwise treat as a single clean Markdown document
    const headingMatch = rawText.match(/^#{1,3}\s+(.+)$/m);
    const titleSlug = slugifyName(headingMatch ? headingMatch[1] : (rawText.slice(0, 42)), "tai-lieu-api-ai");
    pushFile(`${titleSlug}.md`, rawText, "doc");
    return files;
  };

  /* =========================================================================
     PART 6: GITHUB ACCOUNT LINK, REPO/BRANCH PICKER, PROJECT IMPORT & PUSH
     ========================================================================= */
  window.v65SyncGithubBadge = function () {
    const badge = document.getElementById("set-gh-badge");
    if (!badge) return;
    if (V65.githubStatus?.connected) {
      badge.textContent = V65.githubStatus.selectedRepo
        ? V65.githubStatus.selectedRepo.split("/")[1]
        : `@${V65.githubStatus.login}`;
      badge.className = "v65-pill ok";
    } else {
      badge.textContent = "Chưa nối ›";
      badge.className = "tag-quiet";
    }
  };

  window.v65LoadGithubStatus = async function () {
    try {
      const r = await apiFetch("/github/status");
      if (!r.ok) return null;
      const d = await r.json();
      const acc = d.account || {};
      const normalized = {
        ok: Boolean(d.ok),
        connected: Boolean(d.connected),
        oauthReady: Boolean(d.oauthReady),
        login: acc.login || d.login || "",
        name: acc.name || d.name || acc.login || "",
        avatarUrl: acc.avatarUrl || d.avatarUrl || "",
        selectedRepo: acc.selectedRepo || d.selectedRepo || "",
        selectedBranch: acc.selectedBranch || d.selectedBranch || "",
        scopes: acc.scopes || d.scopes || "",
        account: acc
      };
      V65.githubStatus = normalized;
      if (normalized.selectedRepo) V65.selectedRepo = normalized.selectedRepo;
      if (normalized.selectedBranch) V65.selectedBranch = normalized.selectedBranch;
      window.v65SyncGithubBadge();
      return normalized;
    } catch {
      return null;
    }
  };

  window.v65HandleGithubCallback = async function ({ ok, login, error }) {
    if (ok) {
      await window.v65LoadGithubStatus();
      haptic("ok");
      showToast(`Đã liên kết GitHub @${login || V65.githubStatus?.login || "thành công"}!`, "ok");
      window.v65OpenGithubHubModal();
    } else if (error) {
      haptic("err");
      showToast(`Liên kết GitHub thất bại: ${error}`, "err");
    }
  };

  window.v65OpenGithubHubModal = async function () {
    haptic("tap");
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">Liên kết GitHub &amp; Kho lưu trữ</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${typeof ICON_X !== "undefined" ? ICON_X : "✕"}</button>
      </div>
      <div id="v65-gh-body" style="font-size:13px;color:var(--ink-2);padding:12px 0;">Đang kiểm tra trạng thái GitHub...</div>`);
    await window.v65RenderGithubHubBody();
  };

  window.v65RenderGithubHubBody = async function () {
    const body = document.getElementById("v65-gh-body");
    if (!body) return;
    const st = await window.v65LoadGithubStatus();
    if (!st) {
      body.innerHTML = `<div class="v65-auth-status is-error">Không thể kết nối máy chủ GitHub API AI. Bạn vẫn có thể xuất mã nguồn trực tiếp sang tệp <b>.zip / .md</b> ngay trong khung chat.</div>`;
      return;
    }

    if (!st.connected) {
      body.innerHTML = `
        <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5;margin-bottom:12px;">
          Kết nối tài khoản GitHub của bạn để chọn Repo/Nhánh và đẩy thẳng mã nguồn/tài liệu AI tạo ra. Token được mã hóa <b>AES-256-GCM</b> trên máy chủ và không bao giờ hiển thị lại ở dạng thô.
        </p>
        ${st.oauthReady ? `
          <button type="button" class="btn-p tap" style="width:100%;margin-bottom:10px;" onclick="v65StartGithubOAuth()">Kết nối nhanh bằng GitHub OAuth (1 chạm)</button>
          <div class="auth-or-row" style="margin:6px 0 10px;">hoặc kết nối bằng Personal Access Token</div>
        ` : ""}
        <div class="lg-card" style="padding:12px;border-radius:var(--r-md);">
          <strong style="font-size:13.5px;display:block;margin-bottom:4px;">Kết nối bằng GitHub Personal Access Token (PAT)</strong>
          <p style="font-size:12px;color:var(--ink-2);line-height:1.45;margin-bottom:8px;">
            Tạo token tại <b>GitHub → Settings → Developer settings → Personal access tokens</b> (cấp quyền <code>repo</code> hoặc Fine-grained <code>Contents: Read &amp; Write</code>).
          </p>
          <label class="f-lbl" for="v65-gh-pat">GitHub Token</label>
          <input id="v65-gh-pat" type="password" class="field" placeholder="ghp_... hoặc github_pat_..." autocomplete="off" />
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button type="button" class="btn-s tap" style="flex:1;" onclick="v65OpenGithubTokenGuide()">Mở trang tạo Token</button>
            <button type="button" id="v65-gh-pat-btn" class="btn-p tap" style="flex:1;" onclick="v65ConnectGithubPat()">Kết nối GitHub</button>
          </div>
        </div>`;
      return;
    }

    // Connected view
    body.innerHTML = `
      <div class="v65-gh-head">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          ${st.avatarUrl ? `<img class="v65-gh-avatar" src="${esc(st.avatarUrl)}" alt="" />` : `<div class="v65-sess-ico">GH</div>`}
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:600;color:var(--ink-1);overflow:hidden;text-overflow:ellipsis;">@${esc(st.login)}</div>
            <div style="font-size:11.5px;color:var(--ink-2);">${st.selectedRepo ? `Đang chọn: <b>${esc(st.selectedRepo)}</b> (${esc(st.selectedBranch || "main")})` : "Chưa chọn kho lưu trữ mặc định"}</div>
          </div>
        </div>
        <button type="button" class="btn-s tap" style="height:30px;padding:0 10px;font-size:12px;color:var(--danger-ink);" onclick="v65DisconnectGithub()">Hủy liên kết</button>
      </div>

      <div style="display:flex;gap:6px;margin-bottom:8px;">
        <input id="v65-repo-q" type="search" class="field" style="flex:1;padding:8px 11px;" value="${esc(V65.repoQuery)}" placeholder="Tìm kho lưu trữ (public &amp; private)..." oninput="v65FilterRepoList(this.value)" />
        <button type="button" class="btn-s tap" style="height:38px;padding:0 11px;font-size:12px;white-space:nowrap;" onclick="v65OpenCreateRepoPrompt()">+ Repo mới</button>
      </div>

      <div id="v65-repo-list" class="v65-list" style="max-height:28dvh;">
        <div style="padding:10px;font-size:12.5px;color:var(--ink-3);">Đang tải danh sách kho GitHub...</div>
      </div>

      <div id="v65-branch-box" style="margin-top:10px;"></div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
        <button type="button" class="btn-s tap" style="flex:1;" onclick="v65ImportSelectedRepoToProject()">Nạp Repo vào Project</button>
        <button type="button" class="btn-p tap" style="flex:1;" onclick="v65SaveSelectedRepoBranch()">Lưu Repo &amp; Nhánh</button>
      </div>`;

    await window.v65LoadGithubRepos();
  };

  window.v65OpenGithubTokenGuide = function () {
    openExternalSafe("https://github.com/settings/tokens/new?scopes=repo&description=API%20AI%20v6.5");
  };

  window.v65StartGithubOAuth = async function () {
    haptic("tap");
    try {
      const r = await apiFetch("/github/oauth/url", {
        method: "POST",
        body: { platform: isNativeApk() ? "apk" : "web", origin: window.location.origin }
      });
      const d = await r.json().catch(() => ({}));
      const targetUrl = d.authUrl || d.url || "";
      if (!r.ok || !targetUrl) throw new Error(d.error || "Không thể khởi tạo GitHub OAuth.");
      if (isNativeApk()) {
        const nat = natPlugin();
        if (nat && typeof nat.openExternalAuth === "function") {
          nat.openExternalAuth({ url: targetUrl }).catch(() => window.open(targetUrl, "_system"));
        } else {
          window.open(targetUrl, "_blank");
        }
        showToast("Đang mở trình duyệt cấp quyền GitHub...");
      } else {
        window.location.href = targetUrl;
      }
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65ConnectGithubPat = async function () {
    const inp = document.getElementById("v65-gh-pat");
    const btn = document.getElementById("v65-gh-pat-btn");
    const token = (inp?.value || "").trim();
    if (token.length < 10) return showToast("Nhập GitHub Personal Access Token hợp lệ", "warn");
    if (btn) { btn.disabled = true; btn.textContent = "Đang xác thực..."; }
    try {
      const r = await apiFetch("/github/connect-pat", { method: "POST", body: { token } });
      const d = await r.json().catch(() => ({}));
      if (inp) inp.value = "";
      if (!r.ok) throw new Error(d.error || "Kết nối GitHub thất bại");
      haptic("ok");
      const loginName = d.account?.login || d.login || "GitHub";
      showToast(`Đã liên kết GitHub @${loginName}!`, "ok");
      await window.v65RenderGithubHubBody();
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Kết nối GitHub"; }
    }
  };

  window.v65DisconnectGithub = async function () {
    haptic("tap");
    try {
      const r = await apiFetch("/github/disconnect", { method: "POST", body: {} });
      if (!r.ok) throw new Error("Hủy liên kết thất bại");
      V65.repos = [];
      V65.branches = [];
      V65.selectedRepo = "";
      V65.selectedBranch = "";
      haptic("ok");
      showToast("Đã hủy liên kết tài khoản GitHub", "ok");
      await window.v65RenderGithubHubBody();
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65LoadGithubRepos = async function () {
    const box = document.getElementById("v65-repo-list");
    try {
      const r = await apiFetch("/github/repos?all=1");
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      V65.repos = d.repos || [];
      if (!V65.selectedRepo && V65.repos.length) {
        V65.selectedRepo = V65.repos[0].fullName;
        V65.selectedBranch = V65.repos[0].defaultBranch || "main";
      }
      window.v65FilterRepoList(V65.repoQuery);
      if (V65.selectedRepo) await window.v65LoadGithubBranches(V65.selectedRepo);
    } catch (e) {
      if (box) box.innerHTML = `<div class="v65-auth-status is-error">${esc(e.message)}</div>`;
    }
  };

  window.v65FilterRepoList = function (q = "") {
    V65.repoQuery = String(q || "");
    const box = document.getElementById("v65-repo-list");
    if (!box) return;
    const ql = V65.repoQuery.trim().toLowerCase();
    const list = ql
      ? V65.repos.filter(r => r.fullName.toLowerCase().includes(ql) || (r.description || "").toLowerCase().includes(ql))
      : V65.repos;
    if (!list.length) {
      box.innerHTML = `<div style="padding:12px;text-align:center;font-size:12.5px;color:var(--ink-3);">Không tìm thấy kho nào khớp "${esc(V65.repoQuery)}".</div>`;
      return;
    }
    box.innerHTML = list.map(r => {
      const active = r.fullName === V65.selectedRepo;
      return `<button type="button" class="v65-repo-row tap-soft ${active ? "active" : ""}" onclick="v65PickRepo('${esc(r.fullName)}','${esc(r.defaultBranch || "main")}')">
        <div style="min-width:0;flex:1;">
          <div style="font-size:13px;font-weight:600;color:var(--ink-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.fullName)}</div>
          <div style="font-size:11.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.description || `Nhánh mặc định: ${r.defaultBranch || "main"}`)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
          <span class="v65-pill ${r.private ? "warn" : ""}">${r.private ? "Private" : "Public"}</span>
          ${active ? `<span class="v65-pill accent">Đang chọn</span>` : ""}
        </div>
      </button>`;
    }).join("");
  };

  window.v65PickRepo = async function (fullName, defaultBranch) {
    haptic("tap");
    V65.selectedRepo = fullName;
    V65.selectedBranch = defaultBranch || "main";
    window.v65FilterRepoList(V65.repoQuery);
    await window.v65LoadGithubBranches(fullName);
  };

  window.v65LoadGithubBranches = async function (repo) {
    const box = document.getElementById("v65-branch-box");
    if (!box || !repo) return;
    box.innerHTML = `<div style="font-size:12px;color:var(--ink-3);">Đang tải danh sách nhánh của ${esc(repo)}...</div>`;
    try {
      const r = await apiFetch(`/github/branches?repo=${encodeURIComponent(repo)}`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      V65.branches = d.branches || [];
      V65.isEmptyRepo = Boolean(d.isEmptyRepo);
      if (!V65.branches.some(b => b.name === V65.selectedBranch)) {
        V65.selectedBranch = d.defaultBranch || V65.branches[0]?.name || "main";
      }
      const opts = V65.branches.length
        ? V65.branches.map(b => `<option value="${esc(b.name)}" ${b.name === V65.selectedBranch ? "selected" : ""}>${esc(b.name)}${b.protected ? " (Được bảo vệ)" : ""}</option>`).join("")
        : `<option value="${esc(V65.selectedBranch || "main")}" selected>${esc(V65.selectedBranch || "main")} (Khởi tạo mới)</option>`;

      box.innerHTML = `
        <label class="f-lbl">Nhánh làm việc của ${esc(repo)}</label>
        <div style="display:flex;gap:6px;">
          <select id="v65-branch-sel" class="field" style="flex:1;" onchange="V65.selectedBranch=this.value">${opts}</select>
          <button type="button" class="btn-s tap" style="height:38px;padding:0 11px;font-size:12px;white-space:nowrap;" onclick="v65CreateBranchPrompt()">+ Nhánh mới</button>
        </div>
        ${V65.isEmptyRepo ? `<div style="font-size:11.5px;color:var(--warn-ink);margin-top:5px;">Repo trống chưa có commit đầu tiên — hệ thống sẽ tự tạo commit khởi tạo trên nhánh <b>${esc(V65.selectedBranch || "main")}</b> khi bạn đẩy tệp.</div>` : ""}`;
    } catch (e) {
      box.innerHTML = `<div class="v65-auth-status is-error">${esc(e.message)}</div>`;
    }
  };

  window.v65CreateBranchPrompt = async function () {
    if (!V65.selectedRepo) return showToast("Hãy chọn Repo trước", "warn");
    const name = prompt("Nhập tên nhánh mới (vd: feat/apiai-update):", `apiai-update-${new Date().toISOString().slice(5, 10)}`);
    if (!name || !name.trim()) return;
    try {
      const r = await apiFetch("/github/create-branch", {
        method: "POST",
        body: { repo: V65.selectedRepo, newBranch: name.trim(), fromBranch: V65.selectedBranch || "main" }
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Không tạo được nhánh");
      V65.selectedBranch = d.branch;
      haptic("ok");
      showToast(`Đã tạo nhánh ${d.branch}`, "ok");
      await window.v65LoadGithubBranches(V65.selectedRepo);
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65OpenCreateRepoPrompt = async function () {
    const name = prompt("Nhập tên Repo GitHub mới (không dấu cách, vd: my-ai-app):");
    if (!name || !name.trim()) return;
    const isPrivate = confirm("Chọn OK để tạo Repo PRIVATE (riêng tư), chọn Cancel để tạo Repo PUBLIC (công khai).");
    try {
      const r = await apiFetch("/github/create-repo", {
        method: "POST",
        body: { name: name.trim(), private: isPrivate, autoInit: true, description: "Created from API AI v6.5" }
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Không tạo được Repo");
      V65.selectedRepo = d.repo.fullName;
      V65.selectedBranch = d.repo.defaultBranch || "main";
      haptic("ok");
      showToast(`Đã tạo Repo ${d.repo.fullName}`, "ok");
      await window.v65LoadGithubRepos();
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65SaveSelectedRepoBranch = async function () {
    if (!V65.selectedRepo) return showToast("Hãy chọn một kho GitHub", "warn");
    try {
      const r = await apiFetch("/github/select", {
        method: "POST",
        body: { repo: V65.selectedRepo, branch: V65.selectedBranch || "main" }
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Lưu lựa chọn thất bại");
      if (V65.githubStatus) {
        V65.githubStatus.selectedRepo = d.selectedRepo;
        V65.githubStatus.selectedBranch = d.selectedBranch;
      }
      window.v65SyncGithubBadge();
      haptic("ok");
      showToast(`Đã chọn đích: ${d.selectedRepo} (${d.selectedBranch})`, "ok");
      closeModal();
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65ImportSelectedRepoToProject = async function () {
    if (!V65.selectedRepo) return showToast("Hãy chọn một Repo trước", "warn");
    const repo = V65.selectedRepo;
    const branch = V65.selectedBranch || "main";
    showToast(`Đang nạp cây thư mục ${repo}...`);
    try {
      const tr = await apiFetch(`/github/tree?repo=${encodeURIComponent(repo)}&branch=${encodeURIComponent(branch)}`);
      const td = await tr.json().catch(() => ({}));
      if (!tr.ok) throw new Error(td.error || "Không đọc được cây tệp của Repo");
      const textExt = /\.(md|txt|json|js|mjs|ts|tsx|jsx|py|html|css|sql|yml|yaml|java|kt|go|rs|sh|toml)$/i;
      const candidates = (td.files || []).filter(f => textExt.test(f.path) && (f.size || 0) < 60000).slice(0, 12);
      const loadedFiles = [];
      for (const item of candidates) {
        try {
          const fr = await apiFetch(`/github/file?repo=${encodeURIComponent(repo)}&branch=${encodeURIComponent(branch)}&path=${encodeURIComponent(item.path)}`);
          const fd = await fr.json().catch(() => ({}));
          if (fr.ok && fd.ok && typeof fd.content === "string") {
            loadedFiles.push({
              id: "ghf-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
              name: item.path,
              size: fd.size || fd.content.length,
              type: "text/plain",
              text: fd.content.slice(0, 18000),
              addedAt: Date.now()
            });
          }
        } catch {}
      }
      const projObj = {
        id: "proj-gh-" + slugifyName(repo.replace("/", "-"), "repo"),
        name: repo.split("/")[1] || repo,
        desc: `GitHub: ${repo} (${branch}) · ${(td.files || []).length} tệp`,
        instructions: `Dự án đang liên kết với GitHub repository ${repo} nhánh ${branch}. Khi xuất mã nguồn, hãy ghi rõ đường dẫn tệp tương đối chính xác.`,
        githubRepo: repo,
        githubBranch: branch,
        files: loadedFiles,
        updatedAt: Date.now()
      };
      if (typeof dbPut === "function") await dbPut("projects", projObj).catch(() => {});
      apiFetch("/sync/projects", { method: "POST", body: projObj }).catch(() => {});
      if (window.V62) {
        window.V62.projects = [projObj, ...(window.V62.projects || []).filter(p => p.id !== projObj.id)];
        window.V62.activeProjectId = projObj.id;
        S.cfg.activeProjectId = projObj.id;
        if (typeof dbPut === "function") dbPut("kv", S.cfg).catch(() => {});
        if (typeof window.v62RenderProjectBar === "function") window.v62RenderProjectBar();
      }
      haptic("ok");
      showToast(`Đã gắn ${repo} vào Project (${loadedFiles.length} tệp ngữ cảnh)!`, "ok");
      closeModal();
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  /* =========================================================================
     PART 7: DIRECT PUSH PREVIEW MODAL + AUTOMATIC .ZIP / .MD FALLBACK
     ========================================================================= */
  window.v65OpenPushForMessage = async function (msgId) {
    haptic("tap");
    const chat = (S.chats || []).find(c => c.id === S.activeChatId);
    const msg = (chat?.messages || []).find(m => m.id === msgId);
    if (!msg) return showToast("Không tìm thấy nội dung tin nhắn", "warn");
    const files = window.v65ExtractDeliverablesFromMessage(msg);
    if (!files.length) return showToast("Tin nhắn chưa có nội dung để đẩy hoặc xuất", "warn");
    const titleHint = slugifyName(chat?.title || "api-ai-output", "api-ai-output");
    await window.v65OpenPushModal(files, {
      titleHint,
      commitMessage: `Cập nhật từ API AI: ${(chat?.title || "mã nguồn / tài liệu").slice(0, 80)}`
    });
  };

  window.v65OpenPushModal = async function (files, opts = {}) {
    V65.pushDraft = {
      files: (files || []).map((f, i) => ({
        path: sanitizeRelativePath(f.path || f.name || `file-${i + 1}.md`),
        content: String(f.content ?? ""),
        kind: f.kind || "code",
        enabled: f.enabled !== false
      })),
      commitMessage: opts.commitMessage || "Cập nhật từ API AI",
      titleHint: opts.titleHint || "api-ai-export",
      createNewBranch: false,
      newBranchName: `apiai-update-${new Date().toISOString().slice(5, 10)}-${Math.random().toString(36).slice(2, 5)}`,
      lastResult: null
    };

    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">Đẩy lên GitHub / Xuất tệp</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${typeof ICON_X !== "undefined" ? ICON_X : "✕"}</button>
      </div>
      <div id="v65-push-body" style="font-size:13px;color:var(--ink-2);padding:10px 0;">Đang chuẩn bị danh sách tệp &amp; kiểm tra GitHub...</div>`);

    const st = await window.v65LoadGithubStatus();
    if (st?.connected && V65.selectedRepo && !V65.branches.length) {
      try {
        const br = await apiFetch(`/github/branches?repo=${encodeURIComponent(V65.selectedRepo)}`);
        if (br.ok) {
          const bd = await br.json();
          V65.branches = bd.branches || [];
          V65.isEmptyRepo = Boolean(bd.isEmptyRepo);
        }
      } catch {}
    }
    window.v65RenderPushModalBody();
  };

  window.v65RenderPushModalBody = function () {
    const body = document.getElementById("v65-push-body");
    const draft = V65.pushDraft;
    if (!body || !draft) return;

    const st = V65.githubStatus;
    const connected = Boolean(st?.connected);
    const activeRepo = V65.selectedRepo || st?.selectedRepo || "";
    const activeBranch = V65.selectedBranch || st?.selectedBranch || "main";
    const selBranchObj = V65.branches.find(b => b.name === activeBranch);
    const isProtected = Boolean(selBranchObj?.protected);
    if (isProtected && !draft._userToggledBranch) draft.createNewBranch = true;

    const enabledCount = draft.files.filter(f => f.enabled).length;
    const isZipOut = enabledCount >= 2 || draft.files.some(f => f.enabled && f.path.includes("/"));
    const exportLabel = isZipOut ? "Xuất .zip cục bộ" : "Xuất .md cục bộ";
    const pushedCnt = draft.lastResult?.filesCount || draft.lastResult?.filesPushed || enabledCount;

    const resultBanner = draft.lastResult
      ? (draft.lastResult.ok
          ? `<div class="v65-banner-success">
              <strong>Đã đẩy thành công ${pushedCnt} tệp lên ${esc(draft.lastResult.repo)} (${esc(draft.lastResult.branch)})</strong>
              ${draft.lastResult.commitSha ? `<div style="font-family:var(--font-mono);font-size:11.5px;margin-top:3px;">Commit: ${esc(draft.lastResult.commitSha.slice(0, 8))}</div>` : ""}
              ${draft.lastResult.commitUrl ? `<div style="margin-top:6px;"><button type="button" class="btn-s tap" style="height:28px;padding:0 10px;font-size:11.5px;" onclick="v65OpenCommitUrl('${esc(draft.lastResult.commitUrl)}')">Xem commit trên GitHub ↗</button></div>` : ""}
            </div>`
          : `<div class="v65-banner-fallback">
              <strong>Không thể đẩy lên GitHub:</strong> ${esc(draft.lastResult.error || "Lỗi không xác định")}<br/>
              <span>Hệ thống đã <b>tự động xuất dự phòng</b> sang tệp <b>${esc(draft.lastResult.fallbackFile || (isZipOut ? ".zip" : ".md"))}</b> để không mất dữ liệu!</span>
            </div>`)
      : "";

    const targetBox = connected && activeRepo
      ? `<div class="v65-gh-head" style="margin-bottom:8px;">
          <div style="min-width:0;">
            <div style="font-size:12.5px;font-weight:600;color:var(--ink-1);">Đích: ${esc(activeRepo)}</div>
            <div style="font-size:11.5px;color:var(--ink-2);">Nhánh: <b>${esc(activeBranch)}</b>${isProtected ? " · Nhánh được bảo vệ" : ""}${V65.isEmptyRepo ? " · Repo trống (tự khởi tạo)" : ""}</div>
          </div>
          <button type="button" class="btn-s tap" style="height:28px;padding:0 10px;font-size:11.5px;flex-shrink:0;" onclick="v65OpenGithubHubModal()">Đổi Repo</button>
        </div>`
      : `<div class="v65-banner-fallback" style="margin-bottom:8px;">
          ${connected ? "Bạn đã kết nối GitHub nhưng chưa chọn Repo đích." : "Chưa liên kết tài khoản GitHub."}
          Bấm <b>Đẩy lên GitHub</b> sẽ tự động xuất dự phòng <b>${isZipOut ? ".zip" : ".md"}</b>, hoặc <button type="button" class="v65-link-btn" onclick="v65OpenGithubHubModal()">Liên kết / Chọn Repo ngay</button>.
        </div>`;

    const filesHtml = draft.files.map((f, idx) => {
      const linesCnt = String(f.content || "").split(/\r?\n/).length;
      const sz = new TextEncoder().encode(String(f.content || "")).length;
      return `<div class="v65-file-row">
        <div class="v65-file-top">
          <input type="checkbox" ${f.enabled ? "checked" : ""} onchange="V65.pushDraft.files[${idx}].enabled=this.checked;v65RenderPushModalBody()" />
          <input class="v65-file-path" value="${esc(f.path)}" onchange="V65.pushDraft.files[${idx}].path=this.value.trim()" />
          <span class="v65-pill">${linesCnt} dòng · ${fmtSize(sz)}</span>
        </div>
        <pre class="v65-file-pre">${esc(String(f.content || "").slice(0, 600))}${String(f.content || "").length > 600 ? "\n..." : ""}</pre>
      </div>`;
    }).join("");

    body.innerHTML = `
      ${resultBanner}
      ${targetBox}
      ${connected && activeRepo ? `
        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-1);margin:6px 0 8px;cursor:pointer;">
          <input type="checkbox" ${draft.createNewBranch ? "checked" : ""} onchange="V65.pushDraft._userToggledBranch=true;V65.pushDraft.createNewBranch=this.checked;v65RenderPushModalBody()" />
          <span>Tạo nhánh mới an toàn (không ghi đè trực tiếp nhánh <b>${esc(activeBranch)}</b>)</span>
        </label>
        ${draft.createNewBranch ? `<input id="v65-new-br-in" class="field" style="margin-bottom:8px;font-family:var(--font-mono);font-size:12.5px;" value="${esc(draft.newBranchName)}" oninput="V65.pushDraft.newBranchName=this.value" placeholder="tên-nhánh-mới" />` : ""}
        <label class="f-lbl" for="v65-commit-msg">Thông điệp Commit</label>
        <input id="v65-commit-msg" class="field" style="margin-bottom:10px;" value="${esc(draft.commitMessage)}" oninput="V65.pushDraft.commitMessage=this.value" />
      ` : ""}
      <div style="font-size:12px;color:var(--ink-2);margin-bottom:6px;">Xem trước tệp chịu ảnh hưởng (<b>${enabledCount}/${draft.files.length}</b> tệp — không force-push):</div>
      <div class="v65-list" style="max-height:30dvh;">${filesHtml}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
        <button type="button" class="btn-s tap" style="flex:1;" onclick="v65RunManualLocalExport()">${exportLabel}</button>
        <button type="button" id="v65-push-go-btn" class="btn-p tap" style="flex:1;" onclick="v65ExecutePush()">Đẩy lên GitHub</button>
      </div>`;
  };

  window.v65OpenCommitUrl = openExternalSafe;

  window.v65RunManualLocalExport = async function () {
    const draft = V65.pushDraft;
    if (!draft) return;
    const selected = draft.files.filter(f => f.enabled);
    if (!selected.length) return showToast("Hãy chọn ít nhất 1 tệp để xuất", "warn");
    haptic("tap");
    const res = await window.v65ExportLocalFallback(selected, "", { titleHint: draft.titleHint });
    if (res.ok) haptic("ok");
  };

  window.v65ExecutePush = async function () {
    const draft = V65.pushDraft;
    if (!draft) return;
    const selected = draft.files.filter(f => f.enabled).map(f => ({
      path: sanitizeRelativePath(f.path),
      content: String(f.content ?? ""),
      kind: f.kind
    }));
    if (!selected.length) return showToast("Hãy chọn ít nhất 1 tệp", "warn");

    const triggerAutoFallback = async (reason) => {
      const fb = await window.v65ExportLocalFallback(selected, reason, { titleHint: draft.titleHint });
      draft.lastResult = { ok: false, error: reason, fallbackFile: fb?.fileName || "" };
      window.v65RenderPushModalBody();
      return { ok: false, fallback: fb, error: reason };
    };

    const st = V65.githubStatus;
    const repo = V65.selectedRepo || st?.selectedRepo || "";
    const branch = V65.selectedBranch || st?.selectedBranch || "main";
    if (!st?.connected || !repo) {
      return triggerAutoFallback(!st?.connected ? "Chưa liên kết tài khoản GitHub" : "Chưa chọn Repo đích trên GitHub");
    }

    const btn = document.getElementById("v65-push-go-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Đang đẩy lên GitHub..."; }
    try {
      const r = await apiFetch("/github/push", {
        method: "POST",
        body: {
          repo,
          branch,
          createBranch: draft.createNewBranch ? (draft.newBranchName || "").trim() : undefined,
          message: (draft.commitMessage || "Cập nhật từ API AI").trim(),
          files: selected.map(f => ({ path: f.path, content: f.content }))
        }
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        return await triggerAutoFallback(d.error || `GitHub trả lỗi HTTP ${r.status}`);
      }
      draft.lastResult = d;
      if (d.branch) V65.selectedBranch = d.branch;
      haptic("ok");
      showToast(`Đã đẩy ${d.filesCount || selected.length} tệp lên ${d.repo} (${d.branch})!`, "ok");
      window.v65RenderPushModalBody();
      return d;
    } catch (netErr) {
      return await triggerAutoFallback(`Mất kết nối mạng tới GitHub (${netErr?.message || "offline"})`);
    } finally {
      const b2 = document.getElementById("v65-push-go-btn");
      if (b2) { b2.disabled = false; b2.textContent = "Đẩy lên GitHub"; }
    }
  };

  /* =========================================================================
     PART 8: NON-INTRUSIVE HOOKS INTO MESSAGES, PROFILE, SETTINGS & ADMIN CONSOLE
     ========================================================================= */
  const _origRenderMessagesV65 = window.renderMessages;
  window.renderMessages = function () {
    if (typeof _origRenderMessagesV65 === "function") _origRenderMessagesV65();
    try {
      const list = document.getElementById("messages");
      if (!list) return;
      list.querySelectorAll(".msg-row.assistant[data-msg-id]").forEach(row => {
        const msgId = row.getAttribute("data-msg-id");
        if (!msgId) return;
        const left = row.querySelector(".ai-act-left");
        if (left && !left.querySelector(".v65-msg-push-btn")) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "v65-msg-push-btn tap";
          btn.title = "Đẩy mã nguồn / tài liệu lên GitHub hoặc xuất .zip / .md";
          btn.innerHTML = `<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg><span>GitHub / Xuất</span>`;
          btn.onclick = () => window.v65OpenPushForMessage(msgId);
          left.appendChild(btn);
        }
      });
    } catch {}
  };

  const _origOpenMsgMoreV65 = window.openMsgMore;
  window.openMsgMore = function (id) {
    if (typeof _origOpenMsgMoreV65 === "function") _origOpenMsgMoreV65(id);
    try {
      const box = document.getElementById("modal-box");
      if (box && !box.querySelector("#v65-more-push-row")) {
        const btn = document.createElement("button");
        btn.id = "v65-more-push-row";
        btn.type = "button";
        btn.className = "s-row tap-soft";
        btn.innerHTML = `<span>Đẩy lên GitHub / Xuất .zip · .md</span>`;
        btn.onclick = () => { closeModal(); window.v65OpenPushForMessage(id); };
        const firstRow = box.querySelector(".s-row");
        if (firstRow) firstRow.parentNode.insertBefore(btn, firstRow);
      }
    } catch {}
  };

  const _origRenderProfileV65 = window.renderProfilePage;
  window.renderProfilePage = function () {
    if (typeof _origRenderProfileV65 === "function") _origRenderProfileV65();
    try {
      const host = document.getElementById("profile-body") || document.getElementById("view-profile");
      if (!host || host.querySelector("#v65-profile-cards")) return;
      const wrap = document.createElement("div");
      wrap.id = "v65-profile-cards";
      wrap.className = "card-item";
      wrap.style.marginTop = "12px";
      wrap.innerHTML = `
        <strong style="font-size:14.5px;display:block;margin-bottom:6px;">Đa thiết bị &amp; Liên kết GitHub</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-s tap" style="flex:1;" onclick="v65OpenSessionsModal()">Quản lý thiết bị đăng nhập</button>
          <button type="button" class="btn-blue tap" style="flex:1;" onclick="v65OpenGithubHubModal()">${V65.githubStatus?.connected ? `GitHub: @${esc(V65.githubStatus.login)}` : "Liên kết tài khoản GitHub"}</button>
        </div>`;
      host.appendChild(wrap);
    } catch {}
  };

  // Admin Console: GitHub OAuth optional config card inside Billing/Integrations tab
  const _origRenderAdminV65 = window.renderAdminBody;
  window.renderAdminBody = function () {
    if (typeof _origRenderAdminV65 === "function") _origRenderAdminV65();
    if (S.adminTab === "billing") {
      const box = document.getElementById("admin-body");
      if (!box || box.querySelector("#v65-admin-gh-card")) return;
      const gh = S.adminData?.config?.github_oauth || {};
      const cbUrl = `${getApiBase()}/auth/github/callback`;
      const card = document.createElement("div");
      card.id = "v65-admin-gh-card";
      card.className = "card-item";
      card.innerHTML = `
        <strong style="font-size:15px;display:block;margin-bottom:4px;">Cấu hình GitHub OAuth 1 chạm (tùy chọn)</strong>
        <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5;margin-bottom:8px;">
          Người dùng luôn có thể liên kết GitHub bằng PAT ngay lập tức. Nếu nhập GitHub OAuth App Client ID &amp; Secret bên dưới, người dùng sẽ có thêm nút kết nối 1 chạm trên Web &amp; APK.
        </p>
        <div style="font-size:11.5px;color:var(--ink-2);margin-bottom:8px;">Callback URL: <code style="color:var(--accent-ink);word-break:break-all;">${esc(cbUrl)}</code></div>
        <label class="f-lbl">GitHub OAuth Client ID</label>
        <input id="v65-ad-gh-cid" class="field" value="${esc(gh.client_id || "")}" placeholder="Ov23li..." />
        <label class="f-lbl">GitHub OAuth Client Secret</label>
        <input id="v65-ad-gh-sec" type="password" class="field" value="${esc(gh.client_secret || "")}" placeholder="Nhập Client Secret..." />
        <div style="display:flex;justify-content:flex-end;margin-top:10px;">
          <button type="button" class="btn-p tap" onclick="v65SaveAdminGithubOAuth()">Lưu GitHub OAuth</button>
        </div>`;
      box.appendChild(card);
    }
  };

  window.v65SaveAdminGithubOAuth = async function () {
    const cid = (document.getElementById("v65-ad-gh-cid")?.value || "").trim();
    const sec = (document.getElementById("v65-ad-gh-sec")?.value || "").trim();
    try {
      const r = await apiFetch("/admin/config/save", {
        method: "POST",
        body: { github_oauth: { enabled: true, client_id: cid, client_secret: sec } }
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Lưu cấu hình thất bại");
      haptic("ok");
      showToast("Đã lưu cấu hình GitHub OAuth!", "ok");
    } catch (e) {
      haptic("err");
      showToast(e.message, "err");
    }
  };

  window.v65PushCanvas = async function () {
    const code = (document.getElementById("canvas-ed")?.value || "").trim();
    if (!code) return showToast("Canvas chưa có mã nguồn để đẩy", "warn");
    const rawTitle = (document.getElementById("canvas-title")?.textContent || "index.html").trim();
    const fileName = /\.[a-z0-9]{1,8}$/i.test(rawTitle) ? sanitizeRelativePath(rawTitle) : `${slugifyName(rawTitle, "index")}.html`;
    await window.v65OpenPushModal([{ path: fileName, content: code, kind: "code" }], {
      titleHint: slugifyName(rawTitle, "canvas"),
      commitMessage: `Cập nhật từ API AI Canvas: ${fileName}`
    });
  };

  window.v65OnSessionReady = function () {
    window.v65LoadGithubStatus();
  };
})();
