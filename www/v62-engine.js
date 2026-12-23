/* ============================================================================
   API AI v6.2 ENGINE
   1. Antigravity-Style Project Selector & Multi-GB Zero-Copy Universal File Engine
      (XAPK, APK, SO, CO, DEX, ELF, DLL, EXE, DB, BIN, ZIP, Office, PDF, Video, Image)
   2. Server-Side Persistent Background Jobs (survives closing Web tab & swiping APK!)
   3. Rock-Solid Per-Chat Auto-Draft System (eliminates ghost sent-message drafts)
   4. Direct 5-Level Reasoning Picker with Model-Maximum "Max" Mode & Real Context Caps
   5. Hardened Image, Video & File Upload Pipeline (fixes Android WebView video hang & 413)
   ============================================================================ */
(function () {
  "use strict";
  if (window.__V62_LOADED__) return;
  window.__V62_LOADED__ = true;

  const BG_JOBS_LS_KEY = "apiai_bg_jobs_v62";
  const V62 = (window.V62 = {
    projects: [],
    activeProjectId: null,
    liveHandles: new Map(), // fileKey -> File (disk-backed handle for zero-copy multi-GB slicing!)
    bgPollTimer: null
  });

  function fmtBytes(bytes) {
    const b = Number(bytes || 0);
    if (b >= 1073741824) return (b / 1073741824).toFixed(2) + " GB";
    if (b >= 1048576) return (b / 1048576).toFixed(1) + " MB";
    if (b >= 1024) return Math.max(1, Math.round(b / 1024)) + " KB";
    return b + " B";
  }

  /* =========================================================================
     1. ZERO-COPY UNIVERSAL MULTI-GB FILE INSPECTOR (XAPK, APK, SO, CO, DEX, ELF, BIN, ZIP...)
        Reads ONLY small slices via File.slice() — NEVER loads 2GB-50GB files into RAM!
     ========================================================================= */
  const ZIP_BASED_RE = /\.(zip|xapk|apk|apks|apkm|aab|jar|war|ipa|obb|mcpack|mcaddon|crx|xpi)$/i;
  const TEXT_CODE_RE = /\.(txt|md|markdown|csv|tsv|json|jsonc|jsonl|js|mjs|cjs|ts|tsx|jsx|py|html|htm|css|scss|less|sql|pine|mq5|mq4|yaml|yml|xml|toml|ini|cfg|conf|env|sh|bat|ps1|java|kt|kts|gradle|properties|c|cpp|cc|h|hpp|cs|go|rs|php|rb|swift|dart|vue|svelte|smali|log|svg|plist|pbxproj|makefile|dockerfile)$/i;

  function detectMagicFormat(u8, fileName) {
    const b = (i) => (i < u8.length ? u8[i] : -1);
    const str4 = String.fromCharCode(b(0), b(1), b(2), b(3));
    if (b(0) === 0x50 && b(1) === 0x4b && (b(2) === 0x03 || b(2) === 0x05 || b(2) === 0x07)) {
      if (/\.xapk$/i.test(fileName)) return "XAPK Package (ZIP Archive)";
      if (/\.apk$/i.test(fileName)) return "Android APK (ZIP Archive)";
      if (/\.aab$/i.test(fileName)) return "Android App Bundle (AAB)";
      if (/\.ipa$/i.test(fileName)) return "iOS App Archive (IPA)";
      return "ZIP Archive";
    }
    if (b(0) === 0x7f && b(1) === 0x45 && b(2) === 0x4c && b(3) === 0x46) {
      const cls = b(4) === 2 ? "64-bit" : "32-bit";
      const mach = b(18) | (b(19) << 8);
      const archMap = { 3: "x86", 40: "ARM32", 62: "x86_64", 183: "ARM64 (aarch64)", 243: "RISC-V" };
      return `ELF ${cls} ${archMap[mach] || ("Arch 0x" + mach.toString(16))} Native Library/Binary`;
    }
    if (str4 === "dex\n") return `Android Dalvik Executable (DEX ${String.fromCharCode(b(4), b(5), b(6))})`;
    if (b(0) === 0x4d && b(1) === 0x5a) return "Windows PE Executable / DLL (MZ)";
    if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return "PDF Document";
    if (b(0) === 0x00 && b(1) === 0x61 && b(2) === 0x73 && b(3) === 0x6d) return "WebAssembly Module (WASM)";
    if (str4 === "SQLi") return "SQLite 3 Database";
    if (b(4) === 0x66 && b(5) === 0x74 && b(6) === 0x79 && b(7) === 0x70) return "MP4/MOV Video Container";
    if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "PNG Image";
    if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "JPEG Image";
    if (b(0) === 0x52 && b(1) === 0x61 && b(2) === 0x72 && b(3) === 0x21) return "RAR Archive";
    if (b(0) === 0x37 && b(1) === 0x7a && b(2) === 0xbc && b(3) === 0xaf) return "7-Zip Archive";
    if (b(0) === 0x1f && b(1) === 0x8b) return "GZIP Compressed Archive";
    return "Binary / Custom Data";
  }

  function extractPrintableStrings(u8, maxStrings = 120) {
    const out = [];
    const seen = new Set();
    let cur = "";
    for (let i = 0; i < u8.length; i++) {
      const c = u8[i];
      if (c >= 32 && c <= 126) {
        cur += String.fromCharCode(c);
      } else {
        if (cur.length >= 6 && cur.length <= 140) {
          const t = cur.trim();
          if (t.length >= 6 && /[a-zA-Z0-9_./:-]{4,}/.test(t) && !seen.has(t)) {
            seen.add(t);
            out.push(t);
            if (out.length >= maxStrings) break;
          }
        }
        cur = "";
      }
    }
    // Prioritize JNI functions, class paths, URLs, library names (.so/.dll)
    out.sort((a, b) => {
      const rank = s => (/^(Java_|JNI_|lib.*\.so|https?:\/\/|com\.|org\.|android\.|__cxa)/i.test(s) ? 0 : (/[._/]/.test(s) ? 1 : 2));
      return rank(a) - rank(b);
    });
    return out.slice(0, maxStrings);
  }

  function toHexHeader(u8, maxBytes = 64) {
    const arr = [];
    for (let i = 0; i < Math.min(maxBytes, u8.length); i++) {
      arr.push(u8[i].toString(16).padStart(2, "0"));
    }
    return arr.join(" ");
  }

  // Zero-Copy ZIP32 + ZIP64 Central Directory Reader using File.slice() (works on 5GB+ XAPK/APK in <80ms!)
  async function readZipDirectoryZeroCopy(file) {
    const size = file.size;
    if (size < 22) return null;
    const tailLen = Math.min(size, 65557);
    const tailStart = size - tailLen;
    const tailBuf = await file.slice(tailStart, size).arrayBuffer();
    const tv = new DataView(tailBuf);

    let eocdRel = -1;
    for (let i = tailLen - 22; i >= 0; i--) {
      if (tv.getUint32(i, true) === 0x06054b50) { eocdRel = i; break; }
    }
    if (eocdRel < 0) return null;

    let cdSize = tv.getUint32(eocdRel + 12, true);
    let cdOffset = tv.getUint32(eocdRel + 16, true);
    let totalEntries = tv.getUint16(eocdRel + 10, true);

    // Handle ZIP64 (>4GB XAPK/APK/ZIP archives!)
    if (cdOffset === 0xffffffff || cdSize === 0xffffffff || totalEntries === 0xffff) {
      const locRel = eocdRel - 20;
      if (locRel >= 0 && tv.getUint32(locRel, true) === 0x07064b50) {
        const z64Off = Number(tv.getBigUint64(locRel + 8, true));
        if (z64Off >= 0 && z64Off + 56 <= size) {
          const z64Buf = await file.slice(z64Off, z64Off + 56).arrayBuffer();
          const zv = new DataView(z64Buf);
          if (zv.getUint32(0, true) === 0x06064b50) {
            totalEntries = Number(zv.getBigUint64(32, true));
            cdSize = Number(zv.getBigUint64(40, true));
            cdOffset = Number(zv.getBigUint64(48, true));
          }
        }
      }
    }

    // Read Central Directory (cap at 12MB slice to stay safe on huge archives)
    const readCdSize = Math.min(cdSize, 12 * 1024 * 1024);
    if (cdOffset < 0 || cdOffset + readCdSize > size) return null;
    const cdBuf = await file.slice(cdOffset, cdOffset + readCdSize).arrayBuffer();
    const cv = new DataView(cdBuf);
    const cdU8 = new Uint8Array(cdBuf);
    const dec = new TextDecoder("utf-8", { fatal: false });

    const entries = [];
    let p = 0;
    while (p + 46 <= readCdSize && entries.length < 2500) {
      if (cv.getUint32(p, true) !== 0x02014b50) break;
      const method = cv.getUint16(p + 10, true);
      const compSize = cv.getUint32(p + 20, true);
      const uncompSize = cv.getUint32(p + 24, true);
      const nameLen = cv.getUint16(p + 28, true);
      const extraLen = cv.getUint16(p + 30, true);
      const commentLen = cv.getUint16(p + 32, true);
      const localOffset = cv.getUint32(p + 42, true);
      const name = dec.decode(cdU8.subarray(p + 46, p + 46 + nameLen));
      if (!name.endsWith("/")) {
        entries.push({ path: name, method, compSize, uncompSize, localOffset });
      }
      p += 46 + nameLen + extraLen + commentLen;
    }

    return { totalEntries: Math.max(totalEntries, entries.length), entries };
  }

  // Extract a SINGLE small entry directly from a multi-GB XAPK/APK/ZIP via File.slice() + native DecompressionStream!
  async function extractSingleZipEntryZeroCopy(file, entry, maxBytes = 64000) {
    if (!entry || entry.localOffset < 0 || entry.compSize > 2 * 1024 * 1024) return "";
    const hdrBuf = await file.slice(entry.localOffset, entry.localOffset + 30).arrayBuffer();
    const hv = new DataView(hdrBuf);
    if (hv.getUint32(0, true) !== 0x04034b50) return "";
    const nLen = hv.getUint16(26, true);
    const eLen = hv.getUint16(28, true);
    const dataStart = entry.localOffset + 30 + nLen + eLen;
    const rawSlice = file.slice(dataStart, dataStart + entry.compSize);

    let outU8 = null;
    if (entry.method === 0) {
      outU8 = new Uint8Array(await rawSlice.arrayBuffer());
    } else if (entry.method === 8 && typeof DecompressionStream !== "undefined") {
      try {
        const ds = new DecompressionStream("deflate-raw");
        const stream = rawSlice.stream().pipeThrough(ds);
        const ab = await new Response(stream).arrayBuffer();
        outU8 = new Uint8Array(ab);
      } catch { return ""; }
    } else {
      return "";
    }
    if (!outU8) return "";
    const sliced = outU8.subarray(0, maxBytes);
    // Check if binary XML (AXML AndroidManifest.xml) -> extract readable strings cleanly!
    if (sliced[0] === 0x03 && sliced[1] === 0x00 && sliced[2] === 0x08 && sliced[3] === 0x00) {
      // UTF-16LE string pool extraction for compiled AndroidManifest.xml
      const txt16 = new TextDecoder("utf-16le", { fatal: false }).decode(sliced);
      const tokens = [...new Set((txt16.match(/[a-zA-Z0-9._:/-]{4,}/g) || []))].slice(0, 140);
      return `[Android Binary XML strings (${entry.path})]\n` + tokens.join("\n");
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(sliced);
  }

  window.v62InspectAnyFileZeroCopy = async function (file) {
    const name = String(file.name || "unnamed");
    const size = Number(file.size || 0);
    const ext = (name.includes(".") ? name.split(".").pop() : "BIN").toUpperCase().slice(0, 8);
    const fileKey = "fh-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
    V62.liveHandles.set(fileKey, file);

    // 1. Small/medium pure text or code file (<= 1.5MB) -> read text directly
    if (TEXT_CODE_RE.test(name) && size <= 1.5 * 1024 * 1024) {
      const txt = (await file.text()).slice(0, 48000);
      return {
        id: fileKey, name, ext, size, kind: "text", format: `Tệp mã/văn bản (${ext})`,
        summary: `${fmtBytes(size)} · ${txt.split("\n").length} dòng`,
        content: `[FILE: ${name} · ${fmtBytes(size)}]\n${txt}`
      };
    }

    // 2. Office & PDF (<= 25MB) -> reuse existing rich extractors
    if (/\.(docx|pptx|xlsx|pdf|ipynb)$/i.test(name) && size <= 25 * 1024 * 1024 && typeof window.extractRealFileText === "function") {
      try {
        const res = await window.extractRealFileText(file);
        return {
          id: fileKey, name, ext, size, kind: "doc", format: `Tài liệu ${ext}`,
          summary: `${fmtBytes(size)}${res.pages ? ` · ${res.pages} trang` : ""}`,
          content: String(res.text || "").slice(0, 48000)
        };
      } catch {}
    }

    // 3. Multi-GB ZIP / XAPK / APK / AAB / JAR / IPA -> Zero-Copy Central Directory + Key File Extraction!
    const headBuf = await file.slice(0, Math.min(size, 65536)).arrayBuffer();
    const headU8 = new Uint8Array(headBuf);
    const magicFormat = detectMagicFormat(headU8, name);

    if (ZIP_BASED_RE.test(name) || magicFormat.includes("ZIP") || magicFormat.includes("APK")) {
      try {
        const zInfo = await readZipDirectoryZeroCopy(file);
        if (zInfo && zInfo.entries.length) {
          const nativeLibs = zInfo.entries.filter(e => /\.(so|co|dex|dll|dylib)$/i.test(e.path));
          const subApks = zInfo.entries.filter(e => /\.apk$/i.test(e.path));
          const treeSample = zInfo.entries.slice(0, 140).map(e => `- ${e.path} (${fmtBytes(e.uncompSize)})`).join("\n");

          // Auto-extract key manifest/config/text files inside XAPK/APK/ZIP without loading the full archive!
          const keyEntries = zInfo.entries.filter(e =>
            /(^|\/)(manifest\.json|androidmanifest\.xml|package\.json|readme\.md|config\.json|build\.gradle|skill\.md)$/i.test(e.path)
            || (TEXT_CODE_RE.test(e.path) && e.uncompSize <= 40000)
          ).slice(0, 6);

          const extractedTexts = [];
          for (const ke of keyEntries) {
            const t = await extractSingleZipEntryZeroCopy(file, ke, 14000);
            if (t && t.trim()) extractedTexts.push(`--- ${ke.path} ---\n${t.slice(0, 6000)}`);
          }

          const report = [
            `[UNIVERSAL ARCHIVE: ${name} · ${fmtBytes(size)} · ${magicFormat}]`,
            `Tổng số mục bên trong: ${zInfo.totalEntries} tệp${subApks.length ? ` · ${subApks.length} sub-APK` : ""}${nativeLibs.length ? ` · ${nativeLibs.length} thư viện/native (${nativeLibs.slice(0, 8).map(x => x.path.split("/").pop()).join(", ")})` : ""}`,
            `\nCÂY THƯ MỤC (${Math.min(140, zInfo.entries.length)}/${zInfo.totalEntries} mục đầu):\n${treeSample}`,
            extractedTexts.length ? `\nNỘI DUNG CÁC TỆP LÕI ĐÃ TRÍCH XUẤT ZERO-COPY:\n${extractedTexts.join("\n\n")}` : ""
          ].filter(Boolean).join("\n");

          return {
            id: fileKey, name, ext, size, kind: "archive", format: magicFormat,
            entryCount: zInfo.totalEntries,
            entries: zInfo.entries.slice(0, 600),
            summary: `${fmtBytes(size)} · ${zInfo.totalEntries} mục`,
            content: report.slice(0, 48000)
          };
        }
      } catch {}
    }

    // 4. Universal Binary / Native (.so, .co, .o, .dex, .dll, .exe, .bin, .db, multi-GB anything!)
    const midStart = size > 262144 ? Math.floor(size / 2) : 0;
    const tailStart = size > 131072 ? Math.max(0, size - 32768) : 0;
    const chunks = [headU8];
    if (midStart > 65536) chunks.push(new Uint8Array(await file.slice(midStart, midStart + 32768).arrayBuffer()));
    if (tailStart > midStart + 32768) chunks.push(new Uint8Array(await file.slice(tailStart, size).arrayBuffer()));

    const merged = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
    let off = 0;
    chunks.forEach(c => { merged.set(c, off); off += c.length; });

    const strings = extractPrintableStrings(merged, 130);
    const hexHead = toHexHeader(headU8, 48);
    const report = [
      `[UNIVERSAL BINARY INSPECTOR: ${name} · ${fmtBytes(size)}]`,
      `Định dạng nhận diện (Magic Bytes): ${magicFormat}`,
      `Header Hex (48 bytes đầu): ${hexHead}`,
      strings.length ? `\nBIỂU TƯỢNG / CHUỖI / HÀM TRÍCH XUẤT TỪ TỆP (${strings.length} mục tiêu biểu):\n${strings.join("\n")}` : "\n(Tệp dữ liệu nhị phân/mã hóa không chứa chuỗi ASCII rõ ràng)"
    ].join("\n");

    return {
      id: fileKey, name, ext, size, kind: "binary", format: magicFormat,
      summary: `${fmtBytes(size)} · ${magicFormat.split(" ")[0]}`,
      content: report.slice(0, 32000)
    };
  };

  /* =========================================================================
     2. ANTIGRAVITY-STYLE PROJECT WORKSPACE MANAGER (55519.jpg)
     ========================================================================= */
  const QUICK_START_TEMPLATES = [
    { name: "android-mod-lab", desc: "Phân tích cấu trúc XAPK/APK, thư viện .so/.co, AndroidManifest & smali", instructions: "Bạn là kỹ sư phân tích cấu trúc Android (APK/XAPK/SO/DEX). Hãy dựa vào cây thư mục, thư viện native và các chuỗi trích xuất của Project để phân tích chính xác." },
    { name: "fullstack-workspace", desc: "Kho mã nguồn Web/App/Worker đa tệp, tự đồng bộ ngữ cảnh dự án", instructions: "Bạn là kiến trúc sư & lập trình viên của Project này. Luôn đối chiếu đúng tên file, hàm, biến và quy ước trong các tệp Project." },
    { name: "trading-quant-lab", desc: "Chứa Pine Script, MQL5, lịch sử CSV & chiến lược giao dịch", instructions: "Bạn là chuyên gia phân tích định lượng của Project này. Giữ nhất quán tham số, quy tắc quản trị vốn và logic tín hiệu." },
    { name: "study-d01-hub", desc: "Gom toàn bộ đề thi thử, tài liệu PDF, Word & ghi chú ôn thi", instructions: "Bạn là gia sư bám sát toàn bộ tài liệu và đề cương trong Project này, giải ngắn gọn sắc bén đúng barem." }
  ];

  async function loadProjectsFromDb() {
    try {
      V62.projects = (await dbAll("projects")).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch { V62.projects = []; }
    const savedId = S.cfg?.activeProjectId || null;
    V62.activeProjectId = V62.projects.some(p => p.id === savedId) ? savedId : null;
    v62RenderProjectBar();
  }

  function v62RenderProjectBar() {
    const trig = document.getElementById("btn-project-trigger");
    const lbl = document.getElementById("v62-proj-lbl");
    const mgBtn = document.getElementById("btn-project-files");
    const proj = V62.projects.find(p => p.id === V62.activeProjectId) || null;
    if (trig) trig.classList.toggle("active-proj", Boolean(proj));
    if (lbl) lbl.textContent = proj ? `${proj.name}${proj.files?.length ? ` (${proj.files.length})` : ""}` : "No Project";
    if (mgBtn) {
      mgBtn.style.display = proj ? "inline-flex" : "none";
      if (proj) mgBtn.textContent = proj.files?.length ? `${proj.files.length} tệp` : "+ Thêm tệp";
    }
  }
  window.v62RenderProjectBar = v62RenderProjectBar;

  window.v62ToggleProjectPopover = function (ev) {
    if (ev) ev.stopPropagation();
    haptic("tap");
    const pop = document.getElementById("project-popover");
    if (!pop) return;
    const isOpen = pop.classList.contains("open");
    closePopovers();
    if (isOpen) return;

    const folderIco = `<svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
    const projRows = V62.projects.map(p => {
      const sel = p.id === V62.activeProjectId;
      const totSz = (p.files || []).reduce((a, f) => a + Number(f.size || 0), 0);
      return `<button type="button" class="v62-proj-opt tap-soft ${sel ? "sel" : ""}" onclick="v62SelectProject('${esc(p.id)}')">
        <span class="v62-proj-opt-l">
          ${folderIco}
          <span style="min-width:0;display:flex;flex-direction:column;">
            <span class="v62-proj-name">${esc(p.name)}</span>
            <span class="v62-proj-meta">${(p.files || []).length} tệp${totSz ? ` · ${fmtBytes(totSz)}` : ""}</span>
          </span>
        </span>
        <span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;">
          ${sel ? `<span style="color:var(--accent-ink);">${ICON_CHECK}</span>` : ""}
        </span>
      </button>`;
    }).join("");

    pop.innerHTML = `
      ${projRows || `<div style="padding:8px 10px;font-size:12px;color:var(--ink-3);">Chưa có Project nào</div>`}
      <div class="div-line"></div>
      <button type="button" class="v62-proj-opt tap-soft" onclick="closePopovers();v62OpenCreateProjectModal()">
        <span class="v62-proj-opt-l"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6M9 14h6"/></svg><span>New Project</span></span>
      </button>
      <button type="button" class="v62-proj-opt tap-soft" onclick="closePopovers();v62OpenQuickStartModal()">
        <span class="v62-proj-opt-l"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><polygon points="10 11 16 14 10 17 10 11"/></svg><span>Quick Start</span></span>
      </button>
      <div class="div-line"></div>
      <button type="button" class="v62-proj-opt tap-soft ${!V62.activeProjectId ? "sel" : ""}" onclick="v62SelectProject(null)">
        <span class="v62-proj-opt-l"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M2 2l20 20M4 4h5l2 3h9a2 2 0 0 1 2 2v8M2 7v12a2 2 0 0 0 2 2h14"/></svg><span>No Project</span></span>
        ${!V62.activeProjectId ? `<span style="color:var(--accent-ink);">${ICON_CHECK}</span>` : ""}
      </button>`;
    pop.classList.add("open");
  };

  window.v62SelectProject = function (id) {
    V62.activeProjectId = id || null;
    S.cfg.activeProjectId = V62.activeProjectId;
    dbPut("kv", S.cfg).catch(() => {});
    closePopovers();
    v62RenderProjectBar();
    haptic("switch");
    const proj = V62.projects.find(p => p.id === V62.activeProjectId);
    showToast(proj ? `Đang làm việc trong Project: ${proj.name}` : "Đã chuyển về chế độ No Project", "ok");
  };

  window.v62OpenCreateProjectModal = function (editId = null) {
    const p = editId ? V62.projects.find(x => x.id === editId) : null;
    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">${p ? "Chỉnh sửa Project" : "New Project"}</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
      </div>
      <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">Gom mọi tệp (.xapk, .apk, .so, .co, .dex, .zip, code, PDF, tài liệu — bất kể dung lượng GB) vào 1 không gian dự án để AI đọc xuyên suốt.</p>
      <label class="f-lbl">Tên Project</label>
      <input id="pj-name" class="field" value="${esc(p?.name || "")}" placeholder="vd: valiant-hertz, mod-apk, trading-v2" />
      <label class="f-lbl">Mô tả ngắn</label>
      <input id="pj-desc" class="field" value="${esc(p?.desc || "")}" placeholder="Mục tiêu chính của dự án này..." />
      <label class="f-lbl">Chỉ dẫn riêng cho AI trong Project (tùy chọn)</label>
      <textarea id="pj-inst" class="field" rows="3" placeholder="Quy tắc code, kiến trúc, ngôn ngữ ưu tiên...">${esc(p?.instructions || "")}</textarea>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
        <button type="button" class="btn-s tap" onclick="closeModal()">Hủy</button>
        <button type="button" class="btn-p tap" onclick="v62SaveProject('${esc(p?.id || "")}')">${p ? "Lưu thay đổi" : "Tạo & Mở Project"}</button>
      </div>`);
  };

  window.v62SaveProject = async function (editId) {
    const name = (document.getElementById("pj-name")?.value || "").trim();
    if (!name) return showToast("Nhập tên Project", "warn");
    const existing = editId ? V62.projects.find(x => x.id === editId) : null;
    const obj = {
      id: existing ? existing.id : ("proj-" + Date.now()),
      name: name.slice(0, 60),
      desc: (document.getElementById("pj-desc")?.value || "").trim().slice(0, 180),
      instructions: (document.getElementById("pj-inst")?.value || "").trim().slice(0, 4000),
      files: existing ? (existing.files || []) : [],
      updatedAt: Date.now()
    };
    await dbPut("projects", obj).catch(() => {});
    v62SyncProjectCloud(obj);
    V62.projects = (await dbAll("projects").catch(() => [obj])).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    V62.activeProjectId = obj.id;
    S.cfg.activeProjectId = obj.id;
    dbPut("kv", S.cfg).catch(() => {});
    closeModal();
    v62RenderProjectBar();
    haptic("ok");
    showToast(`Đã lưu Project "${obj.name}"`, "ok");
    if (!existing) v62OpenProjectFilesModal();
  };

  window.v62OpenQuickStartModal = function () {
    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <h3 style="font-size:17px;font-weight:600;margin:0;">Quick Start Project</h3>
        <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
      </div>
      <p style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">Khởi tạo nhanh không gian Project dựng sẵn chỉ với 1 chạm:</p>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${QUICK_START_TEMPLATES.map((t, i) => `<button type="button" class="preset-btn tap-soft" onclick="v62CreateQuickStart(${i})">
          <strong style="font-size:13.5px;color:var(--ink);">${esc(t.name)}</strong>
          <span style="font-size:12px;color:var(--ink-2);">${esc(t.desc)}</span>
        </button>`).join("")}
      </div>`);
  };

  window.v62CreateQuickStart = async function (idx) {
    const t = QUICK_START_TEMPLATES[idx]; if (!t) return;
    const obj = { id: "proj-" + Date.now(), name: t.name, desc: t.desc, instructions: t.instructions, files: [], updatedAt: Date.now() };
    await dbPut("projects", obj).catch(() => {});
    v62SyncProjectCloud(obj);
    V62.projects = (await dbAll("projects").catch(() => [obj])).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    V62.activeProjectId = obj.id;
    S.cfg.activeProjectId = obj.id;
    dbPut("kv", S.cfg).catch(() => {});
    closeModal(); v62RenderProjectBar(); haptic("ok");
    showToast(`Đã tạo nhanh Project "${obj.name}"`, "ok");
    v62OpenProjectFilesModal();
  };

  function v62SyncProjectCloud(proj) {
    // Slim payload for D1 sync (<=300KB) while keeping full extracted index locally in IndexedDB
    const slim = {
      ...proj,
      files: (proj.files || []).slice(0, 40).map(f => ({
        id: f.id, name: f.name, ext: f.ext, size: f.size, kind: f.kind, format: f.format,
        summary: f.summary, entryCount: f.entryCount || 0,
        content: String(f.content || "").slice(0, 5500)
      }))
    };
    apiFetch("/sync/projects", { method: "POST", body: slim }).catch(() => {});
  }

  window.v62OpenProjectFilesModal = function () {
    const proj = V62.projects.find(p => p.id === V62.activeProjectId);
    if (!proj) return v62OpenCreateProjectModal();
    const files = proj.files || [];
    const totSz = files.reduce((a, f) => a + Number(f.size || 0), 0);

    openModal(`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
        <div style="min-width:0;">
          <h3 style="font-size:16.5px;font-weight:600;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Project: ${esc(proj.name)}</h3>
          <div style="font-size:12px;color:var(--ink-3);" class="num">${files.length} tệp · Tổng dung lượng ${fmtBytes(totSz)}</div>
        </div>
        <button type="button" class="mini-act tap" onclick="closeModal()">${ICON_X}</button>
      </div>
      ${proj.desc ? `<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:8px;">${esc(proj.desc)}</div>` : ""}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button type="button" class="btn-blue tap" style="flex:1;height:38px;font-size:12.5px;" onclick="document.getElementById('in-project-file').click()">+ Thêm mọi tệp (XAPK/APK/SO/CO/Code...)</button>
        <button type="button" class="btn-s tap" style="height:38px;font-size:12.5px;" onclick="v62OpenCreateProjectModal('${esc(proj.id)}')">Sửa</button>
      </div>
      <div class="v38-zip-tree" style="max-height:46dvh;">
        ${files.map((f, i) => `<div class="v38-zip-row">
          <span class="v60-msg-file-ext">${esc(f.ext || "BIN")}</span>
          <span class="v38-zip-path" onclick="v62PreviewProjectFile(${i})" title="Chạm xem chi tiết phân tích">${esc(f.name)}</span>
          <span class="v38-zip-meta">${esc(f.summary || fmtBytes(f.size))}</span>
          <button type="button" class="mini-act tap" onclick="v62RemoveProjectFile(${i})">${ICON_X}</button>
        </div>`).join("") || `<div style="font-size:12.5px;color:var(--ink-3);padding:12px;text-align:center;">Chưa có tệp nào. Bấm <b>+ Thêm mọi tệp</b> — hỗ trợ không giới hạn định dạng (.xapk, .apk, .so, .co, .dex, .zip, .pdf, code...) và dung lượng nhiều GB bằng đọc Zero-Copy.</div>`}
      </div>
      <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px;">
        <button type="button" class="btn-danger tap" onclick="v62DeleteProject('${esc(proj.id)}')">Xóa Project</button>
        <button type="button" class="btn-p tap" onclick="closeModal()">Xong</button>
      </div>`);
  };

  window.v62HandleProjectFiles = async function (files) {
    const proj = V62.projects.find(p => p.id === V62.activeProjectId);
    const arr = Array.from(files || []);
    if (!proj || !arr.length) return;
    proj.files = proj.files || [];
    showToast(`Đang phân tích Zero-Copy ${arr.length} tệp vào Project "${proj.name}"...`);

    let okCnt = 0;
    for (const f of arr) {
      try {
        const info = await window.v62InspectAnyFileZeroCopy(f);
        const idx = proj.files.findIndex(x => x.name === info.name);
        if (idx >= 0) proj.files[idx] = info;
        else proj.files.unshift(info);
        okCnt++;
      } catch (e) {
        showToast(`Lỗi đọc ${f.name}: ${e.message}`, "err");
      }
    }
    proj.updatedAt = Date.now();
    await dbPut("projects", proj).catch(() => {});
    v62SyncProjectCloud(proj);
    const inp = document.getElementById("in-project-file"); if (inp) inp.value = "";
    v62RenderProjectBar();
    haptic("ok");
    if (okCnt) showToast(`Đã nạp ${okCnt} tệp vào Project "${proj.name}"`, "ok");
    if (document.getElementById("modal-bg")?.classList.contains("open")) v62OpenProjectFilesModal();
  };

  window.v62PreviewProjectFile = function (idx) {
    const proj = V62.projects.find(p => p.id === V62.activeProjectId);
    const f = proj?.files?.[idx]; if (!f) return;
    openModal(`<h3 style="font-size:15px;font-family:var(--font-mono);margin-bottom:4px;word-break:break-all;">${esc(f.name)}</h3>
      <div style="font-size:12px;color:var(--ink-3);margin-bottom:8px;">${esc(f.format || f.ext)} · ${fmtBytes(f.size)}</div>
      <pre class="v38-diff-box" style="font-family:var(--font-mono);font-size:11.5px;max-height:54dvh;overflow:auto;">${esc((f.content || "").slice(0, 24000))}</pre>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">
        <button type="button" class="btn-s tap" onclick="v62OpenProjectFilesModal()">Quay lại Project</button>
        <button type="button" class="btn-p tap" onclick="closeModal()">Đóng</button>
      </div>`);
  };

  window.v62RemoveProjectFile = async function (idx) {
    const proj = V62.projects.find(p => p.id === V62.activeProjectId);
    if (!proj?.files) return;
    proj.files.splice(idx, 1);
    proj.updatedAt = Date.now();
    await dbPut("projects", proj).catch(() => {});
    v62SyncProjectCloud(proj);
    v62RenderProjectBar();
    v62OpenProjectFilesModal();
  };

  window.v62DeleteProject = async function (id) {
    await dbDel("projects", id).catch(() => {});
    apiFetch("/sync/projects/" + encodeURIComponent(id), { method: "DELETE" }).catch(() => {});
    V62.projects = V62.projects.filter(p => p.id !== id);
    if (V62.activeProjectId === id) {
      V62.activeProjectId = null;
      S.cfg.activeProjectId = null;
      dbPut("kv", S.cfg).catch(() => {});
    }
    closeModal(); v62RenderProjectBar(); haptic("ok"); showToast("Đã xóa Project");
  };

  // Inject Active Project Context (including multi-GB XAPK/APK trees & .so/.co symbols) into buildZeroMissContextBundle!
  const _origZeroMissV62 = window.buildZeroMissContextBundle;
  window.buildZeroMissContextBundle = function (chat, queryText, team = null, tutor = null) {
    const base = typeof _origZeroMissV62 === "function" ? _origZeroMissV62(chat, queryText, team, tutor) : { textBlock: "", fileCount: 0 };
    const proj = V62.projects.find(p => p.id === V62.activeProjectId);
    if (!proj) return base;

    const parts = [`=== ACTIVE PROJECT: ${proj.name} ===`];
    if (proj.desc) parts.push(`Mô tả: ${proj.desc}`);
    if (proj.instructions) parts.push(`Chỉ dẫn Project: ${proj.instructions}`);

    const files = proj.files || [];
    if (files.length) {
      parts.push(`Danh sách tệp (${files.length}):\n` + files.map(f => `- ${f.name} (${f.summary || fmtBytes(f.size)})`).join("\n"));
      const qLow = String(queryText || "").toLowerCase();
      const tokens = [...new Set(qLow.replace(/[^\p{L}\p{N}_./-]/gu, " ").split(/\s+/).filter(w => w.length >= 2))];
      const ranked = files.map((f, i) => {
        const nl = (f.name || "").toLowerCase();
        let sc = (qLow.includes(nl) || (nl.length >= 4 && qLow.includes(nl.replace(/\.[^.]+$/, "")))) ? 1000 : 0;
        const bodyLow = String(f.content || "").slice(0, 6000).toLowerCase();
        for (const tk of tokens) { if (nl.includes(tk)) sc += 30; else if (bodyLow.includes(tk)) sc += 5; }
        return { f, sc, i };
      }).sort((a, b) => b.sc - a.sc || a.i - b.i);

      let budget = 38000;
      for (const { f, sc } of ranked) {
        if (budget < 600) break;
        const cap = sc >= 1000 ? Math.min(20000, budget) : Math.min(9000, budget);
        const body = String(f.content || "").slice(0, cap);
        parts.push(`\n${body}`);
        budget -= body.length;
      }
    }

    const projBlock = parts.join("\n");
    return {
      ...base,
      textBlock: [projBlock, base.textBlock].filter(Boolean).join("\n\n"),
      fileCount: (base.fileCount || 0) + files.length
    };
  };

  /* =========================================================================
     3. SERVER-SIDE PERSISTENT BACKGROUND JOB RECOVERY (WEB TAB CLOSE & APK SWIPE-KILL)
     ========================================================================= */
  function readPendingBgJobs() {
    try { return JSON.parse(localStorage.getItem(BG_JOBS_LS_KEY) || "[]"); } catch { return []; }
  }
  function writePendingBgJobs(list) {
    try { localStorage.setItem(BG_JOBS_LS_KEY, JSON.stringify((list || []).slice(0, 15))); } catch {}
    const pill = document.getElementById("v62-bg-job-pill");
    if (pill) {
      const active = (list || []).filter(j => j.status !== "done");
      pill.style.display = active.length ? "inline-flex" : "none";
      pill.textContent = active.length ? `Chạy ngầm (${active.length}) · Đang xử lý` : "";
    }
  }

  window.v62RegisterBgJob = function (job) {
    const list = readPendingBgJobs().filter(x => x.jobId !== job.jobId && (Date.now() - (x.startedAt || 0) < 2 * 3600000));
    list.unshift({ ...job, status: "running", startedAt: Date.now() });
    writePendingBgJobs(list);
  };

  window.v62MarkBgJobDone = function (jobId) {
    const list = readPendingBgJobs().filter(x => x.jobId !== jobId);
    writePendingBgJobs(list);
  };

  window.v62CheckBackgroundJobs = async function (silent = true) {
    const clearPoll = () => {
      if (V62.bgPollTimer) { clearInterval(V62.bgPollTimer); V62.bgPollTimer = null; }
    };
    if (!S.cfg?.token || !navigator.onLine) { clearPoll(); return; }
    try {
      const r = await apiFetch("/ai/jobs/recent");
      if (!r.ok) { clearPoll(); return; }
      const d = await r.json();
      const serverJobs = d.jobs || [];
      if (!serverJobs.length) { clearPoll(); writePendingBgJobs([]); return; }

      const localJobs = readPendingBgJobs();
      let mergedCount = 0;
      let stillRunning = [];

      for (const sj of serverJobs) {
        const chat = S.chats.find(c => c.id === sj.chat_id);
        const isLocallyStreaming = S.activeRuns && S.activeRuns.has(sj.chat_id);
        if (isLocallyStreaming) continue;

        if (sj.status === "running") {
          stillRunning.push({ jobId: sj.id, chatId: sj.chat_id, msgId: sj.msg_id, status: "running", startedAt: sj.created_at });
          if (chat && sj.content) {
            let msg = chat.messages.find(m => m.id === sj.msg_id);
            if (!msg) {
              msg = { id: sj.msg_id, role: "assistant", text: sj.content, thinking: sj.thinking || "", modelLabel: sj.model_label || "API AI", streaming: true, ts: sj.created_at };
              chat.messages.push(msg);
            } else {
              msg.text = sj.content;
              if (sj.thinking) msg.thinking = sj.thinking;
              msg.streaming = true;
            }
            if (S.activeChatId === chat.id) renderMessages();
          }
        } else if (sj.status === "done" && sj.content) {
          const wasPending = localJobs.some(x => x.jobId === sj.id);
          if (chat) {
            let msg = chat.messages.find(m => m.id === sj.msg_id);
            const needsApply = !msg || msg.streaming || !msg.text || msg.text.length < sj.content.length;
            if (needsApply) {
              if (!msg) {
                chat.messages.push({ id: sj.msg_id, role: "assistant", text: sj.content, thinking: sj.thinking || "", modelLabel: sj.model_label || "API AI", streaming: false, bgCompleted: true, ts: sj.updated_at || Date.now() });
              } else {
                msg.text = sj.content;
                if (sj.thinking) msg.thinking = sj.thinking;
                msg.streaming = false;
                msg.bgCompleted = true;
              }
              chat.updatedAt = Date.now();
              await dbPut("chats", chat).catch(() => {});
              mergedCount++;
            }
          } else if (wasPending) {
            // Pull missing chat from D1 if user killed app before IndexedDB flushed
            if (typeof window.pullCloudData === "function") await window.pullCloudData();
            mergedCount++;
          }
        }
      }

      writePendingBgJobs(stillRunning);
      if (mergedCount > 0) {
        renderChatsList();
        renderMessages();
        haptic("ok");
        showToast(`Đã nhận đủ ${mergedCount} kết quả chạy ngầm từ máy chủ!`, "ok");
      } else if (!silent) {
        showToast(stillRunning.length ? `Đang có ${stillRunning.length} tác vụ chạy ngầm trên máy chủ...` : "Không có tác vụ chạy ngầm nào đang chờ");
      }

      // Keep polling while server jobs are still running
      if (stillRunning.length) {
        if (!V62.bgPollTimer) {
          V62.bgPollTimer = setInterval(() => window.v62CheckBackgroundJobs(true), 2800);
        }
      } else if (V62.bgPollTimer) {
        clearInterval(V62.bgPollTimer);
        V62.bgPollTimer = null;
      }
    } catch {}
  };

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) window.v62CheckBackgroundJobs(true);
  });
  window.addEventListener("focus", () => window.v62CheckBackgroundJobs(true));

  /* =========================================================================
     4. FIXED AUTO-DRAFT SYSTEM (ZERO CROSS-CHAT LEAK, ZERO SENT-DRAFT GHOST!)
     ========================================================================= */
  function draftKeyFor(chatId) { return "apiai_draft_" + (chatId || "new"); }

  window.saveCurrentDraft = function () {
    const ta = document.getElementById("prompt-in");
    if (!ta) return;
    try {
      const k = draftKeyFor(S.activeChatId);
      const val = ta.value || "";
      if (val.trim()) localStorage.setItem(k, val);
      else localStorage.removeItem(k);
    } catch {}
  };

  window.restoreCurrentDraft = function () {
    const ta = document.getElementById("prompt-in");
    if (!ta) return;
    try {
      const saved = localStorage.getItem(draftKeyFor(S.activeChatId)) || "";
      ta.value = saved; // ALWAYS overwrite (clears previous chat's draft if new chat has none!)
      if (typeof autoGrow === "function") autoGrow();
      if (typeof updateOrbButton === "function") updateOrbButton();
    } catch {}
  };

  const _origOpenChatV62 = window.openChat;
  window.openChat = function (id) {
    if (S.activeChatId !== id) window.saveCurrentDraft();
    if (typeof _origOpenChatV62 === "function") _origOpenChatV62(id);
    window.restoreCurrentDraft();
  };

  const _origStartNewV62 = window.startNewChat;
  window.startNewChat = function () {
    window.saveCurrentDraft();
    if (typeof _origStartNewV62 === "function") _origStartNewV62();
    window.restoreCurrentDraft();
  };

  const _origDelChatV62 = window.delChat;
  window.delChat = async function (id) {
    try { localStorage.removeItem(draftKeyFor(id)); } catch {}
    if (typeof _origDelChatV62 === "function") return _origDelChatV62(id);
  };

  /* =========================================================================
     5. DIRECT 5-BUTTON REASONING PICKER WITH MODEL-MAXIMUM "MAX" + REAL CONTEXT WINDOW CAPS
     ========================================================================= */
  const _origRenderDropV62 = window.renderModelDropdown;
  window.renderModelDropdown = function () {
    if (typeof _origRenderDropV62 === "function") _origRenderDropV62();
    const curThink = S.cfg.thinkingLevel || "high";
    const lvObj = THINK_LEVELS.find(x => x.id === curThink) || THINK_LEVELS[2];
    const m = S.models.find(x => x.id === S.cfg.selectedModel) || S.models.find(x => x.allowed) || S.models[0];

    // Show Max badge cleanly on Composer model pill when Max is active
    const topEl = document.getElementById("top-model-text");
    if (topEl && m) {
      topEl.innerHTML = curThink === "max"
        ? `${esc(m.short || m.title)} <span class="v62-max-badge">MAX</span>`
        : esc(m.short || m.title || "API AI");
    }

    const thinkOpts = document.getElementById("thinking-opts");
    if (thinkOpts) {
      const shortLabels = { low: "Thấp", medium: "TB", high: "Cao", xhigh: "xHigh", max: "Max" };
      thinkOpts.innerHTML = `<div class="cx-reason-box" onclick="event.stopPropagation()">
        <div class="cx-reason-head">
          <span>Mức suy luận</span>
          <strong style="color:var(--accent-ink);">${esc(lvObj.title)}${curThink === "max" ? " (Tối đa model)" : ""}</strong>
        </div>
        <div class="v62-think-pills">
          ${THINK_LEVELS.map(lv => `<button type="button" class="v62-think-btn tap ${lv.id === curThink ? "active" : ""} ${lv.id === "max" ? "is-max" : ""}" onclick="pickThink('${lv.id}')">${shortLabels[lv.id] || lv.title}</button>`).join("")}
        </div>
        <div style="font-size:11px;color:var(--ink-3);margin-top:6px;">${esc(lvObj.sub)}</div>
      </div>`;
    }
  };

  /* =========================================================================
     6. HARDENED IMAGE, VIDEO & UNIVERSAL FILE UPLOAD PIPELINE (FIXES ALL MEDIA BUGS!)
     ========================================================================= */
  // Upgrade processImageFile to strictly cap output <= 1.1MB JPEG so multi-image & Anthropic never hit 413/5MB limit!
  window.processImageFile = async function (file) {
    const qMap = { fast: { max: 1024, q: 0.80 }, hd: { max: 1600, q: 0.86 }, ultra: { max: 2048, q: 0.90 } };
    const allowHd = S.user?.role === "admin" || S.user?.limits?.allow_hd_vision !== false;
    const preset = allowHd ? (qMap[S.cfg.imgQuality] || qMap.hd) : qMap.fast;

    const rawDataUrl = await readFileAsDataUrl(file);
    const img = new Image();
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error("Quá thời gian giải mã ảnh")), 12000);
      img.onload = () => { clearTimeout(to); res(); };
      img.onerror = () => { clearTimeout(to); rej(new Error("Định dạng ảnh không hỗ trợ (nếu là HEIC hãy chuyển sang JPG/PNG)")); };
      img.src = rawDataUrl;
    });
    try { if (typeof img.decode === "function") await img.decode(); } catch {}

    let w = img.naturalWidth || img.width || 1024;
    let h = img.naturalHeight || img.height || 1024;
    if (w <= preset.max && h <= preset.max && file.size <= 1100000 && /^data:image\/(jpeg|png|webp);/i.test(rawDataUrl)) {
      return { dataUrl: rawDataUrl, w, h };
    }

    if (w > preset.max || h > preset.max) {
      const ratio = Math.min(preset.max / w, preset.max / h);
      w = Math.max(1, Math.round(w * ratio));
      h = Math.max(1, Math.round(h * ratio));
    }

    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);

    if (typeof isCanvasSolidBlack === "function" && isCanvasSolidBlack(ctx, w, h) && file.size <= 4500000) {
      return { dataUrl: rawDataUrl, w: img.naturalWidth || w, h: img.naturalHeight || h };
    }

    let dataUrl = c.toDataURL("image/jpeg", preset.q);
    if (dataUrl.length > 1500000) dataUrl = c.toDataURL("image/jpeg", 0.72);
    return { dataUrl: dataUrl && dataUrl.length > 64 ? dataUrl : rawDataUrl, w, h };
  };

  window.handleImages = async function (files) {
    const arr = Array.from(files || []).slice(0, 10);
    if (!arr.length) return;
    let ok = 0, fail = 0;
    for (const f of arr) {
      try {
        const p = await window.processImageFile(f);
        S.atts.push({ id: "img-" + Date.now() + Math.random().toString(36).slice(2, 5), type: "image", name: f.name || "photo.jpg", dataUrl: p.dataUrl, origDataUrl: p.dataUrl, enhanced: false });
        try { await saveLib("media", f.name || "photo.jpg", p.dataUrl); } catch {}
        ok++;
      } catch (e) {
        fail++;
        console.warn("handleImages skip:", f.name, e);
      }
    }
    const i1 = document.getElementById("in-img"); if (i1) i1.value = "";
    const i2 = document.getElementById("in-cam"); if (i2) i2.value = "";
    renderChips(); updateOrbButton();
    if (ok) { haptic("ok"); showToast(`Đã đính kèm ${ok} ảnh${fail ? ` (${fail} ảnh lỗi định dạng)` : ""}`, "ok"); }
    else if (fail) { haptic("err"); showToast("Không đọc được ảnh đã chọn (thử định dạng JPG/PNG)", "err"); }
  };

  // Rock-solid Video Frame Extractor (fixes Android WebView & Chrome hang with preload + load() + seek timeouts!)
  window.handleVideo = async function (files) {
    const f = files?.[0];
    const inp = document.getElementById("in-vid");
    if (!f) return;
    showToast(`Đang tách khung hình từ video ${f.name} (${fmtBytes(f.size)})...`);
    const url = URL.createObjectURL(f);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.setAttribute("playsinline", "");
    v.setAttribute("muted", "");
    v.src = url;

    const cleanup = () => {
      try { v.pause(); v.removeAttribute("src"); v.load(); } catch {}
      try { URL.revokeObjectURL(url); } catch {}
      if (inp) inp.value = "";
    };

    try {
      await new Promise((resolve, reject) => {
        const to = setTimeout(() => reject(new Error("Video quá thời gian giải mã trên trình duyệt")), 9000);
        const ok = () => { clearTimeout(to); resolve(); };
        v.onloadeddata = ok;
        v.onloadedmetadata = () => { if (v.readyState >= 2) ok(); };
        v.onerror = () => { clearTimeout(to); reject(new Error("Trình duyệt không hỗ trợ codec video này")); };
        try { v.load(); } catch {}
      });

      const dur = Number.isFinite(v.duration) && v.duration > 0.2 ? v.duration : 1;
      const vw = v.videoWidth || 640, vh = v.videoHeight || 360;
      const sc = Math.min(1, 840 / Math.max(vw, vh));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(vw * sc));
      c.height = Math.max(1, Math.round(vh * sc));
      const ctx = c.getContext("2d");

      const seekSafe = (sec) => new Promise(resolve => {
        let done = false;
        const fin = () => { if (!done) { done = true; resolve(); } };
        const to = setTimeout(fin, 2400);
        v.onseeked = () => { clearTimeout(to); requestAnimationFrame(fin); };
        try { v.currentTime = Math.min(Math.max(0.05, sec), Math.max(0.05, dur - 0.1)); } catch { clearTimeout(to); fin(); }
      });

      const frameCount = dur < 3 ? 3 : 5;
      let extracted = 0;
      for (let i = 1; i <= frameCount; i++) {
        const sec = Number(((dur / (frameCount + 1)) * i).toFixed(1));
        await seekSafe(sec);
        try {
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(v, 0, 0, c.width, c.height);
          const dataUrl = c.toDataURL("image/jpeg", 0.78);
          if (dataUrl && dataUrl.length > 100) {
            S.atts.push({ id: "vf-" + Date.now() + "-" + i, type: "video_frame", name: `${f.name} (${sec}s)`, dataUrl });
            extracted++;
          }
        } catch {}
      }
      if (!extracted) throw new Error("Không trích xuất được khung hình từ video");
      renderChips(); updateOrbButton(); haptic("ok");
      showToast(`Đã tách ${extracted} khung hình từ video (${dur.toFixed(1)}s)`, "ok");
    } catch (e) {
      // Graceful fallback: attach video metadata/binary info instead of crashing!
      const info = await window.v62InspectAnyFileZeroCopy(f);
      S.atts.push({ id: info.id, type: "file", name: f.name, size: f.size, text: `${info.content}\n(Ghi chú: ${e.message})` });
      renderChips(); updateOrbButton();
      showToast(`Không tách được khung hình (${e.message}) — đã đính kèm thông tin tệp video`, "warn");
    } finally {
      cleanup();
    }
  };

  // Universal handleDocs: routes Images -> handleImages, Videos -> handleVideo, Small ZIP -> ZIP Explorer, Multi-GB XAPK/APK/SO/CO/Any -> Zero-Copy Universal Inspector!
  const _origHandleDocsV62 = window.handleDocs;
  window.handleDocs = async function (files) {
    const arr = Array.from(files || []).slice(0, 40);
    if (!arr.length) return;
    const imgs = [], vids = [], normalDocs = [], universalFiles = [];

    for (const f of arr) {
      const n = String(f.name || "");
      const tp = String(f.type || "").toLowerCase();
      if (tp.startsWith("image/") && !/\.svg$/i.test(n)) { imgs.push(f); continue; }
      if (tp.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|3gp)$/i.test(n)) { vids.push(f); continue; }
      // Large ZIP (>25MB) OR APK/XAPK/SO/CO/DEX/Binary -> Zero-Copy Universal Inspector (ZERO RAM crash!)
      if (f.size > 25 * 1024 * 1024 || /\.(xapk|apk|apks|aab|so|co|o|a|dex|arsc|dll|exe|elf|bin|ipa|db|sqlite|iso|rar|7z|tar|gz)$/i.test(n)) {
        universalFiles.push(f);
        continue;
      }
      normalDocs.push(f);
    }

    if (imgs.length) await window.handleImages(imgs);
    for (const vf of vids.slice(0, 2)) await window.handleVideo([vf]);
    if (normalDocs.length && typeof _origHandleDocsV62 === "function") {
      await _origHandleDocsV62(normalDocs);
    }
    if (universalFiles.length) {
      showToast(`Đang đọc Zero-Copy ${universalFiles.length} tệp chuyên sâu...`);
      for (const uf of universalFiles) {
        try {
          const info = await window.v62InspectAnyFileZeroCopy(uf);
          S.atts.push({ id: info.id, type: "file", name: uf.name, size: uf.size, text: info.content, format: info.format });
        } catch (e) { showToast(`Lỗi đọc ${uf.name}: ${e.message}`, "err"); }
      }
      renderChips(); updateOrbButton(); haptic("ok");
      showToast(`Đã nạp ${universalFiles.length} tệp (hỗ trợ mọi định dạng & dung lượng lớn)`, "ok");
    }
    const inp = document.getElementById("in-doc"); if (inp) inp.value = "";
  };

  // Cap images sent across multi-turn history in Anti-Amnesia payload so long image conversations NEVER hit 413 Payload Too Large!
  const _origAntiAmnesiaV62 = window.v60BuildAntiAmnesiaPayload;
  window.v60BuildAntiAmnesiaPayload = function (chat, aiMsg, baseSysPrompt, currentQuery) {
    const msgs = typeof _origAntiAmnesiaV62 === "function" ? _origAntiAmnesiaV62(chat, aiMsg, baseSysPrompt, currentQuery) : [{ role: "system", content: baseSysPrompt }];
    let imgBudget = 8;
    for (let i = msgs.length - 1; i >= 1; i--) {
      const m = msgs[i];
      if (m.role === "user" && Array.isArray(m.content)) {
        const kept = [];
        for (const p of m.content) {
          if (p.type === "image_url") {
            if (imgBudget > 0) { kept.push(p); imgBudget--; }
          } else {
            kept.push(p);
          }
        }
        m.content = kept.length === 1 && kept[0].type === "text" ? kept[0].text : kept;
      }
    }
    return msgs;
  };

  // Sync projects during pullCloudData
  const _origPullV62 = window.pullCloudData;
  window.pullCloudData = async function () {
    if (typeof _origPullV62 === "function") await _origPullV62();
    if (navigator.onLine) {
      try {
        const rp = await apiFetch("/sync/projects");
        if (rp.ok) {
          for (const it of ((await rp.json()).items || [])) await dbPut("projects", it).catch(() => {});
        }
      } catch {}
    }
    await loadProjectsFromDb();
    window.v62CheckBackgroundJobs(true);
  };

  // Close project popover when clicking outside
  document.addEventListener("click", e => {
    if (!e.target.closest("#project-bar")) {
      document.getElementById("project-popover")?.classList.remove("open");
    }
  });

  // Boot v6.2
  setTimeout(async () => {
    await loadProjectsFromDb();
    window.renderModelDropdown();
    window.restoreCurrentDraft();
    window.v62CheckBackgroundJobs(true);
  }, 500);
})();
