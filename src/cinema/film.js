export const styles = {
  dissolve: "Διάλυση",
  dark: "Σβήσιμο στο μαύρο",
  cut: "Άμεση αλλαγή",
};
export const imageFile = (f) =>
  /\.(jpg|jpeg|webp|png|gif|avif|svg)$/i.test(f.name);
export const soundFile = (f) => /\.(mp3|wav|ogg|m4a|aac)$/i.test(f.name);
export function filmLength(f) {
  return (
    (f.photos.length + Number(!!f.intro) + Number(!!f.end)) * f.seconds * 1000
  );
}
export function frames(f) {
  return [
    ...(f.intro ? [{ text: f.intro }] : []),
    ...f.photos.map((url) => ({ url })),
    ...(f.end ? [{ text: f.end }] : []),
  ];
}
export function selection(old, visible, add) {
  const items = new Set(old);
  for (const { url } of visible)
    if (add) items.add(url);
    else items.delete(url);
  return [...items];
}
export function validateFilm(f) {
  const media = (url) =>
    typeof url === "string" &&
    /^\/media\/(?!selfie-|private-)[a-z0-9_-][a-z0-9_.-]*$/i.test(url);
  if (
    !f ||
    !Array.isArray(f.photos) ||
    !f.photos.length ||
    f.photos.some((name) => !media(name) || !imageFile({ name })) ||
    !Number.isInteger(f.seconds) ||
    f.seconds < 1 ||
    f.seconds > 60 ||
    !Object.hasOwn(styles, f.style) ||
    ![f.intro, f.end].every((v) => typeof v === "string" && v.length <= 120) ||
    (f.track !== "" && (!media(f.track) || !soundFile({ name: f.track })))
  )
    throw Error("Μη έγκυρα στοιχεία ταινίας.");
  const { photos, seconds, style, intro, end, track } = f;
  return { photos, seconds, style, intro, end, track };
}
