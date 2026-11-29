(() => {
  const src = (p) => encodeURI(p);
  const TOTAL_ROUNDS = 3;

  const characters = [
    { id: "archana", name: "Archana", front: "assets/character-cards/archana-card.png", back: "assets/character-cards/archana-back.png" },
    { id: "neha", name: "Neha", front: "assets/character-cards/neha-card.png", back: "assets/character-cards/neha-back.png" },
    { id: "suzzanne", name: "Suzzanne", front: "assets/character-cards/suzzanne-card.png", back: "assets/character-cards/suzzanne-back.png" },
  ];

  const names = (dir, list) => list.map((n) => `assets/${dir}/Frame ${n}.png`);
  const symptoms = names("symptom-cards", [
    "38", "38-1", "38-2", "38-3", "39", "39-1", "39-2", "39-3",
    "40", "40-1", "40-2", "40-3", "41", "41-1", "41-2",
  ]);
  const actions = names("action-cards", [
    "38", "38-1", "38-2", "39", "39-1", "40", "40-1", "41", "41-1", "41-2",
  ]);

  const newRound = () => ({ character: null, symptoms: new Set(), actions: new Set() });

  const state = {
    round: 0,          // 0..2
    step: 0,           // 0 character, 1 symptoms, 2 actions
    rounds: [newRound()],
    done: false,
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
  function renderGrid(kind, files, set, head) {
    stage.innerHTML = head + `<div class="grid ${kind}" id="grid"></div>`;
    const grid = $("grid");
    files.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.style.animationDelay = `${i * 35}ms`;
      b.setAttribute("aria-pressed", set.has(f));
      b.innerHTML = `<img src="${src(f)}" alt="${kind} card ${i + 1}" loading="lazy"><span class="tick">${TICK}</span>`;
      if (set.has(f)) b.classList.add("sel");
      b.addEventListener("click", () => {
        const on = !set.has(f);
        on ? set.add(f) : set.delete(f);
        b.classList.toggle("sel", on);
        b.setAttribute("aria-pressed", on);
        grid.classList.toggle("has-sel", set.size > 0);
        update();
      });
      grid.appendChild(b);
    });
    grid.classList.toggle("has-sel", set.size > 0);
  }

  function renderSymptoms() {
    renderGrid("symptoms", symptoms, cur().symptoms, heading(
      roundTag("Symptoms"),
      `What is ${cur().character.name} experiencing?`,
      "Pick every symptom you think applies. You can choose as many as you like."
    ));
  }

  function renderActions() {
    renderGrid("actions", actions, cur().actions, heading(
      roundTag("Actions"),
      `What could ${cur().character.name} do?`,
      "Pick the actions you would suggest for her."
    ));
  }

  /* ----- recap ----- */
  function renderRecap() {
    const mini = (set) => set.size
      ? `<div class="mini">${[...set].map((f) => `<img src="${src(f)}" alt="">`).join("")}</div>`
      : `<p class="empty">None selected.</p>`;
    const blocks = state.rounds.map((r, i) => `
      <section class="round-block">
        <div class="round-who">
          <img src="${src(r.character.front)}" alt="${r.character.name}">
          <div><span>Round ${i + 1}</span><h3>${r.character.name}</h3></div>
        </div>
        <div class="round-picks">
          <h2>Symptoms</h2>${mini(r.symptoms)}
          <h2>Actions</h2>${mini(r.actions)}
        </div>
      </section>`).join("");
    stage.innerHTML = heading("All rounds done", "Your results", "Here is what you chose for each character.") +
      `<div class="recap fade-in">${blocks}</div>`;
  }

  /* ----- flow ----- */
  function render() {
    stage.className = state.step === 0 && !state.done ? "intro" : "";
    if (state.done) renderRecap();
    else if (state.step === 0) renderCharacters();
    else if (state.step === 1) renderSymptoms();
    else renderActions();
    window.scrollTo({ top: 0 });
    update();
  }

  function update() {
    const r = cur();
    backBtn.hidden = state.done ? false : (state.step === 0 && !r.character);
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
      hint.innerHTML = `<b>${r.symptoms.size}</b> symptom${r.symptoms.size === 1 ? "" : "s"} selected`;
    } else {
      const last = state.round === TOTAL_ROUNDS - 1;
      nextBtn.textContent = last ? "Finish" : "Next round";
      nextBtn.disabled = r.actions.size === 0;
      hint.innerHTML = `<b>${r.actions.size}</b> action${r.actions.size === 1 ? "" : "s"} selected`;
    }
  }

  function reset() {
    state.round = 0; state.step = 0; state.done = false;
    state.rounds = [newRound()];
  }

  nextBtn.addEventListener("click", () => {
    if (state.done) { reset(); return render(); }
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
    } else if (state.step === 0) {
      cur().character = null; // unpick, choose again
    } else {
      state.step--;
    }
    render();
  });

  render();
})();
