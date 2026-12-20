import React, { useState } from "react";
import { appApi } from "@/api/apiClient";
import { catalog, register, dimensions, idsFor } from "./catalog";
import { withSection, sectionUrl } from "@/components/admin2/photoSlotsCore";
import { uploadMedia } from "@/lib/media";
import { slug, stripPrefix } from "@/lib/autoLink";
import { buildMediaManifest } from "@/lib/mediaManifest";
import { Audit } from "./Lab";
export default function ExperienceLibrary({ ov, library, save, refresh }) {
  const [group, G] = useState(""),
    [id, S] = useState(""),
    [q, Q] = useState(""),
    [missing, H] = useState(false),
    [busy, B] = useState(false),
    [msg, E] = useState("");
  const all = catalog(ov);
  const filtered = all.filter(
    (x) =>
      (!group || group === x.group) &&
      (!missing || dimensions.some(([s]) => !sectionUrl(ov, x.id + s))) &&
      (x.id + " " + x.title + " " + x.label)
        .toLocaleLowerCase("el")
        .includes(q.toLocaleLowerCase("el")),
  );
  const x = filtered.find((x) => x.id === id) || filtered[0];
  const ready = all.reduce(
    (n, x) => n + dimensions.filter(([s]) => sectionUrl(ov, x.id + s)).length,
    0,
  );
  async function run(fn) {
    if (busy) return;
    B(true);
    E("");
    try {
      E(await fn());
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function batch(files) {
    const index = new Map();
    for (const s of all)
      for (const [suffix] of dimensions) {
        const k = s.id + suffix;
        index.set(slug(k), k);
      }
    let next = ov,
      n = 0,
      skip = 0;
    for (const file of files) {
      const k = index.get(
        slug(
          file.url ? stripPrefix(file.name) : file.name.replace(/\.[^.]+$/, ""),
        ),
      );
      if (
        !k ||
        !/\.(jpe?g|png|webp|avif)$/i.test(file.name) ||
        sectionUrl(next, k)
      ) {
        skip++;
        continue;
      }
      const url = file.url || (await uploadMedia(file)).url;
      next = withSection(next, k, url);
      n++;
      E("Αντιστοίχιση · " + n);
    }
    if (n) await save(next);
    await refresh();
    return (
      n +
      " συνδέσεις · " +
      skip +
      " παραλείψεις (ήδη γεμάτες θέσεις ή διαφορετικό όνομα)"
    );
  }
  return (
    <details className="gx">
      <summary>
        Φωτογραφίες 15.1 · 480 θέσεις + Game Factory · {ready}/{all.length * 2}
      </summary>
      <fieldset disabled={busy}>
        <button
          onClick={() =>
            run(() =>
              batch([...library].sort((a, b) => b.modified - a.modified)),
            )
          }
        >
          Αυτόματη σύνδεση βιβλιοθήκης
        </button>
        <button
          onClick={() =>
            run(async () => {
              const { items } = await appApi.entities.AppSetting.filter(
                { key: "admin_factory_v15" },
                { limit: 1 },
              );
              const next = register(ov, items[0]?.value || []);
              await save(next);
              return next.experienceSlots.length + " θέματα Factory";
            })
          }
        >
          Συγχρονισμός παλιών δημιουργιών
        </button>
        <label>
          Μαζικό ανέβασμα με ονόματα CSV
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files);
              e.target.value = "";
              run(() => batch(files));
            }}
          />
        </label>
        <div role="status">{msg}</div>
        <div className="gx-row">
          <select
            aria-label="Ενότητα φωτογραφιών 15.1"
            value={group}
            onChange={(e) => G(e.target.value)}
          >
            <option value="">Όλες οι ενότητες</option>
            {[...new Map(all.map((x) => [x.group, x.label]))].map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <input
            placeholder="Αναζήτηση θέματος"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <button aria-pressed={missing} onClick={() => H(!missing)}>
            Με ελλείψεις
          </button>
        </div>
        <select
          aria-label="Θέμα 15.1"
          value={x?.id || ""}
          onChange={(e) => S(e.target.value)}
        >
          {filtered.map((y) => (
            <option key={y.id} value={y.id}>
              {y.label} · {y.title}
            </option>
          ))}
        </select>
        {x ? (
          <>
            <button
              onClick={() =>
                run(async () => {
                  const n = Number(x.id.split("_")[2]);
                  const detail = {
                    tab: "experience",
                    art: x.id,
                    kind:
                      { var: "review", factory: "game" }[x.group] || x.group,
                  };
                  if (x.group === "connection") detail.index = n - 1;
                  if (x.group === "gold") detail.index = [3, 3, 4, 5, 5][n - 1];
                  if (x.group === "hotel")
                    detail.index = [
                      0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 6, 6, 7, 7,
                      8, 3, 3, 1, 9, 9,
                    ][n - 1];
                  if (x.group === "custom") {
                    const { items } = await appApi.entities.AppSetting.filter(
                      { key: "admin_factory_v15" },
                      { limit: 1 },
                    );
                    for (const game of items[0]?.value || []) {
                      const index = game.cards.findIndex((c, i) =>
                        idsFor(game, c, i).includes(x.id),
                      );
                      if (index !== -1) {
                        Object.assign(detail, { game, index, kind: game.kind });
                        break;
                      }
                    }
                    if (!detail.game)
                      throw Error(
                        "Η δημιουργία δεν βρέθηκε. Συγχρόνισε τη βιβλιοθήκη.",
                      );
                  }
                  window.dispatchEvent(
                    new CustomEvent("dot-preview", { detail }),
                  );
                  return "";
                })
              }
            >
              Προεπισκόπηση σκηνής
            </button>
            <div className="gx-grid">
              {dimensions.map(([s, l]) => {
                const key = x.id + s,
                  url = sectionUrl(ov, key);
                return (
                  <article key={key}>
                    <header>{l}</header>
                    <code>{key}.jpg</code>
                    {url ? <img src={url} alt={x.title} /> : <p>Κενή θέση</p>}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        e.target.value = "";
                        if (file)
                          run(async () => {
                            const result = await uploadMedia(file);
                            await save(withSection(ov, key, result.url));
                            await refresh();
                            return "Αποθηκεύτηκε · " + key;
                          });
                      }}
                    />
                    {url && (
                      <button
                        onClick={() => {
                          if (confirm("Αφαίρεση από τη θέση " + key + ";"))
                            run(async () => {
                              await save(withSection(ov, key, ""));
                              return "Αφαιρέθηκε από τη θέση";
                            });
                        }}
                      >
                        Αφαίρεση
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <p>Κανένα αποτέλεσμα.</p>
        )}
        <Audit entries={buildMediaManifest(ov, library)} files={library} />
      </fieldset>
    </details>
  );
}
