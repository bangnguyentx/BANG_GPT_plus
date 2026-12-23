/* ============================================================================
   API AI v6.3 ENGINE
   1. Antigravity-Exact Local Folder Browser (/storage/emulated/0/ + OK button)
      on Android APK (Native Java) + Web Desktop (File System Access API) + Mobile Web,
      plus Native Grep, Diff 1-Tap Apply (1B) & Sandboxed Auto-Write (1C)
   2. Self-Model Direct File/Image/Repo Reading (2B) + Optional Economy Toggle
      + Pre-Flight Delivery Verifier
   3. Multi-Provider Unified Model Routing UI (3C) + 1-Click Merge from Provider Scan
      + Live Circuit Breaker Health Telemetry
   4. Smart Cross-Platform "Tải App" in Settings & Web Landing (4C + 5B)
   ============================================================================ */
(function () {
  "use strict";
  if (window.__V63_LOADED__) return;
  window.__V63_LOADED__ = true;

  const isNativeApk = () => Boolean(window.Capacitor?.isNativePlatform?.());
  const natFs = () => window.Capacitor?.Plugins?.ApiAiBackground || null;
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isAndroidWeb = () => /Android/i.test(navigator.userAgent) && !isNativeApk();

  const V63 = (window.V63 = {
    browserPath: "/storage/emulated/0",
    browserItems: [],
    webDirHandles: new Map(),
    webDirFiles: new Map(),
    routeDrafts: [],
    pwaPrompt: null
  });

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    V63.pwaPrompt = e;
  });

  function fmtBytes(bytes) {
    const b = Number(bytes || 0);
    if (b >= 1073741824) return (b / 1073741824).toFixed(2) + " GB";
    if (b >= 1048576) return (b / 1048576).toFixed(1) + " MB";
    if (b >= 1024) return Math.max(1, Math.round(b / 1024)) + " KB";
    return b + " B";
  }

  window.v63GetActiveProject = function () {
    return (window.V62?.projects || []).find(p => p.id === window.V62?.activeProjectId) || null;
  };

  /* =========================================================================
     1. ANTIGRAVITY-EXACT LOCAL FOLDER BROWSER (/storage/emulated/0/ + OK) + NATIVE GREP + DIFF/AUTO-WRITE
     ========================================================================= */
  const FOLDER_SVG = `<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
  const FILE_SVG = `<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  const STRIP_ROOT_DIR_RE = new RegExp("^[^/]+/");
  const SKIP_WEB_DIR_RE = new RegExp("(/|^)(\\.git|node_modules|build|dist)/");

  window.v63OpenAntigravityFolderBrowser = async function (startPath = "") {
    haptic("tap");
    const nat = natFs();

    if (isNativeApk() && nat && typeof nat.listDirectory === "function") {
      try {
        const perm = await nat.hasStoragePermission();
        if (!perm?.granted) {
          openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <h3 style="font-size:17px;font-weight:600;margin:0;">Cấp quyền truy cập thư mục máy</h3>
              <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
            </div>
            <p style="font-size:13px;color:var(--ink-2);line-height:1.55;margin-bottom:14px;">Để duyệt trực tiếp <code>/storage/emulated/0/</code>, đọc tệp lớn (XAPK/APK/SO/Code) và ghi bản vá code như Antigravity App, hãy bật quyền <b>Truy cập tất cả tệp</b> cho API AI.</p>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" class="btn-s tap" onclick="closeModal()">Để sau</button>
              <button type="button" class="btn-p tap" onclick="v63GrantNativeStoragePerm()">Mở Cài đặt cấp quyền</button>
            </div>`);
          return;
        }
        V63.browserPath = (startPath || V63.browserPath || perm.rootPath || "/storage/emulated/0").replace(/\/+$/, "") || "/storage/emulated/0";
        await v63LoadNativeDirAndRender(V63.browserPath);
        return;
      } catch (e) {
        showToast("Không mở được bộ nhớ máy: " + e.message, "err");
      }
    }

    if (typeof window.showDirectoryPicker === "function") {
      openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <h3 style="font-size:17px;font-weight:600;margin:0;">Mở thư mục Project trên máy</h3>
          <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
        </div>
        <p style="font-size:13px;color:var(--ink-2);line-height:1.5;margin-bottom:12px;">Chọn trực tiếp thư mục dự án trên máy tính để AI duyệt cây thư mục, tìm kiếm Grep toàn dự án và ghi tệp trực tiếp (có kiểm duyệt Diff hoặc tự ghi Sandbox).</p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="btn-p tap" style="width:100%;" onclick="v63PickWebDirectoryHandle()">Chọn thư mục thật trên máy (Đọc &amp; Ghi)</button>
          <button type="button" class="btn-s tap" style="width:100%;" onclick="closeModal();document.getElementById('in-project-dir').click()">Hoặc nhập nguyên thư mục (Chỉ đọc)</button>
        </div>`);
      return;
    }

    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">Mở thư mục Project</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
      </div>
      <p style="font-size:13px;color:var(--ink-2);line-height:1.5;margin-bottom:12px;">Trình duyệt di động không cho duyệt trực tiếp đường dẫn gốc <code>/storage/emulated/0/</code>. Bạn có thể chọn nguyên thư mục từ máy hoặc tải bản <b>APK Android</b> để mở bộ nhớ máy đầy đủ như Antigravity.</p>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" class="btn-p tap" style="width:100%;" onclick="closeModal();document.getElementById('in-project-dir').click()">Chọn thư mục từ máy</button>
        <button type="button" class="btn-s tap" style="width:100%;" onclick="closeModal();document.getElementById('in-project-file').click()">Chọn từng tệp (XAPK/APK/SO/Code...)</button>
        <button type="button" class="btn-blue tap" style="width:100%;" onclick="closeModal();v63OpenDownloadApp()">Tải APK Android (Mở full /storage/emulated/0/)</button>
      </div>`);
  };

  window.v63GrantNativeStoragePerm = async function () {
    const nat = natFs();
    if (!nat) return;
    try {
      await nat.requestStoragePermission();
      closeModal();
      showToast("Sau khi gạt bật quyền, bấm mở lại Project để duyệt /storage/emulated/0/", "ok");
    } catch (e) { showToast(e.message, "err"); }
  };

  async function v63LoadNativeDirAndRender(dirPath) {
    const nat = natFs();
    if (!nat) return;
    const cleanPath = String(dirPath || "/storage/emulated/0").trim().replace(/\/+$/, "") || "/storage/emulated/0";
    try {
      const res = await nat.listDirectory({ path: cleanPath });
      V63.browserPath = res.path || cleanPath;
      V63.browserItems = res.items || [];
      const parentPath = res.parent || "";
      const displayPath = V63.browserPath.endsWith("/") ? V63.browserPath : (V63.browserPath + "/");

      openModal(`<div class="v63-ag-browser">
        <div class="v63-ag-path-row">
          <input id="v63-ag-path-in" class="v63-ag-path-in" value="${esc(displayPath)}" placeholder="/storage/emulated/0/" onkeydown="if(event.key==='Enter'){event.preventDefault();v63JumpToTypedPath();}" />
          <button type="button" class="v63-ag-ok-btn tap" onclick="v63ConfirmFolderBrowser()">OK</button>
        </div>
        <div class="v63-ag-list">
          ${parentPath && V63.browserPath !== "/storage/emulated/0" ? `<button type="button" class="v63-ag-item tap-soft" onclick="v63NavNativeDir('${esc(parentPath)}')">${FOLDER_SVG}<span class="v63-ag-item-name">.. (Thư mục cha)</span></button>` : ""}
          ${V63.browserItems.map(it => it.isDir
            ? `<button type="button" class="v63-ag-item tap-soft" onclick="v63NavNativeDir('${esc(it.path)}')">${FOLDER_SVG}<span class="v63-ag-item-name">${esc(it.name)}</span></button>`
            : `<div class="v63-ag-item" style="opacity:0.78;">${FILE_SVG}<span class="v63-ag-item-name">${esc(it.name)}</span><span class="v63-ag-item-sub">${fmtBytes(it.size)}</span></div>`
          ).join("") || `<div style="padding:18px;text-align:center;font-size:13px;color:var(--ink-3);">Thư mục trống</div>`}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--ink-3);">
          <span>Chạm thư mục để mở · Bấm <b>OK</b> chọn thư mục này làm Project</span>
          <button type="button" class="btn-s tap" style="height:34px;padding:0 12px;" onclick="closeModal()">Hủy</button>
        </div>
      </div>`);
    } catch (e) {
      showToast("Không mở được thư mục: " + e.message, "err");
    }
  }

  window.v63NavNativeDir = function (path) { haptic("tap"); v63LoadNativeDirAndRender(path); };
  window.v63JumpToTypedPath = function () {
    const p = document.getElementById("v63-ag-path-in")?.value?.trim();
    if (p) v63LoadNativeDirAndRender(p);
  };

  window.v63ConfirmFolderBrowser = async function () {
    const typed = (document.getElementById("v63-ag-path-in")?.value || V63.browserPath || "/storage/emulated/0").trim().replace(/\/+$/, "");
    const folderName = typed.split("/").filter(Boolean).pop() || "storage";
    const nat = natFs();
    let items = V63.browserItems || [];
    if (nat && typed !== V63.browserPath) {
      try {
        const res = await nat.listDirectory({ path: typed });
        items = res.items || [];
      } catch (e) { return showToast("Đường dẫn không tồn tại: " + e.message, "err"); }
    }

    const fileSummaries = items.slice(0, 120).map(it => ({
      id: "loc-" + Math.random().toString(36).slice(2, 8),
      name: it.name, relPath: it.name, localAbsPath: it.path, isDir: Boolean(it.isDir),
      ext: it.isDir ? "DIR" : ((it.name.includes(".") ? it.name.split(".").pop() : "BIN").toUpperCase().slice(0, 6)),
      size: Number(it.size || 0), summary: it.isDir ? "Thư mục" : fmtBytes(it.size)
    }));

    let proj = (window.V62?.projects || []).find(p => p.localPath === typed);
    if (!proj) {
      proj = {
        id: "proj-" + Date.now(), name: folderName, desc: `Thư mục máy: ${typed}`,
        localPath: typed, sourceType: "native_dir", writeMode: "confirm",
        instructions: "", files: fileSummaries, updatedAt: Date.now()
      };
    } else {
      proj.files = fileSummaries;
      proj.updatedAt = Date.now();
    }

    await dbPut("projects", proj).catch(() => {});
    window.V62.projects = (await dbAll("projects").catch(() => [proj])).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    window.V62.activeProjectId = proj.id;
    S.cfg.activeProjectId = proj.id;
    dbPut("kv", S.cfg).catch(() => {});
    closeModal(); window.v62RenderProjectBar(); haptic("ok");
    showToast(`Đã gắn Project "${proj.name}" (${typed})`, "ok");
  };

  window.v63PickWebDirectoryHandle = async function () {
    try {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" });
      const files = [];
      async function walk(dirHandle, prefix = "", depth = 0) {
        if (depth > 4 || files.length >= 200) return;
        for await (const [name, entry] of dirHandle.entries()) {
          if (files.length >= 200) break;
          if ([".git", "node_modules", "dist", "build", ".gradle"].includes(name)) continue;
          const rel = prefix ? `${prefix}/${name}` : name;
          if (entry.kind === "directory") {
            files.push({ id: "wd-" + Math.random().toString(36).slice(2, 7), name: rel, relPath: rel, isDir: true, ext: "DIR", size: 0, summary: "Thư mục" });
            await walk(entry, rel, depth + 1);
          } else {
            const f = await entry.getFile();
            files.push({ id: "wf-" + Math.random().toString(36).slice(2, 7), name: rel, relPath: rel, isDir: false, ext: (name.includes(".") ? name.split(".").pop() : "BIN").toUpperCase().slice(0, 6), size: f.size, summary: fmtBytes(f.size) });
          }
        }
      }
      await walk(handle);
      const proj = {
        id: "proj-" + Date.now(), name: handle.name, desc: "Thư mục máy tính (Đọc & Ghi trực tiếp)",
        localPath: `/${handle.name}`, sourceType: "web_fs_handle", writeMode: "confirm",
        instructions: "", files, updatedAt: Date.now()
      };
      V63.webDirHandles.set(proj.id, handle);
      await dbPut("projects", proj).catch(() => {});
      window.V62.projects = (await dbAll("projects").catch(() => [proj])).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      window.V62.activeProjectId = proj.id;
      S.cfg.activeProjectId = proj.id;
      dbPut("kv", S.cfg).catch(() => {});
      closeModal(); window.v62RenderProjectBar(); haptic("ok");
      showToast(`Đã mở thư mục "${handle.name}" (${files.length} mục)`, "ok");
    } catch (e) {
      if (e?.name !== "AbortError") showToast("Không mở được thư mục: " + e.message, "err");
    }
  };

  window.v63HandleWebDirFallback = async function (fileList) {
    const arr = Array.from(fileList || []).filter(f => !SKIP_WEB_DIR_RE.test(f.webkitRelativePath || f.name));
    if (!arr.length) return;
    const rootName = (arr[0].webkitRelativePath || arr[0].name).split("/")[0] || "Project";
    const fMap = new Map();
    const summaries = [];
    for (const f of arr.slice(0, 220)) {
      const rel = (f.webkitRelativePath || f.name).replace(STRIP_ROOT_DIR_RE, "") || f.name;
      fMap.set(rel, f);
      summaries.push({
        id: "wdf-" + Math.random().toString(36).slice(2, 7), name: rel, relPath: rel, isDir: false,
        ext: (f.name.includes(".") ? f.name.split(".").pop() : "BIN").toUpperCase().slice(0, 6),
        size: f.size, summary: fmtBytes(f.size)
      });
    }
    const proj = {
      id: "proj-" + Date.now(), name: rootName, desc: `Thư mục đã chọn (${summaries.length} tệp)`,
      localPath: `/${rootName}`, sourceType: "web_dir_files", writeMode: "confirm",
      instructions: "", files: summaries, updatedAt: Date.now()
    };
    V63.webDirFiles.set(proj.id, fMap);
    await dbPut("projects", proj).catch(() => {});
    window.V62.projects = (await dbAll("projects").catch(() => [proj])).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    window.V62.activeProjectId = proj.id;
    S.cfg.activeProjectId = proj.id;
    dbPut("kv", S.cfg).catch(() => {});
    const inp = document.getElementById("in-project-dir"); if (inp) inp.value = "";
    window.v62RenderProjectBar(); haptic("ok");
    showToast(`Đã nạp thư mục "${rootName}" (${summaries.length} tệp)`, "ok");
  };

  const _origProjPopV63 = window.v62ToggleProjectPopover;
  window.v62ToggleProjectPopover = function (ev) {
    if (typeof _origProjPopV63 === "function") _origProjPopV63(ev);
    const pop = document.getElementById("project-popover");
    if (!pop || !pop.classList.contains("open")) return;
    pop.querySelectorAll(".v62-proj-opt").forEach(b => {
      if (b.textContent.trim() === "New Project") {
        b.setAttribute("onclick", "closePopovers();v63OpenAntigravityFolderBrowser()");
      }
    });
  };

  async function v63ReadLocalProjectFileText(proj, relPath, maxBytes = 48000) {
    if (!proj || !relPath) return "";
    const cleanRel = String(relPath).replace(/\\/g, "/").replace(/^\/+/, "");
    const nat = natFs();
    if (proj.sourceType === "native_dir" && isNativeApk() && nat && typeof nat.readFileSlice === "function") {
      try {
        const abs = proj.localPath.replace(/\/+$/, "") + "/" + cleanRel;
        const r = await nat.readFileSlice({ path: abs, offset: 0, maxBytes });
        return r?.text || "";
      } catch { return ""; }
    }
    if (proj.sourceType === "web_fs_handle") {
      const rootH = V63.webDirHandles.get(proj.id);
      if (!rootH) return "";
      try {
        const segs = cleanRel.split("/").filter(Boolean);
        let cur = rootH;
        for (let i = 0; i < segs.length - 1; i++) cur = await cur.getDirectoryHandle(segs[i]);
        const fh = await cur.getFileHandle(segs[segs.length - 1]);
        return await (await fh.getFile()).slice(0, maxBytes).text();
      } catch { return ""; }
    }
    if (proj.sourceType === "web_dir_files") {
      const f = V63.webDirFiles.get(proj.id)?.get(cleanRel);
      if (f) return await f.slice(0, maxBytes).text();
    }
    const stored = (proj.files || []).find(x => x.relPath === cleanRel || x.name === cleanRel);
    return stored?.content || "";
  }

  async function v63WriteLocalProjectFile(proj, relPath, content) {
    const cleanRel = String(relPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
    if (!cleanRel || cleanRel.includes("..")) throw new Error("Đường dẫn không hợp lệ");
    const nat = natFs();
    if (proj?.sourceType === "native_dir" && isNativeApk() && nat && typeof nat.writeProjectFile === "function") {
      const res = await nat.writeProjectFile({ rootPath: proj.localPath, relPath: cleanRel, content });
      return { written: "native", path: res?.path || `${proj.localPath}/${cleanRel}` };
    }
    if (proj?.sourceType === "web_fs_handle") {
      const rootH = V63.webDirHandles.get(proj.id);
      if (rootH) {
        const segs = cleanRel.split("/").filter(Boolean);
        let cur = rootH;
        for (let i = 0; i < segs.length - 1; i++) cur = await cur.getDirectoryHandle(segs[i], { create: true });
        const fh = await cur.getFileHandle(segs[segs.length - 1], { create: true });
        const w = await fh.createWritable();
        await w.write(content); await w.close();
        return { written: "web_fs", path: `${proj.name}/${cleanRel}` };
      }
    }
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = cleanRel.split("/").pop() || "patch.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    return { written: "download", path: cleanRel };
  }

  window.v63RunProjectGrep = async function (proj, query) {
    const q = String(query || "").trim();
    if (!proj || q.length < 2) return { matches: [], scannedFiles: 0 };
    const nat = natFs();
    if (proj.sourceType === "native_dir" && isNativeApk() && nat && typeof nat.grepDirectory === "function") {
      try { return await nat.grepDirectory({ rootPath: proj.localPath, query: q, maxMatches: 25, maxFiles: 350 }); }
      catch { return { matches: [], scannedFiles: 0 }; }
    }
    const matches = [];
    let scanned = 0;
    const qLow = q.toLowerCase();
    const tokens = qLow.split(/\s+/).filter(t => t.length >= 3);
    const checkFileText = (rel, txt) => {
      const lines = txt.split("\n");
      let hits = 0;
      for (let i = 0; i < lines.length && hits < 3 && matches.length < 25; i++) {
        const ll = lines[i].toLowerCase();
        const hit = ll.includes(qLow) || (tokens.length > 1 && tokens.filter(tk => ll.includes(tk)).length >= 2);
        if (hit) { matches.push({ relPath: rel, line: i + 1, snippet: lines[i].trim().slice(0, 170) }); hits++; }
      }
    };
    if (proj.sourceType === "web_fs_handle" && V63.webDirHandles.get(proj.id)) {
      const files = (proj.files || []).filter(f => !f.isDir && f.size > 0 && f.size <= 350000).slice(0, 80);
      for (const f of files) {
        if (matches.length >= 25) break;
        const txt = await v63ReadLocalProjectFileText(proj, f.relPath, 40000);
        scanned++; if (txt) checkFileText(f.relPath, txt);
      }
    } else if (proj.sourceType === "web_dir_files" && V63.webDirFiles.get(proj.id)) {
      for (const [rel, file] of V63.webDirFiles.get(proj.id).entries()) {
        if (scanned >= 80 || matches.length >= 25) break;
        if (file.size <= 0 || file.size > 350000) continue;
        scanned++;
        const txt = await file.slice(0, 40000).text().catch(() => "");
        if (txt) checkFileText(rel, txt);
      }
    }
    return { matches, scannedFiles: scanned };
  };

  window.v63PrepareLocalProjectContext = async function (queryText) {
    const proj = window.v63GetActiveProject();
    if (!proj) return "";
    const isLocal = ["native_dir", "web_fs_handle", "web_dir_files"].includes(proj.sourceType);
    const writeMode = proj.writeMode === "auto" ? "Tự ghi trong Sandbox Project" : "Duyệt Diff 1 chạm";

    const lines = [
      `=== ANTIGRAVITY PROJECT WORKSPACE: ${proj.name} ===`,
      proj.localPath ? `Đường dẫn thư mục gốc: ${proj.localPath}` : "",
      `Chế độ ghi tệp: ${writeMode}`,
      `QUY TẮC SỬA/TẠO TỆP TRONG PROJECT: Khi cần tạo mới hoặc sửa tệp mã nguồn trong Project này, hãy xuất nội dung đầy đủ của tệp trong khối chuẩn sau để hệ thống tự tạo khung Diff / ghi xuống máy cho người dùng:\n<<<FILE_WRITE:duong/dan/tuong/doi.ext>>>\n(toàn bộ nội dung tệp mới)\n<<<END_FILE_WRITE>>>`
    ].filter(Boolean);

    if (isLocal && queryText) {
      const kw = queryText.replace(/[^\p{L}\p{N}_./-]/gu, " ").split(/\s+/).filter(w => w.length >= 3).slice(0, 5).join(" ");
      if (kw.length >= 3) {
        const g = await window.v63RunProjectGrep(proj, kw);
        if (g.matches?.length) {
          lines.push(`\nKẾT QUẢ GREP TỰ ĐỘNG TRONG THƯ MỤC MÁY (quét ${g.scannedFiles} tệp, tìm thấy ${g.matches.length} dòng khớp):`);
          lines.push(g.matches.map(m => `- ${m.relPath}:${m.line} | ${m.snippet}`).join("\n"));
          const uniqPaths = [...new Set(g.matches.map(m => m.relPath))].slice(0, 2);
          for (const rp of uniqPaths) {
            const content = await v63ReadLocalProjectFileText(proj, rp, 16000);
            if (content) lines.push(`\n--- NỘI DUNG TỆP TRÊN MÁY: ${rp} ---\n${content}`);
          }
        }
      }
    }
    return lines.join("\n");
  };

  window.v63ProcessAiFilePatches = async function (chat, aiMsg) {
    const txt = String(aiMsg?.text || "");
    if (!txt.includes("<<<FILE_WRITE:")) return;
    const proj = window.v63GetActiveProject();
    const re = /<<<FILE_WRITE:([^>\n]+)>>>\r?\n?([\s\S]*?)<<<END_FILE_WRITE>>>/g;
    const patches = [];
    let m;
    while ((m = re.exec(txt)) !== null) {
      const relPath = m[1].trim().replace(/^\/+/, "");
      const newContent = m[2].replace(/\r?\n$/, "");
      if (!relPath || relPath.includes("..")) continue;
      const oldContent = proj ? await v63ReadLocalProjectFileText(proj, relPath, 32000) : "";
      const patchObj = { id: "pt-" + Date.now() + "-" + patches.length, relPath, oldContent, newContent, applied: false, autoWritten: false, statusMsg: "" };
      if (proj && proj.writeMode === "auto") {
        try {
          const wRes = await v63WriteLocalProjectFile(proj, relPath, newContent);
          patchObj.applied = true; patchObj.autoWritten = true;
          patchObj.statusMsg = `Đã tự động ghi: ${wRes.path}`;
        } catch (e) { patchObj.statusMsg = `Lỗi tự ghi: ${e.message}`; }
      }
      patches.push(patchObj);
    }
    if (patches.length) {
      aiMsg.filePatches = patches;
      await dbPut("chats", chat).catch(() => {});
      if (patches.some(p => p.autoWritten)) {
        haptic("ok"); showToast(`Đã tự động ghi ${patches.filter(p => p.autoWritten).length} tệp vào Project "${proj.name}"`, "ok");
      }
    }
  };

  function buildMiniDiffHtml(oldText, newText) {
    const oldLines = oldText ? oldText.split("\n") : [];
    const newLines = newText ? newText.split("\n") : [];
    const out = [];
    if (!oldLines.length) {
      newLines.slice(0, 35).forEach(l => out.push(`<span class="v63-diff-add">+ ${esc(l)}</span>`));
      if (newLines.length > 35) out.push(`<span>... (+${newLines.length - 35} dòng mới)</span>`);
      return out.join("");
    }
    const maxL = Math.min(Math.max(oldLines.length, newLines.length), 60);
    for (let i = 0; i < maxL; i++) {
      const a = oldLines[i], b = newLines[i];
      if (a === b) {
        if (i < 6 || (oldLines[i + 1] !== newLines[i + 1])) out.push(`<span>  ${esc(a ?? "")}</span>`);
      } else {
        if (a !== undefined) out.push(`<span class="v63-diff-del">- ${esc(a)}</span>`);
        if (b !== undefined) out.push(`<span class="v63-diff-add">+ ${esc(b)}</span>`);
      }
    }
    return out.join("") || `<span>(Nội dung không thay đổi)</span>`;
  }

  window.v63RenderFilePatchesHtml = function (msg) {
    const patches = msg?.filePatches || [];
    if (!patches.length) return "";
    return `<div class="v63-patch-wrap">${patches.map((p, idx) => `
      <div class="v63-patch-card">
        <div class="v63-patch-head">
          <span class="v63-patch-path">${esc(p.relPath)}</span>
          ${p.applied
            ? `<span class="tag-st st-active">${p.autoWritten ? "Đã tự ghi (Sandbox)" : "Đã áp dụng"}</span>`
            : `<button type="button" class="btn-p tap" style="height:30px;padding:0 12px;font-size:11.5px;" onclick="v63ApplyFilePatch('${esc(msg.id)}',${idx})">Áp dụng vào máy</button>`}
        </div>
        <div class="v63-diff-pre">${buildMiniDiffHtml(p.oldContent, p.newContent)}</div>
        ${p.statusMsg ? `<div style="padding:6px 12px;font-size:11.5px;color:var(--ok-ink);border-top:1px solid var(--rim);">${esc(p.statusMsg)}</div>` : ""}
      </div>`).join("")}</div>`;
  };

  window.v63ApplyFilePatch = async function (msgId, patchIdx) {
    const chat = S.chats.find(c => c.id === S.activeChatId);
    const msg = chat?.messages.find(m => m.id === msgId);
    const p = msg?.filePatches?.[patchIdx];
    if (!p) return;
    const proj = window.v63GetActiveProject();
    try {
      const res = await v63WriteLocalProjectFile(proj, p.relPath, p.newContent);
      p.applied = true;
      p.statusMsg = res.written === "download" ? `Đã tải xuống tệp: ${res.path}` : `Đã ghi trực tiếp: ${res.path}`;
      await dbPut("chats", chat).catch(() => {});
      renderMessages(); haptic("ok"); showToast(p.statusMsg, "ok");
    } catch (e) { haptic("err"); showToast("Lỗi ghi tệp: " + e.message, "err"); }
  };

  const _origProjFilesModal = window.v62OpenProjectFilesModal;
  window.v62OpenProjectFilesModal = function () {
    const proj = window.v63GetActiveProject();
    if (!proj) return window.v63OpenAntigravityFolderBrowser();
    if (typeof _origProjFilesModal === "function") _origProjFilesModal();
    const box = document.getElementById("modal-box");
    if (!box) return;
    const extra = document.createElement("div");
    extra.style.cssText = "margin-top:10px;padding-top:10px;border-top:1px solid var(--rim);display:flex;flex-direction:column;gap:8px;";
    extra.innerHTML = `
      ${proj.localPath ? `<div style="font-size:11.5px;font-family:var(--font-mono);color:var(--accent-ink);word-break:break-all;">📁 ${esc(proj.localPath)}</div>` : ""}
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn-s tap" style="flex:1;height:36px;font-size:12px;" onclick="v63OpenAntigravityFolderBrowser('${esc(proj.localPath || "")}')">Đổi thư mục máy (Antigravity)</button>
      </div>
      <div class="s-row" style="padding:8px 2px;" onclick="v63ToggleProjectWriteMode('${esc(proj.id)}')">
        <span style="font-size:12.5px;"><b>Tự ghi file trong Sandbox Project</b><br/><span style="font-size:11px;color:var(--ink-3);">${proj.writeMode === "auto" ? "Đang bật: AI tự ghi trong thư mục Project (1C)" : "Đang tắt: Hỏi duyệt Diff 1 chạm trước khi ghi (1B)"}</span></span>
        <div id="v63-sw-write" class="sw ${proj.writeMode === "auto" ? "on" : ""}"></div>
      </div>
      <div style="display:flex;gap:6px;">
        <input id="v63-grep-in" class="field" style="height:38px;min-height:38px;font-size:12.5px;" placeholder="Tìm nội dung toàn dự án (Grep hàm/biến)..." onkeydown="if(event.key==='Enter'){event.preventDefault();v63UiGrepNow();}" />
        <button type="button" class="btn-blue tap" style="height:38px;padding:0 13px;font-size:12px;" onclick="v63UiGrepNow()">Grep</button>
      </div>
      <div id="v63-grep-out" style="max-height:180px;overflow-y:auto;"></div>`;
    box.insertBefore(extra, box.lastElementChild || null);
  };

  window.v63ToggleProjectWriteMode = async function (projId) {
    const proj = (window.V62?.projects || []).find(p => p.id === projId);
    if (!proj) return;
    proj.writeMode = proj.writeMode === "auto" ? "confirm" : "auto";
    await dbPut("projects", proj).catch(() => {});
    haptic("switch");
    showToast(proj.writeMode === "auto" ? "Đã bật Tự ghi file trong Sandbox Project" : "Đã chuyển về chế độ Duyệt Diff 1 chạm", "ok");
    window.v62OpenProjectFilesModal();
  };

  window.v63UiGrepNow = async function () {
    const proj = window.v63GetActiveProject();
    const q = document.getElementById("v63-grep-in")?.value?.trim();
    const out = document.getElementById("v63-grep-out");
    if (!proj || !q || !out) return;
    out.innerHTML = `<div style="font-size:12px;color:var(--ink-3);padding:6px;">Đang quét Grep toàn thư mục...</div>`;
    const res = await window.v63RunProjectGrep(proj, q);
    if (!res.matches?.length) {
      out.innerHTML = `<div style="font-size:12px;color:var(--ink-3);padding:6px;">Không tìm thấy "${esc(q)}" (đã quét ${res.scannedFiles} tệp).</div>`;
      return;
    }
    out.innerHTML = `<div style="font-size:11px;color:var(--ok-ink);margin-bottom:4px;">Tìm thấy ${res.matches.length} kết quả (quét ${res.scannedFiles} tệp):</div>` +
      res.matches.map(m => `<div class="v63-grep-row" onclick="v63InsertGrepPrompt('${esc(m.relPath)}',${m.line})">
        <strong style="font-family:var(--font-mono);color:var(--accent-ink);">${esc(m.relPath)}:${m.line}</strong>
        <span style="font-family:var(--font-mono);color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.snippet)}</span>
      </div>`).join("");
  };

  window.v63InsertGrepPrompt = function (relPath, line) {
    const ta = document.getElementById("prompt-in");
    if (ta) { ta.value = (ta.value ? ta.value + " " : "") + `Xem giúp tệp ${relPath} dòng ${line}: `; }
    closeModal();
    if (ta) ta.focus();
  };

  /* =========================================================================
     2. SELF-MODEL DIRECT FILE/IMAGE/REPO READING (2B) + OPTIONAL ECONOMY TOGGLE
     ========================================================================= */
  window.digestActiveReposForQuery = async function (repoSkills, queryText, mainModel) {
    const rawCombined = (repoSkills || []).map(sk => retrieveCompactRepoContext(sk, queryText)).join("\n\n");
    if (!S.cfg?.economyFileFilter) {
      if (rawCombined.length <= 140000) return rawCombined;
      try {
        const r = await apiFetch("/ai/digest", {
          method: "POST",
          body: {
            readerModelId: mainModel?.id || S.cfg.selectedModel || "gpt-6.2-sol",
            instruction: `Người dùng hỏi: "${(queryText || "").slice(0, 300)}". Trích xuất đúng các phần liên quan nhất từ kho mã nguồn.`,
            content: rawCombined
          }
        });
        if (r.ok) { const d = await r.json(); if (d.digest) return d.digest; }
      } catch {}
      return rawCombined.slice(0, 140000);
    }
    if (rawCombined.length > 2200) {
      try {
        const r = await apiFetch("/ai/digest", {
          method: "POST",
          body: {
            readerModelId: S.cfg.repoReaderModel || "gpt-6.2-sol",
            instruction: `Người dùng hỏi: "${(queryText || "").slice(0, 300)}". Rút gọn đúng kiến thức, tên hàm, quy tắc cần thiết từ Repo.`,
            content: rawCombined
          }
        });
        if (r.ok) { const d = await r.json(); if (d.digest) return `NGỮ CẢNH REPO (CHẾ ĐỘ TIẾT KIỆM):\n${d.digest}`; }
      } catch {}
    }
    return rawCombined;
  };

  const _origChatOptsV63 = window.v60OpenChatOptionsSheet;
  window.v60OpenChatOptionsSheet = function () {
    if (typeof _origChatOptsV63 === "function") _origChatOptsV63();
    const box = document.getElementById("modal-box");
    if (!box) return;
    const econ = Boolean(S.cfg?.economyFileFilter);
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div style="font-size:12px;color:var(--ink-3);margin:10px 0 6px;">Chế độ đọc tệp &amp; ảnh (2B)</div>
      <div class="cx-group-card">
        <div class="cx-row" style="cursor:pointer;" onclick="v63ToggleEconomyFilter()">
          <div style="flex:1;min-width:0;">
            <div style="font-weight:500;">Chế độ tiết kiệm lọc tệp lớn</div>
            <div style="font-size:12px;color:var(--ink-3);">${econ ? "Đang bật: Dùng model nhẹ lọc bớt tệp dài" : "Đang tắt (Mặc định): Model đang chọn tự đọc nguyên vẹn 100%"}</div>
          </div>
          <div class="sw ${econ ? "on" : ""}"></div>
        </div>
      </div>`;
    box.appendChild(wrap);
  };

  window.v63ToggleEconomyFilter = function () {
    S.cfg.economyFileFilter = !S.cfg.economyFileFilter;
    dbPut("kv", S.cfg).catch(() => {});
    haptic("switch");
    showToast(S.cfg.economyFileFilter ? "Đã bật Chế độ tiết kiệm lọc tệp lớn" : "Mặc định: Model đang chọn sẽ tự đọc trực tiếp 100%", "ok");
    window.v60OpenChatOptionsSheet();
  };

  /* =========================================================================
     3. UNIFIED MULTI-PROVIDER MODEL EDITOR (3C) + MERGE FROM SCAN + CIRCUIT BREAKER HEALTH
     ========================================================================= */
  const ROUTE_TIERS = [["classic","Classic"],["pro","Pro"],["pro_max","Pro Max"],["ultra","Ultra"],["admin","Admin"]];

  function renderRoutesEditorRows() {
    const container = document.getElementById("v63-routes-list");
    if (!container) return;
    const provs = S.adminData?.config?.providers || [];
    container.innerHTML = V63.routeDrafts.map((rt, idx) => `
      <div class="v63-route-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <strong style="font-size:12.5px;">Nguồn #${idx + 1}</strong>
          <div style="display:flex;align-items:center;gap:6px;">
            <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" ${rt.enabled !== false ? "checked" : ""} onchange="V63.routeDrafts[${idx}].enabled=this.checked" /> Bật</label>
            ${V63.routeDrafts.length > 1 ? `<button type="button" class="mini-act tap" onclick="V63.routeDrafts.splice(${idx},1);v63RefreshRouteDraftsUi()">${ICON_X}</button>` : ""}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <div>
            <label class="f-lbl" style="margin-top:0;">Nhà cung cấp</label>
            <select class="field" style="height:38px;min-height:38px;font-size:12.5px;" onchange="V63.routeDrafts[${idx}].provider_id=this.value">
              ${provs.map(p => `<option value="${esc(p.id)}" ${rt.provider_id === p.id ? "selected" : ""}>${esc(p.name)} (${esc(p.id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="f-lbl" style="margin-top:0;">Model ID bên nguồn này</label>
            <input class="field" style="height:38px;min-height:38px;font-size:12px;font-family:var(--font-mono);" value="${esc(rt.upstream_model || "")}" oninput="V63.routeDrafts[${idx}].upstream_model=this.value.trim()" placeholder="claude-opus-5-5" />
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <div>
            <label class="f-lbl" style="margin-top:0;">Ưu tiên (1 = chạy trước)</label>
            <input type="number" min="1" max="10" class="field num" style="height:36px;min-height:36px;font-size:12.5px;" value="${rt.priority || (idx + 1)}" oninput="V63.routeDrafts[${idx}].priority=Math.max(1,Number(this.value)||1)" />
          </div>
          <div>
            <label class="f-lbl" style="margin-top:0;">Trọng số luân chuyển (%)</label>
            <input type="number" min="1" max="100" class="field num" style="height:36px;min-height:36px;font-size:12.5px;" value="${rt.weight || 50}" oninput="V63.routeDrafts[${idx}].weight=Math.max(1,Math.min(100,Number(this.value)||50))" />
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11.5px;padding-top:2px;">
          ${ROUTE_TIERS.map(([tv, tl]) => `<label style="display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" ${(rt.tiers || []).includes(tv) ? "checked" : ""} onchange="v63ToggleRouteTier(${idx},'${tv}',this.checked)" /> ${tl}</label>`).join("")}
        </div>
      </div>`).join("");
  }
  window.v63RefreshRouteDraftsUi = renderRoutesEditorRows;

  window.v63ToggleRouteTier = function (idx, tier, checked) {
    const rt = V63.routeDrafts[idx]; if (!rt) return;
    rt.tiers = Array.isArray(rt.tiers) ? rt.tiers : [];
    if (checked && !rt.tiers.includes(tier)) rt.tiers.push(tier);
    if (!checked) rt.tiers = rt.tiers.filter(x => x !== tier);
  };

  window.v63AddEmptyRouteRow = function () {
    const provs = S.adminData?.config?.providers || [];
    const mapped = document.getElementById("em-map")?.value?.trim() || "gpt-6.2-sol";
    const nextProv = provs[V63.routeDrafts.length % Math.max(1, provs.length)]?.id || "fosta";
    V63.routeDrafts.push({
      provider_id: nextProv, upstream_model: mapped,
      tiers: ["classic", "pro", "pro_max", "ultra", "admin"],
      priority: V63.routeDrafts.length + 1, weight: 50, enabled: true
    });
    renderRoutesEditorRows();
  };

  window.adminEditModelModal = function (idx) {
    const provs = S.adminData?.config?.providers || [];
    const m = idx !== null && idx !== undefined ? S.adminData.config.models[idx] : null;
    const isEdit = Boolean(m);
    const tierLimits = S.adminData?.config?.tier_limits || {};

    if (m && Array.isArray(m.routes) && m.routes.length) {
      V63.routeDrafts = JSON.parse(JSON.stringify(m.routes));
    } else {
      const defMap = m?.mapped || "";
      V63.routeDrafts = [{
        provider_id: m?.provider_id || provs[0]?.id || "fosta",
        upstream_model: defMap,
        tiers: ["classic", "pro", "pro_max", "ultra", "admin"],
        priority: 1, weight: 100, enabled: true
      }];
      if (m?.vip_provider_id && m.vip_provider_id !== m.provider_id) {
        V63.routeDrafts.unshift({
          provider_id: m.vip_provider_id, upstream_model: defMap,
          tiers: ["pro_max", "ultra", "admin"], priority: 1, weight: 100, enabled: true
        });
        V63.routeDrafts[1].priority = 2;
      }
    }

    openModal(`<h3 style="font-size:17px;font-weight:600;margin-bottom:6px;">${isEdit ? "Chỉnh sửa Model & Gộp đa nguồn API" : "Thêm Model AI Gộp"}</h3>
      <label class="f-lbl">Tên hiển thị duy nhất cho khách</label><input id="em-title" class="field" value="${esc(m?.title || "")}" placeholder="Claude Opus 5.5" />
      <label class="f-lbl">Model ID chuẩn nội bộ</label><input id="em-map" class="field" value="${esc(m?.mapped || "")}" placeholder="claude-opus-5-5" ${m?.id === "auto" ? "readonly" : ""} />
      <label class="f-lbl">Mô tả phụ</label><input id="em-sub" class="field" value="${esc(m?.sub || "")}" placeholder="Suy luận rất mạnh · ×5.2" />
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div><label class="f-lbl">Hệ số nhân token (×)</label><input id="em-mult" type="text" inputmode="decimal" class="field num" value="${esc(String(m?.cost_multiplier ?? 1.2))}" /></div>
        <div><label class="f-lbl">Nhãn phụ (Badge)</label><input id="em-badge" class="field" value="${esc(m?.badge || "")}" placeholder="Phổ biến / Pro Max" /></div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px;">
        <div>
          <strong style="font-size:13.5px;">Luân chuyển nhiều nguồn API (Gộp 1 Model)</strong>
          <div style="font-size:11px;color:var(--ink-3);">Cùng mức ưu tiên sẽ chia tải theo Trọng số % · Lỗi tự trượt sang nguồn sau + Circuit Breaker 3p</div>
        </div>
        <button type="button" class="btn-blue tap" style="height:30px;padding:0 10px;font-size:11.5px;" onclick="v63AddEmptyRouteRow()">+ Thêm nguồn</button>
      </div>
      <div id="v63-routes-list"></div>

      <div class="s-row" style="margin-top:4px;" onclick="document.getElementById('em-fb').classList.toggle('on')">
        <span>Tự động trượt sang nguồn kế tiếp khi lỗi 402/429/5xx</span>
        <div id="em-fb" class="sw ${m?.auto_fallback !== false ? "on" : ""}"></div>
      </div>

      <label class="f-lbl">Cấp quyền hiển thị model này cho hạng Key</label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin:6px 0;font-size:13px;">
        ${TIER_OPTIONS.map(([v, l]) => {
          const has = isEdit ? (tierLimits[v]?.allowed_models || []).includes(m.id) : (v === "pro_max" || v === "ultra");
          return `<label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" class="em-t" value="${v}" ${has ? "checked" : ""} /> ${l}</label>`;
        }).join("")}
      </div>

      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
        <button type="button" class="btn-s tap" onclick="closeModal()">Hủy</button>
        <button type="button" class="btn-p tap" onclick="adminCommitEditModel(${isEdit ? idx : "null"})">${isEdit ? "Lưu cấu hình Gộp" : "Thêm Model"}</button>
      </div>`);
    renderRoutesEditorRows();
  };

  window.adminCommitEditModel = async function (idx) {
    const title = document.getElementById("em-title")?.value.trim();
    const mapped = document.getElementById("em-map")?.value.trim();
    if (!title || !mapped) return showToast("Nhập đủ Tên hiển thị và Model ID", "warn");
    const rawMult = String(document.getElementById("em-mult")?.value || "1.2").replace(",", ".");
    const mult = Math.max(0.1, Math.round((parseFloat(rawMult) || 1.2) * 100) / 100);
    const autoFb = document.getElementById("em-fb")?.classList.contains("on");
    let sub = document.getElementById("em-sub")?.value.trim() || "";
    const badge = document.getElementById("em-badge")?.value.trim() || "";
    if (sub && /×\d+(\.\d+)?/.test(sub)) sub = sub.replace(/×\d+(\.\d+)?/, "×" + mult);

    const routes = (V63.routeDrafts || []).filter(r => r.provider_id).map((r, i) => ({
      provider_id: r.provider_id,
      upstream_model: (r.upstream_model || mapped).trim(),
      tiers: Array.isArray(r.tiers) && r.tiers.length ? r.tiers : ["classic", "pro", "pro_max", "ultra", "admin"],
      priority: Math.max(1, Number(r.priority) || (i + 1)),
      weight: Math.max(1, Math.min(100, Number(r.weight) || 50)),
      enabled: r.enabled !== false
    }));
    if (!routes.length) return showToast("Cần ít nhất 1 nguồn API cho model này", "warn");

    const models = JSON.parse(JSON.stringify(S.adminData.config.models || []));
    const existing = idx !== null ? models[idx] : null;
    const id = existing ? existing.id : mapped.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
    const updated = {
      ...(existing || {}),
      id, title, short: title.slice(0, 18), sub: sub || `${mapped} · ×${mult}`, mapped,
      provider_id: routes[0].provider_id, vip_provider_id: routes.length > 1 ? routes[0].provider_id : "",
      routes, auto_fallback: autoFb, cost_multiplier: mult,
      cost_label: id === "auto" ? "" : ("×" + mult), badge,
      enabled: existing ? existing.enabled !== false : true
    };
    if (existing) models[idx] = updated;
    else {
      const dupIdx = models.findIndex(x => x.id === id);
      if (dupIdx >= 0) models[dupIdx].routes = [...(models[dupIdx].routes || []), ...routes];
      else models.push(updated);
    }

    const tl = JSON.parse(JSON.stringify(S.adminData.config.tier_limits || {}));
    const checkedTiers = [...document.querySelectorAll(".em-t:checked")].map(x => x.value);
    for (const [tv] of TIER_OPTIONS) {
      if (!tl[tv]) continue;
      const arr = new Set(tl[tv].allowed_models || []);
      if (checkedTiers.includes(tv)) arr.add(id); else arr.delete(id);
      tl[tv].allowed_models = [...arr];
    }

    const r = await apiFetch("/admin/config/save", { method: "POST", body: { models, tier_limits: tl } });
    if (r.ok) {
      closeModal(); haptic("ok");
      showToast(`Đã lưu Model "${title}" (${routes.length} nguồn luân chuyển)`, "ok");
      loadAdminData();
    } else showToast("Lỗi lưu model", "err");
  };

  const _origAdminBodyV63 = window.renderAdminBody;
  window.renderAdminBody = function () {
    if (typeof _origAdminBodyV63 === "function") _origAdminBodyV63();
    const d = S.adminData, box = document.getElementById("admin-body");
    if (!d || !box) return;

    if (S.adminTab === "api") {
      const stats = d.routeStats || [];
      const mods = d.config?.models || [];
      const now = Date.now();
      const tripped = stats.filter(s => Number(s.cooldown_until || 0) > now);

      if (stats.length) {
        const banner = document.createElement("div");
        banner.className = "card-item";
        banner.style.borderColor = tripped.length ? "var(--warn-rim)" : "var(--ok-rim)";
        banner.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <strong style="font-size:13.5px;">Sức khỏe Luân chuyển &amp; Circuit Breaker (${stats.length} tuyến)</strong>
          <button type="button" class="btn-s tap" style="height:28px;padding:0 10px;font-size:11.5px;" onclick="v63ResetRouteStats()">Reset Circuit Breaker</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;">
          ${stats.slice(0, 10).map(s => {
            const tot = (s.ok_count || 0) + (s.fail_count || 0);
            const pct = tot ? Math.round(((s.ok_count || 0) / tot) * 100) : 100;
            const coolSec = Math.max(0, Math.ceil((Number(s.cooldown_until || 0) - now) / 1000));
            return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">
              <span style="font-family:var(--font-mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.provider_id)} → ${esc(s.model_id)}</span>
              <span class="num" style="flex-shrink:0;color:${coolSec ? "var(--warn-ink)" : (pct >= 90 ? "var(--ok-ink)" : "var(--danger-ink)")};">${pct}% OK (${tot})${coolSec ? ` · Nghỉ ${coolSec}s` : ""}</span>
            </div>`;
          }).join("")}
        </div>`;
        box.insertBefore(banner, box.firstChild);
      }

      const cards = [...box.querySelectorAll(".card-item")];
      mods.forEach(m => {
        const activeRts = (m.routes || []).filter(r => r.enabled !== false);
        if (activeRts.length > 1) {
          const hit = cards.find(c => c.textContent.includes(m.title) && c.textContent.includes(m.mapped));
          const pill = hit?.querySelector(".pill-sub");
          if (pill) {
            const summary = activeRts.map(r => `${r.provider_id}(${r.weight}%)`).join(" + ");
            pill.textContent = `${activeRts.length} nguồn gộp: ${summary}`;
          }
        }
      });
    }

    if (S.adminTab === "billing") {
      const ad = d.config?.app_download || {};
      const card = document.createElement("div");
      card.className = "card-item";
      card.innerHTML = `<strong style="font-size:15px;display:block;margin-bottom:6px;">Phát hành &amp; Nút Tải App (Cài đặt + Landing Page)</strong>
        <label class="f-lbl">Link tải trực tiếp APK tùy chỉnh (để trống = tự lấy GitHub Releases mới nhất)</label>
        <input id="ad-apk-url" class="field" value="${esc(ad.apk_url || "")}" placeholder="https://github.com/.../releases/latest/download/API-AI.apk" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div><label class="f-lbl">GitHub Repo phát hành</label><input id="ad-gh-repo" class="field" value="${esc(ad.github_repo || META.repo || "bangnguyentx/BANG_GPT_plus")}" /></div>
          <div><label class="f-lbl">Ghi chú phiên bản (tùy chọn)</label><input id="ad-ver-note" class="field" value="${esc(ad.version_note || "")}" placeholder="VD: v6.4 — Effort Plasma &amp; Teamwork" /></div>
        </div>
        <button type="button" class="btn-p tap" style="width:100%;margin-top:10px;" onclick="v63SaveAppDownloadAndAll()">Lưu cấu hình Tải App &amp; Toàn bộ v6.4</button>`;
      box.appendChild(card);
    }
  };

  window.v63ResetRouteStats = async function () {
    const r = await apiFetch("/admin/route-stats/reset", { method: "POST" });
    if (r.ok) { haptic("ok"); showToast("Đã reset toàn bộ Circuit Breaker & thống kê tuyến", "ok"); loadAdminData(); }
  };

  window.v63SaveAppDownloadAndAll = async function () {
    const app_download = {
      apk_url: document.getElementById("ad-apk-url")?.value?.trim() || "",
      github_repo: document.getElementById("ad-gh-repo")?.value?.trim() || META.repo || "bangnguyentx/BANG_GPT_plus",
      version_note: document.getElementById("ad-ver-note")?.value?.trim() || ""
    };
    await apiFetch("/admin/config/save", { method: "POST", body: { app_download } });
    if (typeof window.v60AdminSaveAllV6 === "function") await window.v60AdminSaveAllV6();
  };

  window.v63MergeScannedModelIntoExisting = function (providerId, upstreamModelId) {
    const mods = (S.adminData?.config?.models || []).filter(m => m.id !== "auto");
    openModal(`<h3 style="font-size:16px;font-weight:600;margin-bottom:6px;">Gộp nguồn vào Model có sẵn</h3>
      <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">Gộp <code>${esc(providerId)} / ${esc(upstreamModelId)}</code> thành 1 tuyến luân chuyển bên trong Model nào?</p>
      <select id="v63-merge-target" class="field">
        ${mods.map(m => `<option value="${esc(m.id)}">${esc(m.title)} (${esc(m.mapped)})</option>`).join("")}
      </select>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
        <button type="button" class="btn-s tap" onclick="closeModal()">Hủy</button>
        <button type="button" class="btn-p tap" onclick="v63CommitMergeRoute('${esc(providerId)}','${esc(upstreamModelId)}')">Gộp thành 1 Model</button>
      </div>`);
  };

  window.v63CommitMergeRoute = async function (providerId, upstreamModelId) {
    const targetId = document.getElementById("v63-merge-target")?.value;
    const models = JSON.parse(JSON.stringify(S.adminData?.config?.models || []));
    const m = models.find(x => x.id === targetId);
    if (!m) return;
    m.routes = Array.isArray(m.routes) && m.routes.length ? m.routes : [{ provider_id: m.provider_id || "fosta", upstream_model: m.mapped, tiers: ["classic","pro","pro_max","ultra","admin"], priority: 1, weight: 50, enabled: true }];
    m.routes.push({ provider_id: providerId, upstream_model: upstreamModelId, tiers: ["classic","pro","pro_max","ultra","admin"], priority: 1, weight: 50, enabled: true });
    const r = await apiFetch("/admin/config/save", { method: "POST", body: { models } });
    if (r.ok) {
      closeModal(); haptic("ok");
      showToast(`Đã gộp ${providerId}/${upstreamModelId} vào "${m.title}"!`, "ok");
      loadAdminData();
    }
  };

  const _origScanProvV63 = window.adminScanProviderModels;
  window.adminScanProviderModels = async function (providerId) {
    if (typeof _origScanProvV63 === "function") await _origScanProvV63(providerId);
    setTimeout(() => {
      const box = document.getElementById("modal-box");
      if (!box) return;
      box.querySelectorAll("button").forEach(btn => {
        const oc = btn.getAttribute("onclick") || "";
        const m = oc.match(/adminQuickImportModel\('([^']+)','([^']+)'/);
        if (m && !btn.dataset.v63MergedBtn) {
          btn.dataset.v63MergedBtn = "1";
          const mb = document.createElement("button");
          mb.type = "button"; mb.className = "btn-s tap";
          mb.style.cssText = "height:30px;padding:0 9px;font-size:11.5px;margin-left:4px;";
          mb.textContent = "Gộp";
          mb.onclick = () => window.v63MergeScannedModelIntoExisting(m[1], m[2]);
          btn.parentNode.insertBefore(mb, btn.nextSibling);
        }
      });
    }, 450);
  };

  /* =========================================================================
     4. SMART CROSS-PLATFORM "TẢI APP" IN SETTINGS & WEB LANDING (4C + 5B)
     ========================================================================= */
  const _origRenderSettingsV63 = window.renderCentrixSettingsPage;
  window.renderCentrixSettingsPage = function () {
    if (typeof _origRenderSettingsV63 === "function") _origRenderSettingsV63();
    const box = document.getElementById("settings-page-body");
    if (!box || box.querySelector("#v63-download-app-row")) return;
    const isApk = isNativeApk();
    const subTxt = isApk
      ? `Bản hiện tại v${META.verName || "6.4"} · Kiểm tra & tải bản mới`
      : (isIOS() ? "Cài ứng dụng lên màn hình chính iPhone/iPad" : "Tải file Android APK mới nhất về máy");

    const card = document.createElement("div");
    card.className = "cx-group-card";
    card.innerHTML = `<button type="button" id="v63-download-app-row" class="cx-row tap-soft" onclick="v63OpenDownloadApp()">
      <span class="cx-row-l">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <div>
          <div>${isApk ? "Cập nhật ứng dụng APK" : "Tải ứng dụng API AI"}</div>
          <div style="font-size:12px;color:var(--ink-3);">${esc(subTxt)}</div>
        </div>
      </span>
      <span class="cx-row-r"><span class="tag-st st-active">${isApk ? "APK" : (isIOS() ? "iOS" : "APK")}</span><span>›</span></span>
    </button>`;

    const groups = box.querySelectorAll(".cx-group-card");
    box.insertBefore(card, groups[groups.length - 1] || null);
  };

  window.v63OpenDownloadApp = async function () {
    haptic("tap");
    const dlCfg = window.V50?.publicAuthCfg?.appDownload || {};
    const customUrl = (dlCfg.apk_url || "").trim();
    const repo = (dlCfg.github_repo || META.repo || "bangnguyentx/BANG_GPT_plus").trim();
    const note = (dlCfg.version_note || "").trim();

    if (isIOS() && !isNativeApk()) {
      openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="font-size:17px;font-weight:600;margin:0;">Cài API AI lên iPhone / iPad</h3>
          <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
        </div>
        <p style="font-size:13px;color:var(--ink-2);line-height:1.55;margin-bottom:12px;">iOS không cài trực tiếp tệp <code>.apk</code>. Bạn chỉ cần 2 chạm để cài bản ứng dụng toàn màn hình mượt như App Store:</p>
        <div class="card-item" style="font-size:13px;line-height:1.6;">
          1. Bấm biểu tượng <b>Chia sẻ (↑)</b> ở thanh dưới cùng Safari.<br/>
          2. Kéo xuống chọn <b>Thêm vào MH chính (Add to Home Screen)</b> → <b>Thêm</b>.
        </div>
        <button type="button" class="btn-p tap" style="width:100%;margin-top:12px;" onclick="closeModal()">Đã hiểu</button>`);
      return;
    }

    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">${isNativeApk() ? "Tải bản cập nhật Android APK" : "Tải ứng dụng API AI"}</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
      </div>
      <div id="v63-dl-body" style="font-size:13px;color:var(--ink-2);padding:8px 0;">Đang tìm phiên bản APK mới nhất...</div>`);

    let apkUrl = customUrl, tagName = "", sizeText = "";
    if (!apkUrl && repo) {
      try {
        const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
        if (r.ok) {
          const rel = await r.json();
          tagName = (rel.tag_name || "").replace(/^v/i, "");
          const asset = (rel.assets || []).find(a => /\.apk$/i.test(a.name || ""));
          if (asset) { apkUrl = asset.browser_download_url; sizeText = fmtBytes(asset.size || 0); }
          else apkUrl = rel.html_url || `https://github.com/${repo}/releases/latest`;
        }
      } catch {}
    }
    if (!apkUrl) apkUrl = `https://github.com/${repo}/releases/latest`;

    const bodyEl = document.getElementById("v63-dl-body");
    if (!bodyEl) return;
    const isDesktop = !isAndroidWeb() && !isNativeApk();
    bodyEl.innerHTML = `
      <div class="card-item" style="background:var(--surface-0);margin-bottom:10px;">
        <div style="font-size:14px;font-weight:600;color:var(--ink);">API AI Android ${tagName ? `v${esc(tagName)}` : "Mới nhất"}</div>
        <div style="font-size:12.5px;color:var(--ink-2);margin-top:4px;line-height:1.5;">
          ${sizeText ? `Dung lượng: <b class="num">${esc(sizeText)}</b> · ` : ""}Hỗ trợ chạy nền, mở trực tiếp bộ nhớ máy <code>/storage/emulated/0/</code> và đăng nhập Google 1 chạm.
          ${note ? `<br/>${esc(note)}` : ""}
        </div>
      </div>
      <a class="btn-p tap" style="width:100%;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;height:46px;" href="${esc(apkUrl)}" target="_blank" rel="noopener">Tải xuống file APK ngay</a>
      ${isDesktop && V63.pwaPrompt ? `<button type="button" class="btn-s tap" style="width:100%;margin-top:8px;" onclick="v63InstallDesktopPwa()">Hoặc cài App Web lên máy tính (PWA)</button>` : ""}
      <button type="button" class="btn-s tap" style="width:100%;margin-top:8px;" onclick="closeModal()">Đóng</button>`;
  };

  window.v63InstallDesktopPwa = async function () {
    if (!V63.pwaPrompt) return;
    V63.pwaPrompt.prompt();
    try { await V63.pwaPrompt.userChoice; } catch {}
    V63.pwaPrompt = null;
    closeModal();
  };
})();
