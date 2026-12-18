# DEAL OF TEMPATIONS · 11.6.0

**Πρώτα διάβασε τον [οδηγό της έκδοσης 9](SUITE-9.md)** για εγκατάσταση, αναβάθμιση, κέντρο βραδιάς και έλεγχο συσκευών.

React (Vite) + Express + PostgreSQL. Τρέχει σε ένα service στο Railway: ο server σερβίρει το build του frontend και το API.

```
src/        frontend (το src/api/apiClient.js μιλάει με τον server)
server/     Express API: auth (JWT), entities (Postgres JSONB), realtime (SSE), functions
scripts/    e2e-night.mjs (πλήρης δοκιμή μιας βραδιάς)
```


## Νέο Admin · 11.6.0

Άνοιξε **Admin → Παιχνίδι → Στούντιο** ή πήγαινε στο `/admin?tab=nightstudio`.

1. Στη **Βιβλιοθήκη** αναζήτησε περιεχόμενο με λέξεις ή κατηγορία.
2. Στο **Νέο παιχνίδι** συμπλήρωσε τη φόρμα για ατομική δοκιμασία ή ομαδικό παιχνίδι και αποθήκευσέ το.
3. Στον **Σχεδιασμό** δώσε όνομα στη βραδιά. Σύρε τις πράξεις από τη λαβή ή χρησιμοποίησε τα βέλη. Επίλεξε κάθε πράξη για να ορίσεις ήπειρο, λεπτά, παιχνίδια και γεγονότα. Διάλεξε φινάλε και πάτησε **Αποθήκευση βραδιάς**.
4. Στον **Έλεγχο** δες τα ευρήματα της επιλεγμένης παρτίδας. Άνοιξε τις λεπτομέρειες για τα αρχεία που λείπουν.
5. Στο Tablet επίλεξε **Πρόγραμμα από το Admin → Έναρξη με το πρόγραμμα**. Στην αντίστοιχη πράξη διάλεξε παίκτρια ή ομάδα και πάτησε ▶ για την έναρξη του παιχνιδιού.

### Προγραμματισμένες επόμενες εκδόσεις

- 11.7.0 — Απόλυτη Πρόβα
- 12.1.0 — Χαρακτήρες και δυνάμεις
- 12.3.0 — Ιστορία και 6 ήπειροι
- 12.6.0 — Ultimate TV Show
- 12.7.0 — Bachelorette Experience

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

## 7. Site, φόρμες, αλλαγή φωτογραφιών από παντού

- `/site` δείχνει το **DEAL OF TEMPATIONS** (το μόνο παιχνίδι από την 25.0.0). Οι παλιοί σύνδεσμοι `?mode=…` ανοίγουν τη φόρμα του.
- Admin → Περιεχόμενο → Site: σενάριο και όλα τα κείμενα (τίτλοι, πρόγραμμα, πρακτικά, FAQ, ημερομηνία).
- Admin → Περιεχόμενο → Φωτογραφίες: ανέβασμα και «Αυτόματη σύνδεση» με βάση το όνομα αρχείου. Ποιες λείπουν: `ΦΩΤΟΓΡΑΦΙΕΣ-ΠΟΥ-ΧΡΕΙΑΖΟΝΤΑΙ.md`.
- Ως admin, στις σελίδες `/site`, `/promo`, `/forms`, `/tv`, `/play` υπάρχει κάτω αριστερά το **✏️ Αλλαγή φωτό/βίντεο**.

## Το παιχνίδι (27.0.0)

Ένα παιχνίδι: **DEAL OF TEMPATIONS** (`deal_movie`), σε Γρήγορο σετ, 48h, 72h ή **👰 Bachelorette**. Οι παλιές μηχανές (Κλασική 24 θέσεων, Σύλληψη & Ληστεία, Μαραθώνιος, Πιτζάμες) και τα αυτόνομα modes (Κλείδωμα, Lounge, Βίλα, Pedi Glam) σβήστηκαν· ζουν μόνο ως **5 ήπειροι** μέσα στην Ταινία. Μια παλιά παρτίδα ανοίγει μόνο για αρχειοθέτηση.

| Τι | Πού στο Tablet | Κώδικας |
|---|---|---|
| Ήπειροι, ταμπλό, κάρτες, Deal or No Deal, φινάλε | Ταινία | `src/lib/campaignEngine.js`, `src/components/modes/ActCampaign.jsx` |
| Σωματικές δοκιμασίες + **13 Έξτρα δοκιμασίες** (εργαλείο στο Tablet) | Δράση, Χοροί & Δεσίματα | `src/data/modes/extraTrials.js`, `ExtraTrialWidget.jsx` |
| **Παιχνίδια & Ειδικά Γεγονότα**: Πόκερ Ψεμάτων, Ρουλέτα Παπουτσιών, Η Δίκη, Τυφλό Μαντείο, Κουλοχέρης · Θησαυροφυλάκιο & Έφοδος (ήπειροι 2 & 4) | Ξεκίνημα, Παιχνίδια & Κάρτες | `src/lib/xGames.js`, `XGamesControl.jsx`, `XGamesShows.jsx` |
| Bachelorette (στο στυλ της Ταινίας) | 👰 Bachelorette | `src/lib/bacheloretteEngine.js`, `src/components/bachelorette/` |
| **🎬 Σκηνοθέτης** (προτείνει το επόμενο βήμα) · **↩ Συνέχεια βραδιάς** | κορυφή του Tablet | `src/lib/director.js`, `ActCampaign.jsx` |
| **🕵️ Μυστικός Στόχος · 📱 Μάχη Κινητών · 👹 Τελικός Εχθρός** | Παιχνίδια & Φινάλε | `src/lib/partyExtras.js`, `PartyExtrasControl/TV/Phone.jsx` |
| **📸 Paparazzi** (φωτογραφίες από τα κινητά την ώρα δοκιμασίας) | κινητά → TV → Βιβλίο | `src/lib/paparazzi.js`, `server/entities.js` (`/selfie` kind `snap`) |
| **📊 Ζωντανή κατάταξη** (▲/▼, «ΑΝΑΤΡΟΠΗ!») · **🚨 ΚΑΤΑΖΗΤΕΙΤΑΙ** αφίσα | TV & κινητό | `src/lib/rankMoves.js`, `CampaignTV.jsx` |
| **📕 Βιβλίο της Βραδιάς** (PDF) | Φινάλε · Admin → Βραδιές | `src/lib/nightBook.js` |

**Κανόνες σκορ:** όλα περνούν από το `applyDelta` (`campaignEngine.js`). **Tokens 1–5:** ξεκινούν από 1, δεν πέφτουν ποτέ κάτω από 1, πληρωμή με Token μόνο αν μένει τουλάχιστον 1 (`canPayTokens`), Token πάνω από 5 = +2 πόντοι. Καταζητούμενη 0–3. **Ισοβαθμία:** πόντοι → Λεία → λιγότερα ΠΑΣΟ → Tokens → κατακτήσεις → Μονομαχία (`finalWinner`).

**Admin → Κείμενα:** μόνο ό,τι χρησιμοποιεί το παιχνίδι (`src/lib/modesContentStore.js`). **Admin → Προχωρημένα:** Σύνδεσμοι & QR, Φώτα & TV, Ήχος & εικόνα, Ντουλάπα Δώρων, Ειδοποιήσεις, Στατιστικά, Προσκλήσεις, Διοργανώσεις, Όλες οι θέσεις φωτογραφιών, Εκδόσεις, Παρτίδες, Υγεία.

## Νέα 28.0.0 & 29.0.0
- **28.0.0:** Φωνή παρουσιαστή & «Πες στην TV», DJ Κονσόλα (12 ήχοι), μοντάζ φινάλε, Κονσόλα στο κινητό (`/host`), αυτόματη ανάκτηση σύνδεσης, ίδια κάρτα σε Admin/TV/κινητό, «✅ Τεστ πριν τη βραδιά», συμπιεσμένα αρχεία (γρηγορότερο άνοιγμα), καθάρισμα Admin & κινητού.
- **29.0.0 · Bachelorette → 🥂 Glam Party 18+:** Ταμπλό «Bach-Ville» (28 τετράγωνα), «Drop Your Panties» (κρυφές δηλώσεις από τα κινητά), «Bra Pong» (6 αληθινοί στόχοι) και 20 προκλήσεις στις Δοκιμασίες — όλα με τα όρια της φόρμας, ΠΑΣΟ/Βέτο/ΣΤΟΠ και κανόνες ασφαλείας δεσίματος.
- **29.0.0 · 💎 VIP:** προσωπική πρόσκληση ανά κοπέλα (`/vip/<token>`, φάκελος με σφραγίδα), φόρμα «θέλω οπωσδήποτε» + μυστικά (χωρίς «Δεν επιθυμώ», 18+ & ΣΤΟΠ πάντα), VIP βραδιά από την Κονσόλα (Εναλλακτική −4, οι πιο έντονες ποινές πρώτες).
- **29.1.0 · 🎬 Πρόβα:** η αυτόματη πρόβα δοκιμάζει Τεστ πριν τη βραδιά (TV + εικονικά κινητά μέσω `/test-ack`), Φωνή, 12 κουμπιά DJ, εντολές κινητού μέσω `/host-cmd`, VIP (−2 → −4, έντονες πρώτες, μυστικό στην TV), Glam Party και Μοντάζ φινάλε· η αναφορά γράφει ✅/⚠️ για το καθένα (`src/lib/rehearsalExtras.js`).
- Prompts για τις νέες φωτογραφίες: `29.0.0_PROMPTS_ΦΩΤΟΓΡΑΦΙΕΣ_GLAM_VIP.txt`.

## Δημόσια links (κοινοποίηση)
- Όρισε στο hosting τη μεταβλητή `PUBLIC_URL` (π.χ. `https://dealoftemptation.gr`) ώστε τα προεπισκόπηση-links (WhatsApp/Viber) να δείχνουν σωστή διεύθυνση και εικόνα (`/og-image.jpg`).
- Δημόσιες σελίδες: `/site`, `/promo`, `/forms`, `/vip/:token`, `/gift-unlock`, `/play`, `/tv`. Τα `/`, `/admin` και οι ιδιωτικές ενότητες ζητούν σύνδεση διαχειριστή.
- Το `robots.txt` επιτρέπει ευρετηρίαση μόνο σε `/site` και `/promo`.

## Έλεγχοι

```bash
npm test          # γρήγορα tests (κανόνες, σκορ, παιχνίδια, ασφάλεια)
npm run lint
```

Τεστ ολόκληρης βραδιάς πάνω σε server που τρέχει (π.χ. τοπικά με `npm run dev:server`):

```bash
E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_EMAIL=you@example.com E2E_ADMIN_PASSWORD=... npm run test:e2e
```

Τρέξε τις δοκιμές μόνο σε ξεχωριστή δοκιμαστική βάση με τις εξωτερικές υπηρεσίες κλειστές. Μπορεί να παραμείνουν ειδοποιήσεις και καταγραφές.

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

## 👰 Bachelorette Edition

Ειδική έκδοση πάνω στην Ταινία — τίποτα από την υπάρχουσα ροή δεν αλλάζει όταν δεν είναι ενεργή. Στο Φινάλε: «📕 PDF με φωτογραφίες» για το Βιβλίο της Νύφης.

- **Φόρμα:** `/bachelorette` (ή `/forms?mode=bachelorette`). Δρόμος Α — Νύφη · Δρόμος Β — Κουμπάρα · σύνδεσμος καλεσμένων (`?group=BCH-…&role=guest`). Όλες οι φόρμες μιας βραδιάς μοιράζονται τον ίδιο κωδικό ομάδας. Αποθηκεύονται ως `PajamaIntake` με `formType: 'bachelorette'`.
- **Admin → Παίκτριες → 👰 Bachelorette:** ομάδες, κάρτα νύφης, μήτρα ορίων, μυστικά (κρυφά από τη νύφη), έγκριση όλων, ημερομηνία, «Βιβλία της Νύφης» με λήψη **📕 PDF** (σέλφι, κεφάλαια με φωτογραφία, στιγμές, μυστικά) ή HTML.
- **Tablet:** Νέα βραδιά → «👰 Στήσε Bachelorette» → ομάδα, νύφη, ροή. Μετά, καρτέλα «👰 Bachelorette».
- **Κώδικας:** περιεχόμενο `src/data/bachelorette.js` · μηχανή `src/lib/bacheloretteEngine.js` (όλα στο `state.mg.cg.bach`) · οθόνες `src/components/bachelorette/` · server: ψήφοι `bach`/`bachx` στο `/api/entities/poll`, απόκρυψη στο `sanitizePublicSession`, emails στο `server/mail.js` · tests `tests/bachelorette.test.js`.
