import {filmRelay} from "./libraryFilm.js";
import express from "express";
import { randomUUID as uid } from "node:crypto";
import { pool } from "./db.js";
import {
  fresh,
  game,
  publicShow,
  guestView,
  visitor,
  direct,
  ghost,
  comment,
} from "./villaCore.js";
export const initVilla = () =>
  pool.query(
    "CREATE TABLE IF NOT EXISTS villa_production(id text primary key, session_id text unique, doc jsonb not null, version integer not null default 1, created_at timestamptz not null default now())",
  );
const reject = (status, message) => {
  throw Object.assign(Error(message), { status });
};
const onlyAdmin = (req, res, next) =>
  req.user?.role === "admin"
    ? next()
    : res.status(403).json({ error: "Μόνο για τη διαχείριση." });
async function session(db, id) {
  if (!id) return game();
  const {
    rows: [r],
  } = await db.query(
    "SELECT data FROM records WHERE id=$1 AND entity='GameSession'",
    [id],
  );
  if (!r) return game();
  return {
    ...game(r.data.state),
    id,
    code: r.data.sessionCode,
    rehearsal: !!r.data.state?.rehearsal,
  };
}
const adminView = (r, g) => ({
  id: r.id,
  version: r.version,
  doc: r.doc,
  game: g,
  show: publicShow(r.doc, g),
  iris: ghost(r.doc, g),
  line: comment(g),
  aiAvailable: !!(process.env.VILLA_AI_MODEL && process.env.OPENAI_API_KEY),
});
async function locked(id, work) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const {
      rows: [r],
    } = await c.query("SELECT * FROM villa_production WHERE id=$1 FOR UPDATE", [
      id,
    ]);
    if (!r) reject(404, "Δεν βρέθηκε βίλα.");
    const g = await session(c, r.session_id);
    const result = await work(r, g, c);
    if (result.write) {
      if (Buffer.byteLength(JSON.stringify(r.doc)) > 1500000)
        reject(400, "Η βιβλιοθήκη αυτής της βίλας γέμισε.");
      await c.query(
        "UPDATE villa_production SET doc=$1,session_id=$2,version=version+$4 WHERE id=$3",
        [r.doc, r.session_id, r.id, result.guest ? 0 : 1],
      );
      if (!result.guest) r.version++;
    }
    await c.query("COMMIT");
    return result.view();
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export function villaRoutes() {
  const films=filmRelay();
  const api = express.Router();
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  api.get("/on/:id", async (req, res) => {
    const entry=films.current(req.params.id);
    if(entry){
      const g=await session(pool,req.params.id);
      if(!g.id||g.paused)return res.json({live:null,comment:""});
      return res.json({cinema:entry.token, at:entry.at, now:Date.now(), muted:g.muted,
        film:req.query.known===entry.token?undefined:entry.film});
    }
    const {
      rows: [r],
    } = await pool.query(
      "SELECT doc->'live' AS live,doc->'comment' AS comment FROM villa_production WHERE session_id=$1",
      [req.params.id],
    );
    res.json(
      r
        ? publicShow(r, await session(pool, req.params.id))
        : { live: null, comment: "" },
    );
  });
  api.post("/visit/:id", async (req, res) => {
    const a = req.body || {};
    res.json(
      await locked(req.params.id, (r, g) => {
        const p = r.doc.guests.find((x) => x.token === a.token);
        if (!p) reject(403, "Άνοιξε τον προσωπικό σύνδεσμο καλωσορίσματος.");
        if (a.type !== "view") visitor(r.doc, p, g, a);
        return { guest: true, write: a.type !== "view", view: () => guestView(r.doc, p, g) };
      }),
    );
  });
  api.use(onlyAdmin);
  api.get("/cinema/:id", (req,res)=>{
    const cue=films.current(req.params.id);
    res.json({token:cue?.token||"",remaining:cue?cue.end-Date.now():0});
  });
  api.post("/cinema/:id", async (req,res)=>{
    const id=req.params.id;
    if(req.body?.stop){
      films.stop(id,req.body.stop);
      return res.json({ok:true});
    }
    const g=await session(pool,id);
    if(!g.id||g.paused)reject(409,"Η παρτίδα δεν είναι διαθέσιμη για μετάδοση.");
    if(films.current(id))reject(409,"Υπάρχει ήδη ταινία σε μετάδοση.");
    let cue;
    try{cue=films.start(id,req.body?.film)}catch(e){reject(400,e.message)}
    res.json({token:cue.token,remaining:cue.end-Date.now()});
  });
  api.get("/", async (req, res) => {
    const { rows } = await pool.query(
      "SELECT id,doc->>'name' AS name,session_id FROM villa_production ORDER BY created_at DESC",
    );
    res.json(rows);
  });
  api.post("/", async (req, res) => {
    const doc = fresh(req.body.name),
      id = uid();
    await pool.query("INSERT INTO villa_production(id,doc) VALUES($1,$2)", [
      id,
      doc,
    ]);
    res.json({ id });
  });
  api.get("/:id", async (req, res) => {
    const {
      rows: [r],
    } = await pool.query("SELECT * FROM villa_production WHERE id=$1", [
      req.params.id,
    ]);
    if (!r) reject(404, "Δεν βρέθηκε βίλα.");
    res.json(adminView(r, await session(pool, r.session_id)));
  });
  api.post("/:id/voice", async (req, res) => {
    const model = process.env.VILLA_AI_MODEL,
      key = process.env.OPENAI_API_KEY;
    if (!model || !key) reject(400, "Δεν έχει συνδεθεί μοντέλο.");
    const {
      rows: [r],
    } = await pool.query(
      "SELECT session_id FROM villa_production WHERE id=$1",
      [req.params.id],
    );
    if (!r) reject(404, "Δεν βρέθηκε βίλα.");
    const g = await session(pool, r.session_id);
    if (!g.act) reject(400, "Δεν έχει ξεκινήσει πράξη.");
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        store: false,
        instructions:
          "Γράψε μία σύντομη ζωντανή αθλητική ατάκα στα ελληνικά για την πράξη και τα σκορ, χωρίς ονόματα ή εικασίες. Έως 120 χαρακτήρες.",
        input: JSON.stringify({
          act: g.act,
          scores: g.rank.map((p) => p.score),
        }),
      }),
      signal: AbortSignal.timeout(12000),
    });
    const result = await response.json();
    const line = result.output
      ?.flatMap((x) => x.content || [])
      .find((x) => x.type === "output_text")?.text;
    if (!line)
      reject(
        502,
        "Το μοντέλο δεν απάντησε. Το τοπικό σχόλιο παραμένει διαθέσιμο.",
      );
    res.json({ line: line.slice(0, 180) });
  });
  api.post("/:id", async (req, res) => {
    const a = req.body || {};
    res.json(
      await locked(req.params.id, async (r, g, c) => {
        if (a.version !== r.version && a.type !== "clear")
          reject(409, "Υπάρχουν νεότερες αλλαγές. Ανανέωσε και ξαναδοκίμασε.");
        if (a.type === "link") {
          const next = await session(c, a.session);
          if (a.session && !next.id) reject(400, "Άγνωστη παρτίδα.");
          if (r.session_id !== next.id) {
            r.session_id = next.id || null;
            r.doc.live = null;
            r.doc.comment = false;
            r.doc.hour = 0;
            r.doc.ghostClaim = null;
            for (const p of r.doc.guests) {
              p.pid = "";
              p.bank = null;
            }
          }
          g = next;
        } else direct(r.doc, g, a);
        return { write: true, view: () => adminView(r, g) };
      }),
    );
  });
  api.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const duplicate = err.code === "23505";
    res
      .status(duplicate ? 409 : err.status || 500)
      .json({
        error: duplicate
          ? "Η παρτίδα είναι συνδεδεμένη σε άλλη βίλα."
          : err.status
            ? err.message
            : "Αποτυχία επικοινωνίας με τη βίλα.",
      });
  });
  return api;
}
