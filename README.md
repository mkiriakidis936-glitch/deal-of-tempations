# Deal of Temptation

React (Vite) + Express + PostgreSQL. Τρέχει σε ένα service στο Railway: ο server σερβίρει το build του frontend και το API.

```
src/        frontend (το src/api/apiClient.js μιλάει με τον server)
server/     Express API: auth (JWT), entities (Postgres JSONB), realtime (SSE), functions
scripts/    e2e-night.mjs (πλήρης δοκιμή μιας βραδιάς)
```


## 1. GitHub

```bash
git init && git add . && git commit -m "Πρώτη έκδοση"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

## 2. Railway

1. **New Project → Deploy from GitHub repo** και διάλεξε το repo.
2. **+ New → Database → PostgreSQL** στο ίδιο project.
3. Στο service της εφαρμογής → **Variables**:
   | Μεταβλητή | Τιμή |
   |---|---|
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference στη βάση) |
   | `JWT_SECRET` | μακρύ τυχαίο string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `ADMIN_EMAILS` | το email σου (όσα emails βάλεις γίνονται admin) |
   | `CONTROL_PANEL_API_KEY` | προαιρετικό |
4. **Settings → Networking → Generate Domain** (ή δικό σου domain).
5. Το πρώτο deploy φτιάχνει μόνο του τους πίνακες. Μετά πήγαινε στο `/register`, φτιάξε λογαριασμό με το email του `ADMIN_EMAILS` και μπες στο `/` (tablet) και `/admin`.

> Από την 14.0.0 μπορείς να τρέξεις **και πολλά replicas**: οι αλλαγές περνούν από την Postgres (LISTEN/NOTIFY), άρα TV, κινητά και Tablet βλέπουν τα ίδια όποιον server κι αν πετύχουν. Απενεργοποίηση με `REALTIME_BUS=off`. Κατάσταση: Admin → Υγεία server → «realtime».


## 4. Τοπική ανάπτυξη

```bash
cp .env.example .env        # συμπλήρωσε DATABASE_URL, JWT_SECRET, ADMIN_EMAILS
npm install
npm run dev:server          # API στο :3000
npm run dev                 # frontend στο :5173 (proxy προς το API)
```

## Σημειώσεις λειτουργίας

- **Auth:** email+κωδικός με JWT. Έφυγε η επιβεβαίωση με OTP στο email και το MFA. Το «Continue with Google» δουλεύει μόνο αν βάλεις `GOOGLE_CLIENT_ID/SECRET`. Επαναφορά κωδικού: στέλνει email αν βάλεις `RESEND_API_KEY` + `MAIL_FROM`, αλλιώς τυπώνει το link στα logs του Railway.
- **Πρόσβαση:** το tablet (`/`) και το `/admin` θέλουν admin σύνδεση. Τα `/tv`, `/play`, φόρμες και προσκλήσεις μένουν ανοιχτά. Τα ερωτηματολόγια (`PlayerIntake`, `PajamaIntake`, `BacheloretteIntake`) διαβάζονται μόνο από admin· οι ρυθμίσεις/περιεχόμενο αλλάζουν μόνο από admin. Οι κανόνες είναι στο πάνω μέρος του `server/entities.js`.
- **Control Panel API:** νέο URL `https://<domain>/api/functions/controlPanelApi` (ίδιο header `X-Control-Panel-Key`).
- Τα links/QR χρησιμοποιούν το domain όπου τρέχει η εφαρμογή.

## 5. Δικές σου φωτογραφίες & βίντεο (Admin → 🖼️ Φωτογραφίες & Βίντεο)

Η Βιβλιοθήκη Πολυμέσων 3.0 οργανώνει τα αρχεία ανά επιφάνεια (Site, Forms, Tablet, TV, Mobile), υποστηρίζει προεπισκόπηση πραγματικών σελίδων, αυτόματη ή χειροκίνητη αντιστοίχιση, κατηγορίες αρχείων και ανάθεση σε συγκεκριμένα σημεία εμφάνισης. Τα αρχεία σερβίρονται από `/media/...`.

**Στο Railway χρειάζεται Volume, αλλιώς τα αρχεία χάνονται σε κάθε deploy:**
1. Στο project: **+ New → Volume**, σύνδεσέ το στο service της εφαρμογής, Mount path: `/data`.
2. Στο service → **Variables**: `UPLOAD_DIR` = `/data/uploads` (προαιρετικά `MAX_UPLOAD_MB`, προεπιλογή 300). Αν το `UPLOAD_DIR` λείπει, ο server χρησιμοποιεί αυτόματα το `RAILWAY_VOLUME_MOUNT_PATH/uploads`.
3. Redeploy.

Τοπικά τα αρχεία πάνε στο `uploads/` (είναι στο `.gitignore`).

## 6. Ειδοποιήσεις (push), μετρητής επισκέψεων, εφαρμογή (PWA)

- **Push:** Admin → 🔔 Ειδοποιήσεις → «Ενεργοποίηση σε αυτή τη συσκευή» (κάνε το σε κάθε συσκευή). Έρχεται ειδοποίηση όταν υποβάλλεται αίτηση από την ενιαία δημόσια φόρμα `/forms`. Τα VAPID κλειδιά δημιουργούνται αυτόματα και μένουν στη βάση (προαιρετικά: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`). Βάλε σωστό email στο `ADMIN_EMAILS`.
- **Επισκέψεις:** Admin → 📈 Επισκέψεις Site (μετράει το `/site`).
- **PWA:** το app εγκαθίσταται σε κινητό και MacBook (οδηγίες στην καρτέλα 🔔). Στο iPhone οι ειδοποιήσεις δουλεύουν μόνο αφού το προσθέσεις στην οθόνη Αφετηρίας. Εικονίδια: `public/icons/` (αντικατάστησέ τα με δικά σου με τα ίδια ονόματα).
- Μετά από `git pull` τρέξε `npm install` (νέο πακέτο `web-push`).

## 7. Site με δύο events, σενάριο, αλλαγή φωτογραφιών από παντού

- `/site` δείχνει το Heist Night (προεπιλογή) ή το Pajama Pedi-Glam (`/site?event=pajama`) με κουμπιά στο μενού.
- Admin → 🌐 Site & Σενάριο: γράφεις το σενάριο («τι είναι το παιχνίδι») και αλλάζεις όλα τα κείμενα κάθε event (τίτλοι, πρόγραμμα, πρακτικά, FAQ, ημερομηνία).
- Admin → 🖼️ Φωτογραφίες & Βίντεο: αλλαγή/διαγραφή/προσθήκη (εικόνες ανά σημείο, γκαλερί με αντικατάσταση, επιπλέον βίντεο στο site).
- Όταν είσαι συνδεδεμένη/ος ως admin, στις σελίδες `/site`, `/promo`, `/forms`, `/tv`, `/play` εμφανίζεται κάτω αριστερά το κουμπί **✏️ Αλλαγή φωτό/βίντεο**: πατάς ✏️ πάνω σε οποιαδήποτε φωτογραφία/βίντεο και την αλλάζεις επιτόπου.

## Ψηφιακά modes

Τα δύο ψηφιακά modes που είναι καταχωρισμένα σήμερα στο SetupScreen είναι:

- `lockdown` — PAJAMA LOCKDOWN 18+.
- `beach_bar` — BEACH BAR HOME LOCKDOWN.
- `marathon_4h` — PAJAMA HEIST & ARREST: The Ultimate Lounge Lockdown (105′, ταμπλό 21 τετραγώνων· αντικατέστησε το παλιό Pajama Marathon 4H, το id παραμένει για συμβατότητα).

Η καταχώριση και τα βασικά στοιχεία τους ορίζονται στο `src/data/modes/modeRegistry.js`. Το περιεχόμενο των modes βρίσκεται στο `src/data/modes/`, ο κοινός μηχανισμός χρονόμετρων/STOP/ήχων και το state στο `src/lib/modeKit.js`, ενώ οι οθόνες Tablet, TV και Mobile βρίσκονται στο `src/components/modes/`.


### Φόρμα, περιεχόμενο και Admin
- Η ενιαία δημόσια φόρμα συμμετοχής είναι η `/forms`. Η καλεσμένη επιλέγει ακριβώς ένα Mode ανά υποβολή και οι αιτήσεις διαχειρίζονται από τις αντίστοιχες ενότητες του Admin.
- Admin → 🎮 Νέα Modes: διαχείριση των διαθέσιμων συλλογών περιεχομένου και ρυθμίσεων που υποστηρίζονται από το `src/lib/modesContentStore.js`. Τα στοιχεία που συνδέονται με σταθερούς μηχανισμούς δεν προστίθενται ή διαγράφονται από το Admin.
- Οι μυστικές αποστολές προβάλλονται στο αντίστοιχο κινητό μέσω της ενεργής συνεδρίας στο `/play`.

## Δημόσια links (κοινοποίηση)
- Όρισε στο hosting τη μεταβλητή `PUBLIC_URL` (π.χ. `https://dealoftemptation.gr`) ώστε τα προεπισκόπηση-links (WhatsApp/Viber) να δείχνουν σωστή διεύθυνση και εικόνα (`/og-image.jpg`).
- Δημόσιες σελίδες: `/site`, `/promo`, `/forms`, `/vip/:token`, `/gift-unlock`, `/play`, `/tv`. Τα `/`, `/admin` και οι ιδιωτικές ενότητες ζητούν σύνδεση διαχειριστή.
- Το `robots.txt` επιτρέπει ευρετηρίαση μόνο σε `/site` και `/promo`.

## Έλεγχοι

```bash
npm test          # γρήγορα tests (κανόνες, μηχανή ταμπλό, ασφάλεια)
npm run lint
```

Τεστ ολόκληρης βραδιάς πάνω σε server που τρέχει (π.χ. τοπικά με `npm run dev:server`):

```bash
E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_EMAIL=you@example.com E2E_ADMIN_PASSWORD=... npm run test:e2e
```

Δημιουργεί μόνο δοκιμαστικά δεδομένα με πρόθεμα «E2E» και τα σβήνει στο τέλος.

Τεστ ολόκληρης βραδιάς της **Ταινίας** (16.0.0): τα «κινητά» στέλνουν κινήσεις από τον δημόσιο δρόμο, το «Tablet» τις εφαρμόζει με τον ίδιο κώδικα της βραδιάς, μέχρι το φινάλε, με Deal or No Deal και Girls' Games:

```bash
E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_EMAIL=you@example.com E2E_ADMIN_PASSWORD=... npm run test:e2e:movie
# προαιρετικά: E2E_MOVIE_FORMAT=quick|h48|h72  E2E_MOVIE_PLAYERS=2..10
```

## Νέα έκδοση με ασφάλεια (16.0.0)

Αντί για commit «OK»:

```bash
npm run release -- patch "Διόρθωση στο κινητό"        # μικρή διόρθωση: 16.0.0 → 16.0.1
npm run release -- minor "Νέες φωτογραφίες ηπείρων"   # νέα δυνατότητα: 16.0.0 → 16.1.0
npm run release -- major "Μεγάλη αλλαγή"              # 16.0.0 → 17.0.0
git push && git push --tags
```

Το `release` τρέχει **πρώτα** όλα τα tests και το lint. Αν κάτι αποτύχει, σταματά χωρίς να αλλάξει τίποτα. Αν περάσουν, ανεβάζει την έκδοση, γράφει το CHANGELOG (αν δεν το έχεις γράψει εσύ), κάνει commit «vX.Y.Z — τίτλος» και tag.

**Φράγμα στο push:** μετά το `npm install`, κάθε `git push` τρέχει tests & lint· αν αποτύχουν, το push δεν γίνεται (άρα ούτε deploy). Έκτακτη ανάγκη: `git push --no-verify`.

**Railway → Service → Settings → «Wait for CI» (ΑΝΟΙΧΤΟ):** το Railway περιμένει τον έλεγχο του GitHub (tests, lint, build) και κάνει deploy μόνο αν περάσει· αλλιώς μένει η προηγούμενη έκδοση. Αν δεν εμφανίζεται, έλεγξε ότι το Railway GitHub App έχει όλα τα δικαιώματα.

Το παλιό ιστορικό αλλαγών (13.x και πριν) είναι στο `docs/CHANGELOG-ARCHIVE.md`.

## 👰 Bachelorette Edition (24.0.0 · προσθήκη)

Ειδική έκδοση πάνω στην Ταινία — τίποτα από την υπάρχουσα ροή δεν αλλάζει όταν δεν είναι ενεργή.

- **Φόρμα:** `/bachelorette` (ή `/forms?mode=bachelorette`). Δρόμος Α — Νύφη · Δρόμος Β — Κουμπάρα · σύνδεσμος καλεσμένων (`?group=BCH-…&role=guest`). Όλες οι φόρμες μιας βραδιάς μοιράζονται τον ίδιο κωδικό ομάδας. Αποθηκεύονται ως `PajamaIntake` με `formType: 'bachelorette'`.
- **Admin → Παίκτριες → 👰 Bachelorette:** ομάδες, κάρτα νύφης, μήτρα ορίων, μυστικά (κρυφά από τη νύφη), έγκριση όλων, ημερομηνία (για την υπενθύμιση), «Βιβλία της Νύφης».
- **Tablet:** Νέα βραδιά → «👰 Στήσε Bachelorette» → ομάδα, νύφη, ροή. Μετά, καρτέλα «👰 Bachelorette».
- **Κώδικας:** περιεχόμενο `src/data/bachelorette.js` · μηχανή `src/lib/bacheloretteEngine.js` (όλα στο `state.mg.cg.bach`) · οθόνες `src/components/bachelorette/` · server: ψήφοι `bach`/`bachx` στο `/api/entities/poll`, απόκρυψη στο `sanitizePublicSession`, emails στο `server/mail.js` · tests `tests/bachelorette.test.js`.
