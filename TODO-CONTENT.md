# TODO-CONTENT

Nothing here blocks the build. Sample content is clearly marked so it's easy to find and replace.

## Sample content to replace or delete
**One command removes all of it:** `npm run sample:clear` (deletes every `sample-*` file in `src/content/` and `src/assets/uploads/flash/`; your real photos and settings stay). `npm run sample:generate` brings it back for testing.
It is **6 drops, 150 flash designs and 8 works** (one per real photo, so no image repeats anywhere). `npm run sample:generate -- --stress` makes 60 works that reuse the photos, only to load-test filters. Sample flash is placeholder pixel art I drew (recolored copies of 12 shapes); sample works use your 8 real photos once each with made-up titles, body parts and dates; some sample works are linked to sample flash, which is NOT a real link. All sample filenames start with `sample-`.

### Older sample notes (first version)
Regenerate or inspect with `node scripts/generate-sample-content.mjs`. Delete in Pages CMS (or the repo) when real content is in.
- **Drops:** `drop-03` (past) and `drop-04` (current). Their intro text says SAMPLE. Real names, dates, and make sure exactly ONE drop is current.
- **Flash:** 12 designs (`01-extra-life` … `12-lucky-cat`), with **placeholder pixel art I drew** (`src/assets/uploads/flash/*.png`), sample sizes/prices (₪500 / ₪900 / ₪1,400) and made-up statuses. Replace with the real flash and PNGs.
- **Works:** 6 entries, using your existing color photos in `src/assets/uploads/works/` (descriptions are generic; two of them are linked to sample flash designs, which is NOT a real link, so fix or unlink). Two more photos there (`anime-eyes-forearm`, `helmet-head-chest`) are used only as sample "cleared" photos on flash 01 and 03.
- **Reviews:** `sample-review.md` is hidden on the site. Add 2–3 real Google review excerpts, then delete it. With none added, the site shows marked PLACEHOLDER blocks (or live Google reviews if `GOOGLE_PLACES_API_KEY` is set as a build secret).

## Open items
- [ ] **WhatsApp number** — now in `src/content/settings.json` (Pages CMS → Site settings). Currently `972544409502`, carried over from the old site. Confirm.
- [ ] **Final domain** — `public/CNAME`, `site` in `astro.config.mjs`, canonical/OG URLs in `src/layouts/BaseLayout.astro` and `src/pages/index.astro`, and `ALLOWED_ORIGIN` in `worker/wrangler.toml` must all match.
- [ ] **Confirm Instagram handle** `@ocd_tattoo` (Site settings).
- [ ] **Real portfolio photos**, healed when possible.
- [ ] **Worker redeploy** — `worker/src/index.ts` accepts booking requests (phone, no email, custom subject). Run `cd worker && npm run deploy`; until then bookings fall back to WhatsApp. See `worker/README.md`.
- [ ] **Pages CMS** — first sign-in at https://app.pagescms.org (see `ADMIN-GUIDE.md`). The old Decap CMS (`public/admin`) was removed; the `cms-auth/` Cloudflare worker is no longer used and can be deleted when you're ready.
- [ ] **Fill in Category, Tags, Hebrew Search aliases (and Body part on work)** for the real entries. See ADMIN-GUIDE.md.
- [ ] Optional: `GOOGLE_PLACES_API_KEY` repo secret for live reviews (see `.env.example`).
- [ ] Optional: verified Resend sender domain (`worker/README.md`).

## Notes
- Search + browse: `/search-index.json` (built at build time) and MiniSearch load only on first use. Colors are extracted from each PNG at build and cached in `node_modules/.cache/ocd/`. Size buckets (Tiny ≤4 / Small 5–8 / Medium 9–12 / Large 13+ cm) are in `src/data/taxonomy.ts`; adjust to Omer's real sizes.
- Detail pages have no Product structured data on purpose: the price is for a tattoo service, not a product, so it wouldn't be accurate.
- Lighthouse mobile (production build): / 93, /flash 96, /flash/[design] 99, /work 95 performance; accessibility 100, SEO 100. Best-practices 93 locally only because the Cloudflare analytics beacon logs a CORS error on localhost.
- Mono labels are Departure Mono at its native 11px, which Lighthouse's old "legible font size" check flags (it no longer affects the SEO score). Bump `--fs-1` in `src/styles/global.css` to 12px if you'd rather trade crisp pixel edges for size.
- `featured` on a **work** currently sorts it first within its group (healed first, then featured, then newest).
- The `drop` / `flash` reference fields store the entry file name; `src/content.config.ts` accepts either that or the full path Pages CMS writes.
- Hero alternate (`?hero=b`) was not needed: the flash-sheet hero held up in review at 375 / 768 / 1440.
- Lenis was skipped on purpose: native scroll plus ScrollTrigger is smoother on phones.
- Tested locally; the Cloudflare analytics beacon logs a CORS error on `localhost` only.


## Hero video

- The homepage video window uses the old hero clip (`video-source/hero-source.mp4`, taken from the site's git history: a 720x1280, 41s session clip with the old end-card logo). The loop uses 18s to 28.8s, before the logo. Replace it with a fresh clip when you have one (see ADMIN-GUIDE.md, "The homepage video window").
- The clip has no sound, so the full-view window has play/pause and close, but no mute button.

<!-- hebrew-copy:begin (generated by npm run copy:he) -->
## Legal details to fill in (Terms, Privacy, Accessibility)
**The production build fails until the required ones are filled**, on purpose, so the site can never go live with `[PLACEHOLDER]` text. Fill them in Pages CMS → Site settings (the "Legal ·" fields). A draft build for testing: `LEGAL_DRAFT=1 npm run build`.
- [ ] **Full legal name** (English) and **שם מלא** (Hebrew; if empty the English name is used)
- [ ] **Business number (Osek)**
- [ ] **Contact email** (printed publicly on the legal pages)
- [ ] **Payment provider** (e.g. Grow)
- [ ] **Court district**, English and Hebrew (e.g. the Central District / מחוז מרכז)
- [ ] Confirm the defaults: reschedule within **60** days, keep enquiries **12** months, keep tattoo records **3** years
- [ ] Analytics tools named in the policy (default: Google Analytics, Cloudflare Web Analytics); empty removes the mentions
- [ ] **Meta Pixel ID** (optional, only when you run ads; loads only after the visitor accepts cookies)
- [ ] **Accessibility statement is a draft**: read it, check it is true for you (no outside audit has been done)
- [ ] **Have a lawyer review the Terms and Privacy Policy before launch**, and make sure the cancellation terms match how you really handle refunds
- [ ] The texts mention a payment provider, Google Calendar and two-factor accounts, but the site says "Nothing is charged on this site". Make the text and the real process agree.
- [ ] Redeploy the contact worker (`cd worker && npm run deploy`) so booking emails include the consent record.

## Hebrew copy: needs Omer's review

The Hebrew site is the main site, at `/` (English is at `/en/`). All the Hebrew text below was written by Claude, not by you. Please read it once, in this table, and fix anything that doesn't sound like you. Edit `src/i18n/he.ts` (or ask Claude), then run `npm run copy:he` to refresh this list.

Rules used: visitors are addressed in the plural (בחרו, לחצו, שריינו); your own words are masculine first person; brand names (OCD Tattoo, Instagram, WhatsApp) and the small game labels (No. 07, Now playing) stay in Latin letters.

### Still missing Hebrew content (the Hebrew pages show the English text until you fill these in)

- [ ] Flash "Glitch Gengar": `title_he`
- [ ] Flash "Diamond Sword": `title_he`
- [ ] Flash "Diamond": `title_he`
- [ ] Flash "Red Fish Lantern": `title_he`
- [ ] Flash "Blue Fish Lantern": `title_he`
- [ ] Flash "Gray Frog Lantern": `title_he`
- [ ] Flash "Totoro": `title_he`
- [ ] Flash "Turnip Head": `title_he`
- [ ] Flash "Momo": `title_he`
- [ ] Flash "Appa": `title_he`
- [ ] Flash "Glider": `title_he`
- [ ] Flash "Glitch pikachu": `title_he`
- [ ] Flash "Mask": `title_he`
- [ ] Flash "Glitch mimikyu": `title_he`
- [ ] Flash "Glitch Mew": `title_he`
- [ ] Flash "Devil Fruit": `title_he`
- [ ] Flash "Chomper": `title_he`
- [ ] Flash "Straw Hat": `title_he`
- [ ] Flash "Ace's Hat": `title_he`
- [ ] Flash "Hardcore Heart": `title_he`
- [ ] Drop "Avatar": `name_he`
- [ ] Drop "Fish Lantern": `name_he`
- [ ] Drop "Ghibli": `name_he`
- [ ] Drop "Glitch": `name_he`
- [ ] Drop "Minecraft": `name_he`
- [ ] Drop "One Piece": `name_he`
- [ ] Work "Devil Fruit": `title_he`
- [ ] Work "Devil Fruit": `alt_he`
- [ ] Work "gastrodon": `title_he`
- [ ] Work "gastrodon": `alt_he`
- [ ] Work "Ghastly": `title_he`
- [ ] Work "Ghastly": `alt_he`
- [ ] Work "Glitch pikachu": `title_he`
- [ ] Work "Glitch pikachu": `alt_he`
- [ ] Work "Hardcore Heart": `title_he`
- [ ] Work "Hardcore Heart": `alt_he`
- [ ] Work "Infinity Gauntlet (Iron man)": `title_he`
- [ ] Work "Infinity Gauntlet (Iron man)": `alt_he`
- [ ] Work "Mewtwo": `title_he`
- [ ] Work "Mewtwo": `alt_he`
- [ ] Work "Momo": `title_he`
- [ ] Work "Momo": `alt_he`
- [ ] Work "pikachu": `title_he`
- [ ] Work "pikachu": `alt_he`
- [ ] Work "Pixel Cat": `title_he`
- [ ] Work "Pixel Cat": `alt_he`
- [ ] Work "Totoro": `title_he`
- [ ] Work "Totoro": `alt_he`

Fill these in Pages CMS: each form has fields labelled **עברית · …**.

### All Hebrew interface text

#### Page frame, navigation, language

| English | עברית |
|---|---|
| Skip to content | דלגו לתוכן |
| OCD Tattoo, back to top | OCD Tattoo, חזרה לראש העמוד |
| Main | ניווט ראשי |
| Drop | דרופ |
| Work | עבודות |
| Rules | חוקים |
| Reviews | ביקורות |
| Contact | צרו קשר |
| Flash archive | ארכיון פלאשים |
| Search | חיפוש |
| Menu | תפריט |
| Press start | לחצו להתחלה |
| soon | בקרוב |
| (empty) | נשארו |
| left | (empty) |
| (empty) | נשאר |
| left | (empty) |
| Sold out | אזל |
| Paused | השהיה |
| Resume | המשך |
| Language | שפה |
| EN | EN |
| עב | עב |
| English | English |
| עברית | עברית |
| האתר זמין גם בעברית | האתר זמין גם בעברית |
| מעבר לעברית → | מעבר לעברית ← |
| סגירה | סגירה |
| next drop in {n} day | הדרופ הבא בעוד יום |
| next drop in {n} days | הדרופ הבא בעוד יומיים |
| next drop in {n} days | הדרופ הבא בעוד {n} ימים |
| Next drop in {n} day | הדרופ הבא בעוד יום |
| Next drop in {n} days | הדרופ הבא בעוד יומיים |
| Next drop in {n} days | הדרופ הבא בעוד {n} ימים |
| {n} design | עיצוב אחד |
| {n} designs | שני עיצובים |
| {n} designs | {n} עיצובים |
| {n} cm | {n} ס״מ |
| ≈ {n}h | ≈ {n} שעות |
| No. {n} | No. {n} |

#### Hero and video

| English | עברית |
|---|---|
| Pixel art tattoos · Kfar Saba | קעקועי פיקסל ארט · כפר סבא |
| Scroll | גללו |
| Current drop | הדרופ הנוכחי |
| {no}, {title}, {price}. Go to the drop. | {no}, {title}, {price}. מעבר לדרופ. |
| each tattooed once | כל אחד מקועקע פעם אחת |
| Next drop loading | הדרופ הבא בטעינה |
| each design tattooed once | כל עיצוב מקועקע פעם אחת |
| priced by size | מחיר לפי גודל |
| Now playing | Now playing |
| Watch tattoo session video | צפו בסרטון מסשן קעקוע |
| Tattoo session video | סרטון מסשן קעקוע |
| Tattoo session video, looping, no sound | סרטון מסשן קעקוע, מתנגן בלולאה, ללא סאונד |
| Close | סגירה |
| Close video | סגירת הסרטון |
| Watch full | צפו בסרטון |
| Pause video | השהיית הסרטון |
| Play video | הפעלת הסרטון |
| Pause | השהיה |
| Play | הפעלה |

#### Drop section

| English | עברית |
|---|---|
| Choose your player | בחרו את הפלאש שלכם |
| Last drop | הדרופ האחרון |
| Next drop loading… | הדרופ הבא בטעינה… |
| {name} · {designs} · priced by size | {name} · {designs} · מחיר לפי גודל |
| {name} · {designs} · drop over | {name} · {designs} · הדרופ הסתיים |
| New flash is on the way | פלאש חדש בדרך |
| Browse all flash → | לכל הפלאשים ← |
| Insert patience. | הכניסו סבלנות. |
| The next set of flash is being drawn. Follow @ocd_tattoo to see it first. | הסט הבא של הפלאשים עדיין מצויר. עקבו אחרי @ocd_tattoo כדי לראות אותו ראשונים. |
| {name} is loading… | {name} בטעינה… |
| The {name} designs are being drawn. Follow @ocd_tattoo to see them first. | העיצובים של {name} עדיין מצוירים. עקבו אחרי @ocd_tattoo כדי לראות אותם ראשונים. |
| Booking is closed until the new drop lands. Tap a design to see it or ask about it. | ההזמנות סגורות עד שהדרופ החדש יעלה. לחצו על עיצוב כדי לראות אותו או לשאול עליו. |
| This drop is over. The next one is on the way. Tap a design to see it or ask about it. | הדרופ הזה הסתיים, והבא בדרך. לחצו על עיצוב כדי לראות אותו או לשאול עליו. |
| Booking is closed right now. | ההזמנות סגורות כרגע. |
| Available. Select to book. | פנוי. לחצו כדי להזמין. |
| Available. Booking is closed right now. | פנוי. ההזמנות סגורות כרגע. |
| Reserved: deposit pending. | שמור: ממתין למקדמה. |
| Cleared: tattooed and retired. | קועקע: העיצוב נעשה ויצא מהמשחק. |
| {no}, {title}, {size}, {price}. {state} | {no}, {title}, {size}, {price}. {state} |
| {n} of {total} designs left. | נשארו {n} מתוך {total} עיצובים. |
| Already retired | כבר יצאו מהמשחק |
| {name} (now) | {name} (עכשיו) |
| Available | פנוי |
| Reserved | שמור |
| Cleared | קועקע |
| Reserved (deposit pending) | שמור (ממתין למקדמה) |
| Healed | אחרי החלמה |
| Fresh | טרי |
| Cleared | קועקע |
| soon | בקרוב |

#### Booking ("Insert coin")

| English | עברית |
|---|---|
| ← Back to designs | → חזרה לעיצובים |
| Save file · slot 1 of 1 | קובץ שמירה · משבצת 1 מתוך 1 |
| Player 2 ready | שחקן 2 מוכן |
| View details | לפרטי העיצוב |
| Name | שם |
| Phone / WhatsApp | טלפון / WhatsApp |
| Instagram | Instagram |
| (optional) | (לא חובה) |
| Placement | מיקום על הגוף |
| e.g. forearm, calf, ribs | למשל: אמה, שוק, צלעות |
| Preferred dates | תאריכים מועדפים |
| e.g. any Tuesday in January | למשל: כל יום שלישי בינואר |
| Notes | הערות |
| Insert coin | הכניסו מטבע |
| (empty) | תשלום מקדמה לשריון העיצוב |
| This reserves the design for you. Omer will follow up on WhatsApp about the deposit. Nothing is charged on this site. | זה שומר את העיצוב בשבילכם. עומר יחזור אליכם ב-WhatsApp בנוגע למקדמה. באתר לא מתבצע שום חיוב. |
| Couldn't reach the server | לא הצלחנו להתחבר לשרת |
| Your details are still here. Send the same request on WhatsApp instead and Omer gets it straight away. | הפרטים שלכם עדיין כאן. שלחו את אותה בקשה ב-WhatsApp, ועומר יקבל אותה מיד. |
| Send on WhatsApp | שליחה ב-WhatsApp |
| Slot reserved | המקום שמור |
| Saved. Player 1 slot reserved. | נשמר. המקום של שחקן 1 שמור. |
| Omer messages you about the deposit. That is what locks the slot in. | עומר שולח לכם הודעה בנוגע למקדמה. המקדמה היא מה שנועל את המקום. |
| You pick a date together and talk placement. | קובעים תאריך ביחד ומדברים על המיקום בגוף. |
| You get tattooed. The design is cleared for good. | מקבלים את הקעקוע. העיצוב נסגר ויוצא מהמשחק לתמיד. |
| Back to designs | חזרה לעיצובים |
| Forearm | אמה |
| Upper arm | זרוע |
| Calf | שוק |
| Thigh | ירך |
| Shoulder | כתף |
| Ribs | צלעות |
| Chest | חזה |
| Ankle | קרסול |
| No. {no} · {name} is held for you until Omer follows up. | No. {no} · {name} שמור בשבילכם עד שעומר יחזור אליכם. |
| Hi Omer, I want to reserve a design. ⏎  ⏎ {message} | היי עומר, אני רוצה לשריין עיצוב. ⏎  ⏎ {message} |
| Insert coin: No. {no} "{name}" ({size} · {price}) | שריון פלאש מס' {no} "{name}" ({size} · {price}) |
| Name: {v} | שם: {v} |
| Phone / WhatsApp: {v} | טלפון / WhatsApp: {v} |
| Instagram: {v} | Instagram: {v} |
| Placement: {v} | מיקום על הגוף: {v} |
| Preferred dates: {v} | תאריכים מועדפים: {v} |
| Notes: {v} | הערות: {v} |
| Enter your name. | כתבו את השם שלכם. |
| Enter a phone or WhatsApp number. | הכניסו מספר טלפון או WhatsApp. |
| Use digits, e.g. +972 54 123 4567. | השתמשו בספרות, למשל 054 123 4567. |
| Use letters, numbers, dots or underscores. | אותיות באנגלית, מספרים, נקודות או קו תחתון. |
| Where on the body? | איפה על הגוף? |
| Give us a rough window. | תנו לנו טווח זמנים בערך. |
| Enter your email. | כתבו את האימייל שלכם. |
| That email looks off. | האימייל נראה לא תקין. |
| Write a message. | כתבו הודעה. |

#### Work, rules, reviews, contact, footer

| English | עברית |
|---|---|
| Cleared levels | שלבים שהושלמו |
| Fresh and healed. Full color, no filters. | טריים ואחרי החלמה. בצבע מלא, בלי פילטרים. |
| First tattoos from the new drop land here. | הקעקועים הראשונים מהדרופ החדש יעלו כאן. |
| Browse all work → | לכל העבודות ← |
| Open {n} photos of {title} | פתיחת {n} תמונות של {title} |
| Tattoo of {title}, flash {no} | קעקוע של {title}, פלאש {no} |
| Close | סגירה |
| Close photos | סגירת התמונות |
| Rules of the game | חוקי המשחק |
| Four rules. No hidden levels. | ארבעה חוקים. בלי שלבים נסתרים. |
| Each design is tattooed once. | כל עיצוב מקועקע פעם אחת. |
| One person gets it. Then it is cleared and retired for good. Check the grid above for proof. | אדם אחד מקבל אותו, ואז העיצוב נסגר ויוצא מהמשחק לתמיד. ההוכחה בגריד שלמעלה. |
| Priced by size. | המחיר לפי גודל. |
| The price is on the tile before you ask. No quote roulette. | המחיר כתוב על האריח עוד לפני ששואלים. בלי משחקי הצעות מחיר. |
| New drops about every two weeks. | דרופ חדש בערך כל שבועיים. |
| Ten to twelve fresh designs per drop. Miss one and it might be gone. | בין עשרה לשנים עשר עיצובים חדשים בכל דרופ. מי שמפספס עלול להגיע מאוחר מדי. |
| A deposit secures your slot. | מקדמה שומרת את התור שלכם. |
| Insert coin to reserve a design. Omer follows up about the deposit. | הכניסו מטבע כדי לשריין עיצוב. עומר חוזר אליכם בנוגע למקדמה. |
| Custom requests | בקשות מיוחדות |
| Yes, sometimes. You will not see the design before your appointment. That is the deal, and it is the fun part. | לפעמים כן. את העיצוב לא תראו לפני הפגישה. זאת העסקה, וזה החלק הכיפי. |
| Player reviews | ביקורות שחקנים |
| Google Reviews | ביקורות Google |
| {rating} / 5 · {count} on Google | {rating} / 5 · {count} ב-Google |
| Placeholder | דוגמה |
| PLACEHOLDER. Add a short real review excerpt in the CMS under Reviews. | דוגמה. הוסיפו קטע קצר מביקורת אמיתית ב-CMS תחת Reviews. |
| Reviewer name | שם המגיב |
| Read all reviews on Google → | לכל הביקורות ב-Google ← |
| Continue? | להמשיך? |
| {studio}, Kfar Saba | {studio}, כפר סבא |
| Not about a drop design? Send a message. | לא קשור לעיצוב מהדרופ? שלחו הודעה. |
| Name | שם |
| Email | אימייל |
| Message | הודעה |
| Send | שליחה |
| Send on WhatsApp instead | שליחה ב-WhatsApp במקום |
| Leave this empty | להשאיר ריק |
| Sent. Omer reads every message himself. | נשלח. עומר קורא כל הודעה בעצמו. |
| Couldn't reach the server. Your message is still in the form. Send it on WhatsApp instead. | לא הצלחנו להתחבר לשרת. ההודעה שלכם עדיין בטופס. שלחו אותה ב-WhatsApp במקום. |
| Hi Omer, it's {name} ({email}). ⏎  ⏎ {message} | היי עומר, זה {name} ({email}). ⏎  ⏎ {message} |
| OCD Tattoo · {year} | OCD Tattoo · {year} |
| Night mode | מצב לילה |
| Sound | צליל |
| Single player. Drawn by hand. | שחקן יחיד. מצויר ביד. |
| on | פועל |
| off | כבוי |
| Night mode unlocked | מצב לילה נפתח |
| Paper restored | הנייר חזר |

#### Archive pages and filters

| English | עברית |
|---|---|
| Breadcrumb | נתיב ניווט |
| Home | דף הבית |
| Flash archive | ארכיון פלאשים |
| Every design from every drop. Each one is tattooed once, so the cleared ones stay up as proof. | כל העיצובים מכל הדרופים. כל אחד מקועקע פעם אחת, אז העיצובים שקועקעו נשארים כאן כהוכחה. |
| Flash archive \| OCD Tattoo | ארכיון פלאשים \| פלאש קעקועים מקורי \| OCD Tattoo |
| Every original pixel flash design from every drop. Each is tattooed once, then retired. Filter by status, category, color, size and price. | כל עיצובי הפלאש המקוריים בפיקסל ארט מכל הדרופים. כל עיצוב מקועקע פעם אחת ואז יוצא מהמשחק. סננו לפי סטטוס, קטגוריה, צבע, גודל ומחיר. |
| Cleared levels | שלבים שהושלמו |
| Fresh and healed work, full color, no filters. Healed pieces come first. | עבודות טריות ואחרי החלמה, בצבע מלא ובלי פילטרים. העבודות אחרי החלמה מופיעות ראשונות. |
| Cleared levels \| Tattoo work by OCD Tattoo | שלבים שהושלמו \| קעקועי פיקסל ארט צבעוניים \| OCD Tattoo |
| Fresh and healed color pixel art tattoos, full color and unfiltered. Filter by stage, body part, category and color. | קעקועי פיקסל ארט צבעוניים, טריים ואחרי החלמה, בצבע מלא וללא פילטרים. סננו לפי שלב, איבר בגוף, קטגוריה וצבע. |
| Filters | סינון |
| Search these | חיפוש כאן |
| Search these… | חיפוש כאן… |
| Surprise me | תפתיעו אותי |
| Active filters | מסננים פעילים |
| Clear all | ניקוי הכול |
| No matches. Yet. | אין התאמות. בינתיים. |
| Easing off the last filter usually fixes it. | לרוב מספיק להסיר את המסנן האחרון. |
| Remove last filter | הסרת המסנן האחרון |
| Back to the home page | חזרה לדף הבית |
| Showing {a} of {b} | מוצגים {a} מתוך {b} |
| Showing all {n} | מוצגים כולם ({n}) |
| Remove filter {text} | הסרת המסנן {text} |
| Filters | סינון |
| Close | סגירה |
| Sort | מיון |
| Minimum price | מחיר מינימלי |
| Maximum price | מחיר מקסימלי |
| Show | הצגת |
| results | תוצאות |
| Status | סטטוס |
| Drop | דרופ |
| Category | קטגוריה |
| Color | צבע |
| Size | גודל |
| Price | מחיר |
| Stage | שלב |
| Body part | איבר בגוף |
| Has a flash design | יש עיצוב פלאש |
| Yes | כן |
| No | לא |
| Current drop first | הדרופ הנוכחי קודם |
| Newest | החדשים ביותר |
| Number | לפי מספר |
| Price: low to high | מחיר: מהנמוך לגבוה |
| Price: high to low | מחיר: מהגבוה לנמוך |
| Few left first | כמעט אזלו קודם |
| Healed first | אחרי החלמה קודם |
| Oldest | הישנים ביותר |
| Tiny ≤4 cm | זעיר ≤4 ס״מ |
| Small 5–8 cm | קטן 5–8 ס״מ |
| Medium 9–12 cm | בינוני 9–12 ס״מ |
| Large 13+ cm | גדול 13+ ס״מ |
| Anime | אנימה |
| Games | גיימינג |
| Comics | קומיקס |
| Creatures | יצורים |
| Food | אוכל |
| Objects | חפצים |
| Symbols | סמלים |
| Other | אחר |
| Forearm | אמה |
| Upper arm | זרוע |
| Shoulder | כתף |
| Leg | רגל |
| Calf | שוק |
| Hand | יד |
| Chest | חזה |
| Back | גב |
| Ribs | צלעות |
| Neck | צוואר |
| Other | אחר |
| red | אדום |
| orange | כתום |
| yellow | צהוב |
| green | ירוק |
| teal | טורקיז |
| blue | כחול |
| purple | סגול |
| pink | ורוד |
| brown | חום |
| black/gray | שחור/אפור |

#### Search

| English | עברית |
|---|---|
| Search flash and tattoo work | חיפוש פלאש ועבודות קעקוע |
| Search | חיפוש |
| Search flash, work, or a number like 07 | חפשו פלאש, עבודות, או מספר כמו 07 |
| Close search | סגירת החיפוש |
| Esc | Esc |
| Quick picks | קיצורים |
| Current drop | הדרופ הנוכחי |
| Available now | פנויים עכשיו |
| Healed work | עבודות אחרי החלמה |
| Recent | אחרונים |
| Clear | ניקוי |
| Results | תוצאות |
| Nothing like that yet. | עדיין אין כזה דבר. |
| Try a category, a color, or a number. | נסו קטגוריה, צבע או מספר. |
| Want something custom? Message me | רוצים משהו מיוחד? כתבו לי |
| Go to | מעבר אל |
| Flash | פלאש |
| Work | עבודות |
| {n} result | תוצאה אחת |
| {n} results | שתי תוצאות |
| {n} results | {n} תוצאות |
| No results | אין תוצאות |
| Available | פנוי |
| Reserved | שמור |
| Cleared | קועקע |
| Healed | אחרי החלמה |
| Fresh | טרי |
| {n} cm | {n} ס״מ |
| Hi Omer, I searched your site for "{q}" and didn't find it. Can we talk about something custom? | היי עומר, חיפשתי באתר "{q}" ולא מצאתי. אפשר לדבר על משהו מיוחד? |

#### Detail pages and 404

| English | עברית |
|---|---|
| {title} ({no}) \| Flash by OCD Tattoo | פלאש מס' {no} · {title} \| OCD Tattoo |
| {no}, {title}. {size} cm, {price}. {status}. Original pixel flash, tattooed once, then retired. | פלאש מס' {no}, {title}. {size} ס״מ, {price}. {status}. עיצוב פלאש מקורי בפיקסל ארט, מקועקע פעם אחת ואז יוצא מהמשחק. |
| {title}, {no}: original flash design | {title}, {no}: עיצוב פלאש מקורי |
| The tattoo of {title}, healed or fresh, on skin | הקעקוע של {title}, טרי או אחרי החלמה, על העור |
|  · current drop |  · הדרופ הנוכחי |
| Number | מספר |
| Size | גודל |
| Price | מחיר |
| Session | משך |
| Category | קטגוריה |
| Status | סטטוס |
| Cleared on {date} | קועקע ב-{date} |
| Tattooed once, on one person. This design is retired for good. | קועקע פעם אחת, על אדם אחד. העיצוב הזה יצא מהמשחק לתמיד. |
| See the tattoo | לצפייה בקעקוע |
| Choose this design | בחרו את העיצוב הזה |
| Reserved: a deposit is pending. | שמור: ממתין למקדמה. |
| Ask about this design | שאלו על העיצוב הזה |
| Back to the archive | חזרה לארכיון |
| More designs from this drop | עוד עיצובים מהדרופ הזה |
| More like this | עוד כאלה |
| Hi Omer, I'm interested in {no} "{title}" ({size} cm, {price}). | היי עומר, מעניין אותי פלאש מס' {no} "{title}" ({size} ס״מ, {price}). |
| {title} \| Tattoo work by OCD Tattoo | {title} \| עבודת קעקוע של OCD Tattoo |
| {title}: {stage} color pixel art tattoo{part}. {alt}. | {title}: קעקוע פיקסל ארט צבעוני, {stage}{part}. {alt}. |
|  on the {bp} | , ב{bp} |
| Stage | שלב |
| Body part | איבר בגוף |
| Size | גודל |
| Category | קטגוריה |
| Date | תאריך |
| The flash it came from | הפלאש שממנו זה התחיל |
| See the current drop | לדרופ הנוכחי |
| All work | כל העבודות |
| Photos of {title} | תמונות של {title} |
| Photos, swipe or use the arrow keys | תמונות, החליקו או השתמשו במקשי החצים |
| Photo {i} of {n} | תמונה {i} מתוך {n} |
| ← Prev | → הקודמת |
| Next → | ← הבאה |
| Previous photo | התמונה הקודמת |
| Next photo | התמונה הבאה |
| More like this | עוד כאלה |
| More designs from this drop | עוד עיצובים מהדרופ הזה |
| Level not found \| OCD Tattoo | הדף לא נמצא \| OCD Tattoo |
| This page does not exist. | הדף הזה לא קיים. |
| Error 404 | שגיאה 404 |
| Level not found. | השלב לא נמצא. |
| Continue? | להמשיך? |
| Back to start | חזרה להתחלה |

#### Search engine text

| English | עברית |
|---|---|
| Color pixel art tattoo studio in Kfar Saba, Israel | סטודיו לקעקועי פיקסל ארט צבעוניים בכפר סבא |
| Kfar Saba | כפר סבא |
| Search | חיפוש |

<!-- hebrew-copy:end -->

## Homepage redesign (branch `landing-redesign`)
- [ ] **Omer's portrait photo**: add `src/assets/home/omer-portrait.jpg` (4:5, portrait; `.jpeg/.png/.webp` also work). Until then the About section shows an empty labelled box.
- [ ] **Lead photo**: the hero uses the first *featured* work (healed preferred), currently Pikachu. Mark the photo you want as `featured` (and healed) in Pages CMS, ideally a real character tattoo in good light. Photos are ~768px wide today; the hero would look sharper with a 1600px+ original.
- [ ] **Hebrew work captions**: `title_he`, `placement_he` and `alt_he` on the six works shown in the grid (the build lists what is missing under `[hebrew]`).
- [ ] Optional: Tel Aviv studio address (the homepage only says "Kfar Saba · Tel Aviv"; `settings.json` still holds the Kfar Saba address).
- [ ] Optional: Google reviews line needs `GOOGLE_PLACES_API_KEY` at build time; without it the band shows the plain link "הביקורות שלנו בגוגל".
