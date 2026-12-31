/* Shared page behaviour (index.html, donate.html, report.html). Links and data come from config.js. */
(function () {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const icoSteam = '<svg class="st-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.98 0a12 12 0 0 0-11.9 10.67l6.43 2.66a3.4 3.4 0 0 1 1.92-.59l2.86-4.14v-.06a4.54 4.54 0 1 1 4.54 4.54h-.1l-4.08 2.91c0 .05.01.1.01.15a3.41 3.41 0 0 1-6.75.67L.29 14.9A12 12 0 1 0 11.98 0zm-4.4 18.25-1.47-.61a2.55 2.55 0 0 0 4.68.18 2.56 2.56 0 0 0-1.37-3.35 2.5 2.5 0 0 0-1.35-.16l1.52.63a1.88 1.88 0 1 1-1.45 3.47l-.56-.16zm8.25-6.71a3.03 3.03 0 1 0 0-6.06 3.03 3.03 0 0 0 0 6.06zm0-5.3a2.27 2.27 0 1 1 0 4.54 2.27 2.27 0 0 1 0-4.54z"/></svg>';
  for (const [id, m] of Object.entries(SITE.mods)) {
    document.querySelectorAll(`[data-dl="${id}"]`).forEach(a => a.href = `${SITE.repo}/releases/download/${m.tag}/${m.file}`);
    document.querySelectorAll(`[data-ver="${id}"]`).forEach(b => b.textContent = "v" + m.version);
    document.querySelectorAll(`[data-store="${id}"]`).forEach(a => {
      if (m.store) { a.href = m.store; a.innerHTML = `${icoSteam}<span>ดูเกมนี้บน Steam</span> ↗`; }
      else a.remove();
    });
  }
  const downloads = document.querySelectorAll(".mod [data-dl], .ba-dl, .cover-pick");
  if (downloads.length) {
    const status = document.createElement("div");
    status.className = "download-status";
    status.setAttribute("role", "status");
    document.body.append(status);
    let timeout;
    downloads.forEach(link => {
      link.addEventListener("click", () => {
        clearTimeout(timeout);
        const mod = SITE.mods[link.dataset.dl];
        const name = mod ? mod.short || mod.name :
          "ปก " + (link.querySelector(".name") || document.querySelector(".ba-title")).textContent.trim();
        status.textContent = "กำลังเปิดลิงก์ดาวน์โหลด " + name + "…";
        timeout = setTimeout(() => { status.textContent = ""; }, 3000);
      });
      if (!link.dataset.dl) return;
      const guide = document.getElementById("guide-" + link.dataset.dl);
      if (!guide) return;
      const help = document.createElement("p");
      help.className = "guide-help";
      const report = document.createElement("a");
      report.href = "report.html?game=" + encodeURIComponent(link.dataset.dl);
      report.textContent = "แจ้งปัญหาเกมนี้";
      help.append("ติดตั้งแล้วมีปัญหา? ", report);
      guide.append(help);
    });
  }
  // optional warning on a game card (config.js notice, e.g. the game updated and the mod doesn't work with it yet)
  for (const [id, m] of Object.entries(SITE.mods)) {
    const card = m.notice && document.getElementById(id);
    const actions = card && card.querySelector(".body .actions");
    if (!actions) continue;
    const p = document.createElement("p"); p.className = "mod-notice"; p.setAttribute("role", "note");
    p.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8 2.6 20h18.8L12 3.8Zm0 6.2v4.6m0 2.8v.1"/></svg><span></span>';
    p.querySelector("span").textContent = m.notice;
    actions.before(p);
  }
  // old links like index.html#train45 (18+ games moved to adult.html) still land on the right card;
  // also highlight a mod card when landing via #id or share/<id>.html
  function handleHash(isInitial) {
    const hashId = location.hash.slice(1);
    if (!hashId) return;
    const el = document.getElementById(hashId);
    if (!el && SITE.mods[hashId] && SITE.mods[hashId].adult && document.querySelector('a[href="adult.html"]')) {
      location.replace("adult.html#" + hashId);
      return;
    }
    if (el && el.matches("article.mod")) {
      setTimeout(() => {
        el.classList.remove("mod-flash");
        void el.offsetWidth;
        el.classList.add("mod-flash");
      }, isInitial ? 260 : 60);
    }
  }
  handleHash(true);
  window.addEventListener("hashchange", () => handleHash(false));

  // hero numbers come from the game list, so adding a game updates them
  const mods = Object.values(SITE.mods);
  document.querySelectorAll('[data-stat="games"]').forEach(b => { b.dataset.count = mods.length; b.textContent = mods.length; });
  const lines = Math.floor(mods.reduce((n, m) => n + (m.lines || 0), 0) / 1000) * 1000;
  document.querySelectorAll('[data-stat="lines"]').forEach(b => { b.dataset.count = lines; b.textContent = lines.toLocaleString("en-US") + "+"; });

  // under each download button: update date · real file size · live downloads · Steam cover/logo link · changelog
  const fmtDate = d => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
  const fmtSize = b => {
    if (!b || b <= 0) return "";
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(b / 1024)) + " KB";
  };

  const liveUpdated = {};
  const liveDownloads = {};
  const liveReleases = {};
  const versionLabel = release => release.tag_name.replace(/^.*-v/, "v");
  const versionOrder = new Intl.Collator("en", { numeric: true });
  function releaseHistory(id, releases) {
    const prefix = id + "-v";
    const byTag = new Map();
    for (const [version, published_at, body, status] of SITE.history?.[id] || []) {
      const tag_name = prefix + version;
      byTag.set(tag_name, { tag_name, published_at, body, status });
    }
    for (const release of releases) {
      if (!release.draft && release.tag_name?.startsWith(prefix)) {
        byTag.set(release.tag_name, release);
      }
    }
    return [...byTag.values()].sort((a, b) => {
      const [av, ...ap] = versionLabel(a).split("-");
      const [bv, ...bp] = versionLabel(b).split("-");
      return versionOrder.compare(bv, av) || Number(!!ap.length) - Number(!!bp.length)
        || versionOrder.compare(bp.join("-"), ap.join("-"));
    });
  }
  const liveSizes = {};
  let hasLiveDownloads = false;
  for (const [id, m] of Object.entries(SITE.mods)) {
    liveUpdated[id] = m.date ? Date.parse(m.date) || 0 : 0;
    liveSizes[id] = m.size || 0;
  }

  // Safe Markdown-to-DOM renderer for real GitHub Release notes (no raw innerHTML)
  function appendInlineMd(parent, text) {
    const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)]+)/g;
    let last = 0, match;
    while ((match = re.exec(text)) !== null) {
      if (match.index > last) parent.append(document.createTextNode(text.slice(last, match.index)));
      const tok = match[0];
      if (tok.startsWith("**") && tok.endsWith("**")) {
        const b = document.createElement("strong");
        b.textContent = tok.slice(2, -2);
        parent.append(b);
      } else if (tok.startsWith("`") && tok.endsWith("`")) {
        const c = document.createElement("code");
        c.textContent = tok.slice(1, -1);
        parent.append(c);
      } else if (tok.startsWith("[")) {
        const m = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
        if (m) {
          const a = document.createElement("a");
          a.href = m[2]; a.target = "_blank"; a.rel = "noopener";
          a.textContent = m[1];
          parent.append(a);
        } else {
          parent.append(document.createTextNode(tok));
        }
      } else {
        const a = document.createElement("a");
        a.href = tok; a.target = "_blank"; a.rel = "noopener";
        a.textContent = tok;
        parent.append(a);
      }
      last = match.index + tok.length;
    }
    if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
  }

  function renderReleaseBody(md) {
    const frag = document.createDocumentFragment();
    const text = String(md || "").replace(/\r\n?/g, "\n");
    const heading = /^##[ \t]+(?:สิ่งที่ปรับปรุง|มีอะไรใหม่)(?:[ \t]*ใน)?(?:[ \t]*v?\d+(?:\.\d+)*)?[ \t]*$/im.exec(text)
      || /^##[ \t]+รายละเอียดรุ่นแรก[ \t]*$/m.exec(text);
    const summary = heading ? text.slice(heading.index + heading[0].length) : text;
    const lines = summary.split(/^(?:## |\*\*วิธีติดตั้ง|---$)/m)[0].trim().split("\n");
    let ul = null, ol = null;
    const flushLists = () => { ul = null; ol = null; };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { flushLists(); continue; }
      if (/^---+$/.test(line)) {
        flushLists();
        frag.append(document.createElement("hr"));
        continue;
      }
      const h = line.match(/^#{1,4}\s+(.+)$/);
      if (h) {
        flushLists();
        const el = document.createElement("h4");
        appendInlineMd(el, h[1]);
        frag.append(el);
        continue;
      }
      const liU = line.match(/^[-*]\s+(.+)$/);
      if (liU) {
        ol = null;
        if (!ul) { ul = document.createElement("ul"); frag.append(ul); }
        const li = document.createElement("li");
        appendInlineMd(li, liU[1]);
        ul.append(li);
        continue;
      }
      const liO = line.match(/^\d+\.\s+(.+)$/);
      if (liO) {
        ul = null;
        if (!ol) { ol = document.createElement("ol"); frag.append(ol); }
        const li = document.createElement("li");
        appendInlineMd(li, liO[1]);
        ol.append(li);
        continue;
      }
      flushLists();
      const p = document.createElement("p");
      appendInlineMd(p, line);
      frag.append(p);
    }
    return frag;
  }

  // Changelog Modal (lazy-created, populated from real GitHub Releases)
  let clModal = null, clLastFocus = null;
  function animateChangelog(closing) {
    if (motion.matches || !clModal.animate) return [];
    const panel = clModal.querySelector(".cl-dialog");
    const shade = clModal.querySelector(".cl-backdrop");
    const rest = { opacity: 1, transform: "translateY(0)" };
    const hidden = { opacity: 0, transform: "translateY(12px)" };
    // Start an early dismissal from the current frame, without snapping to rest.
    const current = getComputedStyle(panel);
    const from = closing ? { opacity: current.opacity, transform: current.transform } : hidden;
    const dim = closing ? getComputedStyle(shade).opacity : 0;
    const timing = closing
      ? { duration: 150, easing: "ease-in", fill: "forwards" }
      : { duration: 230, easing: "cubic-bezier(.2,.75,.25,1)" };
    return [
      panel.animate([from, closing ? hidden : rest], timing),
      shade.animate([{ opacity: dim }, { opacity: closing ? 0 : 1 }], timing)
    ];
  }
  async function closeChangelog() {
    if (!clModal?.open || clModal.classList.contains("closing")) return;
    clModal.classList.add("closing");
    const exit = animateChangelog(true);
    if (exit.length) await Promise.allSettled(exit.map(a => a.finished));
    clModal.close();
    clModal.getAnimations({ subtree: true }).forEach(a => a.cancel());
    clModal.classList.remove("closing");
    clModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    clLastFocus?.focus({ preventScroll: true });
  }
  function openChangelog(id) {
    const m = SITE.mods[id];
    const rels = liveReleases[id];
    if (!m || !rels || !rels.length) return false;
    if (!clModal) {
      clModal = document.createElement("dialog");
      clModal.className = "cl-modal";
      clModal.setAttribute("role", "dialog");
      clModal.setAttribute("aria-modal", "true");
      clModal.setAttribute("aria-labelledby", "clModalTitle");
      clModal.setAttribute("aria-hidden", "true");
      clModal.innerHTML =
        '<div class="cl-backdrop" data-cl-close></div>' +
        '<div class="cl-dialog">' +
          '<div class="cl-head">' +
            '<div><h3 id="clModalTitle"></h3><p class="cl-sub"></p></div>' +
            '<button type="button" class="cl-close" data-cl-close aria-label="ปิดหน้าต่าง">×</button>' +
          '</div>' +
          '<div class="cl-body"></div>' +
          '<div class="cl-foot">' +
            '<a class="btn cl-gh" target="_blank" rel="noopener">เปิดหน้า GitHub Releases ↗</a>' +
            '<button type="button" class="btn primary" data-cl-close>ปิด</button>' +
          '</div>' +
        '</div>';
      clModal.addEventListener("click", e => {
        if (e.target.closest("[data-cl-close]")) closeChangelog();
      });
      clModal.addEventListener("cancel", e => {
        e.preventDefault();
        closeChangelog();
      });
      document.body.append(clModal);
    }
    clLastFocus = document.activeElement;
    clModal.querySelector("#clModalTitle").textContent = "ประวัติอัปเดต · " + (m.short || m.name);
    const totalDl = liveDownloads[id] || 0;
    const subParts = [`${rels.length} เวอร์ชัน`];
    if (totalDl > 0) subParts.push(`ดาวน์โหลดสะสม ${totalDl.toLocaleString("en-US")} ครั้ง`);
    clModal.querySelector(".cl-sub").textContent = subParts.join(" · ");
    const ghLink = clModal.querySelector(".cl-gh");
    ghLink.href = `${SITE.repo}/releases/tag/${m.tag}`;
    const body = clModal.querySelector(".cl-body");
    body.textContent = "";
    for (const r of rels) {
      const latest = r.tag_name === m.tag;
      const sec = document.createElement("section");
      sec.className = "cl-ver" + (latest ? " latest" : "");
      const vh = document.createElement("div");
      vh.className = "cl-ver-head";
      const tag = document.createElement("span");
      tag.className = "badge" + (latest ? " ai" : "");
      tag.textContent = versionLabel(r);
      vh.append(tag);
      if (latest) {
        const cur = document.createElement("span");
        cur.className = "cl-latest";
        cur.textContent = "ล่าสุด";
        vh.append(cur);
      }
      const metaSpan = document.createElement("span");
      metaSpan.className = "cl-ver-meta";
      const bits = [];
      if (r.status) bits.push(r.status);
      if (r.published_at && Number.isFinite(Date.parse(r.published_at))) bits.push(fmtDate(r.published_at));
      const zipAsset = (r.assets || []).find(a => /\.zip$/i.test(a.name || ""));
      if (zipAsset && zipAsset.size) bits.push(fmtSize(zipAsset.size));
      const rDl = (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0);
      if (rDl > 0) bits.push(`โหลด ${rDl.toLocaleString("en-US")} ครั้ง`);
      metaSpan.textContent = bits.join(" · ");
      vh.append(metaSpan);
      sec.append(vh);
      const mdBox = document.createElement("div");
      mdBox.className = "cl-md";
      mdBox.append(renderReleaseBody(r.body || "ไม่มีบันทึกรายละเอียด"));
      sec.append(mdBox);
      body.append(sec);
    }
    clModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    clModal.showModal();
    body.scrollTop = 0;
    animateChangelog(false);
    return true;
  }

  function meta(id, date, size, downloads) {
    const m = SITE.mods[id];
    const sz = fmtSize(size != null ? size : liveSizes[id]);
    const dl = downloads != null ? downloads : liveDownloads[id];
    const hasNotes = Boolean(liveReleases[id] && liveReleases[id].length);
    document.querySelectorAll(`[data-meta="${id}"]`).forEach(p => {
      p.textContent = "";
      const nodes = [];
      const addSep = () => { const s = document.createElement("span"); s.className = "sep"; s.textContent = "·"; nodes.push(s); };
      const item = document.createElement("span");
      item.className = "meta-item";
      item.textContent = `อัปเดต ${fmtDate(date)}`;
      nodes.push(item);
      if (sz) {
        addSep();
        const szEl = document.createElement("span");
        szEl.className = "meta-item";
        szEl.textContent = sz;
        nodes.push(szEl);
      }
      if (dl > 0) {
        addSep();
        const dlEl = document.createElement("span");
        dlEl.className = "meta-item meta-dl";
        dlEl.textContent = `โหลดแล้ว ${dl.toLocaleString("en-US")} ครั้ง`;
        nodes.push(dlEl);
      }
      addSep();
      const a = document.createElement("a");
      a.href = `${SITE.repo}/releases/tag/${m.tag}`;
      a.target = "_blank"; a.rel = "noopener";
      a.textContent = hasNotes ? "ดูว่าแก้อะไรบ้าง" : "ดูว่าแก้อะไรบ้าง ↗";
      if (hasNotes) {
        a.addEventListener("click", e => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          if (openChangelog(id)) e.preventDefault();
        });
      }
      nodes.push(a);
      p.append(...nodes);
    });
  }
  for (const [id, m] of Object.entries(SITE.mods)) if (m.date) meta(id, m.date, m.size, 0);
  // live update date, real file size, real download counts, and release notes from GitHub Releases
  let onLiveReleases = null;
  if (document.querySelector("[data-meta]") && window.fetch) {
    async function loadReleases() {
      const repo = SITE.repo.replace("https://github.com/", "https://api.github.com/repos/");
      const all = [];
      for (let page = 1; ; page++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        let batch;
        try {
          const r = await fetch(repo + "/releases?per_page=100&page=" + page, { signal: controller.signal });
          if (!r.ok) throw new Error("Releases HTTP " + r.status);
          batch = await r.json();
        } finally {
          clearTimeout(timeout);
        }
        if (!Array.isArray(batch) || (!batch.length && !all.length)) throw new Error("Missing releases");
        all.push(...batch);
        if (batch.length < 100) return all;
      }
    }
    loadReleases()
      .then(rels => {
        if (!Array.isArray(rels) || !rels.length) return;
        let totalSum = 0;
        for (const [id, m] of Object.entries(SITE.mods)) {
          const gameRels = releaseHistory(id, rels);
          if (gameRels.length) liveReleases[id] = gameRels;
          const dlSum = gameRels.reduce((sum, r) =>
            sum + (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0), 0);
          liveDownloads[id] = dlSum;
          totalSum += dlSum;
          const latest = gameRels.find(r => r.tag_name === m.tag);
          const zipAsset = latest && (latest.assets || []).find(a => a.name === m.file || /\.zip$/i.test(a.name || ""));
          if (zipAsset && zipAsset.size) liveSizes[id] = zipAsset.size;
          const pub = (latest && latest.published_at) || m.date;
          if (latest && latest.published_at) {
            const ts = Date.parse(latest.published_at);
            if (ts) liveUpdated[id] = ts;
          }
          if (pub) meta(id, pub, liveSizes[id], dlSum);
        }
        hasLiveDownloads = totalSum > 0;
        if (onLiveReleases) onLiveReleases();
      }).catch(() => {
        const note = document.createElement("p");
        note.className = "release-status";
        note.setAttribute("role", "status");
        modsGrid?.before(note);
        note.textContent = "โหลดสถิติและประวัติอัปเดตจาก GitHub ไม่ได้ในขณะนี้ ลิงก์ดาวน์โหลดอยู่ในการ์ดแต่ละเกม";
      });
  }

  // Live Steam Build comparison badge + inline detail panel (from assets/builds.json updated by GitHub Actions)
  if (document.querySelector("article.mod[id]") && window.fetch) {
    fetch("assets/builds.json?t=" + Math.floor(Date.now() / 300000))
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data || !data.games) return;
        const chevSvg = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        for (const [id, m] of Object.entries(SITE.mods)) {
          const card = document.getElementById(id);
          const badges = card && card.querySelector(".badges");
          const info = data.games[id];
          if (!card || !info) continue;
          // Live Steam THB price + sale badge inside the "ดูเกมนี้บน Steam" button
          const storeBtn = card.querySelector(`[data-store="${id}"]`);
          const pr = info.price;
          if (storeBtn && pr) {
            if (pr.free) {
              storeBtn.innerHTML = `${icoSteam}<span>ดูเกมนี้บน Steam</span> <span class="st-price free">ฟรี</span> ↗`;
            } else if (pr.discount > 0 && pr.final) {
              storeBtn.innerHTML = `${icoSteam}<span>ดูเกมนี้บน Steam</span> <span class="st-sale"><b>-${pr.discount}%</b>${pr.initial ? `<s>${pr.initial}</s>` : ""}<strong>${pr.final}</strong></span> ↗`;
            } else if (pr.final) {
              storeBtn.innerHTML = `${icoSteam}<span>ดูเกมนี้บน Steam</span> <span class="st-price">${pr.final}</span> ↗`;
            }
          }
          if (!badges || !m.build || !info.build) continue;
          const match = String(m.build) === String(info.build);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "badge build-btn " + (match ? "ok" : "warn");
          btn.setAttribute("aria-expanded", "false");
          btn.innerHTML = `<i class="dot" aria-hidden="true"></i><span>${match ? "รองรับตัวเกมล่าสุด" : "ตัวเกมมีอัปเดตใหม่"}</span>${chevSvg}`;

          const wrap = document.createElement("div");
          wrap.className = "build-wrap";
          wrap.inert = true;
          const inner = document.createElement("div");
          inner.className = "build-inner";
          const panel = document.createElement("div");
          panel.className = "build-panel" + (match ? "" : " warn");
          panel.innerHTML =
            `<div class="build-cols">` +
              `<div class="build-col"><small>ม็อดทดสอบกับ Build</small><b>${m.build}</b></div>` +
              `<div class="build-col"><small>Build ล่าสุดบน Steam</small><b class="${match ? "ok" : "warn"}">${info.build}</b></div>` +
            `</div>` +
            `<p class="build-note">${match ? "ตรงกับตัวเกมเวอร์ชันล่าสุดบน Steam พร้อมใช้งาน" : "เกมมีอัปเดตใหม่ ม็อดอาจยังใช้งานได้ปกติ หากพบปัญหาสามารถแจ้งได้เลย"}</p>` +
            (!match ? `<div class="build-links"><a href="report.html?game=${encodeURIComponent(id)}">แจ้งปัญหา →</a></div>` : "");
          inner.append(panel);
          wrap.append(inner);

          btn.addEventListener("click", () => {
            const next = !wrap.classList.contains("open");
            wrap.classList.toggle("open", next);
            wrap.inert = !next;
            btn.setAttribute("aria-expanded", String(next));
          });
          badges.append(btn);
          badges.after(wrap);
        }
      }).catch(() => {});
  }

  // QR + bank cards (SITE.donate): unified 4-row layout (colored header, square visual, account name, action button)
  document.querySelectorAll("[data-account]").forEach(e => e.textContent = SITE.donate.accountName || "");
  const qrGrid = document.getElementById("qrGrid");
  if (qrGrid) {
    const icoDl = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.6-4.6M12 15l4.6-4.6M5 19.5h14"/></svg>';
    const icoCopy = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    const icoOk = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>';
    function stylePaymentCard(fig, method) {
      fig.style.setProperty("--pay", method.color || "#1769aa");
      fig.style.setProperty("--ink", method.ink || "#fff");
      fig.style.setProperty("--tint", method.ink ? "white" : "black");
    }
    for (const q of SITE.donate.qrImages || []) {
      const fig = document.createElement("figure"); fig.className = "qr-card";
      const head = document.createElement("div"); head.className = "qr-head";
      stylePaymentCard(fig, q);
      head.innerHTML = "<b></b><small></small>";
      head.querySelector("b").textContent = q.label;
      head.querySelector("small").textContent = q.sub || "";
      const img = document.createElement("img"); img.src = q.src; img.alt = "QR " + q.label;
      img.width = 600; img.height = 600; img.loading = "eager"; // main content of donate.html: load right away
      const name = document.createElement("figcaption"); name.textContent = SITE.donate.accountName || "";
      const save = document.createElement("a"); save.className = "qr-act";
      save.href = q.src; save.download = "TripleT-" + q.src.split("/").pop();
      save.innerHTML = icoDl + "<span>บันทึกรูป QR</span>";
      fig.append(head, img, name, save);
      qrGrid.append(fig);
    }
    // bank account card, exact same proportions as the QR cards
    const bk = SITE.donate.bank;
    if (bk && bk.number) {
      const fig = document.createElement("figure"); fig.className = "qr-card bank-card";
      const head = document.createElement("div"); head.className = "qr-head";
      stylePaymentCard(fig, bk);
      head.innerHTML = "<b></b><small></small>";
      head.querySelector("b").textContent = bk.label;
      head.querySelector("small").textContent = bk.sub || "";
      const body = document.createElement("div"); body.className = "bank-body";
      let icon;
      if (bk.logo) {
        icon = document.createElement("img"); icon.className = "bank-logo"; icon.src = bk.logo;
        icon.alt = bk.label; icon.width = 72; icon.height = 72;
      } else {
        icon = document.createElement("div"); icon.className = "bank-icon"; icon.textContent = "🏦";
      }
      const label = document.createElement("small"); label.textContent = "เลขบัญชี";
      const no = document.createElement("div"); no.className = "bank-no"; no.textContent = bk.number;
      body.append(icon, label, no);
      const name = document.createElement("figcaption"); name.textContent = SITE.donate.accountName || "";
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "qr-act";
      btn.innerHTML = icoCopy + "<span>คัดลอกเลขบัญชี</span>";
      btn.onclick = () => {
        const digits = bk.number.replace(/\D/g, "");
        copyText(digits).then(() => {
          btn.innerHTML = icoOk + "<span>คัดลอกแล้ว</span>";
          btn.classList.remove("pop-ok"); void btn.offsetWidth; btn.classList.add("pop-ok");
          setTimeout(() => { btn.innerHTML = icoCopy + "<span>คัดลอกเลขบัญชี</span>"; btn.classList.remove("pop-ok"); }, 1600);
        }).catch(() => { btn.textContent = digits; });
      };
      fig.append(head, body, name, btn);
      qrGrid.append(fig);
    }
  }

  const methods = document.querySelector(".tea-methods");
  if (methods && qrGrid) {
    const cards = [...qrGrid.children];
    const narrow = matchMedia("(max-width: 940px)");
    let active = 0;
    function updateMethod() {
      methods.style.setProperty("--active", active);
      methods.style.setProperty("--pay", cards[active]?.style.getPropertyValue("--pay") || "var(--tea)");
      cards.forEach((card, i) => {
        card.toggleAttribute("inert", narrow.matches && i !== active);
        methods.children[i].setAttribute("aria-pressed", String(i === active));
      });
    }
    cards.forEach((card, i) => {
      const button = document.createElement("button");
      button.textContent = card.querySelector("b").textContent.replace("ธนาคาร", "").replace("วอลเล็ท", "");
      button.onclick = () => {
        if (active === i) return;
        qrGrid.style.setProperty("--offset", i > active ? "10px" : "-10px");
        active = i;
        updateMethod();
      };
      methods.append(button);
    });
    narrow.addEventListener("change", updateMethod);
    updateMethod();
    const wall = document.getElementById("teaWall");
    for (const entry of SITE.donate.messages || []) {
      if (!entry.text || !(entry.amount > 0)) continue;
      const item = document.createElement("blockquote");
      const sum = document.createElement("b");
      sum.textContent = "฿" + Number(entry.amount).toLocaleString("th-TH");
      item.append(sum, entry.text);
      wall.lastElementChild.append(item);
      wall.hidden = false;
    }
  }

  // ===== prefetch internal pages on hover/touch for instant navigation =====
  const prefetched = new Set([location.pathname]);
  const saveData = navigator.connection && navigator.connection.saveData;
  function maybePrefetch(target) {
    if (saveData || location.protocol === "file:") return;
    const a = target && target.closest ? target.closest("a[href]") : null;
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    let u;
    try { u = new URL(a.href, location.href); } catch (e) { return; }
    if (u.origin !== location.origin || prefetched.has(u.pathname)) return;
    if (/\/share\/|\.zip$/i.test(u.pathname)) return;
    if (u.pathname !== "/" && !/\/$|\.html$/i.test(u.pathname)) return;
    prefetched.add(u.pathname);
    const l = document.createElement("link");
    l.rel = "prefetch"; l.as = "document"; l.href = u.origin + u.pathname;
    document.head.append(l);
  }
  document.addEventListener("pointerenter", e => maybePrefetch(e.target), true);
  document.addEventListener("touchstart", e => maybePrefetch(e.target), { passive: true, capture: true });

  // ===== translation queue card (SITE.queue): games planned / in progress, or empty-state bar =====
  document.querySelectorAll("[data-queue]").forEach(box => {
    const onAdult = (location.pathname.split("/").pop() || "").toLowerCase() === "adult.html";
    // shown on the home page only (adult.html has no queue bar since 2026-12-11): every game, 18+ ones show an outlined tag
    const items = (SITE.queue || []).filter(q => !onAdult || q.adult).sort((x, y) => !!x.adult - !!y.adult); // all-ages first
    const LABEL = { planned: "วางแผนไว้", translating: "กำลังแปล", testing: "กำลังทดสอบ" };
    if (box.classList.contains("compact")) {
      // Sleek single-row queue bar: label · compact game chip(s) (or empty note) · suggest CTA
      const label = document.createElement("span");
      label.className = "q-label";
      label.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><b>คิวแปลถัดไป</b>';
      const list = document.createElement("div");
      list.className = "q-list";
      if (!items.length) {
        const empty = document.createElement("span");
        empty.className = "q-empty";
        empty.textContent = "ยังไม่มีเกมในคิวตอนนี้";
        list.append(empty);
      }
      for (const q of items) {
        const it = document.createElement(q.store ? "a" : "span");
        it.className = "q-chip";
        if (q.store) { it.href = q.store; it.target = "_blank"; it.rel = "noopener"; it.title = "ดูเกมนี้บน Steam"; }
        if (q.store) it.insertAdjacentHTML("beforeend", icoSteam);
        const n = document.createElement("strong"); n.className = "q-name"; n.textContent = q.name;
        it.append(n);
        if (q.adult) { const b = document.createElement("span"); b.className = "q-18"; b.textContent = "18+"; it.append(b); }
        const s = document.createElement("span"); s.className = "q-status " + (q.status || "planned"); s.textContent = LABEL[q.status] || LABEL.planned;
        it.append(s);
        if (typeof q.progress === "number" && q.progress >= 0 && q.progress <= 100) {
          const pct = Math.round(q.progress);
          const pr = document.createElement("span");
          pr.className = "q-prog";
          pr.setAttribute("aria-label", `ความคืบหน้า ${pct}%`);
          pr.innerHTML = `<span class="q-bar"><i style="width:${pct}%"></i></span><b>${pct}%</b>`;
          it.append(pr);
        }
        if (q.store) it.insertAdjacentHTML("beforeend", '<span class="q-arr" aria-hidden="true">↗</span>');
        list.append(it);
      }
      box.append(label, list);
      box.hidden = false;
      return;
    }
    if (!items.length) return;
    const head = document.createElement("div"); head.className = "q-head";
    head.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span><b>คิวแปล</b><small>เกมที่วางแผนจะแปล · อาจเปลี่ยนแปลงได้ ยังไม่มีกำหนดเสร็จ</small></span>';
    const ul = document.createElement("ul");
    for (const q of items) {
      const li = document.createElement("li");
      const n = document.createElement("span"); n.className = "q-name"; n.textContent = q.name;
      const s = document.createElement("span"); s.className = "q-status " + (q.status || "planned"); s.textContent = LABEL[q.status] || LABEL.planned;
      li.append(n, s); ul.append(li);
    }
    box.append(head, ul);
    box.hidden = false;
  });

  // ===== mobile burger menu (<=640px) =====
  const header = document.querySelector("header.top");
  const headerNav = header && header.querySelector("nav");
  if (header && headerNav) {
    const brandLink = header.querySelector(".brand");
    const base = (brandLink && brandLink.getAttribute("href") || "").startsWith("/thai-mods/") ? "/thai-mods/" : "";
    const curFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const isHome = !base && (curFile === "" || curFile === "index.html");
    const isAdult = curFile === "adult.html";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "toggle menu-btn";
    menuBtn.id = "menuBtn";
    menuBtn.setAttribute("aria-label", "เปิดเมนูนำทาง");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", "mobileMenu");
    menuBtn.innerHTML = '<span class="bars" aria-hidden="true"><span></span><span></span><span></span></span>';
    headerNav.append(menuBtn);

    const drawer = document.createElement("div");
    drawer.className = "mobile-menu";
    drawer.id = "mobileMenu";
    drawer.setAttribute("aria-hidden", "true");
    const drawerInner = document.createElement("div");
    drawerInner.className = "mobile-menu-inner";
    const drawerNav = document.createElement("nav");
    drawerNav.setAttribute("aria-label", "เมนูหลักบนมือถือ");

    const links = [
      { label: "ม็อดเกม", href: isHome ? "#mods" : `${base}index.html#mods`, cur: isHome },
      { label: "ม็อดเกม 18+", href: `${base}adult.html`, cur: isAdult },
      { label: "ปกและโลโก้ Steam", href: `${base}covers.html`, cur: curFile === "covers.html" },
      { label: "คำถามที่พบบ่อย", href: isHome ? "#faq" : `${base}index.html#faq`, cur: false },
      { label: "แจ้งปัญหา / เสนอแนะ", href: `${base}report.html`, cur: curFile === "report.html" },
      { label: "🍵 เลี้ยงชาเขียว", href: `${base}donate.html`, cur: curFile === "donate.html" },
      { label: "ทักแชตเพจ Messenger", href: "https://m.me/TripleT.Translate", external: true },
    ];
    for (const item of links) {
      const a = document.createElement("a");
      a.href = item.href;
      if (item.external) { a.target = "_blank"; a.rel = "noopener"; }
      a.textContent = item.label;
      if (item.cur) a.setAttribute("aria-current", "page");
      a.addEventListener("click", () => setMenu(false));
      drawerNav.append(a);
    }
    drawerInner.append(drawerNav);
    drawer.append(drawerInner);
    header.append(drawer);

    let menuOpen = false;
    function setMenu(open) {
      menuOpen = open;
      drawer.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      drawer.inert = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "ปิดเมนูนำทาง" : "เปิดเมนูนำทาง");
      header.classList.toggle("menu-open", open);
    }
    drawer.inert = true;
    matchMedia("(max-width: 700px)").addEventListener("change", () => setMenu(false));
    menuBtn.addEventListener("click", () => setMenu(!menuOpen));
    document.addEventListener("click", e => { if (menuOpen && !header.contains(e.target)) setMenu(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && menuOpen) { setMenu(false); menuBtn.focus(); } });
  }

  // ===== card report button, quick cover strip, instant search, and back-to-top =====
  const modsSec = document.getElementById("mods");
  const modsGrid = modsSec && modsSec.querySelector(".mods");
  const modCards = modsGrid ? [...modsGrid.querySelectorAll(":scope > article.mod[id]")] : [];
  const isAdultPage = /adult\.html$/i.test(location.pathname);

  // 1. Copy-link button on every game card
  const icoLink = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>';
  const icoCheck = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>';
  function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.append(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); }
      catch (err) { reject(err); }
      finally { ta.remove(); }
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }
  for (const card of modCards) {
    const id = card.id;
    if (!SITE.mods[id]) continue;
    const actions = card.querySelector(".body .actions");
    if (!actions) continue;
    if (!actions.querySelector(".btn-link")) {
      const sh = document.createElement("button");
      sh.type = "button";
      sh.className = "btn btn-link";
      sh.title = "คัดลอกลิงก์ม็อดเกมนี้";
      sh.setAttribute("aria-label", `คัดลอกลิงก์ม็อด ${SITE.mods[id].name || id}`);
      sh.innerHTML = icoLink + "<span>แชร์ลิงก์</span>";
      let timer = 0;
      sh.addEventListener("click", () => {
        const url = new URL("share/" + id + ".html", location.href).href;
        copyText(url).then(() => {
          clearTimeout(timer);
          sh.classList.add("copied");
          sh.classList.remove("pop-ok"); void sh.offsetWidth; sh.classList.add("pop-ok");
          sh.innerHTML = icoCheck + "<span>คัดลอกแล้ว</span>";
          timer = setTimeout(() => {
            sh.classList.remove("copied", "pop-ok");
            sh.innerHTML = icoLink + "<span>แชร์ลิงก์</span>";
          }, 1800);
        }).catch(() => {});
      });
      actions.append(sh);
    }
  }

  // 2. Quick cover strip + instant search bar above game cards
  if (modsGrid && modCards.length > 1) {
    const tools = document.createElement("div");
    tools.className = "mod-tools";

    // Quick cover strip
    const strip = document.createElement("div");
    strip.className = "quick-strip";
    strip.setAttribute("aria-label", "ทางลัดเลือกเกม");
    for (const card of modCards) {
      const id = card.id;
      const m = SITE.mods[id] || {};
      const imgEl = card.querySelector(".shot img");
      const a = document.createElement("a");
      a.className = "quick-item";
      a.href = "#" + id;
      a.title = m.name || id;
      const art = document.createElement("span");
      art.className = "q-art";
      if (imgEl) {
        // reuse the card's <picture> (WebP + JPG fallback) so the strip shares the same downloaded file
        const pic = imgEl.closest("picture");
        const node = pic ? pic.cloneNode(true) : imgEl.cloneNode(false);
        const im = node.tagName === "IMG" ? node : node.querySelector("img");
        im.removeAttribute("fetchpriority"); im.removeAttribute("class");
        im.alt = m.short || m.name || id;
        im.loading = "lazy";
        art.append(node);
      }
      const nm = document.createElement("span");
      nm.className = "q-name";
      nm.textContent = m.short || (card.querySelector("h3") ? card.querySelector("h3").textContent : id);
      a.append(art, nm);
      a.addEventListener("click", e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        card.classList.add("in");
        card.tabIndex = -1;
        card.focus({ preventScroll: true });
        history.replaceState(history.state, "", "#" + id);
        card.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "start" });
        if (!motion.matches) handleHash(false);
      });
      strip.append(a);
    }

    // Search row
    const sRow = document.createElement("div");
    sRow.className = "search-row";
    const sBox = document.createElement("div");
    sBox.className = "search-box";
    sBox.innerHTML = '<svg class="s-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    const input = document.createElement("input");
    input.type = "search";
    input.id = "modSearch";
    input.autocomplete = "off";
    input.setAttribute("aria-label", "ค้นหาเกม");
    input.placeholder = isAdultPage
      ? "ค้นหาเกม 18+ เช่น ขบวนที่ 45"
      : "ค้นหาเกม เช่น เกเตอร์, va11";
    const clr = document.createElement("button");
    clr.type = "button";
    clr.className = "search-clear";
    clr.setAttribute("aria-label", "ล้างคำค้นหา");
    clr.textContent = "×";
    clr.tabIndex = -1;
    sBox.append(input, clr);

    const countEl = document.createElement("span");
    countEl.className = "search-count";
    countEl.setAttribute("aria-live", "polite");
    countEl.setAttribute("aria-hidden", "true");

    const sortBox = document.createElement("div");
    sortBox.className = "sort-toggle";
    sortBox.setAttribute("role", "group");
    sortBox.setAttribute("aria-label", "เรียงลำดับเกม");
    const sortPill = document.createElement("span");
    sortPill.className = "sort-pill";
    sortPill.setAttribute("aria-hidden", "true");
    const btnUpdated = document.createElement("button");
    btnUpdated.type = "button";
    btnUpdated.textContent = "อัปเดตล่าสุด";
    btnUpdated.setAttribute("aria-pressed", "true");
    const btnLatest = document.createElement("button");
    btnLatest.type = "button";
    btnLatest.textContent = "เพิ่มล่าสุด";
    btnLatest.setAttribute("aria-pressed", "false");
    const btnPopular = document.createElement("button");
    btnPopular.type = "button";
    btnPopular.textContent = "ยอดนิยม";
    btnPopular.setAttribute("aria-pressed", "false");
    btnPopular.hidden = true;
    const btnAZ = document.createElement("button");
    btnAZ.type = "button";
    btnAZ.textContent = "A–Z";
    btnAZ.setAttribute("aria-pressed", "false");
    sortBox.append(sortPill, btnUpdated, btnLatest, btnPopular, btnAZ);

    sBox.append(countEl); // inside the search box: showing it must not re-wrap the row (it used to push the chips down)
    sRow.append(sBox, sortBox);

    // Genre filter chips (only shown when this page has 2+ distinct genres)
    const genreCounts = new Map();
    for (const card of modCards) {
      const m = SITE.mods[card.id] || {};
      for (const g of (m.genres || [])) genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    }
    let activeGenre = "";
    const genreBtns = [];
    let genreBar = null;
    if (genreCounts.size >= 2) {
      genreBar = document.createElement("div");
      genreBar.className = "genre-bar";
      genreBar.setAttribute("role", "group");
      genreBar.setAttribute("aria-label", "กรองตามแนวเกม");
      const entries = [["", modCards.length], ...[...genreCounts.entries()].sort((a, b) => b[1] - a[1])];
      for (const [g, cnt] of entries) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "genre-chip";
        b.dataset.genre = g;
        b.setAttribute("aria-pressed", String(g === ""));
        const lbl = document.createElement("span");
        lbl.textContent = g || "ทั้งหมด";
        const num = document.createElement("em");
        num.textContent = cnt;
        b.append(lbl, num);
        b.addEventListener("click", () => {
          activeGenre = (activeGenre === g && g !== "") ? "" : g;
          for (const gb of genreBtns) gb.setAttribute("aria-pressed", String(gb.dataset.genre === activeGenre));
          filter(input.value);
        });
        genreBtns.push(b);
        genreBar.append(b);
      }
    }

    const sortBtns = { updated: btnUpdated, latest: btnLatest, popular: btnPopular, az: btnAZ };
    function syncPill(activeBtn, instant) {
      if (!activeBtn || !activeBtn.offsetWidth) return;
      if (instant) sortPill.style.transition = "none";
      sortPill.style.width = activeBtn.offsetWidth + "px";
      sortPill.style.transform = `translateX(${activeBtn.offsetLeft - 3}px)`;
      if (instant) { void sortPill.offsetWidth; sortPill.style.transition = ""; }
    }
    requestAnimationFrame(() => syncPill(sortBtns[curSort], true));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncPill(sortBtns[curSort], true));
    }
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(() => syncPill(sortBtns[curSort], true)).observe(sortBox);
    }
    window.addEventListener("resize", () => syncPill(sortBtns[curSort], true));

    let curSort = "updated";
    const origOrder = modCards.map((card, idx) => ({
      id: card.id,
      idx,
      card,
      chip: strip.querySelector(`a[href="#${card.id}"]`),
      key: ((SITE.mods[card.id] && SITE.mods[card.id].name) || card.id).toLowerCase(),
      fallbackDate: Date.parse((SITE.mods[card.id] && SITE.mods[card.id].date) || "") || 0,
    }));
    // Keep each new result in its own slot, even when it moved several rows.
    function animateResult(el, dx, dy) {
      const x = Math.sign(dx) * Math.min(8, Math.abs(dx));
      const y = Math.sign(dy) * Math.min(10, Math.abs(dy));
      el.animate(
        [{ transform: `translate(${x}px, ${y}px)`, opacity: 0.65 }, { transform: "none", opacity: 1 }],
        { duration: 200, easing: "ease-out" }
      );
    }
    const compact = matchMedia("(max-width: 768px), (pointer: coarse)");
    function animateCards() {
      return !compact.matches && !motion.matches && !!Element.prototype.animate;
    }
    function flipAnimate(els, mutate) {
      if (!animateCards()) { mutate(); return; }
      const before = new Map();
      for (const el of els) {
        if (!el || el.hidden || el.classList.contains("mod-hidden")) continue;
        before.set(el, el.getBoundingClientRect());
      }
      mutate();
      for (const [el, b] of before) {
        const a = el.getBoundingClientRect();
        const dx = b.left - a.left, dy = b.top - a.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
        animateResult(el, dx, dy);
      }
    }
    function applySort(mode, force) {
      if (mode === curSort && !force) return;
      curSort = mode;
      try { sessionStorage.setItem("tt-sort", mode); } catch {}
      for (const [k, b] of Object.entries(sortBtns)) b.setAttribute("aria-pressed", String(k === mode));
      syncPill(sortBtns[mode], motion.matches || Boolean(force));
      const ordered = mode === "az"
        ? [...origOrder].sort((a, b) => a.key.localeCompare(b.key, "en"))
        : mode === "updated"
          ? [...origOrder].sort((a, b) => (((liveUpdated[b.id] || b.fallbackDate) - (liveUpdated[a.id] || a.fallbackDate)) || (a.idx - b.idx)))
          : mode === "popular"
            ? [...origOrder].sort((a, b) => ((liveDownloads[b.id] || 0) - (liveDownloads[a.id] || 0)) || (a.idx - b.idx))
            : origOrder;
      const targets = [
        ...ordered.map(it => it.chip).filter(Boolean),
        ...ordered.map(it => it.card),
      ];
      flipAnimate(targets, () => {
        for (const it of ordered) {
          modsGrid.append(it.card);
          if (it.chip) strip.append(it.chip);
        }
        strip.dispatchEvent(new Event("tileschange"));
      });
    }
    btnLatest.addEventListener("click", () => applySort("latest"));
    btnUpdated.addEventListener("click", () => applySort("updated"));
    btnPopular.addEventListener("click", () => applySort("popular"));
    btnAZ.addEventListener("click", () => applySort("az"));
    onLiveReleases = () => {
      if (hasLiveDownloads && btnPopular.hidden) {
        btnPopular.hidden = false;
        requestAnimationFrame(() => syncPill(sortBtns[curSort], true));
      }
      if (curSort === "updated") applySort("updated", true);
      else if (curSort === "popular") applySort("popular", true);
    };

    tools.append(sRow);
    if (genreBar) tools.append(genreBar);
    tools.append(strip);

    modsGrid.before(tools);
    {
      let initSort = "updated";
      try {
        const savedSort = sessionStorage.getItem("tt-sort");
        if (savedSort && sortBtns[savedSort] && !sortBtns[savedSort].hidden) initSort = savedSort;
      } catch {}
      applySort(initSort, true);
      requestAnimationFrame(() => syncPill(sortBtns[curSort], true));
    }

    // Empty search state
    const emptyBox = document.createElement("div");
    emptyBox.className = "search-empty";
    emptyBox.setAttribute("role", "status");
    emptyBox.hidden = true;
    tools.after(emptyBox);

    const norm = s => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
    const index = origOrder.map(({card, chip}) => {
      const m = SITE.mods[card.id] || {};
      const hay = norm([
        card.id, m.name, m.short, ...(m.aliases || []), ...(m.genres || []),
        card.querySelector("h3") ? card.querySelector("h3").textContent : "",
        card.querySelector("ul") ? card.querySelector("ul").textContent : ""
      ].join(" "));
      return { card, chip, hay, genres: m.genres || [] };
    });

    const otherMods = Object.entries(SITE.mods)
      .filter(([id, m]) => Boolean(m.adult) !== isAdultPage)
      .map(([id, m]) => ({
        id, m,
        hay: norm([id, m.name, m.short, ...(m.aliases || [])].join(" "))
      }));

    let searchFrame;
    function filter(raw) {
      cancelAnimationFrame(searchFrame);
      const q = norm(raw);
      clr.classList.toggle("show", Boolean(q));
      clr.tabIndex = q ? 0 : -1;
      const useAnim = animateCards();
      const before = new Map();
      const wasHidden = new Map();
      if (useAnim) for (const item of index) {
        const hid = item.card.classList.contains("mod-hidden");
        wasHidden.set(item.card, hid);
        if (!hid) before.set(item.card, item.card.getBoundingClientRect());
      }
      let shown = 0;
      const filtering = Boolean(q || activeGenre);
      for (const item of index) {
        const hitQ = !q || item.hay.includes(q);
        const hitG = !activeGenre || item.genres.includes(activeGenre);
        const hit = hitQ && hitG;
        item.card.classList.toggle("mod-hidden", !hit);
        if (item.chip) item.chip.hidden = !hit;
        if (hit) {
          item.card.classList.add("in");
          shown++;
        }
      }
      strip.hidden = shown === 0;
      strip.dispatchEvent(new Event("tileschange"));
      if (useAnim) {
        for (const item of index) {
          const card = item.card;
          if (card.classList.contains("mod-hidden")) continue;
          if (wasHidden.get(card) && item.chip && !item.chip.classList.contains("row-extra")) animateResult(item.chip, 0, 6);
          if (wasHidden.get(card)) {
            animateResult(card, 0, 10);
          } else if (before.has(card)) {
            const b = before.get(card), a = card.getBoundingClientRect();
            const dy = b.top - a.top;
            if (Math.abs(dy) >= 2) animateResult(card, 0, dy);
          }
        }
      }
      if (filtering) {
        countEl.textContent = `${shown} จาก ${index.length} เกม`;
        countEl.classList.add("show");
        sBox.classList.add("has-count");
        countEl.removeAttribute("aria-hidden");
      } else {
        countEl.classList.remove("show");
        sBox.classList.remove("has-count");
        countEl.setAttribute("aria-hidden", "true");
      }
      if (filtering && shown === 0) {
        const cross = q ? otherMods.filter(o => o.hay.includes(q)) : [];
        emptyBox.innerHTML = "";
        const p = document.createElement("p");
        p.textContent = q && activeGenre
          ? `ไม่พบเกมแนว “${activeGenre}” ที่ตรงกับ “${raw.trim()}”`
          : q
            ? `ไม่พบเกมที่ตรงกับ “${raw.trim()}” ในหน้านี้`
            : `ไม่พบเกมแนว “${activeGenre}” ในหน้านี้`;
        emptyBox.append(p);
        const btns = document.createElement("div");
        btns.className = "btns";
        if (activeGenre) {
          const rst = document.createElement("button");
          rst.type = "button";
          rst.className = "btn primary";
          rst.textContent = "แสดงทุกแนวเกม";
          rst.addEventListener("click", () => {
            activeGenre = "";
            for (const gb of genreBtns) gb.setAttribute("aria-pressed", String(gb.dataset.genre === ""));
            filter(input.value);
          });
          btns.append(rst);
        }
        for (const o of cross) {
          const a = document.createElement("a");
          a.className = "btn primary";
          a.href = (o.m.adult ? "adult.html#" : "index.html#") + o.id;
          a.textContent = (o.m.adult ? "อยู่ในหน้าม็อดเกม 18+: " : "อยู่ในหน้าหลัก: ") + (o.m.short || o.m.name) + " →";
          btns.append(a);
        }
        const queued = q && (SITE.queue || []).find(game => norm(game.name) === q);
        if (queued) {
          const link = document.createElement("a");
          link.href = "index.html#translation-queue";
          link.className = "btn";
          link.textContent = queued.name + " อยู่ในคิวแปล →";
          btns.append(link);
        } else if (q && !cross.length && !index.some(item => item.hay.includes(q))) {
          const req = document.createElement("a");
          req.className = (cross.length || activeGenre) ? "btn" : "btn primary";
          req.href = "report.html?type=idea&gameName=" + encodeURIComponent(raw.trim());
          req.textContent = "อยากให้แปลเกมนี้? เสนอชื่อเกมได้ที่นี่ →";
          btns.append(req);
        }
        emptyBox.append(btns);
        emptyBox.hidden = false;
      } else {
        emptyBox.hidden = true;
      }
    }

    window.addEventListener("hashchange", () => {
      const target = document.getElementById(location.hash.slice(1));
      if (!target?.matches("article.mod.mod-hidden")) return;
      input.value = "";
      activeGenre = "";
      for (const gb of genreBtns) gb.setAttribute("aria-pressed", String(gb.dataset.genre === ""));
      filter("");
      target.scrollIntoView({ behavior: "instant", block: "start" });
    });

    function scheduleSearch(event) {
      cancelAnimationFrame(searchFrame);
      if (!event.isComposing) searchFrame = requestAnimationFrame(() => filter(input.value));
    }
    input.addEventListener("input", scheduleSearch);
    input.addEventListener("compositionend", scheduleSearch);
    clr.addEventListener("click", () => { input.value = ""; filter(""); input.focus(); });
    input.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        if (input.value) { input.value = ""; filter(""); }
        else input.blur();
      }
    });
    document.addEventListener("keydown", e => {
      if (clModal?.open || e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      input.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "center" });
      input.focus();
    });
  }

  // 3. Floating back-to-top button
  const toTop = document.createElement("button");
  toTop.type = "button";
  toTop.className = "to-top";
  toTop.setAttribute("aria-label", "กลับขึ้นด้านบน");
  toTop.title = "กลับขึ้นด้านบน";
  toTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0-6 6m6-6 6 6"/></svg>';
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: motion.matches ? "instant" : "smooth" }));
  document.body.append(toTop);
  // 4. Floating Messenger contact button (glides smoothly above back-to-top when scrolling)
  const msgFab = document.createElement("a");
  msgFab.className = "msg-fab";
  msgFab.href = "https://m.me/TripleT.Translate";
  msgFab.target = "_blank";
  msgFab.rel = "noopener";
  msgFab.setAttribute("aria-label", "ทักแชตเพจ Messenger");
  msgFab.title = "ทักแชตเพจ Messenger";
  msgFab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78a.8.8 0 0 0 1.12.71l1.98-.87c.17-.08.36-.09.54-.04.92.25 1.9.38 2.9.38 5.64 0 10-4.13 10-9.7S17.64 2 12 2Zm6.01 7.45-2.94 4.66a1.5 1.5 0 0 1-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66a1.5 1.5 0 0 1 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63Z"/></svg>';
  document.body.append(msgFab);
  const syncTop = () => {
    const show = window.scrollY > 420;
    toTop.classList.toggle("show", show);
    toTop.tabIndex = show ? 0 : -1;
    toTop.setAttribute("aria-hidden", String(!show));
  };
  window.addEventListener("scroll", syncTop, { passive: true });
  syncTop();

  // ===== animation =====

  // smooth open/close for every <details> (install guides + FAQ); the "วิธีติดตั้ง" buttons toggle their guide
  const isOpen = d => d.open && !d.classList.contains("closing");
  const syncButtons = (d, open) => {
    if (d.id) document.querySelectorAll(`[data-open="${d.id}"]`).forEach(b => b.setAttribute("aria-expanded", String(open)));
  };
  function setDetails(d, open, done) {
    syncButtons(d, open);
    if (motion.matches || !d.animate) { d._anim?.cancel(); (d._fades || []).forEach(f => f.cancel()); d.style.overflow = ""; d.open = open; d.classList.remove("closing"); if (done) done(); return; }
    const from = d.getBoundingClientRect().height;
    if (d._anim) d._anim.cancel();
    d.classList.remove("closing");
    d.open = open;
    const to = d.getBoundingClientRect().height;
    d.open = true;                                   // keep the content visible while it slides
    if (!open) d.classList.add("closing");
    d.style.overflow = "hidden";
    const opts = { duration: 240, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" };
    (d._fades || []).forEach(f => f.cancel());
    const a = d.animate({ height: [from + "px", to + "px"] }, opts);
    d._fades = [...d.querySelectorAll(":scope > :not(summary)")].map(el => el.animate(
      open ? { opacity: [0, 1], transform: ["translateY(-8px)", "none"] } : { opacity: [1, 0], transform: ["none", "translateY(-8px)"] },
      { ...opts, duration: open ? 210 : 150 }));
    d._anim = a;
    a.onfinish = () => {
      d._anim = null; d.style.overflow = "";
      if (!open) { d.open = false; d.classList.remove("closing"); }
      a.cancel(); d._fades.forEach(f => f.cancel()); d._fades = [];   // back to natural height / full opacity
      if (done) done();
    };
  }
  document.querySelectorAll("details > summary").forEach(s => s.addEventListener("click", e => {
    e.preventDefault();
    const d = s.parentElement;
    setDetails(d, !isOpen(d));
  }));
  document.querySelectorAll("[data-open]").forEach(btn => {
    const d = document.getElementById(btn.dataset.open);
    btn.setAttribute("aria-controls", d.id);
    btn.setAttribute("aria-expanded", String(d.open));
    btn.addEventListener("click", () => {
      const open = !isOpen(d);
      setDetails(d, open, open ? () => d.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "nearest" }) : null);
    });
  });

  // floating letters behind the hero (Thai, Japanese, Korean, Latin: "translation")
  // pause the looping hero animations (blobs, floating glyphs, logo bob, text shine) while the hero is off-screen
  const heroEl = document.querySelector(".hero");
  if (heroEl && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => heroEl.classList.toggle("hero-off", !e.isIntersecting)).observe(heroEl);
  }
  const glyphBox = document.querySelector(".glyphs");
  if (glyphBox && !motion.matches) {
    const chars = "กขคทนภษไ๑あカ文한글ATÉ".split("");
    const n = innerWidth < 640 ? 10 : 18;
    for (let i = 0; i < n; i++) {
      const g = document.createElement("span");
      g.className = "glyph";
      g.textContent = chars[Math.floor(Math.random() * chars.length)];
      const dur = 14 + Math.random() * 14;
      g.style.left = (Math.random() * 100) + "%";
      g.style.fontSize = (16 + Math.random() * 30) + "px";
      g.style.animationDuration = dur + "s";
      g.style.animationDelay = (-Math.random() * dur) + "s";
      g.style.setProperty("--o", (0.12 + Math.random() * 0.25).toFixed(2));
      g.style.setProperty("--r", (Math.random() * 60 - 30).toFixed(0) + "deg");
      if (Math.random() < 0.45) g.style.color = "var(--accent2)";
      glyphBox.append(g);
    }
  }

  // count-up numbers in the hero stats
  const counters = document.querySelectorAll("[data-count]");
  if (!motion.matches) counters.forEach(el => {
    const end = +el.dataset.count, plus = el.dataset.plus ? "+" : "", t0 = performance.now() + 500, len = 1400;
    const fmt = v => v.toLocaleString("en-US") + plus;
    el.textContent = fmt(0);
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / len));
      el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  // fade-in only for standalone cards on donate/report pages (mod cards render immediately with no scroll gap)
  if (!motion.matches && "IntersectionObserver" in window) {
    const items = document.querySelectorAll(".support, .form");
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { threshold: 0.08, rootMargin: "0px 0px -20px 0px" });
    items.forEach(el => {
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  const btn = document.getElementById("themeBtn");
  const apply = t => { if (t) document.documentElement.setAttribute("data-theme", t); else document.documentElement.removeAttribute("data-theme"); };
  try { apply(localStorage.getItem("theme")); } catch (e) {}
  // theme switch: a solid layer in the new background colour fades in over the page, the theme swaps
  // underneath, then the layer fades out. Only one layer's opacity animates (compositor only), so it stays
  // smooth even with the blurred header and the decorative animations; the costly repaint happens while
  // the page is covered. (A View Transitions cross-fade dropped frames here.) Reduced motion: instant.
  let switching = false;
  if (btn) btn.onclick = () => {
    if (switching) return;
    const root = document.documentElement;
    const cur = root.getAttribute("data-theme") ||
      (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    const next = cur === "light" ? "dark" : "light";
    const swap = () => { apply(next); try { localStorage.setItem("theme", next); } catch (e) {} };
    if (motion.matches || !document.body.animate) return swap();
    switching = true;
    const veil = document.createElement("div");
    veil.className = "theme-veil";
    veil.style.background = next === "light" ? "#f5f7fc" : "#0b1020";
    document.body.append(veil);
    const ease = "cubic-bezier(.4,0,.2,1)";
    btn.querySelectorAll("svg").forEach(s => s.animate(
      { transform: ["rotate(-90deg) scale(.6)", "none"], opacity: [0, 1] }, { duration: 280, easing: ease }));
    veil.animate({ opacity: [0, 1] }, { duration: 120, easing: ease, fill: "forwards" }).finished.then(() => {
      swap();
      requestAnimationFrame(() => requestAnimationFrame(() =>
        veil.animate({ opacity: [1, 0] }, { duration: 160, easing: ease, fill: "forwards" }).finished
          .then(() => { veil.remove(); switching = false; })));
    });
  };
})();

/* Long rows of game tiles (quick strip on index/adult, cover grid on covers.html):
   wide screens show two rows and hide the rest behind a "show all" button;
   phones scroll the row sideways, so show a fade on the edge and a one-time swipe hint. */
(function () {
  const rows = [...document.querySelectorAll(".quick-strip, .cover-grid")];
  if (!rows.length) return;
  const sideways = el => /auto|scroll/.test(getComputedStyle(el).overflowX);
  for (const row of rows) {
    const items = () => [...row.children].filter(el => !el.hidden);
    const more = document.createElement("button");
    more.type = "button";
    more.className = "row-more";
    more.hidden = true;
    let open = false;
    const hint = document.createElement("p");
    hint.className = "swipe-hint";
    hint.hidden = true;
    hint.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7 3 12l5 5M16 7l5 5-5 5M3 12h18"/></svg>ปัดซ้าย-ขวาเพื่อดูเกมอื่น';
    row.after(more, hint);
    let swiped = false;
    function edges() {
      const max = row.scrollWidth - row.clientWidth;
      row.classList.toggle("fade-l", row.scrollLeft > 4);
      row.classList.toggle("fade-r", row.scrollLeft < max - 4);
    }
    function layout() {
      items().forEach(el => el.classList.remove("row-extra"));
      more.hidden = true;
      row.classList.remove("fade-l", "fade-r");
      if (sideways(row)) {
        const scrollable = row.scrollWidth > row.clientWidth + 4;
        hint.hidden = !scrollable;
        hint.classList.toggle("gone", swiped);
        if (scrollable) edges();
        return;
      }
      hint.hidden = true;
      const list = items();
      const tops = [...new Set(list.map(el => el.offsetTop))].sort((x, y) => x - y);
      if (tops.length <= 2) return;
      const extra = list.filter(el => el.offsetTop > tops[1]);
      more.hidden = false;
      more.textContent = open ? "ย่อรายการเกม" : `ดูทั้งหมด ${list.length} เกม (+${extra.length})`;
      more.setAttribute("aria-expanded", String(open));
      if (!open) extra.forEach(el => el.classList.add("row-extra"));
    }
    // animate the reveal / collapse (the extra tiles used to pop in and out with no motion).
    // State changes run on timers, never on animation promises: a hidden tab may not play animations at all.
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const ease = "cubic-bezier(.22,1,.36,1)";
    let busy = false;
    function grow(h0) {
      const h1 = row.offsetHeight;
      if (Math.abs(h0 - h1) < 2) return;
      row.style.overflow = "hidden";
      row.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 240, easing: ease });
      setTimeout(() => { row.style.overflow = ""; }, 360);
    }
    more.addEventListener("click", () => {
      if (motion.matches || !Element.prototype.animate) { open = !open; layout(); return; }
      if (busy) return;
      busy = true;
      const h0 = row.offsetHeight;
      if (!open) {
        const hidden = items().filter(el => el.classList.contains("row-extra"));
        open = true; layout();
        hidden.forEach((el, i) => el.animate(
          [{ opacity: 0, transform: "translateY(14px) scale(.96)" }, { opacity: 1, transform: "none" }],
          { duration: 220, delay: Math.min(100, i * 20), easing: ease, fill: "backwards" }));
        grow(h0);
        setTimeout(() => { busy = false; }, 360);
      } else {
        const tops = [...new Set(items().map(el => el.offsetTop))].sort((x, y) => x - y);
        const extra = items().filter(el => el.offsetTop > tops[1]);
        extra.forEach(el => el.animate(
          [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(10px) scale(.97)" }],
          { duration: 170, easing: "ease-in", fill: "forwards" }));
        setTimeout(() => {
          open = false; layout();
          extra.forEach(el => el.getAnimations().forEach(an => an.cancel()));
          grow(h0);
          setTimeout(() => { busy = false; }, 360);
        }, 170);
      }
    });
    row.addEventListener("tileschange", () => {
      row.scrollLeft = 0;
      layout();
    });
    row.addEventListener("scroll", () => {
      edges();
      if (!swiped && row.scrollLeft > 20) { swiped = true; hint.classList.add("gone"); }
    }, { passive: true });
    layout();
    let t;
    addEventListener("resize", () => { clearTimeout(t); t = setTimeout(layout, 120); });
  }
})();

/* Before / After cover comparison slider on covers.html (all 14 games, preloaded & flicker-free) */
(function () {
  const motion = matchMedia("(prefers-reduced-motion: reduce)"); // own copy: this IIFE cannot see the one at the top
  const card = document.querySelector("[data-cover-compare]");
  if (!card) return;
  const stage = card.querySelector(".ba-stage");
  const range = card.querySelector(".ba-range");
  const imgAfter = card.querySelector(".ba-after");
  const imgBefore = card.querySelector(".ba-before");
  let titleLayer;
  const titleEl = card.querySelector(".ba-title");
  const dlBtn = card.querySelector(".ba-dl");
  const picksEl = card.querySelector(".ba-picks");
  const items = [...document.querySelectorAll("#steam-covers .cover-pick, #steam-covers-18 .cover-pick")].map(a => {
    const img = a.querySelector("img");
    const srcEl = a.querySelector("picture source[type='image/webp']");
    const src = (img && img.getAttribute("src")) || "";
    const m = src.match(/steamcover-([a-z0-9]+)\.(?:jpg|webp)/i);
    if (!m) return null;
    const id = m[1];
    const name = (a.querySelector(".name") && a.querySelector(".name").textContent.trim()) || id;
    const adult = Boolean(a.closest("#steam-covers-18"));
    return {
      id, name, adult,
      href: a.getAttribute("href") || "#",
      thSrc: src,
      thWebp: (srcEl && srcEl.getAttribute("srcset")) || `assets/steamcover-${id}.webp`,
      enSrc: `assets/steamcover-${id}-en.jpg`,
      enWebp: `assets/steamcover-${id}-en.webp`,
    };
  }).filter(Boolean);
  if (!items.length || !stage || !range) return;

  // Detect WebP support once so preload and display use the exact same cached URL
  const supportsWebp = (() => {
    try {
      const c = document.createElement("canvas");
      return c.toDataURL && c.toDataURL("image/webp").startsWith("data:image/webp");
    } catch (e) { return false; }
  })();
  const pickUrl = (jpg, webp) => supportsWebp ? webp : jpg;

  const cache = new Map();
  function preload(url) {
    if (cache.has(url)) return cache.get(url);
    const p = new Promise(resolve => {
      const im = new Image();
      im.decoding = "async";
      const failed = () => { cache.delete(url); resolve(null); };
      im.onload = () => im.decode ? im.decode().then(() => resolve(url), failed) : resolve(url);
      im.onerror = failed;
      im.src = url;
    });
    cache.set(url, p);
    return p;
  }

  // Reuse the original image already requested by the HTML parser.
  const initialOriginal = imgBefore.getAttribute("src");

  const setPos = v => {
    const clamped = Math.max(0, Math.min(100, Number(v) || 0));
    stage.style.setProperty("--pos", clamped + "%");
    range.value = String(clamped);
  };
  const endDrag = () => document.body.classList.remove("ba-dragging");
  range.addEventListener("pointerdown", () => {
    document.body.classList.add("ba-dragging");
    try { window.getSelection()?.removeAllRanges(); } catch (e) {}
  });
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", endDrag);
  range.addEventListener("input", () => setPos(range.value));

  let seq = 0;
  let initialized = false;
  const btns = [];
  let anims = [];
  const animateSwap = () => {
    if (motion.matches || !Element.prototype.animate) return;
    anims.forEach(a => a.cancel());
    anims = [
      ...[imgAfter, imgBefore, titleLayer].filter(Boolean).map(im => im.animate(
        [{ opacity: 0, transform: "translateY(10px) scale(.975)" }, { opacity: 1, transform: "translateY(0) scale(1)" }],
        { duration: 220, easing: "cubic-bezier(.22,1,.36,1)" }
      )),
      titleEl.animate(
        [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
        { duration: 280, easing: "cubic-bezier(.22,1,.36,1)" }
      ),
    ];
  };
  const error = document.createElement("div");
  error.className = "ba-error";
  error.hidden = true;
  error.setAttribute("role", "status");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "btn";
  retry.textContent = "ลองอีกครั้ง";
  picksEl.after(error);
  async function loadCover(jpg, webp) {
    return (supportsWebp && await preload(webp)) || preload(jpg);
  }
  function selectItem(it) {
    const mySeq = ++seq;
    error.hidden = true;
    stage.classList.add("loading");
    stage.setAttribute("aria-busy", "true");
    const original = it.enSrc === initialOriginal.split("?")[0] ? initialOriginal : it.enSrc;
    Promise.all([loadCover(it.thSrc, it.thWebp),
      original === initialOriginal ? preload(original) : loadCover(original, it.enWebp)
    ]).then(([thUrl, enUrl]) => {
      if (mySeq !== seq) return;
      stage.classList.remove("loading");
      stage.setAttribute("aria-busy", "false");
      if (!thUrl || !enUrl) {
        if (!initialized) stage.style.visibility = "hidden";
        retry.onclick = () => selectItem(it);
        error.hidden = false;
        error.replaceChildren("โหลดปก " + it.name + " ไม่สำเร็จ ", retry);
        return;
      }
      stage.style.visibility = "";
      dlBtn.href = it.href;
      titleEl.textContent = it.name;
      for (const b of btns) b.setAttribute("aria-pressed", String(b.dataset.id === it.id));
      if (imgAfter.dataset.loaded === thUrl && imgBefore.dataset.loaded === enUrl) return;
      const doAnim = initialized;
      initialized = true;
      imgAfter.src = thUrl;
      imgAfter.closest("picture")?.querySelector("source")?.remove();
      titleLayer?.remove();
      titleLayer = null;
      if (it.id === "mouthwashing") {
        // The title has a different baseline offset from the eye artwork.
        titleLayer = new Image();
        titleLayer.className = "ba-img ba-mouthwashing-title";
        titleLayer.alt = "";
        titleLayer.src = thUrl;
        imgBefore.before(titleLayer);
      }
      imgAfter.setAttribute("data-loaded", thUrl);
      imgAfter.alt = `ปก ${it.name} ภาษาไทย`;
      imgBefore.src = enUrl;
      imgBefore.setAttribute("data-loaded", enUrl);
      imgBefore.alt = `ปก ${it.name} ต้นฉบับภาษาอังกฤษ`;
      if (doAnim) animateSwap();
    });
  }
  for (const it of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ba-pick" + (it.adult ? " is-18" : "");
    b.dataset.id = it.id;
    b.textContent = it.name;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => selectItem(it));
    b.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || navigator.connection?.saveData || it === items[0]) return;
      preload(pickUrl(it.thSrc, it.thWebp));
      preload(pickUrl(it.enSrc, it.enWebp));
    }, { once: true });
    btns.push(b);
    picksEl.append(b);
  }
  selectItem(items[0]);
  setPos(50);

})();

/* Enlarged cover view: game cards on index/adult, and the selected cover on covers.html */
(function () {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const ZOOM = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>';
  const ARROW = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  let box, img, cap, count, prev, next, list = [], at = 0, opener = null, seq = 0, closing = 0;

  function build() {
    box = document.createElement("dialog");
    box.className = "lb";
    box.setAttribute("aria-labelledby", "lbCap");
    box.innerHTML =
      '<div class="lb-shade" data-lb-close></div>' +
      '<figure class="lb-fig"><img class="lb-img" alt="">' +
      '<figcaption><span id="lbCap" aria-live="polite"></span><span class="lb-count"></span></figcaption></figure>' +
      `<button type="button" class="lb-btn lb-prev" aria-label="ภาพก่อนหน้า">${ARROW("M15 5l-7 7 7 7")}</button>` +
      `<button type="button" class="lb-btn lb-next" aria-label="ภาพถัดไป">${ARROW("M9 5l7 7-7 7")}</button>` +
      `<button type="button" class="lb-btn lb-close" data-lb-close aria-label="ปิดภาพขยาย">${ARROW("M6 6l12 12M18 6L6 18")}</button>`;
    img = box.querySelector(".lb-img");
    cap = box.querySelector("#lbCap");
    count = box.querySelector(".lb-count");
    prev = box.querySelector(".lb-prev");
    next = box.querySelector(".lb-next");
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    box.addEventListener("click", e => { if (e.target.closest("[data-lb-close]")) close(); });
    box.addEventListener("cancel", e => { e.preventDefault(); close(); });
    box.addEventListener("close", () => {
      clearTimeout(closing);
      closing = 0;
      seq++;
      box.classList.remove("closing");
      document.body.style.overflow = "";
      opener?.focus({ preventScroll: true });
    });
    box.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
      else return;
      e.preventDefault();
    });
    // one-finger horizontal swipe; pinch zoom stays with the browser
    let x = null, y = 0;
    box.addEventListener("touchstart", e => {
      x = e.touches.length === 1 ? e.touches[0].clientX : null;
      y = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener("touchend", e => {
      if (x === null || (window.visualViewport?.scale || 1) > 1.05) return;
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.body.append(box);
  }
  function show(i) {
    at = (i + list.length) % list.length;
    const it = list[at], mine = ++seq;
    img.width = it.w;
    img.height = it.h;
    img.style.setProperty("--w", it.w);
    img.style.setProperty("--ratio", it.w / it.h);
    img.alt = it.alt;
    img.src = it.small;
    cap.textContent = it.name;
    count.textContent = list.length > 1 ? `${at + 1} / ${list.length}` : "";
    if (it.big && it.big !== it.small) {
      const full = new Image();
      full.onload = () => { if (mine === seq) img.src = it.big; };
      full.src = it.big;
    }
  }
  function step(d) {
    if (list.length < 2 || closing) return;
    show(at + d);
    if (!motion.matches && img.animate) img.animate(
      [{ opacity: .3, transform: `translateX(${d * 18}px)` }, { opacity: 1, transform: "none" }],
      { duration: 180, easing: "cubic-bezier(.2,.7,.2,1)" });
  }
  function open(items, i, from) {
    if (!box) build();
    if (box.open || !items.length) return;
    list = items;
    opener = from;
    prev.hidden = next.hidden = list.length < 2;
    show(Math.max(0, i));
    document.body.style.overflow = "hidden";
    box.showModal();
    box.querySelector(".lb-close").focus({ preventScroll: true });
  }
  function close() {
    if (!box.open || closing) return;
    if (motion.matches) return box.close();
    box.classList.add("closing");
    closing = setTimeout(() => box.close(), 150);
  }

  // game cards: the visible cards, in the order shown
  const shots = [...document.querySelectorAll(".mod .shot")];
  for (const shot of shots) {
    const pic = shot.querySelector("img");
    const name = shot.closest(".mod").querySelector("h3")?.textContent.trim() || pic.alt;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "shot-zoom";
    b.setAttribute("aria-label", `ดูภาพปก ${name} ขนาดใหญ่`);
    b.innerHTML = `<span>${ZOOM}</span>`;
    b.addEventListener("click", () => {
      const seen = [...document.querySelectorAll(".mod .shot")].filter(s => s.offsetParent !== null);
      open(seen.map(s => {
        const p = s.querySelector("img");
        return { name: s.closest(".mod").querySelector("h3")?.textContent.trim() || p.alt, alt: p.alt, small: p.currentSrc || p.src, w: 920, h: 430 };
      }), seen.indexOf(shot), b);
    });
    shot.append(b);
  }

  // covers.html: opens on the game picked in the comparison
  const actions = document.querySelector("[data-cover-compare] .ba-actions");
  if (actions) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn ba-zoom";
    b.innerHTML = `${ZOOM}ดูปกขนาดใหญ่`;
    b.addEventListener("click", () => {
      const items = [...document.querySelectorAll(".cover-pick")].map(a => {
        const p = a.querySelector("img");
        const id = (p.getAttribute("src").match(/steamcover-([a-z0-9]+)\./i) || [])[1];
        return { id, name: a.querySelector(".name").textContent.trim(), alt: p.alt, small: p.currentSrc || p.src, big: `assets/coverbig-${id}.webp`, w: 600, h: 900 };
      });
      const id = document.querySelector('.ba-pick[aria-pressed="true"]')?.dataset.id;
      open(items, items.findIndex(x => x.id === id), b);
    });
    actions.append(b);
  }
})();
