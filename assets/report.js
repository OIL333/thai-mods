/* Report / suggestion form. With SITE.report.web3formsKey set, messages are emailed through web3forms.com
   (no account needed). Without a key, "ส่งเลย" offers a blank public GitHub issue.
   ?game=train45 preselects a game, ?type=idea opens the suggestion tab. */
(function () {
  const $ = id => document.getElementById(id);
  const form = $("reportForm"), msg = $("msg"), sendBtn = $("sendBtn");
  const key = (SITE.report && SITE.report.web3formsKey) || "";
  let mode = "bug";

  const gameSel = $("game");
  const placeholderOpt = gameSel.querySelector('option[value=""]');
  for (const [id, m] of Object.entries(SITE.mods || {}).reverse()) {
    if (!gameSel.querySelector(`option[value="${id}"]`)) {
      const opt = document.createElement("option");
      opt.value = id; opt.textContent = (m.name || id) + (m.adult ? " (18+)" : "");
      if (placeholderOpt) placeholderOpt.after(opt);
      else gameSel.prepend(opt);
    }
  }
  const params = new URLSearchParams(location.search);
  const q = params.get("game");
  if (q && SITE.mods[q]) gameSel.value = q;

  // Custom smooth dropdown synced with <select id="game">
  let syncGameUI = () => {};
  if (gameSel) {
    const wrap = document.createElement("div");
    wrap.className = "cselect";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "cselect-btn";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = '<span class="cselect-val"></span><svg class="ico chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const valSpan = trigger.querySelector(".cselect-val");

    const panel = document.createElement("div");
    panel.className = "cselect-panel";
    panel.setAttribute("role", "listbox");
    panel.setAttribute("aria-label", "เลือกเกม");
    const list = document.createElement("div");
    list.className = "cselect-list";
    const icoCheck = '<svg class="c-chk" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>';

    const items = [...gameSel.options].map(opt => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cselect-opt";
      b.tabIndex = -1;
      b.setAttribute("role", "option");
      b.dataset.value = opt.value;
      b.innerHTML = `${icoCheck}<span></span>`;
      b.querySelector("span").textContent = opt.textContent;
      b.addEventListener("click", () => {
        gameSel.value = opt.value;
        gameSel.dispatchEvent(new Event("change", { bubbles: true }));
        syncGameUI();
        setOpen(false);
        trigger.focus();
      });
      list.append(b);
      return b;
    });
    panel.append(list);

    gameSel.classList.add("sr-only");
    gameSel.tabIndex = -1;
    gameSel.after(wrap);
    wrap.append(trigger, panel);

    let open = false;
    function setOpen(next) {
      open = next;
      wrap.classList.toggle("open", open);
      trigger.setAttribute("aria-expanded", String(open));
      panel.inert = !open;
      if (open) {
        const active = items.find(b => b.dataset.value === gameSel.value) || items[0];
        focusOption(active);
      }
    }
    panel.inert = true;

    syncGameUI = () => {
      const selOpt = gameSel.options[gameSel.selectedIndex];
      valSpan.textContent = selOpt ? selOpt.textContent : "— เลือกเกม —";
      trigger.classList.toggle("placeholder", !gameSel.value);
      for (const b of items) b.setAttribute("aria-selected", String(b.dataset.value === gameSel.value));
    };
    syncGameUI();

    trigger.addEventListener("click", () => setOpen(!open));
    function focusOption(item) {
      item.focus({ preventScroll: true });
      item.scrollIntoView({ block: "nearest" });
    }
    wrap.addEventListener("keydown", e => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      if (!open) return setOpen(true);
      const i = items.indexOf(document.activeElement);
      const last = items.length - 1;
      const next = e.key === "Home" ? 0 : e.key === "End" ? last : i + (e.key === "ArrowDown" ? 1 : -1);
      focusOption(items[Math.max(0, Math.min(last, next))]);
    });
    wrap.addEventListener("focusout", e => {
      if (open && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener("click", e => { if (open && !wrap.contains(e.target) && !lbl?.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && open) { setOpen(false); trigger.focus(); } });
    // Label click focuses custom trigger
    const lbl = form.querySelector('label[for="game"]');
    if (lbl) lbl.addEventListener("click", e => { e.preventDefault(); trigger.focus(); setOpen(!open); });
  }

  const modeBar = form.querySelector(".mode");
  const contact = $("contact");
  const tabs = {
    bug: { pending: false, contact: contact.value, status: [""] },
    idea: { pending: false, contact: "", status: [""] },
  };
  function renderStatus() {
    const tab = tabs[mode];
    sendBtn.disabled = contact.disabled = tab.pending;
    show(...tab.status);
  }
  function setMode(m) {
    clearError();
    tabs[mode].contact = contact.value;
    mode = m;
    contact.value = tabs[m].contact;
    if (modeBar) modeBar.dataset.active = m;
    form.querySelectorAll(".mode button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.mode === m)));
    form.querySelectorAll(".mode-fields").forEach(f => { f.hidden = f.dataset.for !== m; });
    renderStatus();
  }
  if (modeBar) modeBar.dataset.active = mode;
  form.querySelectorAll(".mode button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
  if (params.get("type") === "idea") setMode("idea");
  const preIdeaGame = params.get("gameName");
  if (preIdeaGame && $("ideaGame")) {
    $("ideaGame").value = preIdeaGame;
    const reqTopic = form.querySelector('input[name="topic"][value="อยากให้แปลเกมนี้"]');
    if (reqTopic) reqTopic.checked = true;
  }

  const radio = name => (form.querySelector(`input[name="${name}"]:checked`) || {}).value || "";
  const val = id => $(id).value.trim();
  const gameName = () => { const m = SITE.mods[$("game").value]; return m ? m.name : ""; };
  const gameVer = () => { const m = SITE.mods[$("game").value]; return m ? m.version : ""; };

  function report() {
    if (mode === "idea") {
      return {
        kind: "เสนอแนะ",
        title: `[เสนอแนะ] ${radio("topic")}${val("ideaGame") ? ": " + val("ideaGame") : ""}`.slice(0, 120),
        fields: [
          ["เรื่อง", radio("topic")],
          ["เกม", val("ideaGame") || "-"],
          ["รายละเอียด", val("idea")],
          ["ติดต่อกลับ", val("contact") || "-"],
        ],
      };
    }
    const m = SITE.mods[$("game").value];
    const short = (m && m.short) || gameName();
    return {
      kind: "แจ้งปัญหา",
      title: `[${short}] ${radio("kind")}: ${val("where")}`.slice(0, 120),
      fields: [
        ["เกม", `${gameName()} (ม็อด v${gameVer()})`],
        ["ปัญหา", radio("kind")],
        ["ตรงไหน", val("where")],
        ["รายละเอียด", val("more") || "-"],
        ["ติดต่อกลับ", val("contact") || "-"],
      ],
    };
  }
  function clearError() {
    const error = $("fieldError");
    if (!error) return;
    for (const el of error.parentElement.querySelectorAll('[aria-describedby="fieldError"]')) {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
    }
    error.remove();
  }
  function validateEdit(e) {
    if (e.target.closest(".field")?.querySelector("#fieldError")) clearError();
  }
  form.addEventListener("input", validateEdit);
  form.addEventListener("change", validateEdit);

  function check() {
    if (mode === "idea") {
      if (!radio("topic")) return { text: "เลือกก่อนว่าเป็นเรื่องอะไร", el: form.querySelector('input[name="topic"]') };
      if (!val("idea")) return { text: "เล่ารายละเอียดหน่อยนะ", el: $("idea") };
      return null;
    }
    if (!$("game").value) return { text: "เลือกเกมก่อนนะ", el: form.querySelector(".cselect-btn") || $("game") };
    if (!radio("kind")) return { text: "เลือกว่าเป็นปัญหาแบบไหนก่อนนะ", el: form.querySelector('input[name="kind"]') };
    if (!val("where")) return { text: "บอกหน่อยว่าเจอตรงไหนในเกม", el: $("where") };
    return null;
  }
  function show(text, err, fallbackUrl) {
    msg.textContent = text;
    msg.className = "msg" + (err ? " err" : "");
    if (fallbackUrl) {
      msg.append(" ข้อความที่ส่งเป็น GitHub Issue จะเปิดเผยต่อสาธารณะ โปรดตรวจและลบข้อมูลส่วนตัวก่อนส่ง ");
      const a = document.createElement("a");
      a.href = fallbackUrl; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = "เปิดแบบฟอร์มเปล่าบน GitHub ↗";
      msg.append(a);
    }
  }
  const githubUrl = SITE.repo + "/issues/new";


  form.addEventListener("submit", async e => {
    e.preventDefault();
    const submitted = mode;
    const tab = tabs[submitted];
    if (tab.pending) return;
    const panel = form.querySelector(`.mode-fields[data-for="${submitted}"]`);
    clearError();
    const bad = check();
    if (bad) {
      tab.status = [""];
      renderStatus();
      const field = bad.el.closest(".field");
      const error = document.createElement("p");
      error.id = "fieldError";
      error.className = "field-error";
      error.setAttribute("role", "alert");
      field.append(error);
      error.textContent = bad.text;
      const controls = bad.el.type === "radio" ? field.querySelectorAll('input[type="radio"]') : [bad.el];
      for (const el of controls) {
        el.setAttribute("aria-invalid", "true");
        el.setAttribute("aria-describedby", error.id);
      }
      bad.el.focus({ preventScroll: true });
      field.scrollIntoView({ behavior: "instant", block: "center" });
      return;
    }
    const r = report();
    if (!key) {
      tab.status = ["ช่องทางส่งตรงยังไม่พร้อมใช้งาน", true, githubUrl];
      return renderStatus();
    }
    panel.inert = tab.pending = true;
    tab.status = ["กำลังส่ง..."];
    renderStatus();
    try {
      const body = { access_key: key, subject: `TripleT: ${r.title}`, from_name: `TripleT Translate - ${r.kind}`,
                     botcheck: $("botcheck").checked };
      for (const [k, v] of r.fields) body[k] = v;
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || res.status);
      for (const field of panel.querySelectorAll("input, textarea, select")) {
        if (field.type === "radio") field.checked = false;
        else field.value = "";
      }
      if (submitted === "bug") syncGameUI();
      tab.contact = "";
      if (mode === submitted) contact.value = "";
      tab.status = [submitted === "idea" ? "ส่งแล้ว ขอบคุณสำหรับไอเดียนะ 💚" : "ส่งแล้ว ขอบคุณมาก ๆ ที่ช่วยแจ้งนะ 🙏"];
    } catch (err) {
      tab.status = ["ส่งไม่สำเร็จ ลองกดส่งอีกครั้งนะ", true, githubUrl];
    } finally {
      panel.inert = tab.pending = false;
      if (mode === submitted) renderStatus();
    }
  });

})();
