/* Scoring data, taken from assets/scoring-references.
   Scores are [Archana, Neha, Suzanne], 0-3 each. */
(() => {
  const PERSONAS = ["archana", "neha", "suzzanne"];

  // file = card image in assets/symptom-cards. Leave file out (or null) while a card does not exist yet.
  const SYMPTOMS = {
    S01: { name: "Irregular Periods", s: [0, 3, 0] },
    S02: { name: "Heavier / Changing Flow", s: [0, 3, 0] },
    S03: { name: "Hot Flushes", s: [3, 0, 0] },
    S04: { name: "Night Sweats", s: [0, 0, 0] },
    S05: { name: "Night-time Waking", s: [1, 0, 0] },
    S06: { name: "Difficulty Falling Asleep", s: [0, 0, 1] },
    S07: { name: "Early Morning Waking", s: [3, 0, 3] },
    S08: { name: "Unrefreshing Sleep", s: [3, 0, 3] },
    S09: { name: "Everyday Fatigue", s: [2, 0, 1] },
    S10: { name: "Difficulty Concentrating", s: [2, 0, 3] },
    S11: { name: "Forgetfulness", s: [3, 0, 0], file: "Frame 38" },
    S12: { name: "Mood Changes", s: [3, 1, 0], file: "Frame 41" },
    S13: { name: "Feeling Overwhelmed", s: [3, 2, 0], file: "Frame 39" },
    S14: { name: "Noticeable Heartbeat", s: [0, 0, 3], file: "Frame 40-2" },
    S15: { name: "Frequent Headaches", s: [0, 1, 0], file: "Frame 38-1" },
    S16: { name: "Joint Stiffness", s: [1, 3, 0], file: "Frame 40" },
    S17: { name: "Prolonged Muscle Soreness", s: [2, 3, 0], file: "Frame 39-1" },
    S18: { name: "Reduced Stamina", s: [2, 1, 3], file: "Frame 41-1" },
    S19: { name: "Body Composition Changes", s: [0, 0, 0], file: "Frame 39-2" },
    S20: { name: "Digestive Discomfort", s: [0, 3, 0], file: "Frame 40-3" },
    S21: { name: "Difficulty Unwinding", s: [1, 0, 3], file: "Frame 38-3" },
    S22: { name: "Appetite Changes", s: [3, 0, 0], file: "Frame 40-1" },
    S23: { name: "Afternoon Energy Dips", s: [0, 0, 3], file: "Frame 38-2" },
    S24: { name: "Mental Exhaustion", s: [2, 2, 2], file: "Frame 41-2" },
    S25: { name: "Hair or Skin Changes", s: [0, 0, 3], file: "Frame 39-3" },
  };

  const ACTIONS = {
    A01: { name: "Track Changes", s: [2, 3, 2], file: "Frame 40-1" },
    A02: { name: "Reduce Late Caffeine", s: [0, 0, 1], file: "Frame 38-2" },
    A03: { name: "Improve Sleep Routine", s: [3, 0, 3], file: "Frame 41" },
    A04: { name: "Adjust Exercise Intensity", s: [3, 3, 2], file: "Frame 40" },
    A05: { name: "Adapt Physical Activity", s: [2, 3, 3], file: "Frame 41-2" },
    A06: { name: "Consult a Professional", s: [2, 2, 3], file: "Frame 38-1" },
    A07: { name: "Prepare for Consultation", s: [1, 1, 1], file: "Frame 39-1" },
    A08: { name: "Seek Practical Support", s: [2, 2, 1], file: "Frame 39" },
    A09: { name: "Check Reliable Information", s: [1, 1, 2], file: "Frame 41-1" },
    A10: { name: "Adjust Meal Timing", s: [1, 1, 0], file: "Frame 38" },
  };

  // Final answer lists (symptoms answers.jpeg, actions-answers.jpeg)
  const KEY = {
    archana: {
      symptoms: ["S03", "S07", "S08", "S11", "S12", "S13", "S22", "S09"],
      actions: ["A03", "A04", "A05"],
      symptomNote: "S09 is selected as the eighth card. S10, S17, S18 and S24 are equally scored secondary matches.",
      actionNote: "Her disrupted sleep and increased soreness after workouts directly support these actions. A01, A06 and A08 are also relevant secondary options.",
    },
    neha: {
      symptoms: ["S01", "S02", "S16", "S17", "S20", "S13", "S24", "S15"],
      actions: ["A01", "A04", "A05"],
      symptomNote: "S15 is a weak match because the persona describes one headache, not a recurring pattern. S12 and S18 are also tied at 1.",
      actionNote: "Her changing menstrual patterns and difficulties with movement and exercise make these the strongest matches.",
    },
    suzzanne: {
      symptoms: ["S07", "S08", "S10", "S14", "S18", "S21", "S23", "S25"],
      actions: ["A03", "A05", "A06"],
      symptomNote: "",
      actionNote: "Her disrupted sleep, reduced stamina and unexplained racing heartbeat support these actions. A professional consultation is particularly relevant to the heartbeat symptoms.",
    },
  };

  const MAX_SYMPTOMS = 8;
  const MAX_ACTIONS = 3;

  const idx = (pid) => PERSONAS.indexOf(pid);
  const inDeck = (table) => Object.keys(table).filter((id) => table[id].file);

  function best(table, pid, n) {
    const i = idx(pid);
    return inDeck(table).map((id) => table[id].s[i]).sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b, 0);
  }
  function earned(table, pid, picks) {
    const i = idx(pid);
    return [...picks].reduce((sum, id) => sum + table[id].s[i], 0);
  }

  // symptoms that score 2+ for at least two characters (only those with a card)
  function sharedSymptoms() {
    return inDeck(SYMPTOMS).filter((id) => SYMPTOMS[id].s.filter((v) => v >= 2).length >= 2);
  }

  /* rounds: [{ character:{id}, symptoms:Set<id>, actions:Set<id> }] */
  function evaluate(rounds) {
    const per = rounds.map((r) => {
      const pid = r.character.id;
      return {
        pid,
        symptoms: { got: earned(SYMPTOMS, pid, r.symptoms), best: best(SYMPTOMS, pid, MAX_SYMPTOMS) },
        actions: { got: earned(ACTIONS, pid, r.actions), best: best(ACTIONS, pid, MAX_ACTIONS) },
      };
    });
    const sum = (k, f) => per.reduce((a, p) => a + p[k][f], 0);
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

    const shared = sharedSymptoms();
    const byPid = Object.fromEntries(rounds.map((r) => [r.character.id, r]));
    const found = shared.filter((id) =>
      PERSONAS.every((pid) => SYMPTOMS[id].s[idx(pid)] < 2 || (byPid[pid] && byPid[pid].symptoms.has(id)))
    );

    return {
      per,
      symptomPct: pct(sum("symptoms", "got"), sum("symptoms", "best")),
      actionPct: pct(sum("actions", "got"), sum("actions", "best")),
      recurring: { found: found.length, total: shared.length, ids: shared, foundIds: found },
      symptomCount: rounds.reduce((a, r) => a + r.symptoms.size, 0),
      actionCount: rounds.reduce((a, r) => a + r.actions.size, 0),
    };
  }

  /* Themes for the "recognised well / overlooked" sections.
     Edit the lists to regroup. Symptoms without a card yet are ignored automatically. */
  const THEMES = [
    { name: "Sleep and recovery", ids: ["S04", "S05", "S06", "S07", "S08"] },
    { name: "Energy and stamina", ids: ["S09", "S18", "S23"] },
    { name: "Stress and nervous system", ids: ["S13", "S14", "S21"] },
    { name: "Cognitive and mood changes", ids: ["S10", "S11", "S12", "S24"] },
    { name: "Muscles and joints", ids: ["S16", "S17"] },
    { name: "Periods and hormonal changes", ids: ["S01", "S02", "S03"] },
    { name: "Body, appetite and digestion", ids: ["S15", "S19", "S20", "S22", "S25"] },
  ];
  const STRONG_AT = 0.6;

  // A symptom counts as "expected" for a profile when it scores 2 or more for her.
  function themeReport(rounds) {
    const out = THEMES.map((t) => {
      const hits = [], misses = [];
      t.ids.filter((id) => SYMPTOMS[id] && SYMPTOMS[id].file).forEach((id) => {
        rounds.forEach((r) => {
          if (SYMPTOMS[id].s[idx(r.character.id)] < 2) return;
          (r.symptoms.has(id) ? hits : misses).push(SYMPTOMS[id].name);
        });
      });
      const total = hits.length + misses.length;
      return { name: t.name, hits, misses, total, pct: total ? hits.length / total : 0 };
    }).filter((t) => t.total > 0);
    return {
      strong: out.filter((t) => t.pct >= STRONG_AT).sort((a, b) => b.pct - a.pct),
      overlooked: out.filter((t) => t.pct < STRONG_AT).sort((a, b) => a.pct - b.pct),
    };
  }

  window.Scoring = { themeReport, PERSONAS, SYMPTOMS, ACTIONS, KEY, MAX_SYMPTOMS, MAX_ACTIONS, inDeck, idx, evaluate };
})();
