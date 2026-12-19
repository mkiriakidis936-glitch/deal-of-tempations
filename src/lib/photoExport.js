export async function picture(url) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  await img.decode();
  return img;
}
export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export function blob(c) {
  return new Promise((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(Error("Αποτυχία εικόνας"))), "image/png"),
  );
}
export function download(b, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(b);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
export function fit(c, img, frame = {}, zoom = 1) {
  const scale = Math.max(c.width / img.width, c.height / img.height) * zoom;
  const w = img.width * scale,
    h = img.height * scale;
  c.getContext("2d").drawImage(
    img,
    ((c.width - w) * (frame.x ?? 50)) / 100,
    ((c.height - h) * (frame.y ?? 50)) / 100,
    w,
    h,
  );
}
export async function crop(photo, w, h) {
  const c = canvas(w, h);
  fit(c, await picture(photo.url), photo);
  return blob(c);
}
export async function signature(url) {
  const c = canvas(9, 8),
    ctx = c.getContext("2d");
  ctx.drawImage(await picture(url), 0, 0, 9, 8);
  const data = ctx.getImageData(0, 0, 9, 8).data;
  const l = Array.from(
    { length: 72 },
    (_, i) => (data[i * 4] + data[i * 4 + 1] * 2 + data[i * 4 + 2]) / 4,
  );
  return l
    .filter((_, i) => i % 9 !== 8)
    .map((_, i) => {
      const j = i + Math.floor(i / 8);
      return l[j] > l[j + 1];
    });
}
export async function cutout(url) {
  const img = await picture(url);
  const root = "/portrait/";
  if (!window.SelfieSegmentation)
    await new Promise((ok, no) => {
      const script = document.createElement("script");
      script.onload = ok;
      script.onerror = () => no(Error("Δεν φορτώθηκε το MediaPipe"));
      script.src = root + "selfie_segmentation.js";
      document.head.append(script);
    });
  const model = new window.SelfieSegmentation({
    locateFile: (name) => root + name,
  });
  const scale = Math.min(1, 1920 / Math.max(img.width, img.height));
  const c = canvas(
      Math.round(img.width * scale),
      Math.round(img.height * scale),
    ),
    ctx = c.getContext("2d");
  let ready = false;
  try {
    model.setOptions({ modelSelection: 0 });
    model.onResults(({ segmentationMask }) => {
      ctx.drawImage(segmentationMask, 0, 0, c.width, c.height);
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(img, 0, 0, c.width, c.height);
      ready = true;
    });
    await model.send({ image: img });
    if (!ready) throw Error("Δεν δημιουργήθηκε μάσκα");
    return await blob(c);
  } finally {
    await model.close();
  }
}
export function paint(c, img, caption, kicker, progress = 0) {
  const ctx = c.getContext("2d"),
    w = c.width,
    h = c.height;
  ctx.fillStyle = "#160f20";
  ctx.fillRect(0, 0, w, h);
  if (img) fit(c, img, { y: 32 }, 1 + progress * 0.07);
  const g = ctx.createLinearGradient(0, h * 0.22, 0, h);
  g.addColorStop(0, "#160d1700");
  g.addColorStop(1, "#100919fa");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#edcd83";
  ctx.lineWidth = 2;
  ctx.strokeRect(25, 25, w - 50, h - 50);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffdc8a";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText(kicker, w / 2, h * 0.75, w * 0.87);
  ctx.font = "bold 52px Georgia";
  ctx.fillStyle = "#fff9ef";
  ctx.fillText(caption, w / 2, h * 0.86, w * 0.88);
  ctx.font = "18px sans-serif";
  ctx.fillText("D E A L   O F   T E M P A T I O N S", w / 2, h * 0.94);
}
export async function movie(slides, track, progress, signal) {
  if (!window.MediaRecorder) throw Error("Χρειάζεται Chrome ή η εφαρμογή Mac.");
  const c = canvas(1280, 720),
    stream = c.captureStream(12),
    audio = new AudioContext(),
    dest = audio.createMediaStreamDestination();
  const pieces = [];
  let rec;
  try {
    await audio.resume();
    if (track) {
      const source = audio.createBufferSource();
      source.buffer = await audio.decodeAudioData(await track.arrayBuffer());
      source.loop = true;
      source.connect(dest);
      source.start();
    } else {
      const gain = audio.createGain();
      gain.gain.value = 0.045;
      gain.connect(dest);
      for (let i = 0; i < slides.length * 6; i++) {
        const osc = audio.createOscillator(),
          env = audio.createGain(),
          t = audio.currentTime + i * 0.5;
        osc.frequency.value = [
          220, 329.63, 440, 523.25, 493.88, 329.63, 196, 293.66, 392, 493.88,
          440, 293.66,
        ][i % 12];
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(1, t + 0.04);
        env.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
        osc.connect(env);
        env.connect(gain);
        osc.start(t);
        osc.stop(t + 1.5);
      }
    }
    stream.addTrack(dest.stream.getAudioTracks()[0]);
    const type = ["video/webm;codecs=vp8,opus", "video/mp4", "video/webm"].find(
      (t) => MediaRecorder.isTypeSupported(t),
    );
    if (!type) throw Error("Δεν υποστηρίζεται εγγραφή βίντεο");
    rec = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 2200000,
    });
    rec.ondataavailable = (e) => {
      if (e.data.size) pieces.push(e.data);
    };
    let failed = false;
    rec.onerror = () => {
      failed = true;
    };
    const end = new Promise((ok) => {
      rec.onstop = ok;
    });
    for (const [i, s] of slides.entries()) {
      const img = s.url ? await picture(s.url) : null;
      if (!i) rec.start(500);
      progress(
        "Εξαγωγή " +
          (i + 1) +
          " / " +
          slides.length +
          " · κράτησε ανοιχτό το παράθυρο",
      );
      const start = performance.now();
      do {
        if (signal.aborted) throw Error("Ακυρώθηκε");
        if (failed) throw Error("Απέτυχε η εγγραφή");
        paint(
          c,
          img,
          s.caption,
          s.kicker || "Η ΒΡΑΔΙΑ",
          (performance.now() - start) / 3000,
        );
        await new Promise((ok) => setTimeout(ok, 84));
      } while (performance.now() - start < 3000);
    }
    rec.stop();
    await end;
    if (!pieces.length || failed) throw Error("Κενή εγγραφή");
    download(
      new Blob(pieces, { type }),
      "Aftermovie." + (type.includes("mp4") ? "mp4" : "webm"),
    );
  } finally {
    if (rec?.state === "recording") rec.stop();
    stream.getTracks().forEach((t) => t.stop());
    await audio.close();
  }
}
