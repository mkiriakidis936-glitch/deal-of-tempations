import {living,schedule} from "../src/v16/living.js";
import {hotelView,concierge,reception} from './hotel.js';
import {building,towerCard} from '../src/tower/core.js';
import {byId as towerCards,floors as towerFloors} from '../src/tower/core.js';
import { randomUUID as uid } from "node:crypto";
import { actsOf, ranking } from "../src/lib/campaignEngine.js";
import { trialOf, cardOf } from "../src/data/modes/campaignContent.js";
const fail = (message) => {
  throw Object.assign(Error(message), { status: 400 });
};
const str = (v, max = 180) =>
  String(v ?? "")
    .trim()
    .slice(0, max);
const required = (v, len) => str(v, len) || fail("Συμπλήρωσε το πεδίο.");
const num = (v, max = 10000) => Math.max(0, Math.min(max, Math.floor(+v || 0)));
const lines = (v) =>
  str(v, 8000)
    .split("\n")
    .map((l) => str(l, 300))
    .filter(Boolean)
    .slice(0, 80);
const find = (arr, id) =>
  arr.find((x) => x.id === id) || fail("Δεν βρέθηκε η επιλογή.");
const asset = (v) =>
  !v
    ? ""
    : /^\/(media|assets|icons|splash)\/[\w./%+@-]+$/i.test(v) &&
        !v.includes("..")
      ? str(v, 500)
      : fail("Επίλεξε αρχείο από τη βιβλιοθήκη.");
export const fresh = (name) => ({
  name: required(name),
  guests: [],
  rooms: [],
  stations: [],
  scenes: [],
  history: [],
  chapters: [],
  secret: "",
  hour: 0,
  persona: "",
  bank: false,
  comment: false,
  live: null,
});
export function game(state = {}) {
  if(state.tower){
    const t=state.tower;
    return {floor:t.floor,floors:Object.fromEntries(Object.entries(building(t)).map(([k,f])=>[k,{name:f.name}])),act:t.ride,acts:Array.from({length:t.total},(_,i)=>'Διαδρομή '+(i+1)),task:t.cards.map(id=>towerCard(t,id)?.title).join(' + ')||building(t)[t.floor]?.name||'Black Tower',since:state.gameStartedAt,paused:!!(state.privacy||state.stopActive||state.mg?.stop),muted:!!(state.musicOff||state.mg?.tvSfxOff),format:'Black Tower',rank:(state.players||[]).map(p=>({id:p.id,name:p.name,score:t.chips[p.id]})).sort((a,b)=>b.score-a.score)};
  }
  const cg = state.mg?.cg,
    players = state.players || [],
    act = cg ? Number(cg.act || 0) + 1 : 0;
  const rank = cg
    ? ranking(cg, players, { final: ["done", "finale"].includes(cg.status) })
    : players;
  const task =
    cg?.trial && !cg.trial.done
      ? trialOf(cg.trial.id)?.title
      : cg?.card && !cg.card.done
        ? cardOf(cg.card.id)?.title
        : "";
  return {
    act,
    acts: cg ? actsOf(cg).map((a) => a.title) : [],
    task: task || "",
    since: state.gameStartedAt || cg?.startedAt || 0,
    paused: !!(state.privacy || state.stopActive || state.mg?.stop),
    muted: !!(state.musicOff || state.mg?.tvSfxOff),
    format: cg?.format || "",
    rank: rank.map((p) => ({
      id: p.id,
      name: p.name,
      score: Number(p.score) || 0,
    })),
  };
}
export function comment(g) {
  const [a, b] = g.rank;
  if (!g.act || !a) return "";
  if (!b)
    return (
      "Πράξη " + g.act + " · Η " + a.name + " έχει " + a.score + " πόντους."
    );
  const lead = a.score - b.score;
  if (!lead)
    return (
      a.name +
      " και " +
      b.name +
      " μοιράζονται την κορυφή με " +
      a.score +
      " πόντους!"
    );
  return (
    "Πράξη " +
    g.act +
    " · Η " +
    a.name +
    " προηγείται με " +
    a.score +
    " πόντους. Η " +
    b.name +
    " απέχει " +
    lead +
    "."
  );
}
// Estimate probability of a counteroffer with a Beta(1,1) prior.
function deal(g, p) {
  const place = g.rank.findIndex((r) => r.id === p.pid);
  if (place < 0 || !g.act) return null;
  const diff = Math.max(0, g.rank[0].score - g.rank[place].score);
  const value = 2 + g.act + Math.min(6, Math.ceil(diff / 3)) + place;
  return {
    value: value + Math.round(3 * Math.max(0,
      (1 + (p.negotiations?.countered || 0)) / (2 + (p.negotiations?.total || 0)) - 0.5
    ) * 2),
    act: g.act,
    round: 0,
    reason: place
      ? "Διαφορά από την κορυφή " + diff + " · θέση " + (place + 1)
      : "Στην κορυφή · πράξη " + g.act,
  };
}
export function ghost(d, g) {
  if (!d.persona || !g.act || !g.rank.length) return null;
  if (d.ghostClaim?.act === g.act && d.ghostClaim.text) return d.ghostClaim;
  const list = g.rank,
    i =
      d.persona === "Ανταγωνιστική"
        ? 0
        : d.persona === "Σύμμαχος"
          ? list.length - 1
          : (g.act * 7 + Math.abs(list[0].score)) % list.length;
  return {
    pid: list[i].id,
    text:
      "Ίριδα · " +
      d.persona +
      " · Επιλέγω " +
      list[i].name +
      " για το κρυφό κλειδί της πράξης " +
      g.act +
      ".",
  };
}
function grant(p, text, key = uid()) {
  if (!p.items.some((x) => x.key === key))
    p.items.push({ id: uid(), text, key, at: Date.now() });
}
export function publicShow(d, g, now = Date.now()) {
  if (!d || g.paused) return { live: null, comment: "" };
  const s = d.live;
  return {
    live: s && (!s.seconds || s.at + s.seconds * 1000 > now) ? s : null,
    comment: d.comment ? comment(g) : "",
    muted: g.muted,
  };
}
export function guestView(d, p, g, now = Date.now()) {
  const {
    name,
    room,
    welcome,
    packing,
    packed,
    items,
    arrived,
    pass,
    done,
    visits,
    solved,
  } = p;
  const level =
    p.pid && g.rank.some((r) => r.id === p.pid) && !g.paused ? g.act : 0;
  const hour = Math.max(0, d.hour + 3600000 - now);
  const banker =
    level && d.bank ? (p.bank?.act === level ? p.bank : deal(g, p)) : null;
  return {
    name,
    room,
    welcome,
    packing,
    packed,
    items,
    arrived,
    pass,
    done,
    visits,
    solved,
    banker,
    level,
    hour,
    livingAlerts:p.livingAlerts||[],living:schedule(d,p,now),livingCode:p.arrived&&!p.out&&g.code&&d.living?.some(x=>x.inside.includes(p.id)&&!x.closed&&x.start<=now&&now<x.end&&['Game Room','Black Tower'].includes(x.zone))?g.code:undefined,
    hotel:hotelView(d,p,g),
    house: d.name,
    roomText: d.rooms.find((r) => r.name === room)?.text || "",
    agenda: p.agenda.slice(0, level),
    ghost:
      level && ghost(d, g)
        ? {
            text: ghost(d, g).text,
            chosen: ghost(d, g).pid === p.pid && d.ghostClaim?.act !== level,
          }
        : null,
    chapters: d.chapters.slice(0, level),
    total: d.chapters.length,
    secret: solved ? d.secret : "",
    schedule: hour
      ? []
      : d.scenes
          .filter((s) => s.listed)
          .map(({ title, act }) => ({ title, act })),
  };
}
export function visitor(d, p, g, a) {
  if(a.type==="living")return living(d,p,a)
  const v = guestView(d, p, g);
  switch (a.type) {
    case "discover":case "redeem":case "order":return concierge(d,p,a,grant);
    case "pack":
      if (!p.packing.includes(a.item)) fail("Άγνωστο αντικείμενο.");
      p.packed = p.packed.filter((x) => x !== a.item);
      if (a.checked) p.packed.push(a.item);
      break;
    case "scan": {
      const t = d.stations.find((t) => t.token === a.station);
      if (!t) fail("Το QR δεν ανήκει στη βίλα.");
      if (t.act > v.level) fail("Ξεκλειδώνει στην πράξη " + t.act);
      if (!p.visits.some((x) => x.id === t.id)) {
        p.visits.unshift({
          id: t.id,
          title: t.title,
          text: t.text,
          at: Date.now(),
        });
        grant(p, t.reward, "qr:" + t.id);
      }
      break;
    }
    case "agenda":
      if (!v.agenda[a.index] || !Number.isInteger(a.index))
        fail("Κλειδωμένο κεφάλαιο.");
      if (!p.done.includes(a.index)) {
        p.done.push(a.index);
        grant(p, "Σφραγίδα αποστολής " + (a.index + 1), "agenda:" + a.index);
      }
      break;
    case "code":
      if (
        !v.total ||
        v.total !== v.chapters.length ||
        str(a.answer).toUpperCase() !==
          d.chapters
            .map((x) => x.clue)
            .join("")
            .toUpperCase()
      )
        fail("Ο κωδικός δεν ταιριάζει ή λείπουν στοιχεία.");
      p.solved = true;
      grant(p, "Κλειδί φακέλου", "solved");
      break;
    case "ghost":
      if (!v.ghost?.chosen) fail("Η Ίριδα έχει επιλέξει άλλη παίκτρια.");
      if (d.ghostClaim?.act === v.level && d.ghostClaim.pid !== p.pid)
        fail("Το κλειδί έχει ήδη δοθεί.");
      d.ghostClaim = { act: v.level, pid: p.pid, text: v.ghost.text };
      grant(p, "Κλειδί Ίριδας · " + v.level, "ghost:" + v.level);
      break;
    case "counter":
    case "accept": {
      const b = v.banker;
      if (
        !b ||
        b.closed ||
        b.act !== a.act ||
        b.round !== a.round ||
        b.value !== a.value
      )
        fail("Η προσφορά έχει αλλάξει.");
      if (a.type === "accept") {
        p.negotiations ??= {total:0,countered:0};
        p.negotiations.total++;
        if (b.round) p.negotiations.countered++;
        p.bank = { ...b, closed: true };
        grant(
          p,
          b.value + " μάρκες Τράπεζας · πράξη " + b.act,
          "bank:" + b.act,
        );
      } else {
        const ask = num(a.ask),
          base = deal(g, p).value;
        if (ask <= b.value || b.round >= 2)
          fail("Δώσε μεγαλύτερη αντιπρόταση.");
        const limit = Math.max(b.value, base + Math.max(1, Math.ceil(base / 3)));
        const value = Math.min(limit, Math.ceil((b.value + ask) / 2));
        p.bank = {
          ...b,
          round: b.round + 1,
          value,
          reason:
            value === limit
              ? "Τελική προσφορά"
              : value === ask
                ? "Δέχομαι την αντιπρότασή σου."
                : "Προτείνω να συναντηθούμε στη μέση.",
          final: value === limit || b.round === 1,
        };
        if (b.final) fail("Αυτή ήταν η τελική προσφορά.");
      }
      break;
    }
    default:
      fail("Άγνωστη ενέργεια.");
  }
}
function scene(a) {
  return {
    id: uid(),
    title: required(a.title),
    text: str(a.text, 500),
    act: Math.max(1, num(a.act, 100)),
    image: asset(a.image),
    audio: asset(a.audio),
    seconds: num(a.seconds, 600),
    color: /^#[0-9a-f]{6}$/i.test(a.color) ? a.color : "#f2ce86",
    layout: ["poster", "split", "lower"].includes(a.layout)
      ? a.layout
      : "poster",
    listed: !!a.listed,
    zoom: !!a.zoom,
  };
}
export function direct(d, g, a) {
  if(a.type==="living")return living(d,null,a)
  switch (a.type) {
    case "hotel":case "layout":case "offer":case "withdraw":case "gold":case "letter":case "access":case "fulfil":case "checkout":return reception(d,g,a);
    case "guest": {
      const p = a.id
        ? find(d.guests, a.id)
        : {
            id: uid(),
            token: uid(),
            pass: uid(),
            items: [],
            visits: [],
            packed: [],
            done: [],
          };
      const room = str(a.room),
        pid = str(a.pid);
      if (pid && pid !== p.pid && !g.rank.some((x) => x.id === pid))
        fail("Επίλεξε παίκτρια της συνδεδεμένης παρτίδας.");
      if (pid && d.guests.some((x) => x !== p && x.pid === pid))
        fail("Αυτή η παίκτρια έχει ήδη κάρτα.");
      if (room) {
        const r = d.rooms.find((x) => x.name === room);
        if (
          !r ||
          d.guests.filter((x) => x !== p && x.room === room).length >=
            r.capacity
        )
          fail("Το δωμάτιο είναι πλήρες.");
      }
      Object.assign(p, {
        name: required(a.name),
        welcome: str(a.welcome, 1000),
        room,
        pid,
        packing: [...new Set(lines(a.packing))],
        agenda: lines(a.agenda),
      });
      p.packed = p.packed.filter((x) => p.packing.includes(x));
      if (!a.id) d.guests.push(p);
      break;
    }
    case "room": {
      const name = required(a.name);
      if (d.rooms.some((x) => x.name === name))
        fail("Υπάρχει ήδη αυτό το δωμάτιο.");
      d.rooms.push({
        name,
        text: required(a.text, 800),
        capacity: Math.max(1, num(a.capacity, 100)),
      });
      break;
    }
    case "station":
      d.stations.push({
        id: uid(),
        token: uid(),
        title: required(a.title),
        text: required(a.text, 800),
        reward: required(a.reward),
        act: num(a.act, 100),
      });
      break;
    case "removeStation":
      d.stations = d.stations.filter((x) => x.id !== a.id);
      break;
    case "admit": {
      const p = d.guests.find((x) => x.pass === a.pass);
      if (!p) fail("Άγνωστη κάρτα.");
      if (p.arrived) fail("Έχει ήδη εισέλθει η " + p.name + ".");
      p.arrived = Date.now();
      break;
    }
    case "revoke": {
      const p = find(d.guests, a.id);
      p.token = uid();
      p.pass = uid();
      p.arrived = null;
      break;
    }
    case "grant":
      grant(find(d.guests, a.id), required(a.text));
      break;
    case "spend": {
      const i = find(find(d.guests, a.id).items, a.item);
      if (i.used) fail("Έχει ήδη χρησιμοποιηθεί.");
      i.used = Date.now();
      break;
    }
    case "story": {
      const parts = lines(a.chapters).map((line) => {
        const [key, ...text] = line.split("|");
        return { clue: required(key, 8), text: required(text.join("|"), 300) };
      });
      if (parts.length > 20) fail("Έως 20 κεφάλαια.");
      if (parts.length && !str(a.secret))
        fail("Συμπλήρωσε την τελική αποκάλυψη.");
      d.secret = str(a.secret, 1200);
      d.chapters = parts;
      for (const p of d.guests) p.solved = false;
      break;
    }
    case "hour":
      d.hour = a.on ? Date.now() : 0;
      break;
    case "options":
      d.bank = !!a.bank;
      d.comment = !!a.comment;
      d.persona = ["Σύμμαχος", "Ανταγωνιστική", "Απρόβλεπτη"].includes(
        a.persona,
      )
        ? a.persona
        : "";
      break;
    case "save": {
      const s = scene(a);
      if (a.id) {
        const old = find(d.scenes, a.id);
        Object.assign(old, s, { id: a.id });
      } else d.scenes.push(s);
      break;
    }
    case "move": {
      const x = find(d.scenes, a.id),
        i = d.scenes.indexOf(x),
        j = i + (a.up ? -1 : 1);
      if (d.scenes[j] && d.scenes[j].act === x.act)
        [d.scenes[i], d.scenes[j]] = [d.scenes[j], x];
      break;
    }
    case "remove":
      d.scenes = d.scenes.filter((x) => x.id !== a.id);
      break;
    case "take": {
      if (!g.id || g.paused)
        fail("Χρειάζεται συνδεδεμένη παρτίδα σε λειτουργία.");
      const s = a.saved ? find(d.scenes, a.saved) : scene(a);
      d.live = { ...s, at: Date.now(), cue: uid() };
      d.history = [
        { title: s.title, at: d.live.at, act: g.act },
        ...d.history,
      ].slice(0, 150);
      break;
    }
    case "clear":
      d.live = null;
      break;
    default:
      fail("Άγνωστη ενέργεια.");
  }
}
