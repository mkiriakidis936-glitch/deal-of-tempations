import { picture, download, canvas } from "../lib/photoExport.js";
import { frames, filmLength } from "./film.js";
function layer(ctx, item, img, t) {
  const grad = ctx.createRadialGradient(640, 320, 0, 640, 320, 780);
  grad.addColorStop(0, "#492538");
  grad.addColorStop(1, "#080710");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  if (item.text) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#edc46f";
    ctx.font = "600 20px system-ui";
    ctx.fillText("D E A L   O F   T E M P A T I O N S", 640, 200);
    ctx.fillRect(560, 244, 160, 2);
    ctx.fillStyle = "#fff3d4";
    ctx.font = "bold 62px Georgia";
    const lines = [];
    let line = "";
    for (const word of item.text.split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (line && ctx.measureText(next).width > 1100) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    const height = Math.min(78, 360 / lines.length);
    lines.forEach((v, i) =>
      ctx.fillText(v, 640, 408 + (i - (lines.length - 1) / 2) * height, 1130),
    );
  } else if (img) {
    const fit =
      Math.min(1280 / img.naturalWidth, 720 / img.naturalHeight) *
      (0.955 + 0.045 * t);
    const w = img.naturalWidth * fit,
      h = img.naturalHeight * fit;
    ctx.drawImage(img, (1280 - w) / 2, (720 - h) / 2, w, h);
  } else {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffeabe";
    ctx.font = "28px system-ui";
    ctx.fillText("…", 640, 360);
  }
}
// Keep only the surrounding frames decoded, even for an entire library.
export function renderer(c, f) {
  const list = frames(f),
    ctx = c.getContext("2d"),
    cache = new Map(),
    ms = f.seconds * 1000;
  function load(i) {
    const url = list[i]?.url;
    if (!url) return;
    if (!cache.has(i)) {
      const entry = {};
      entry.ready = picture(url).then(
        (img) => {
          entry.img = img;
        },
        () => {
          entry.error = Error("Αδυναμία φόρτωσης " + url.split("/").pop());
        },
      );
      cache.set(i, entry);
    }
    return cache.get(i);
  }
  function draw(elapsed) {
    const i = Math.min(list.length - 1, Math.floor(elapsed / ms)),
      t = Math.min(1, (elapsed - i * ms) / ms);
    for (const k of cache.keys()) if (k < i - 1 || k > i + 2) cache.delete(k);
    const current = load(i);
    load(i + 1);
    load(i + 2);
    if (current?.error) throw current.error;
    const a = Math.min(1, t / Math.min(0.4, 650 / ms));
    ctx.globalAlpha = 1;
    layer(ctx, list[i], current?.img, t);
    if (i && a < 1 && f.style === "dissolve") {
      ctx.globalAlpha = 1 - a;
      layer(ctx, list[i - 1], load(i - 1)?.img, 1);
    } else if (f.style === "dark") {
      ctx.globalAlpha = 1 - Math.min(a, (1 - t) / Math.min(0.4, 650 / ms));
      ctx.fillStyle = "#070509";
      ctx.fillRect(0, 0, 1280, 720);
    }
    ctx.globalAlpha = 1;
    return !current || !!current.img;
  }
  return { draw, load };
}
export function mp4Type() {
  return [
    "video/mp4;codecs=avc1.42001f,mp4a.40.2",
    "video/mp4;codecs=avc1.42001f,opus",
    "video/mp4;codecs=vp9,opus",
    "video/mp4",
  ].find((t) => window.MediaRecorder?.isTypeSupported(t));
}
export async function exportFilm(f, signal, progress) {
  const type = mp4Type();
  if (!type)
    throw Error("Για εξαγωγή MP4 χρειάζεται ενημερωμένο Chrome ή Safari.");
  const c = canvas(1280, 720),
    r = renderer(c, f),
    stream = c.captureStream(24),
    pieces = [];
  let audio,
    rec,
    failed = false;
  const check = () => {
    if (signal.aborted) throw Error("Η εξαγωγή ακυρώθηκε.");
    if (failed) throw Error("Απέτυχε η εγγραφή MP4.");
  };
  try {
    let source;
    if (f.track) {
      audio = new AudioContext();
      await audio.resume();
      const dest = audio.createMediaStreamDestination();
      const file = await fetch(f.track, { signal });
      if (!file.ok) throw Error("Δεν φορτώθηκε η μουσική.");
      source = audio.createBufferSource();
      source.buffer = await audio.decodeAudioData(await file.arrayBuffer());
      source.loop = true;
      source.connect(dest);
      stream.addTrack(dest.stream.getAudioTracks()[0]);
    }
    await r.load(0)?.ready;
    check();
    r.draw(0);
    rec = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 3500000,
    });
    rec.ondataavailable = (e) => {
      if (e.data.size) pieces.push(e.data);
    };
    rec.onerror = () => {
      failed = true;
    };
    const done = new Promise((resolve) => {
      rec.onstop = resolve;
    });
    rec.start(1000);
    source?.start();
    const length = filmLength(f);
    let elapsed = 0,
      previous = performance.now(),
      percent = -1;
    while (elapsed < length) {
      check();
      const now = performance.now();
      if (r.draw(elapsed)) elapsed += Math.min(100, now - previous);
      previous = now;
      const pc = Math.floor((100 * elapsed) / length);
      if (pc !== percent) progress("Εξαγωγή MP4 · " + (percent = pc) + "%");
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    check();
    rec.stop();
    await done;
    check();
    if (!pieces.length) throw Error("Δεν δημιουργήθηκε MP4.");
    const file = new Blob(pieces, { type: "video/mp4" });
    if ((await file.slice(4, 8).text()) !== "ftyp")
      throw Error("Ο browser δεν έδωσε έγκυρο MP4.");
    download(file, "Deal-of-Tempations.mp4");
    return "Ολοκληρώθηκε η εξαγωγή MP4.";
  } finally {
    if (rec?.state === "recording") rec.stop();
    stream.getTracks().forEach((t) => t.stop());
    await audio?.close();
  }
}
