# Admin guide (for Omer)

<div dir="rtl" lang="he">

## בקצרה, בעברית

האתר זמין עכשיו גם בעברית, בכתובת `ocdtattoo.com/he/`. כל עמוד קיים בשתי השפות, ומי שעובר בין השפות נשאר באותו עמוד.

- **מה צריך למלא ב-Pages CMS:** בכל טופס יש שדות שמסומנים **עברית · …**: שם עיצוב, שם דרופ, שם עבודה, תיאור התמונה (`alt`) ועוד. אם שדה ריק, בעמוד העברי יופיע הטקסט באנגלית.
- **למה זה חשוב לגוגל:** שם עברי ותיאור תמונה בעברית עוזרים לאנשים שמחפשים בעברית (למשל "קעקועי פיקסל ארט בכפר סבא") למצוא אתכם.
- **טקסטים של האתר עצמו** (כפתורים, חוקי המשחק וכו'): הם בקובץ `src/i18n/he.ts`. הרשימה המלאה, לבדיקה אחת, נמצאת ב-`TODO-CONTENT.md` תחת "Hebrew copy".
- **משפט הפתיחה, כותרת וגוגל בעברית:** ב-Site settings, השדות שמסומנים **עברית · …**.
- **קישורים לפרסום בעברית:** ראו את רשימת הקישורים בסוף המדריך הזה.

</div>

---


You edit the site in **Pages CMS**: a visual editor that works fine on a phone. Every save is a
change in the site's GitHub repo, and the site rebuilds itself. No code, no server, nothing to pay for.

## One-time setup

1. Open **https://app.pagescms.org** and tap **Sign in with GitHub**.
2. Approve the GitHub permission when asked, and choose the **ocd-tattoo-astro** repo.
3. You'll see the sections: **Flash designs, Drops, Tattoo work, Reviews, Site settings**.

**Tip:** add Pages CMS to your phone's home screen. In Safari tap Share → *Add to Home Screen*;
in Chrome tap ⋮ → *Add to Home screen*. It then opens like an app.

> **Photos from an iPhone:** set *Settings → Camera → Formats → Most Compatible* so photos are JPG,
> or export as JPG before uploading. HEIC photos stop the build with a message that says so. Files
> over 15 MB are also rejected. About 2000 px on the long side is plenty; the site resizes everything itself.

## Add a new drop

1. **Drops → Add an entry.** Name it (for example *Drop 05*), set the start date and the **Next drop date**
   (this runs the "Next drop in N days" counter).
2. Turn **Current drop** ON. **Turn it OFF on the previous drop.** Exactly one drop must be current,
   otherwise the site build stops with a message telling you which one to fix.
3. **Flash designs → Add an entry** for each of the 10–12 designs:
   - **Number** (shown as *No. 07*), **Name**, **Pixel design (PNG)**, **Size (cm)**, **Price (₪)**
   - **Status** stays *Available*
   - **Drop**: pick the new drop
   - Turn on **Show in the hero** for 3–6 designs. They become the stickers on the homepage.
4. Save each one. The site updates after the last save.

## Mark a design reserved or cleared

1. **Flash designs**, tap the design.
2. Change **Status** to *Reserved (deposit pending)* or *Cleared (already tattooed)*. It's a one-tap list.
3. Once it's tattooed, add the **Tattoo photo** and **Date tattooed**. The photo appears on the cleared tile
   and in the portfolio automatically.
4. Save.

## Add tattoo work

1. **Tattoo work → Add an entry.**
2. Add the **Photos** (the first one is the cover), a **Title**, the **Date**, and a one-sentence
   **Description for screen readers** (required, it helps blind visitors and Google).
3. Set **Stage** to *Fresh* or *Healed*. Healed pieces show a "Healed" tag and sort first. Change it from Fresh to Healed when you have a healed photo.
4. Optional: **Flash design it came from**. Hovering the photo on the site then dissolves into the original pixel design.
5. Save.

## Change the WhatsApp number, tagline, or pause booking

**Site settings.** Change the field and save.
- **WhatsApp number**: digits only, with country code, no plus sign (for example `972541234567`).
- **Booking open**: switch OFF to pause booking. Tiles stay visible but can't be selected.
- **Homepage tagline**, **Google search title/description**, studio address and Instagram handle live here too.

## Help people find things: category, tags, search aliases, body part

These fields are **what people search and filter by**. A design with none of them still shows up, but a visitor who types
"fire" or taps "Anime" will only find it if you filled them in. They take ten seconds per design.

| Field | Where | What to put | Why it matters |
|---|---|---|---|
| **Category** | Flash designs, Tattoo work | Pick one: Anime, Games, Comics, Creatures, Food, Objects, Symbols, Other. Use the genre, never a brand or character name. | It powers the Category filter and "More like this". Someone coming from an anime ad lands on the Anime filter. |
| **Tags** | Flash designs, Tattoo work | Short words: *cute, fire, retro, small*. Type one, press Enter, type the next. | Search matches tags, and "More like this" uses them. |
| **Search aliases** | Flash designs, Tattoo work | Extra words people might type. **Hebrew is fine**, for example *חתול* for a cat. Add the plural or nickname too. | Many clients search in Hebrew. The site stays English, but search understands Hebrew words, including final letters (ם/מ). |
| **Body part** | Tattoo work | Pick where it is (Forearm, Calf, Ribs...). | Powers the Body part filter on the Work page. |
| **Session length** | Flash designs | Optional, in hours. Shown as "≈ 1h session". | Helps people plan. |
| **Colors** | Flash designs | **Leave empty.** The site reads the colors from your PNG automatically. Only fill it to override. | Powers the Color filter (the colored squares). |

Visitors can also type a number into search (`07`, `#7` or `no 7`) and jump straight to that design.

The category and body-part lists live in one file, `src/data/taxonomy.ts`. Ask Claude to add a category and it will also update the editor.

## Links you can use in ads and your Instagram bio

Every filter is a link. Copy one, or build your own by opening the page, choosing filters, and copying the address bar.

- Everything available right now: `https://ocdtattoo.com/flash/?status=available`
- Available anime flash: `https://ocdtattoo.com/flash/?status=available&cat=anime`
- Available small pieces (≤8 cm): `https://ocdtattoo.com/flash/?status=available&size=tiny,small`
- Available blue designs, cheapest first: `https://ocdtattoo.com/flash/?status=available&color=blue&sort=price-asc`
- The current drop only (use the drop's file name from Drops, e.g. `drop-07`): `https://ocdtattoo.com/flash/?drop=drop-07`
- Few left first: `https://ocdtattoo.com/flash/?sort=few-left`
- Healed work: `https://ocdtattoo.com/work/?stage=healed`
- Healed anime work: `https://ocdtattoo.com/work/?stage=healed&cat=anime`
- Forearm work: `https://ocdtattoo.com/work/?body=forearm`
- A search: `https://ocdtattoo.com/flash/?q=fire`

Every single design and every piece of work also has its own page (for example `https://ocdtattoo.com/flash/07-guard-up/`),
with a "Choose this design" button that opens booking with that design already selected. Good for a story link.

## Reviews

**Reviews → Add an entry** with the reviewer's name and a short excerpt, word for word from Google.
Until you add some, the site shows clearly marked placeholder boxes (or live Google reviews, if that's set up).

## How long until it's live?

About **2 to 4 minutes** after the last save. Several quick saves in a row are fine: only the newest build is published.
You can watch progress under the repo's **Actions** tab on GitHub (green tick = live).

## Undo a mistake

Every save is a commit, so nothing is lost. On GitHub open the repo → **History** (clock icon) → pick the
change → **Revert**. Or ask Claude to revert it. If the build goes red in **Actions**, open it: the message
says in plain words what to fix (for example "No drop is marked current").


## The homepage video window ("Now playing")

The homepage hero has a small video window on the flash sheet. It plays a silent, looping clip of your work.

**Turn it on or off, or rename it:** Admin > Site settings.
- *Homepage video window*: switch off to hide the video. The design tiles fill the hero as before.
- *Video window label*: the short text in the window's title bar (for example "Session 07"). Empty shows "NOW PLAYING".

**Swap the video (needs a computer with ffmpeg: `brew install ffmpeg`):**
1. Put your new video at `video-source/hero-source.mp4` (any length; portrait or landscape).
2. Run `npm run encode:hero`. It cuts a loop, crops to 4:5, removes the sound, makes the phone version and the poster picture, and checks the file sizes.
3. Pick the section: `npm run encode:hero -- --start 12 --length 10 --poster-at 15` (seconds). The last half second crossfades into the first frame, so the loop has no jump.
4. Look at the homepage, then commit `src/assets/video/`.

Rules: never add a color filter to the footage (it shows real skin and ink). The window never loads the video on Save-Data, 2G or reduced-motion, and visitors can pause it with the button on the window.


## Move a design to a different drop

You can change a design's drop at any time, even after it is published.

1. **Flash designs**: the list shows each design's drop, so you can spot the ones to move.
2. Open the design, change **Drop** to another drop (past ones are listed too), and save.
3. After about a minute the site rebuilds and the design shows under its new drop. Its page address and number stay the same.

The Drop dropdown is a plain list of every drop. When you add, rename or delete a drop, GitHub refreshes that list by itself within about a minute (an automatic "Refresh the Drop dropdown" commit). If you edit drops by hand, run `npm run sync:drops`.

If the old drop was the one on the home page, make sure the drop you want shown is marked **Current drop** (only one can be).


## The Hebrew version

The site exists in English (`/`) and Hebrew (`/he/`). Every page has both. Visitors switch with **EN | עב** in the top bar (and the menu and footer), and they stay on the same page with their filters.

**Fill in the Hebrew fields.** Every form in Pages CMS has fields labelled **עברית · …**:

| Where | Hebrew fields |
|---|---|
| Flash designs | `title_he` (the design's Hebrew name) |
| Drops | `name_he`, `intro_he` |
| Tattoo work | `title_he`, `alt_he` (Hebrew image description, matters for Google), `placement_he` |
| Site settings | `hero_tagline_he`, `seo_title_he`, `seo_description_he`, `hero_video_caption_he`, `address_he` |
| Reviews | `lang` (informational: every review shows on both versions) |

If a Hebrew field is empty, the Hebrew page shows the English text instead. The build prints a list of what is missing, and `TODO-CONTENT.md` keeps that list too (refresh it with `npm run copy:he`).

**Tips for Hebrew names and descriptions**
- Write the way people search: "קעקוע פיקסל", "קעקועי אנימה", "פלאש קעקועים", "קעקוע קטן".
- Image descriptions (`alt_he`): one plain sentence about what is in the photo, for example "קעקוע פיקסל ארט צבעוני של דרקון כחול על האמה".
- Keep search aliases in Hebrew too (the existing `search_aliases` field): they make Hebrew search work.
- Brand names stay in English inside Hebrew text (OCD Tattoo, Instagram, WhatsApp).

**The site's own Hebrew text** (buttons, rules, form messages) lives in `src/i18n/he.ts` next to the English in `en.ts`. The build stops if one language has a key the other lacks. `TODO-CONTENT.md` shows every Hebrew string next to its English original.

**Hebrew links for your Meta ads and Instagram bio**

| Use | Link |
|---|---|
| Home | `https://ocdtattoo.com/he/` |
| Available designs | `https://ocdtattoo.com/he/flash/?status=available` |
| Available anime designs | `https://ocdtattoo.com/he/flash/?status=available&cat=anime` |
| Small designs | `https://ocdtattoo.com/he/flash/?status=available&size=tiny,small` |
| The current drop | `https://ocdtattoo.com/he/#drop` |
| Healed work | `https://ocdtattoo.com/he/work/?stage=healed` |
| One design | `https://ocdtattoo.com/he/flash/<slug>/` (the slug is the same as in English) |

**Google Search Console (one-time):** add `https://ocdtattoo.com/sitemap-index.xml` under Sitemaps, then use URL inspection on `https://ocdtattoo.com/he/` and on one English page. The sitemap tells Google which Hebrew page matches which English page.
