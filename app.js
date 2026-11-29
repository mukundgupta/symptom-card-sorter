(() => {
  const src = (p) => encodeURI(p);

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

  const state = {
    step: 0,
    character: null,
    symptoms: new Set(),
    actions: new Set(),
    done: false,
  };

  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const nextBtn = $("nextBtn");
  const backBtn = $("backBtn");
  const hint = $("hint");

  const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function heading(tag, title, text) {
    return `<div class="heading fade-in"><span class="tag">${tag}</span><h1>${title}</h1><p>${text}</p></div>`;
  }

  /* ----- step 0: character ----- */
  function renderCharacters() {
    stage.innerHTML = heading(
      "Step 1",
      "Pick a character",
      "Choose a card to turn it over and read her story."
    ) + `<div class="chars" id="chars"></div>`;

    const wrap = $("chars");
    characters.forEach((c) => {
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
      const pick = () => {
        if (state.character) return;
        state.character = c;
        wrap.classList.add("picked");
        el.classList.add("flipped");
        update();
      };
      el.addEventListener("click", pick);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
      });
      wrap.appendChild(el);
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
    renderGrid("symptoms", symptoms, state.symptoms, heading(
      "Step 2",
      `What is ${state.character.name} experiencing?`,
      "Pick every symptom you think applies. You can choose as many as you like."
    ));
  }

  function renderActions() {
    renderGrid("actions", actions, state.actions, heading(
      "Step 3",
      "What could she do?",
      "Pick the actions you would suggest for her."
    ));
  }

  /* ----- recap ----- */
  function renderRecap() {
    const mini = (set) => set.size
      ? `<div class="mini">${[...set].map((f) => `<img src="${src(f)}" alt="">`).join("")}</div>`
      : `<p class="empty">None selected.</p>`;
    stage.innerHTML = heading("Done", `${state.character.name}'s plan`, "Here is what you chose.") +
      `<div class="recap fade-in">
        <h2>Symptoms</h2>${mini(state.symptoms)}
        <h2>Actions</h2>${mini(state.actions)}
      </div>`;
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
    backBtn.hidden = state.step === 0 && !state.done;
    if (state.done) {
      nextBtn.textContent = "Play again";
      nextBtn.disabled = false;
      hint.innerHTML = "";
      return;
    }
    if (state.step === 0) {
      nextBtn.textContent = "Continue";
      nextBtn.disabled = !state.character;
      hint.textContent = state.character
        ? `Read ${state.character.name}'s card, then continue.`
        : "Tap a card to choose.";
      backBtn.hidden = !state.character;
    } else if (state.step === 1) {
      nextBtn.textContent = "Continue";
      nextBtn.disabled = state.symptoms.size === 0;
      hint.innerHTML = `<b>${state.symptoms.size}</b> symptom${state.symptoms.size === 1 ? "" : "s"} selected`;
    } else {
      nextBtn.textContent = "Finish";
      nextBtn.disabled = state.actions.size === 0;
      hint.innerHTML = `<b>${state.actions.size}</b> action${state.actions.size === 1 ? "" : "s"} selected`;
    }
  }

  function reset() {
    state.step = 0; state.character = null; state.done = false;
    state.symptoms.clear(); state.actions.clear();
  }

  nextBtn.addEventListener("click", () => {
    if (state.done) { reset(); return render(); }
    if (state.step < 2) state.step++;
    else state.done = true;
    render();
  });

  backBtn.addEventListener("click", () => {
    if (state.done) state.done = false;
    else if (state.step === 0) { state.character = null; }
    else state.step--;
    render();
  });

  render();
})();
