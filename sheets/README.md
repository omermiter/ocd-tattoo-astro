# WhatsApp inquiries → Google Sheet

Every tap on a WhatsApp button on the site adds one row to a Google Sheet:
time, which button (hero / mid / about / sticky / header), page, language, the message the button prefilled
(which also tells you which design they were looking at), and, only if the visitor accepted analytics,
the ad campaign (utm) and where they came from.

**It records the tap, not the conversation.** WhatsApp chats happen inside WhatsApp, so the site cannot see names, phone
numbers or what people write. A row means "someone opened WhatsApp from this button". The `Status` and `Notes` columns
are yours to fill in as people reply or book.

Flow: browser → Cloudflare Worker `POST /inquiry` (origin check + rate limit) → this Apps Script → Sheet.

## One-time setup (about 10 minutes)
1. Create a new Google Sheet (e.g. "OCD inquiries").
2. **Extensions → Apps Script**. Delete the sample code and paste the contents of `inquiries.gs`. Save.
3. **Project Settings (gear) → Script Properties → Add**: name `SECRET`, value = a long random string (keep it, you need it in step 6).
4. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and authorise when asked. Copy the **Web app URL**.
5. `cd worker && npx wrangler secret put SHEETS_WEBHOOK_URL` (paste the URL)
6. `npx wrangler secret put SHEETS_SECRET` (paste the same random string as `SECRET`)
7. `npm run deploy` (in `worker/`).

Test: `curl -X POST https://ocd-tattoo-contact.omer3107.workers.dev/inquiry -H "Origin: https://ocdtattoo.com" -H "Content-Type: application/json" -d '{"cta":"hero","page":"/he/","lang":"he","message":"test"}'`
should return `{"ok":true}` and add a row (the first row also creates the header). Delete the test row afterwards.

Until steps 5-7 are done the site works normally and simply logs nothing.

## Leads (name, phone, email)
The About section has a quiet "Prefer I get back to you? Leave your details" option. A submission adds a row to a second tab, **Leads**
(time, name, phone, email, language, page, which Privacy Policy version they agreed to, Status, Notes) **and** emails you through the
Worker, so a lead is never lost if one of the two fails. If both fail the visitor sees "use WhatsApp instead". It needs the same setup as above
(the Apps Script handles both tabs; `RESEND_API_KEY` is already set). WhatsApp taps remain anonymous: people only become a named lead by using this form.

If you created the **Leads** tab before this line was in the script, select its Phone column and choose Format → Number → Plain text, otherwise Sheets drops the leading 0 of phone numbers.

## Privacy
WhatsApp taps (the **Inquiries** tab) store no IP address, cookie, name or phone number. Campaign and referrer are only sent when the visitor
accepted analytics in the cookie panel. The **Leads** tab does store the name, phone and email the visitor typed, with their consent tick. Add a line to the Privacy Policy covering both (what is logged, why, who sees it, how long you keep it).
