(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const trayEl = $("#tray");
  const timelineEl = $("#timeline");
  const checkBtn = $("#checkBtn");
  const msgEl = $("#message");

  const state = {
    topic: "transport",
    level: "normal",
    items: [],        // 이번 문제에 나온 항목
    tray: [],         // 보관함에 있는 카드 id (표시 순서)
    slots: [],        // 시간 줄 칸마다 들어간 카드 id 또는 null
    locked: new Set(),// 정답으로 확인된 카드
    selected: null,   // 탭(클릭)으로 고른 카드
    tries: 0,
    hints: 0,
    solved: false,
  };
  let score = Number(localStorage.getItem("tq-score") || 0);
  let soundOn = localStorage.getItem("tq-sound") !== "off";

  /* ---------- 유틸 ---------- */
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const byId = (id) => state.items.find((it) => it.id === id);
  const answer = () => state.items.slice().sort((a, b) => a.order - b.order).map((it) => it.id);

  // 서로 충돌하지 않는(순서에 이견이 없는) 항목 n개를 무작위로 고른다.
  function pickItems(pool, n) {
    n = Math.min(n, pool.length);
    for (let attempt = 0; attempt < 300; attempt++) {
      const chosen = [];
      for (const it of shuffle(pool)) {
        if (chosen.length === n) break;
        const clash = chosen.some((c) => (c.conflicts || []).includes(it.id) || (it.conflicts || []).includes(c.id));
        if (!clash) chosen.push(it);
      }
      if (chosen.length === n) return chosen;
    }
    return pool.filter((it) => !it.conflicts).slice(0, n);
  }

  /* ---------- 소리 ---------- */
  let audioCtx = null;
  function tone(freqs, dur = 0.12, type = "triangle") {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const t = audioCtx.currentTime + i * dur;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
        o.connect(g).connect(audioCtx.destination);
        o.start(t); o.stop(t + dur);
      });
    } catch (e) { /* 소리 미지원 환경 */ }
  }
  const sfx = {
    pick: () => tone([520], 0.06),
    drop: () => tone([660], 0.07),
    good: () => tone([523, 659, 784, 1047], 0.13),
    bad: () => tone([300, 220], 0.16, "sawtooth"),
  };

  /* ---------- 새 문제 ---------- */
  function newRound() {
    const topic = TOPICS[state.topic];
    const n = LEVELS[state.level].count;
    state.items = pickItems(topic.items, n);
    const ans = answer();
    let order;
    do { order = shuffle(ans); } while (order.every((id, i) => id === ans[i]));
    state.tray = order;
    state.slots = Array(state.items.length).fill(null);
    state.locked = new Set();
    state.selected = null;
    state.tries = 0;
    state.hints = 0;
    state.solved = false;
    $("#qTitle").textContent = `${topic.icon} ${topic.title}`;
    $("#result").classList.add("hidden");
    setMsg("");
    render();
  }

  /* ---------- 그리기 ---------- */
  function makeCard(id) {
    const it = byId(id);
    const el = document.createElement("div");
    el.className = "card";
    el.dataset.id = id;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", it.name);
    el.tabIndex = 0;
    el.innerHTML = `<div class="ph"><img alt="${it.name} 사진" src="images/${id}.jpg" draggable="false"></div><div class="name">${it.name}</div>`;
    el.querySelector("img").addEventListener("error", (e) => { e.target.parentNode.textContent = it.emoji; });
    if (state.locked.has(id)) el.classList.add("locked");
    if (state.selected === id) el.classList.add("selected");
    return el;
  }

  function render() {
    trayEl.innerHTML = "";
    state.tray.forEach((id) => trayEl.appendChild(makeCard(id)));

    timelineEl.innerHTML = "";
    timelineEl.style.setProperty("--n", state.slots.length);
    state.slots.forEach((id, i) => {
      const li = document.createElement("li");
      li.className = "slot";
      li.dataset.slot = i;
      li.innerHTML = `<span class="num">${i + 1}</span>`;
      if (id) li.appendChild(makeCard(id));
      else li.insertAdjacentHTML("beforeend", `<span class="placeholder">${i === 0 ? "가장 옛날" : i === state.slots.length - 1 ? "가장 최근" : "여기에 놓기"}</span>`);
      if (state.selected && !id) li.classList.add("selectable");
      timelineEl.appendChild(li);
    });

    trayEl.classList.toggle("solved", state.solved);
    checkBtn.disabled = state.slots.some((s) => !s) || state.solved;
    $("#score").textContent = `⭐ ${score}`;
  }

  function setMsg(text, kind = "") {
    msgEl.textContent = text;
    msgEl.className = "message " + kind;
  }

  /* ---------- 카드 옮기기 ---------- */
  function where(id) {
    const i = state.slots.indexOf(id);
    return i >= 0 ? { type: "slot", i } : { type: "tray", i: state.tray.indexOf(id) };
  }

  // target: {type:"slot", i} 또는 {type:"tray"}
  function moveCard(id, target) {
    if (state.locked.has(id) || state.solved) return false;
    const from = where(id);
    if (target.type === "slot") {
      const occ = state.slots[target.i];
      if (occ === id) return false;
      if (occ && state.locked.has(occ)) return false;
      // 원래 자리에서 빼기
      if (from.type === "slot") state.slots[from.i] = null;
      else state.tray.splice(from.i, 1);
      // 새 자리에 넣기 (있던 카드는 원래 자리로 맞바꾸기)
      state.slots[target.i] = id;
      if (occ) {
        if (from.type === "slot") state.slots[from.i] = occ;
        else state.tray.splice(from.i, 0, occ);
      }
    } else {
      if (from.type === "tray") return false;
      state.slots[from.i] = null;
      state.tray.push(id);
    }
    return true;
  }

  /* ---------- 끌어서 놓기 (마우스 + 터치 공통: Pointer Events) ---------- */
  let drag = null;

  function dropTargetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const slot = el.closest(".slot");
    if (slot) return { type: "slot", i: Number(slot.dataset.slot), el: slot };
    const tray = el.closest(".tray");
    if (tray) return { type: "tray", el: tray };
    return null;
  }

  function onPointerDown(e) {
    const card = e.target.closest(".card");
    if (!card || card.classList.contains("drag-ghost")) return;
    if (e.button !== undefined && e.button !== 0) return;
    const id = card.dataset.id;
    if (state.locked.has(id) || state.solved) return;
    e.preventDefault();
    const r = card.getBoundingClientRect();
    drag = { id, card, startX: e.clientX, startY: e.clientY, offX: e.clientX - r.left, offY: e.clientY - r.top, w: r.width, moving: false, over: null, pid: e.pointerId, lastY: e.clientY };
    card.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moving = true;
      const g = drag.card.cloneNode(true);
      g.classList.add("drag-ghost");
      g.classList.remove("selected");
      g.style.width = drag.w + "px";
      document.body.appendChild(g);
      drag.ghost = g;
      drag.card.classList.add("ghosted");
      // 끌기 중에는 다시 그리지 않는다(잡고 있는 카드 요소가 사라지지 않도록)
      if (state.selected) {
        state.selected = null;
        document.querySelectorAll(".card.selected").forEach((c) => c.classList.remove("selected"));
        document.querySelectorAll(".slot.selectable").forEach((s) => s.classList.remove("selectable"));
      }
      sfx.pick();
      autoScroll();
    }
    drag.lastY = e.clientY;
    drag.ghost.style.transform = `translate(${e.clientX - drag.offX}px, ${e.clientY - drag.offY}px) rotate(-3deg) scale(1.06)`;
    const t = dropTargetAt(e.clientX, e.clientY);
    if (drag.over && (!t || t.el !== drag.over)) drag.over.classList.remove("over");
    if (t) t.el.classList.add("over");
    drag.over = t ? t.el : null;
  }

  function autoScroll() {
    if (!drag || !drag.moving) return;
    const edge = 70, y = drag.lastY, h = window.innerHeight;
    if (y < edge) window.scrollBy(0, -Math.ceil((edge - y) / 5));
    else if (y > h - edge) window.scrollBy(0, Math.ceil((y - (h - edge)) / 5));
    requestAnimationFrame(autoScroll);
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    if (d.over) d.over.classList.remove("over");
    if (d.ghost) d.ghost.remove();
    d.card.classList.remove("ghosted");
    if (!d.moving) { onTapCard(d.id); return; }
    const t = e.type === "pointercancel" ? null : dropTargetAt(e.clientX, e.clientY);
    if (t && moveCard(d.id, t)) { sfx.drop(); afterMove(); }
    else render();
  }

  /* ---------- 탭(클릭)으로 옮기기 ---------- */
  function onTapCard(id) {
    if (state.solved || state.locked.has(id)) return;
    const sel = state.selected;
    if (!sel) { state.selected = id; sfx.pick(); render(); setMsg("이제 놓을 칸을 눌러 보세요.", "info"); return; }
    if (sel === id) { state.selected = null; render(); setMsg(""); return; }
    // 고른 카드가 있고 다른 카드를 눌렀다: 눌린 카드가 시간 줄에 있으면 그 자리로 옮기기(맞바꾸기)
    const w = where(id);
    if (w.type === "slot") {
      state.selected = null;
      if (moveCard(sel, w)) { sfx.drop(); afterMove(); } else render();
    } else {
      state.selected = id; sfx.pick(); render();
    }
  }

  timelineEl.addEventListener("click", (e) => {
    if (e.target.closest(".card")) return;
    const slot = e.target.closest(".slot");
    if (!slot || !state.selected) return;
    const id = state.selected;
    state.selected = null;
    if (moveCard(id, { type: "slot", i: Number(slot.dataset.slot) })) { sfx.drop(); afterMove(); } else render();
  });
  trayEl.addEventListener("click", (e) => {
    if (e.target.closest(".card") || !state.selected) return;
    const id = state.selected;
    state.selected = null;
    if (moveCard(id, { type: "tray" })) { sfx.drop(); afterMove(); } else render();
  });

  // 키보드: Enter/Space로 고르기
  document.addEventListener("keydown", (e) => {
    const card = e.target.closest && e.target.closest(".card");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onTapCard(card.dataset.id); }
    const slot = e.target.closest && e.target.closest(".slot");
    if (!card && slot && (e.key === "Enter" || e.key === " ") && state.selected) slot.click();
  });

  function afterMove() {
    render();
    if (state.slots.every(Boolean)) setMsg("모두 놓았어요! ✅ 정답 확인을 눌러 보세요.", "info");
    else setMsg("");
  }

  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("pointercancel", onPointerUp);

  /* ---------- 정답 확인 ---------- */
  function check() {
    if (state.slots.some((s) => !s)) return;
    state.tries++;
    const ans = answer();
    const wrong = [];
    state.slots.forEach((id, i) => {
      if (id === ans[i]) state.locked.add(id);
      else wrong.push(id);
    });
    if (!wrong.length) return win();

    sfx.bad();
    const right = state.slots.length - wrong.length;
    render();
    wrong.forEach((id) => {
      const el = timelineEl.querySelector(`.card[data-id="${id}"]`);
      if (el) el.classList.add("wrong");
    });
    setMsg(right ? `${right}개 맞았어요! 틀린 카드는 보관함으로 돌아가요. 다시 해 보세요 💪` : "아쉬워요! 다시 생각해 보세요 💪", "bad");
    setTimeout(() => {
      wrong.forEach((id) => {
        const i = state.slots.indexOf(id);
        if (i >= 0) { state.slots[i] = null; state.tray.push(id); }
      });
      render();
    }, 900);
  }

  function win() {
    state.solved = true;
    const stars = Math.max(1, 3 - (state.tries - 1) - state.hints);
    score += stars;
    localStorage.setItem("tq-score", score);
    render();
    sfx.good();
    confetti();
    setMsg(`정답! ${"⭐".repeat(stars)} 를 받았어요!`, "good");

    const story = $("#story");
    story.innerHTML = "";
    answer().forEach((id, i) => {
      const it = byId(id);
      const li = document.createElement("li");
      li.innerHTML = `<span class="n">${i + 1}</span><div class="thumb"><img alt="" src="images/${id}.jpg"></div><div><div class="t">${it.name}<span class="when">${it.when}</span></div><div class="d">${it.desc}</div></div>`;
      li.querySelector("img").addEventListener("error", (e) => { e.target.parentNode.textContent = it.emoji; });
      story.appendChild(li);
    });
    const res = $("#result");
    res.classList.remove("hidden");
    setTimeout(() => res.scrollIntoView({ behavior: "smooth", block: "start" }), 600);
  }

  function hint() {
    if (state.solved) return;
    state.hints++;
    if (state.hints === 1) { setMsg("💡 " + TOPICS[state.topic].hint, "info"); return; }
    // 두 번째부터: 아직 못 맞힌 칸 하나에 정답 카드를 놓아 준다
    const ans = answer();
    const i = ans.findIndex((id, k) => !state.locked.has(id) && state.slots[k] !== id);
    if (i < 0) return;
    const id = ans[i];
    const occ = state.slots[i];
    const from = where(id);
    if (from.type === "slot") state.slots[from.i] = null; else state.tray.splice(from.i, 1);
    if (occ) state.tray.push(occ);
    state.slots[i] = id;
    state.locked.add(id);
    state.selected = null;
    render();
    const nm = byId(id).name;
    const last = [...nm.replace(/[^가-힣]/g, "")].pop() || "";
    const hasBatchim = last && (last.charCodeAt(0) - 0xac00) % 28 !== 0;
    setMsg(`💡 ${i + 1}번 칸은 '${nm}'${hasBatchim ? "이에요" : "예요"}!`, "info");
    if (state.slots.every((s, k) => s === ans[k])) win();
  }

  function confetti() {
    const box = $("#confetti");
    const colors = ["#ff8a3d", "#ffd23f", "#3d8bff", "#2fb86c", "#ff5c8a", "#9b6bff"];
    for (let i = 0; i < 80; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = 1.6 + Math.random() * 1.6 + "s";
      p.style.animationDelay = Math.random() * 0.4 + "s";
      box.appendChild(p);
    }
    setTimeout(() => (box.innerHTML = ""), 3800);
  }

  /* ---------- 버튼 ---------- */
  checkBtn.addEventListener("click", check);
  $("#resetBtn").addEventListener("click", newRound);
  $("#hintBtn").addEventListener("click", hint);
  $("#nextBtn").addEventListener("click", () => { newRound(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("#switchBtn").addEventListener("click", () => {
    setTopic(state.topic === "transport" ? "communication" : "transport");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function setTopic(t) {
    state.topic = t;
    document.querySelectorAll("#topicSeg button").forEach((b) => b.classList.toggle("on", b.dataset.topic === t));
    newRound();
  }
  document.querySelectorAll("#topicSeg button").forEach((b) => b.addEventListener("click", () => setTopic(b.dataset.topic)));
  document.querySelectorAll("#levelSeg button").forEach((b) =>
    b.addEventListener("click", () => {
      state.level = b.dataset.level;
      document.querySelectorAll("#levelSeg button").forEach((x) => x.classList.toggle("on", x === b));
      newRound();
    })
  );

  const soundBtn = $("#soundBtn");
  const paintSound = () => (soundBtn.textContent = soundOn ? "🔊" : "🔇");
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    localStorage.setItem("tq-sound", soundOn ? "on" : "off");
    paintSound();
  });
  paintSound();

  // 사진 출처
  $("#creditList").innerHTML = CREDITS.map(([name, file, author, lic]) => {
    const url = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_"));
    return `<li><b>${name}</b>: <a href="${url}" target="_blank" rel="noopener">${file}</a> — ${author}, ${lic}</li>`;
  }).join("");
  $("#creditBtn").addEventListener("click", () => $("#creditDlg").showModal());

  // 주소에 ?topic=communication&level=hard 처럼 붙이면 바로 그 문제로 시작
  const q = new URLSearchParams(location.search);
  if (LEVELS[q.get("level")]) {
    state.level = q.get("level");
    document.querySelectorAll("#levelSeg button").forEach((x) => x.classList.toggle("on", x.dataset.level === state.level));
  }
  setTopic(TOPICS[q.get("topic")] ? q.get("topic") : "transport");
})();
