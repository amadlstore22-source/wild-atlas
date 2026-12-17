# Enquiry sheet — setup

Every enquiry from the website writes a row into a Google Sheet you own, so you
have a permanent record and one view of what is coming up. Email delivery is
unchanged; the sheet is in addition to it, never instead of it.

**If the sheet is unreachable, the booking form keeps working.** All failures are
logged server-side and swallowed. Nothing a spreadsheet does can cost you an
enquiry.

Takes about 15 minutes. No coding.

---

## 1. Create the sheet

1. Go to [sheets.new](https://sheets.new)
2. Name it something like **MET Enquiries**
3. Put these headers in **row 1**, starting at A1:

| A | B | C | D | E | F | G | H | I | J | K |
|---|---|---|---|---|---|---|---|---|---|---|
| Received | Type | Name | Email | Tour | Departure | People | Subject | Message | Status | Notes |

Columns **J (Status)** and **K (Notes)** are yours to fill in — the website never
touches them.

---

## 2. Add the script

1. In the sheet: **Extensions → Apps Script**
2. Delete whatever is in the editor
3. Paste this in:

```javascript
// Receives enquiries from marrakechecotours.com and appends them as rows.
// The secret must match SHEET_WEBHOOK_SECRET in Vercel.
const SECRET = 'PUT-YOUR-SECRET-HERE';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // Anonymous trip-box click counts (app/api/click). They carry the secret
    // as clickSecret so an older copy of this script rejects them instead of
    // writing blank enquiry rows.
    if (data.kind === 'click') {
      if (data.clickSecret !== SECRET) {
        return ContentService
          .createTextOutput(JSON.stringify({ ok: false, error: 'bad secret' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const tab = ss.getSheetByName('Trip box clicks') ||
        ss.insertSheet('Trip box clicks').appendRow(['Clicked', 'Language', 'Article', 'Tour']);
      tab.appendRow([new Date(data.at || Date.now()), data.lang || '', data.post || '', data.tour || '']);
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Anonymous WhatsApp tap counts (app/api/wa-tap). Same secret rule.
    if (data.kind === 'whatsapp') {
      if (data.clickSecret !== SECRET) {
        return ContentService
          .createTextOutput(JSON.stringify({ ok: false, error: 'bad secret' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const tab = ss.getSheetByName('WhatsApp taps') ||
        ss.insertSheet('WhatsApp taps').appendRow(['Tapped', 'Language', 'Page', 'Button']);
      tab.appendRow([new Date(data.at || Date.now()), data.lang || '', data.path || '', data.button || '']);
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // AI assistants reading a page for someone (proxy.ts, lib/ai-agent-visits.ts).
    // Same secret rule. Nothing about the person: date, assistant, language, page.
    if (data.kind === 'agent') {
      if (data.clickSecret !== SECRET) {
        return ContentService
          .createTextOutput(JSON.stringify({ ok: false, error: 'bad secret' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const tab = ss.getSheetByName('AI agent visits') ||
        ss.insertSheet('AI agent visits').appendRow(['Visited', 'Assistant', 'Language', 'Page']);
      tab.appendRow([new Date(data.at || Date.now()), data.agent || '', data.lang || '', data.path || '']);
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Reject anything not from our site.
    if (data.secret !== SECRET) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'bad secret' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];

    sheet.appendRow([
      new Date(data.receivedAt || Date.now()),
      data.type === 'booking' ? 'Booking' : 'Contact',
      data.name || '',
      data.email || '',
      data.tour || '',
      data.date || 'flexible',
      data.people || '',
      data.subject || '',
      data.message || '',
      'New',        // Status — yours to edit
      ''            // Notes  — yours to edit
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

4. On line 3, replace `PUT-YOUR-SECRET-HERE` with a long random string. Anything
   works as long as it is hard to guess, e.g. `met-8f3k2p9x-quartz-mule-2026`.
   **Keep it — you need the identical string in step 4.**
5. Save (disk icon)

---

## 3. Publish it

1. **Deploy → New deployment**
2. Click the gear next to "Select type" → **Web app**
3. Set:
   - **Execute as:** Me
   - **Who has access:** **Anyone** ← required, the website is not signed in
4. **Deploy**
5. Google asks for authorisation. It will warn "Google hasn't verified this app" —
   that is expected for your own script. Click **Advanced → Go to (project name)
   → Allow**.
6. Copy the **Web app URL**. It ends in `/exec`.

> ⚠️ "Anyone" means anyone who knows the URL can POST to it. That is why the
> secret exists — without a matching secret the script discards the request.

---

## 4. Connect it to the site

In Vercel: **Project → Settings → Environment Variables**. Add two, for
**Production**:

| Name | Value |
|---|---|
| `SHEET_WEBHOOK_URL` | the `/exec` URL from step 3 |
| `SHEET_WEBHOOK_SECRET` | the exact string from step 2 |

Then **redeploy** — Vercel only picks up new variables on a fresh deployment.

---

## Updating the script (e.g. to add trip-box or WhatsApp counts)

Paste the new script over the old one, keep your own secret on line 3, save,
then **Deploy → Manage deployments → pencil icon → Version: New version →
Deploy**. The `/exec` URL stays the same, so nothing changes in Vercel. Click
counts then appear in a **Trip box clicks** tab, and WhatsApp taps in a
**WhatsApp taps** tab, each created on its first row.

---

## 5. Check it works

Send yourself a test enquiry through a tour page. Within a few seconds a row
should appear.

**Nothing appeared?**

- Did you redeploy after adding the variables? This is the usual cause.
- Does the secret match **exactly**? No stray spaces or quotes.
- Is access set to **Anyone**, not "Anyone with Google account"?
- Vercel → Deployments → Functions log, search `[enquiry-log]` for the real error.
- After editing the script you must **Deploy → Manage deployments → edit → New
  version**. Saving alone does not republish it.

---

## Making it useful

Optional, but this is where the sheet earns its keep.

**See upcoming departures in order.** Select all data, then **Data → Create a
filter**, and sort by **Departure**. Now you are looking at what is coming up,
not the order enquiries arrived in.

**Highlight anything unanswered.** Select column J, then **Format → Conditional
formatting → Text is exactly `New`** → red. Anything still red has not been dealt
with.

**Flag double-booked dates.** Conditional formatting on column F with the custom
formula below turns a departure date orange when more than one group wants it —
your cue that you need a second guide:

```
=COUNTIF($F:$F, $F1) > 1
```

**On your phone.** Install the Google Sheets app and star the file. Same data,
editable from Imlil. Edits sync straight back.

---

## What this is not

It does not appear on the website, and customers never see it. There is no
availability calendar — you run private departures, so no date is ever "full".
This is a private record and a planning aid, nothing more.
