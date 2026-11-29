(() => {
  const S = window.Scoring;
  const src = (p) => encodeURI(p);
  const TOTAL_ROUNDS = 3;

  const characters = [
    { id: "archana", name: "Archana", front: "assets/character-cards/archana-card.png", back: "assets/character-cards/archana-back.png" },
    { id: "neha", name: "Neha", front: "assets/character-cards/neha-card.png", back: "assets/character-cards/neha-back.png" },
    { id: "suzzanne", name: "Suzanne", front: "assets/character-cards/suzzanne-card.png", back: "assets/character-cards/suzzanne-back.png" },
  ];

  // cards present in the deck, in display order
  const deck = (table, dir, max) => ({
    max,
    cards: S.inDeck(table).map((id) => ({ id, name: table[id].name, img: `assets/${dir}/${table[id].file}.png` })),
  });
  const symptomDeck = deck(S.SYMPTOMS, "symptom-cards", S.MAX_SYMPTOMS);
  const actionDeck = deck(S.ACTIONS, "action-cards", S.MAX_ACTIONS);

  const newRound = () => ({ character: null, symptoms: new Set(), actions: new Set() });

  const state = {
    round: 0,          // 0..2
    step: 0,           // 0 character, 1 symptoms, 2 actions
    rounds: [newRound()],
    done: false,
    name: "",
    named: false,
    saved: false,
  };
  const cur = () => state.rounds[state.round];

  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const nextBtn = $("nextBtn");
  const backBtn = $("backBtn");
  const hint = $("hint");

  const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  const roundTag = (extra) => `Round ${state.round + 1} of ${TOTAL_ROUNDS}${extra ? " · " + extra : ""}`;

  function heading(tag, title, text) {
    return `<div class="heading fade-in"><span class="tag">${tag}</span><h1>${title}</h1><p>${text}</p></div>`;
  }

  /* ----- name screen (before round 1) ----- */
  function renderName() {
    stage.innerHTML = heading("Before you start", "What is your name?", "Your answers will be saved with it.") +
      `<div class="name-box fade-in"><input id="nameInput" type="text" maxlength="40" placeholder="Type your name" autocomplete="off" aria-label="Your name"></div>`;
    const input = $("nameInput");
    input.value = state.name;
    input.addEventListener("input", () => { state.name = input.value.trim(); update(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && state.name) nextBtn.click(); });
    input.focus();
  }

  /* ----- step 0: character ----- */
  function renderCharacters() {
    const usedIds = state.rounds.slice(0, state.round).map((r) => r.character.id);
    const available = characters.filter((c) => !usedIds.includes(c.id));
    const first = state.round === 0;

    stage.innerHTML = heading(
      roundTag(),
      first ? "Pick a character" : "Pick the next character",
      first
        ? "Choose a card to turn it over and read her story."
        : available.length > 1
          ? "Choose one of the two remaining cards."
          : "One card is left. Turn it over."
    ) + `<div class="chars" id="chars"></div>`;

    const wrap = $("chars");
    available.forEach((c) => {
      const el = document.createElement("div");
      el.className = "flip fade-in";
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", `Choose ${c.name}`);
      el.innerHTML = `
        <div class="flip-inner">
          <div class="face front"><img src="${src(c.front)}" alt="${c.name}"></div>
          <div class="face back"><img src="${src(c.back)}" alt="${c.name}: her story"></div>
        </div>`;
      const show = () => {
        wrap.classList.add("picked");
        el.classList.add("flipped");
      };
      const pick = () => {
        if (cur().character) return;
        cur().character = c;
        show();
        update();
      };
      el.addEventListener("click", pick);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
      });
      wrap.appendChild(el);
      // returning to this screen with a card already chosen
      if (cur().character && cur().character.id === c.id) requestAnimationFrame(() => requestAnimationFrame(show));
    });
  }

  /* ----- steps 1 and 2: card grids ----- */
  function renderGrid(kind, d, set, head) {
    stage.innerHTML = head + `<div class="grid ${kind}" id="grid"></div>`;
    const grid = $("grid");
    const refresh = () => {
      grid.classList.toggle("has-sel", set.size > 0);
      grid.classList.toggle("full", set.size >= d.max);
    };
    d.cards.forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.style.animationDelay = `${i * 35}ms`;
      b.setAttribute("aria-pressed", set.has(c.id));
      b.setAttribute("aria-label", c.name);
      b.innerHTML = `<img src="${src(c.img)}" alt="${c.name}" loading="lazy"><span class="tick">${TICK}</span>`;
      if (set.has(c.id)) b.classList.add("sel");
      b.addEventListener("click", () => {
        const on = !set.has(c.id);
        if (on && set.size >= d.max) {
          hint.classList.remove("nudge");
          void hint.offsetWidth;
          hint.classList.add("nudge");
          return;
        }
        on ? set.add(c.id) : set.delete(c.id);
        b.classList.toggle("sel", on);
        b.setAttribute("aria-pressed", on);
        refresh();
        update();
      });
      grid.appendChild(b);
    });
    refresh();
  }

  function renderSymptoms() {
    renderGrid("symptoms", symptomDeck, cur().symptoms, heading(
      roundTag("Symptoms"),
      `What is ${cur().character.name} experiencing?`,
      `Pick up to ${symptomDeck.max} symptoms that you think apply to her.`
    ));
  }

  function renderActions() {
    renderGrid("actions", actionDeck, cur().actions, heading(
      roundTag("Actions"),
      `What could ${cur().character.name} do?`,
      `Pick up to ${actionDeck.max} actions you would suggest for her.`
    ));
  }

  /* ----- results ----- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  const list = (a, n) => [...new Set(a)].slice(0, n).join(", ");

  function themeRow(t, strong) {
    const text = strong
      ? `You picked ${t.hits.length} of ${t.total} expected symptoms here, including ${esc(list(t.hits, 2))}.`
      : `You picked ${t.hits.length} of ${t.total} expected symptoms here. Worth another look: ${esc(list(t.misses, 3))}.`;
    return `<div class="theme">
      <div class="theme-top"><h3>${esc(t.name)}</h3><span class="badge ${strong ? "good" : "warn"}">${strong ? "Strong recognition" : "Needs exploration"}</span></div>
      <p>${text}</p>
    </div>`;
  }

  function renderResults() {
    const ev = S.evaluate(state.rounds);
    const th = S.themeReport(state.rounds);
    stage.innerHTML = `
      <article class="score fade-in">
        <p class="eyebrow">${state.name ? esc(state.name) + " · " : ""}Your game results</p>
        <h1>Your Symptom Recognition Snapshot</h1>
        <p class="lede">Understanding how you recognised experiences across the scenarios.</p>

        <h2>01. Your recognition overview</h2>
        <div class="stats">
          <div><b class="big good">${ev.symptomPct}%</b><span>Symptom recognition</span></div>
          <div><b class="big">${ev.actionPct}%</b><span>Action awareness</span></div>
        </div>

        <h2>02. What you recognised well</h2>
        ${th.strong.length ? th.strong.map((t) => themeRow(t, true)).join("") : `<p class="empty">Nothing stood out this time. Have another go.</p>`}

        <h2>03. What you may have overlooked</h2>
        ${th.overlooked.length ? th.overlooked.map((t) => themeRow(t, false)).join("") : `<p class="empty">Nothing here. You covered every area.</p>`}
      </article>`;
    saveResponse(ev);
  }

  /* ----- saving (Firebase, optional) ----- */
  async function saveResponse(ev) {
    if (state.saved) return;
    state.saved = true;
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !window.firebase) { console.info("Firebase not configured, response not saved."); return; }
    try {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      await firebase.firestore().collection("responses").add({
        name: state.name || "",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        symptomPct: ev.symptomPct,
        actionPct: ev.actionPct,
        rounds: state.rounds.map((r, i) => ({
          character: r.character.id,
          symptoms: [...r.symptoms],
          actions: [...r.actions],
          symptomPoints: ev.per[i].symptoms.got,
          symptomBest: ev.per[i].symptoms.best,
          actionPoints: ev.per[i].actions.got,
          actionBest: ev.per[i].actions.best,
        })),
      });
    } catch (err) {
      state.saved = false; // allow a retry if they come back to this screen
      console.error("Could not save response", err);
    }
  }

  /* ----- flow ----- */
  function render() {
    stage.className = state.step === 0 && !state.done ? "intro" : "";
    if (state.done) renderResults();
    else if (onNameScreen()) renderName();
    else if (state.step === 0) renderCharacters();
    else if (state.step === 1) renderSymptoms();
    else renderActions();
    window.scrollTo({ top: 0 });
    update();
  }

  const onNameScreen = () => !state.done && !state.named && state.round === 0 && state.step === 0;

  function update() {
    const r = cur();
    backBtn.hidden = state.done || onNameScreen() || (state.step === 0 && !r.character && state.round > 0);
    if (onNameScreen()) {
      nextBtn.textContent = "Continue";
      nextBtn.disabled = !state.name;
      hint.textContent = state.name ? "" : "Enter your name to begin.";
      return;
    }
    if (state.done) {
      nextBtn.textContent = "Play again";
      nextBtn.disabled = false;
      hint.innerHTML = "";
      return;
    }
    if (state.step === 0) {
      nextBtn.textContent = "Continue";
      nextBtn.disabled = !r.character;
      hint.textContent = r.character
        ? `Read ${r.character.name}'s card, then continue.`
        : "Tap a card to choose.";
    } else if (state.step === 1) {
      nextBtn.textContent = "Continue";
      nextBtn.disabled = r.symptoms.size === 0;
      hint.innerHTML = `<b>${r.symptoms.size}</b> / ${symptomDeck.max} symptoms selected`;
    } else {
      const last = state.round === TOTAL_ROUNDS - 1;
      nextBtn.textContent = last ? "See results" : "Next round";
      nextBtn.disabled = r.actions.size === 0;
      hint.innerHTML = `<b>${r.actions.size}</b> / ${actionDeck.max} actions selected`;
    }
  }

  function reset() {
    state.round = 0; state.step = 0; state.done = false; state.saved = false; state.name = ""; state.named = false;
    state.rounds = [newRound()];
  }

  nextBtn.addEventListener("click", () => {
    if (state.done) { reset(); return render(); }
    if (onNameScreen()) { state.named = true; return render(); }
    if (state.step < 2) {
      state.step++;
    } else if (state.round < TOTAL_ROUNDS - 1) {
      state.round++;
      state.step = 0;
      state.rounds.push(newRound());
    } else {
      state.done = true;
    }
    render();
  });

  backBtn.addEventListener("click", () => {
    if (state.done) {
      state.done = false;
    } else if (state.step === 0 && !cur().character) {
      state.named = false; // round 1, back to the name screen
    } else if (state.step === 0) {
      cur().character = null; // unpick, choose again
    } else {
      state.step--;
    }
    render();
  });

  render();
})();
