(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const trayEl = $("#tray");
  const timelineEl = $("#timeline");
  const sortEl = $("#sort");
  const checkBtn = $("#checkBtn");
  const msgEl = $("#message");
  const resultDlg = $("#resultDlg");
  const ERAS = ["past", "present"];
  const TOPIC_ORDER = Object.keys(TOPICS);

  const state = {
    topic: "transport",
    level: "normal",
    items: [],         // 이번 문제에 나온 항목
    tray: [],          // 카드 놓는 곳에 있는 카드 id (보이는 순서)
    slots: [],         // [순서 문제] 시간 줄 칸마다 놓인 카드 id 또는 null
    bins: { past: [], present: [] }, // [나누기 문제] 상자마다 놓인 카드 id
    locked: new Set(), // 정답으로 확인된 카드
    selected: null,    // 눌러서 고른 카드
    tries: 0,
    hints: 0,
    solved: false,
  };
  let solvedCount = 0;  // 이번 접속에서 맞힌 문제 수 (공용 태블릿이라 저장하지 않음)
  let soundOn = false;  // 교실에서 여러 대가 함께 쓰므로 기본은 꺼 둠

  /* ---------- 도움 함수 ---------- */
  const topic = () => TOPICS[state.topic];
  const isSort = () => topic().mode === "sort";
  const countFor = (t, level) => (TOPICS[t].counts || {})[level] || LEVELS[level].count;
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // 사진을 바꾸면 data.js의 PHOTO_VERSION을 올린다 (태블릿에 남은 예전 사진 대신 새 사진을 받도록)
  const img = (id) => `../images/${id}.jpg?v=${typeof PHOTO_VERSION === "undefined" ? 1 : PHOTO_VERSION}`;
  const byId = (id) => state.items.find((it) => it.id === id);
  const answer = () => state.items.slice().sort((a, b) => a.order - b.order).map((it) => it.id);
  // 받침에 따라 '이/가', '을/를' 고르기
  const hasBatchim = (word) => {
    const last = [...word.replace(/[^가-힣]/g, "")].pop();
    return !!last && (last.charCodeAt(0) - 0xac00) % 28 !== 0;
  };

  // [순서 문제] 서로 순서에 이견이 없는 항목 n개를 무작위로 고른다.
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

  // [나누기 문제] 옛날·오늘날이 모두 들어가도록 n개를 고른다. 짝(pair)이 있는 놀이는 둘을 함께 낸다.
  function pickSortItems(pool, n) {
    n = Math.min(n, pool.length);
    const units = [];
    pool.forEach((it) => {
      const u = it.pair && units.find((g) => g[0].pair === it.pair);
      if (u) u.push(it); else units.push([it]);
    });
    for (let attempt = 0; attempt < 300; attempt++) {
      const chosen = [];
      for (const u of shuffle(units)) if (chosen.length + u.length <= n) chosen.push(...u);
      if (chosen.length === n && ERAS.every((e) => chosen.some((it) => it.era === e))) return chosen;
    }
    return pool.slice(0, n);
  }

  /* ---------- 효과음 ---------- */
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
        g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
        o.connect(g).connect(audioCtx.destination);
        o.start(t); o.stop(t + dur);
      });
    } catch (e) { /* 소리를 낼 수 없는 환경 */ }
  }
  const sfx = {
    pick: () => tone([520], 0.06),
    drop: () => tone([660], 0.07),
    good: () => tone([523, 659, 784, 1047], 0.13),
    bad: () => tone([330, 247], 0.16),
  };

  /* ---------- 화면 크기에 맞춰 카드 크기 정하기 ----------
     활동판 전체가 스크롤 없이 한 화면에 들어오는 가장 큰 카드 너비를 찾는다.
     갤럭시탭 가로(1280×약 700)·세로(800×약 1180) 모두 대응. */
  const board = $("#board");
  const rowsHeight = (box, count, cardH, gap) => {
    // box 안에 카드 count장을 줄 바꿈하며 놓을 때 필요한 높이
    const cw = parseFloat(document.documentElement.style.getPropertyValue("--cw")) || 150;
    const cs = getComputedStyle(box);
    const inner = box.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - 1; // 소수점 반올림 차이 여유
    const perRow = Math.max(1, Math.floor((inner + gap) / (cw + gap)));
    const rows = Math.max(1, Math.ceil(count / perRow));
    return rows * cardH + (rows - 1) * gap;
  };
  // [나누기 문제] 카드가 옮겨 다녀도 화면이 출렁이지 않도록 카드 놓는 곳과 상자의 높이를 미리 잡아 둔다.
  function reserveSortSpace() {
    const cardH = Math.max(0, ...[...board.querySelectorAll(".card")].map((c) => c.offsetHeight));
    if (!cardH) return;
    const gap = parseFloat(getComputedStyle(trayEl).columnGap) || 12;
    const n = state.items.length;
    const ts = getComputedStyle(trayEl);
    const tp = parseFloat(ts.paddingTop) + parseFloat(ts.paddingBottom) + parseFloat(ts.borderTopWidth) + parseFloat(ts.borderBottomWidth);
    trayEl.style.minHeight = rowsHeight(trayEl, n, cardH, gap) + tp + "px";
    // 학생이 카드를 모두 한 상자에 넣어도 넘치지 않도록, 두 상자 모두 n장이 들어갈 높이를 잡는다.
    const cards = sortEl.querySelector(".bin-cards");
    const h = rowsHeight(cards, n, cardH, gap);
    sortEl.querySelectorAll(".bin-cards").forEach((b) => { b.style.minHeight = h + "px"; });
  }

  function fit() {
    const root = document.documentElement;
    const W = window.innerWidth, H = window.innerHeight;
    const phone = W < 600;
    const vertical = phone || (H > W * 1.1 && W < 1100); // 휴대폰, 태블릿 세로
    const sort = isSort();
    document.body.classList.toggle("phone", phone);
    document.body.classList.toggle("v", vertical);
    trayEl.style.minHeight = "";
    sortEl.querySelectorAll(".bin-cards").forEach((b) => { b.style.minHeight = ""; });
    if (phone) { root.style.setProperty("--cw", "96px"); return; } // 휴대폰은 세로로 스크롤해서 쓴다
    board.style.flex = "none";
    root.style.overflow = "hidden"; // 재는 동안 스크롤 막대가 생겼다 사라지며 너비가 바뀌지 않도록
    const fits = () => {
      if (sort) reserveSortSpace();
      return $(".bar").offsetHeight + board.offsetHeight + $(".credit").offsetHeight <= H - 4;
    };
    const largest = (prop, lo, hi) => {
      let best = lo;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        root.style.setProperty(prop, mid + "px");
        if (fits()) { best = mid; lo = mid + 1; } else hi = mid - 1;
      }
      root.style.setProperty(prop, best + "px");
      fits();
    };
    if (vertical && !sort) {
      // 세로 시간 줄: 먼저 칸 사진(--sw)을 가장 크게, 그다음 왼쪽 카드(--cw)를 가장 크게
      root.style.setProperty("--cw", "96px");
      largest("--sw", 80, 170);
    }
    largest("--cw", sort ? 90 : 96, 220);
    board.style.flex = "";
    root.style.overflow = "";
  }
  let fitTimer = 0;
  const refit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 120); };
  window.addEventListener("resize", refit);
  window.addEventListener("orientationchange", refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  /* ---------- 새 문제 ---------- */
  function newRound() {
    const t = topic();
    const n = countFor(state.topic, state.level);
    let order;
    if (t.mode === "sort") {
      state.items = pickSortItems(t.items, n);
      order = shuffle(state.items.map((it) => it.id));
    } else {
      state.items = pickItems(t.items, n);
      const ans = answer();
      do { order = shuffle(ans); } while (order.every((id, i) => id === ans[i]));
    }
    Object.assign(state, {
      tray: order, slots: Array(order.length).fill(null), bins: { past: [], present: [] },
      locked: new Set(), selected: null, tries: 0, hints: 0, solved: false,
    });
    if (resultDlg.open) resultDlg.close();
    setMsg("");
    render();
    fit();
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
    el.innerHTML = `<div class="ph"><img alt="" src="${img(id)}" draggable="false"></div><div class="name">${it.name}</div>`;
    el.querySelector("img").addEventListener("error", (e) => { e.target.parentNode.textContent = it.emoji; });
    if (state.locked.has(id)) el.classList.add("locked");
    if (state.selected === id) el.classList.add("selected");
    return el;
  }

  function render() {
    trayEl.replaceChildren(...state.tray.map(makeCard));
    trayEl.classList.toggle("solved", state.solved);

    if (isSort()) {
      sortEl.querySelectorAll(".bin").forEach((bin) => {
        const era = bin.dataset.era;
        bin.querySelector(".bin-cards").replaceChildren(...state.bins[era].map(makeCard));
        bin.classList.toggle("target", !!state.selected);
      });
      checkBtn.disabled = state.tray.length > 0 || state.solved;
    } else {
      const n = state.slots.length;
      document.documentElement.style.setProperty("--n", n);
      timelineEl.replaceChildren(...state.slots.map((id, i) => {
        const li = document.createElement("li");
        li.className = "slot";
        li.dataset.slot = i;
        li.innerHTML = `<span class="num">${i + 1}</span>`;
        if (id) li.appendChild(makeCard(id));
        else {
          const label = i === 0 ? "가장 옛날" : i === n - 1 ? "가장 최근" : "";
          li.insertAdjacentHTML("beforeend", `<div class="empty"><div class="ph"></div><div class="name">${label}</div></div>`);
          if (state.selected) li.classList.add("target");
        }
        return li;
      }));
      checkBtn.disabled = state.slots.some((s) => !s) || state.solved;
    }
    $("#count").textContent = `맞힌 문제 ${solvedCount}`;
  }

  function setMsg(text, kind = "") {
    msgEl.textContent = text;
    msgEl.className = "message " + kind;
  }

  /* ---------- 카드 옮기기 ---------- */
  function where(id) {
    const i = state.slots.indexOf(id);
    if (i >= 0) return { type: "slot", i };
    for (const era of ERAS) {
      const k = state.bins[era].indexOf(id);
      if (k >= 0) return { type: "bin", era, i: k };
    }
    return { type: "tray", i: state.tray.indexOf(id) };
  }
  function takeOut(id) {
    const from = where(id);
    if (from.type === "slot") state.slots[from.i] = null;
    else if (from.type === "bin") state.bins[from.era].splice(from.i, 1);
    else state.tray.splice(from.i, 1);
    return from;
  }

  // target: {type:"slot", i} / {type:"bin", era} / {type:"tray"}.
  // 시간 줄 칸에 다른 카드가 있으면 서로 자리를 바꾼다.
  function moveCard(id, target) {
    if (state.locked.has(id) || state.solved) return false;
    const from = where(id);
    if (target.type === "slot") {
      const occ = state.slots[target.i];
      if (occ === id || (occ && state.locked.has(occ))) return false;
      takeOut(id);
      state.slots[target.i] = id;
      if (occ) {
        if (from.type === "slot") state.slots[from.i] = occ;
        else state.tray.splice(from.i, 0, occ);
      }
    } else if (target.type === "bin") {
      if (from.type === "bin" && from.era === target.era) return false;
      takeOut(id);
      state.bins[target.era].push(id);
    } else {
      if (from.type === "tray") return false;
      takeOut(id);
      state.tray.push(id);
    }
    return true;
  }

  function afterMove() {
    render();
    const done = isSort() ? !state.tray.length : state.slots.every(Boolean);
    setMsg(done ? "다 놓았으면 '확인하기'를 눌러 보세요." : "", "info");
  }

  /* ---------- 끌어서 놓기 (손가락·마우스 공통) ---------- */
  let drag = null;

  function dropTargetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const slot = el.closest(".slot");
    if (slot) return { type: "slot", i: Number(slot.dataset.slot), el: slot };
    const bin = el.closest(".bin");
    if (bin) return { type: "bin", era: bin.dataset.era, el: bin };
    const tray = el.closest(".tray");
    if (tray) return { type: "tray", el: tray };
    return null;
  }

  document.addEventListener("pointerdown", (e) => {
    if (drag) return; // 두 번째 손가락은 무시
    const card = e.target.closest(".card");
    if (!card || card.classList.contains("drag-ghost")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const id = card.dataset.id;
    if (state.locked.has(id) || state.solved) return;
    e.preventDefault();
    const r = card.getBoundingClientRect();
    drag = { id, card, pid: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, moving: false, over: null, y: e.clientY };
    try { card.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
  });

  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.moving) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
      drag.moving = true;
      const g = drag.card.cloneNode(true);
      g.classList.add("drag-ghost");
      g.classList.remove("selected");
      g.style.width = drag.w + "px";
      document.body.appendChild(g);
      drag.ghost = g;
      drag.card.classList.add("lifted");
      // 끄는 동안에는 다시 그리지 않는다 (잡고 있는 카드 요소가 사라지지 않도록)
      if (state.selected) {
        state.selected = null;
        $$(".card.selected").forEach((c) => c.classList.remove("selected"));
        $$(".target").forEach((s) => s.classList.remove("target"));
      }
      sfx.pick();
      requestAnimationFrame(autoScroll);
    }
    drag.y = e.clientY;
    drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) scale(1.05)`;
    const t = dropTargetAt(e.clientX, e.clientY);
    if (drag.over && (!t || t.el !== drag.over)) drag.over.classList.remove("over");
    if (t) t.el.classList.add("over");
    drag.over = t ? t.el : null;
  });

  // 화면이 작아 스크롤이 생긴 경우, 끄는 카드가 위·아래 끝에 닿으면 화면을 움직인다.
  function autoScroll() {
    if (!drag || !drag.moving) return;
    const edge = 60, y = drag.y, h = window.innerHeight;
    if (y < edge) window.scrollBy(0, -Math.ceil((edge - y) / 4));
    else if (y > h - edge) window.scrollBy(0, Math.ceil((y - (h - edge)) / 4));
    requestAnimationFrame(autoScroll);
  }

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    if (d.over) d.over.classList.remove("over");
    if (d.ghost) d.ghost.remove();
    d.card.classList.remove("lifted");
    if (!d.moving) { if (e.type === "pointerup") onTapCard(d.id); return; }
    const t = e.type === "pointercancel" ? null : dropTargetAt(e.clientX, e.clientY);
    if (t && moveCard(d.id, t)) { sfx.drop(); afterMove(); } else render();
  }
  document.addEventListener("pointerup", endDrag);
  document.addEventListener("pointercancel", endDrag);
  // 길게 누를 때 뜨는 이미지 저장 메뉴 막기
  document.addEventListener("contextmenu", (e) => { if (e.target.closest(".app")) e.preventDefault(); });

  /* ---------- 눌러서 옮기기 ---------- */
  function onTapCard(id) {
    if (state.solved || state.locked.has(id)) return;
    const sel = state.selected;
    if (!sel || where(id).type === "tray") {
      state.selected = sel === id ? null : id;
      if (state.selected) sfx.pick();
      render();
      const place = isSort() ? "상자" : "칸";
      setMsg(state.selected ? `'${byId(id).name}' 카드를 놓을 ${place}를 눌러 보세요.` : "", "info");
      return;
    }
    if (sel === id) { state.selected = null; render(); setMsg(""); return; }
    // 고른 카드가 있는 상태에서 놓인 다른 카드를 누르면 그 자리로 옮긴다.
    state.selected = null;
    if (moveCard(sel, where(id))) { sfx.drop(); afterMove(); } else render();
  }

  function placeSelected(target) {
    const id = state.selected;
    state.selected = null;
    if (moveCard(id, target)) { sfx.drop(); afterMove(); } else render();
  }
  timelineEl.addEventListener("click", (e) => {
    if (e.target.closest(".card")) return;
    const slot = e.target.closest(".slot");
    if (slot && state.selected) placeSelected({ type: "slot", i: Number(slot.dataset.slot) });
  });
  sortEl.addEventListener("click", (e) => {
    if (e.target.closest(".card")) return;
    const bin = e.target.closest(".bin");
    if (bin && state.selected) placeSelected({ type: "bin", era: bin.dataset.era });
  });
  trayEl.addEventListener("click", (e) => {
    if (!e.target.closest(".card") && state.selected) placeSelected({ type: "tray" });
  });

  // 키보드: Enter/Space로 고르고 놓기
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest && e.target.closest(".card");
    if (card) { e.preventDefault(); onTapCard(card.dataset.id); }
  });

  /* ---------- 확인하기 ---------- */
  function check() {
    if (state.solved || checkBtn.disabled) return;
    state.tries++;
    let wrong;
    if (isSort()) {
      wrong = [];
      ERAS.forEach((era) => state.bins[era].forEach((id) => {
        if (byId(id).era === era) state.locked.add(id); else wrong.push(id);
      }));
    } else {
      const ans = answer();
      wrong = state.slots.filter((id, i) => id !== ans[i]);
      state.slots.forEach((id, i) => { if (id === ans[i]) state.locked.add(id); });
    }
    if (!wrong.length) return win();

    sfx.bad();
    const right = state.items.length - wrong.length;
    render();
    wrong.forEach((id) => board.querySelector(`.card[data-id="${id}"]`)?.classList.add("wrong"));
    const retry = isSort()
      ? "옛날 모습인지 오늘날 모습인지 사진을 다시 잘 살펴보세요."
      : "순서가 맞지 않아요. 무엇이 먼저 생겼을지 다시 생각해 보세요.";
    setMsg(right ? `${right}개는 맞았어요. 맞은 카드는 그대로 두고, 나머지를 다시 놓아 보세요.` : retry, "bad");
    checkBtn.disabled = true;
    setTimeout(() => {
      wrong.forEach((id) => {
        if (where(id).type !== "tray") { takeOut(id); state.tray.push(id); }
      });
      render();
    }, 1000);
  }

  function storyItem(it, lead) {
    const li = document.createElement("li");
    const when = it.when ? `<span class="when">${it.when}</span>` : "";
    li.innerHTML = `${lead}<div class="thumb"><img alt="" src="${img(it.id)}"></div><div><div class="t">${it.name}${when}</div><div class="d">${it.desc}</div></div>`;
    li.querySelector("img").addEventListener("error", (e) => { e.target.parentNode.textContent = it.emoji; });
    return li;
  }

  function win() {
    state.solved = true;
    solvedCount++;
    state.selected = null;
    render();
    sfx.good();
    setMsg("모두 맞았어요!", "good");

    const how = state.hints > 1 ? "도움말을 보며 완성했어요."
      : state.tries === 1 ? "한 번에 맞혔어요."
      : `${state.tries}번 만에 맞혔어요.`;
    const story = $("#story");
    if (isSort()) {
      $("#resultSub").textContent = how + " 옛날과 오늘날의 모습을 비교해 볼까요?";
      const rows = [];
      ERAS.forEach((era) => {
        const head = document.createElement("li");
        head.className = "sec " + era;
        head.textContent = topic().bins[era];
        rows.push(head);
        state.items.filter((it) => it.era === era).forEach((it) => rows.push(storyItem(it, "")));
      });
      story.className = "story sorted";
      story.replaceChildren(...rows);
    } else {
      $("#resultSub").textContent = how + " 어떻게 발달해 왔는지 살펴볼까요?";
      story.className = "story";
      story.replaceChildren(...answer().map((id, i) => storyItem(byId(id), `<span class="n">${i + 1}</span>`)));
    }
    $("#switchBtn").textContent = `${TOPICS[nextTopic()].title} 풀기`;
    setTimeout(() => { if (state.solved) { resultDlg.showModal(); story.scrollTop = 0; } }, 700);
  }

  function hint() {
    if (state.solved) return;
    state.hints++;
    if (state.hints === 1) { setMsg("도움말: " + topic().hint, "info"); return; }
    state.selected = null;
    // 두 번째부터는 아직 맞히지 못한 카드 하나를 정답 자리에 놓아 준다.
    if (isSort()) {
      const it = state.items.find((x) => !state.locked.has(x.id) && where(x.id).era !== x.era)
        || state.items.find((x) => !state.locked.has(x.id));
      if (!it) return;
      if (where(it.id).era !== it.era) { takeOut(it.id); state.bins[it.era].push(it.id); }
      state.locked.add(it.id);
      render();
      setMsg(`도움말: '${it.name}' 카드 하나를 '${topic().bins[it.era]}' 상자에 놓았어요.`, "info");
      if (state.items.every((x) => state.locked.has(x.id))) win();
      return;
    }
    const ans = answer();
    const i = ans.findIndex((id, k) => !state.locked.has(id) && state.slots[k] !== id);
    if (i < 0) return;
    const id = ans[i];
    const occ = state.slots[i];
    takeOut(id);
    if (occ) state.tray.push(occ);
    state.slots[i] = id;
    state.locked.add(id);
    render();
    const nm = byId(id).name;
    setMsg(`도움말: ${i + 1}번 칸에는 '${nm}'${hasBatchim(nm) ? "이" : "가"} 들어가요.`, "info");
    if (state.slots.every((s, k) => s === ans[k])) win();
  }

  /* ---------- 버튼 ---------- */
  checkBtn.addEventListener("click", check);
  $("#resetBtn").addEventListener("click", newRound);
  $("#hintBtn").addEventListener("click", hint);
  $("#nextBtn").addEventListener("click", newRound);
  const nextTopic = () => TOPIC_ORDER[(TOPIC_ORDER.indexOf(state.topic) + 1) % TOPIC_ORDER.length];
  $("#switchBtn").addEventListener("click", () => setTopic(nextTopic()));
  // 결과 창을 닫으면(뒤로 가기 등) 바로 다음 문제로
  resultDlg.addEventListener("cancel", (e) => { e.preventDefault(); newRound(); });

  function setTopic(t) {
    state.topic = t;
    const tp = topic();
    const sort = tp.mode === "sort";
    $$("#topicSeg button").forEach((b) => b.classList.toggle("on", b.dataset.topic === t));
    $$("#levelSeg button").forEach((b) => { b.textContent = countFor(t, b.dataset.level) + "장"; });
    document.body.classList.toggle("sorting", sort);
    $("#unit").textContent = "사회 · " + tp.unit;
    $("#heading").textContent = sort ? "옛날과 오늘날로 나누어 보기" : "순서대로 놓아 보기";
    $("#guideText").innerHTML = sort
      ? `<b>${tp.title}</b>${hasBatchim(tp.title) ? "을" : "를"} 옛날과 오늘날로 나누어 보세요.`
      : `<b>${tp.title}</b>${hasBatchim(tp.title) ? "이" : "가"} 발달해 온 순서대로 카드를 놓아 보세요.`;
    $("#guideSub").textContent = sort
      ? "카드를 끌어서 상자에 넣거나, 카드를 누른 뒤 상자를 눌러도 돼요."
      : "카드를 끌어서 옮기거나, 카드를 누른 뒤 칸을 눌러도 돼요.";
    if (sort) sortEl.querySelectorAll(".bin").forEach((b) => { b.querySelector(".bin-name").textContent = tp.bins[b.dataset.era]; });
    newRound();
  }
  function setLevel(l) {
    state.level = l;
    $$("#levelSeg button").forEach((b) => b.classList.toggle("on", b.dataset.level === l));
  }
  $$("#topicSeg button").forEach((b) => b.addEventListener("click", () => setTopic(b.dataset.topic)));
  $$("#levelSeg button").forEach((b) => b.addEventListener("click", () => { setLevel(b.dataset.level); newRound(); }));

  const soundBtn = $("#soundBtn");
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", soundOn);
    if (soundOn) tone([660], 0.08);
  });

  // 사진 출처
  $("#creditList").innerHTML = CREDITS.map(([name, file, author, lic]) => {
    const url = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_"));
    return `<li><b>${name}</b>: <a href="${url}" target="_blank" rel="noopener">${file}</a> (${author}, ${lic})</li>`;
  }).join("");
  $("#creditBtn").addEventListener("click", () => $("#creditDlg").showModal());

  // 주소 뒤에 ?topic=play&level=hard 처럼 붙이면 그 주제·카드 수로 시작
  const q = new URLSearchParams(location.search);
  if (LEVELS[q.get("level")]) setLevel(q.get("level"));
  setTopic(TOPICS[q.get("topic")] ? q.get("topic") : "transport");
})();
