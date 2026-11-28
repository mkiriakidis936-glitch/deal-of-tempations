// 13.0.0 · «Τι πιάνει χώρο»: τα μεγαλύτερα αρχεία και όσα δεν χρησιμοποιούνται πουθενά.
// Καθαρή συνάρτηση. isUsed(url) = αν το αρχείο είναι σε κάποια θέση/γκαλερί. extraRefs = κείμενο άλλων ρυθμίσεων (Site, ήχος κ.λπ.).

// 13.0.1 · Από 1GB και πάνω σε GB (π.χ. «317,6GB» αντί για «325218MB»).
export const mb = (bytes) => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)}GB` : `${(bytes / 1048576).toFixed(bytes >= 10 * 1048576 ? 0 : 1)}MB`);

export function mediaUsage(library = [], isUsed = () => false, extraRefs = '') {
  const used = (f) => isUsed(f.url) || (extraRefs && (extraRefs.includes(f.url) || extraRefs.includes(f.name)));
  const files = library.map((f) => ({ ...f, used: !!used(f) }));
  const total = files.reduce((s, f) => s + (f.size || 0), 0);
  const unused = files.filter((f) => !f.used).sort((a, b) => b.size - a.size);
  const byKind = {};
  for (const f of files) { const k = f.kind || 'other'; byKind[k] = byKind[k] || { count: 0, size: 0 }; byKind[k].count += 1; byKind[k].size += f.size || 0; }
  return {
    total,
    count: files.length,
    byKind,
    largest: [...files].sort((a, b) => b.size - a.size).slice(0, 20),
    unused,
    unusedSize: unused.reduce((s, f) => s + (f.size || 0), 0),
  };
}
