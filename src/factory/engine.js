import { decision, ruleOK, pathOK } from "../v16/flow.js";
export const kinds = {
  game: "Παιχνίδι",
  casting: "The Casting",
  connection: "The Connection",
  scratch: "Scratch Cards",
  voice: "Voice Challenges",
  floor: "Όροφος Black Tower",
};
export const outputs = {
  card: "Κάρτα",
  scores: "Κατάταξη",
  votes: "Συμμετοχή",
  rules: "Κανόνες",
  off: "Κανονική οθόνη",
};
export const results = { win: "Επιτυχία", loss: "Αποτυχία", tie: "Ισοπαλία" };
export function card(title = "", text = "") {
  return {
    title,
    mediaKey: Math.random().toString(36).slice(2),
    text,
    images: [],
    answer: "",
    win: "next",
    tie: "next",
    loss: "next",
  };
}
export function template(kind) {
  const c = card(
    kinds[kind],
    {
      casting: "Παρουσίασε τον εαυτό σου σε 30 δευτερόλεπτα.",
      voice: "Κράτησε έναν σταθερό ήχο για δύο δευτερόλεπτα.",
      connection: "Ποια λέξη ενώνει τις τέσσερις φωτογραφίες;",
      scratch: "Ξύσε το πλαίσιο για να δεις τι κέρδισες.",
    }[kind] || "",
  );
  if (kind === "scratch")
    c.answer = "Διάλεξε το επόμενο τραγούδι\nΚέρδισες μία επιπλέον προσπάθεια";
  return {
    id: Math.random().toString(36).slice(2),
    name: kinds[kind],
    kind,
    description: "",
    rules: "",
    roles: "",
    teams: "",
    min: kind === "casting" ? 2 : 1,
    max: 32,
    seconds: kind === "casting" ? 30 : 0,
    win: 1,
    loss: 0,
    tie: 0,
    vote: kind === "casting",
    act: 0,
    currency: "Μάρκες",
    label: "★",
    autoRole: false,
    tv: "card",
    tv2: "scores",
    tv3: "votes",
    phone: "card",
    music: "",
    effect: "",
    cards: [c],
  };
}
const check = (x, msg = "Η ενέργεια δεν ισχύει πια.") => {
  if (!x) throw Object.assign(Error(msg), { factory: true });
};
const list = (s) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export function validate(g, n, act) {
  check(g?.name?.trim() && Object.hasOwn(kinds, g.kind), "Χρειάζεται τίτλος.");
  check(
    Number.isInteger(g.min) &&
      Number.isInteger(g.max) &&
      g.min >= 1 &&
      g.max >= g.min &&
      g.max <= 100,
    "Έλεγξε τον αριθμό συμμετοχών.",
  );
  if (n != null)
    check(n >= g.min && n <= g.max, "Το πλήθος παικτριών δεν ταιριάζει.");
  if (act != null)
    check(!g.act || act === g.act, "Δεν είναι η επιλεγμένη πράξη.");
  check(
    [g.seconds, g.act, g.win, g.tie, g.loss].every(Number.isInteger) &&
      g.seconds >= 0 &&
      g.act >= 0,
    "Έλεγξε χρόνο, πράξη και βαθμούς.",
  );
  check(g.cards.length > 0, "Συμπλήρωσε τίτλο και κείμενο σε κάθε κάρτα.");
  for (const [index, c] of g.cards.entries()) {
    const where = "#" + (index + 1) + " " + c.title + " · ";
    check(
      c.title.trim() && c.text.trim(),
      where + "Συμπλήρωσε τίτλο και κείμενο σε κάθε κάρτα.",
    );
    check(ruleOK(g, c.rule), where + "Άκυρος κανόνας Logic Builder.");
    if (g.kind === "connection")
      check(
        c.images.filter(Boolean).length === 4 && c.answer.trim(),
        where + "Χρειάζονται τέσσερις φωτογραφίες και απάντηση.",
      );
    if (g.kind === "scratch")
      check(c.answer.trim(), where + "Γράψε τουλάχιστον ένα έπαθλο.");
    for (const key in results)
      check(pathOK(c[key], g), where + "Άγνωστη διαδρομή.");
  }
  if (g.kind === "casting")
    check(g.min >= 2, "Χρειάζεται τουλάχιστον μία κριτής και μία υποψήφια.");
}
const norm = (v) =>
  String(v).normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase();
export function factoryAction(
  old,
  a,
  players,
  actor,
  act,
  now = Date.now(),
  random = Math.random,
) {
  check(a.seq === (old?.seq || 0), "Η σκηνή άλλαξε. Ανανέωσε την προβολή.");
  let f = structuredClone(old || { seq: 0, scores: {}, history: [] });
  function enter(index) {
    f.index = index;
    f.answers = {};
    f.started = now;
    f.seq++;
    f.end = f.game.seconds ? now + f.game.seconds * 1000 : 0;
    f.subject = f.ids[f.turn % f.ids.length];
    f.status = "playing";
  }
  if (actor) {
    check(
      a.type === "answer" &&
        f.status === "playing" &&
        f.ids.includes(actor) &&
        !Object.hasOwn(f.answers, actor) &&
        (!f.end || now <= f.end),
    );
    const g = f.game,
      c = g.cards[f.index];
    let value = a.value;
    switch (g.kind) {
      case "connection":
        check(typeof value === "string" && value.trim() && value.length <= 160);
        value = { text: value, ok: norm(value) === norm(c.answer) };
        break;
      case "casting":
        check(
          f.jury.includes(actor) &&
            actor !== f.subject &&
            Number.isInteger(value) &&
            value >= 1 &&
            value <= 10,
        );
        break;
      case "scratch": {
        const prizes = c.answer
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        value = prizes[Math.floor(random() * prizes.length)];
        break;
      }
      case "voice":
        check(Number.isFinite(value) && value >= 2 && value <= 60);
        break;
      default:
        check(g.vote && [1, -1].includes(value));
    }
    f.answers[actor] = value;
    return f;
  }
  f.rev = (f.rev || 0) + 1;
  if (a.type === "start") {
    check(!f.status, "Λήξε πρώτα την προηγούμενη μετάδοση.");
    const g = a.game,
      ids = players.map((p) => p.id);
    validate(g, ids.length, act);
    check(g.kind !== "floor");
    const jury = a.jury || [];
    check(jury.every((id) => ids.includes(id)));
    const cast =
      g.kind === "casting" && jury.length
        ? ids.filter((id) => !jury.includes(id))
        : ids;
    check(cast.length, "Χρειάζεται τουλάχιστον μία υποψήφια.");
    const roles = list(g.roles),
      teams = list(g.teams);
    f.firstRound = f.seq + 1;
    f.game = g;
    f.ids = ids;
    f.jury = jury.length ? jury : ids;
    f.cast = cast;
    f.turn = 0;
    f.ratings = {};
    f.winner = null;
    f.roster = Object.fromEntries(
      ids.map((id, i) => [
        id,
        {
          role: roles[i % roles.length] || "",
          team: teams[i % teams.length] || "",
        },
      ]),
    );
    enter(0);
    if (g.kind === "casting") f.subject = cast[0];
    return f;
  }
  if (a.type === "stop") {
    check(f.status);
    return {
      seq: f.seq + 1,
      scores: f.scores,
      history: f.history,
      verdicts: f.verdicts || [],
    };
  }
  if (a.type === "verdict") {
    check(
      a.reason?.trim() && a.topic?.trim(),
      "Συμπλήρωσε συμβάν και απόφαση.",
    );
    const verdicts = [
      { at: now, topic: a.topic.slice(0, 200), reason: a.reason.slice(0, 480) },
      ...(f.verdicts || []),
    ].slice(0, 100);
    return { ...f, verdicts };
  }
  if (a.type === "review") {
    const item = f.history.find((x) => x.seq === a.round);
    check(
      item &&
        Object.hasOwn(item.points, a.id) &&
        Number.isInteger(a.points) &&
        Math.abs(a.points) <= 10000 &&
        a.reason?.trim() &&
        a.before === item.points[a.id],
    );
    const delta = a.points - a.before;
    item.reviews.push({
      at: now,
      id: a.id,
      reason: a.reason.slice(0, 240),
      before: a.before,
      after: a.points,
    });
    if (f.game?.kind === "casting" && a.round >= f.firstRound) {
      check(a.points >= 1 && a.points <= 10, "Ο βαθμός πρέπει να είναι 1–10.");
      f.ratings[a.id] = a.points;
    }
    item.points[a.id] = a.points;
    f.scores[a.id] += delta;
    return f;
  }
  if (a.type === "winner") {
    check(
      f.status === "final" &&
        f.game.kind === "casting" &&
        f.cast.includes(a.id),
    );
    f.winner = a.id;
    f.seq++;
    return f;
  }
  check(
    f.status === "playing" &&
      a.type === "resolve" &&
      Object.hasOwn(results, a.result),
  );
  const g = f.game,
    c = g.cards[f.index],
    answers = Object.values(f.answers),
    points = {},
    id = f.subject;
  let outcome = a.result;
  if (g.kind === "casting") {
    check(answers.length, "Δεν έχει ψηφίσει ακόμη η επιτροπή.");
    const rating = answers.reduce((v, n) => v + n, 0) / answers.length;
    f.ratings[id] = Math.round(rating * 100) / 100;
    points[id] = Math.round(rating);
  } else if (["connection", "voice", "scratch"].includes(g.kind)) {
    for (const pid of f.ids)
      points[pid] = (
        g.kind === "connection"
          ? f.answers[pid]?.ok
          : Object.hasOwn(f.answers, pid)
      )
        ? g.win
        : g.loss;
  } else {
    if (g.vote && answers.length && a.byVote) {
      const sum = answers.reduce((s, n) => s + n, 0);
      outcome = sum > 0 ? "win" : sum < 0 ? "loss" : "tie";
    }
    points[id] = g[outcome];
  }
  const branch = decision(f, c, outcome);
  if (branch.bonus) points[id] = (points[id] || 0) + branch.bonus;
  for (const [pid, p] of Object.entries(points))
    f.scores[pid] = (f.scores[pid] || 0) + p;
  f.history = [
    {
      seq: f.seq,
      at: now,
      game: g.name,
      title: c.title,
      text: c.text,
      images: c.images,
      answers: f.answers,
      solution: g.kind === "connection" ? c.answer : "",
      outcome,
      points,
      original: { ...points },
      reviews: [],
      subject: id,
    },
    ...f.history,
  ].slice(0, 100);
  f.turn++;
  if (g.kind === "casting") {
    if (f.turn < f.cast.length) {
      enter(f.turn % g.cards.length);
      f.subject = f.cast[f.turn];
      return f;
    }
  } else {
    const path = branch.path,
      next = path === "next" ? f.index + 1 : Number(path);
    if (path !== "end" && g.cards[next]) {
      enter(next);
      return f;
    }
  }
  f.status = "final";
  f.end = 0;
  f.seq++;
  return f;
}
export function publicFactory(f, id) {
  if (!f?.status) return null;
  const { history, verdicts, answers, game, ...rest } = f;
  const { answer, ...c } = game.cards[f.index];
  return {
    ...rest,
    count: Object.keys(answers).length,
    answers: id && Object.hasOwn(answers, id) ? { [id]: answers[id] } : {},
    game: { ...game, cards: [c] },
    index: 0,
    solution: f.status === "final" && game.kind === "connection" ? answer : "",
  };
}
