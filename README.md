# SIFT Project

A static website for a high-school anti-corruption interviewing project. It uses plain HTML, CSS, vanilla JavaScript, and globe.gl with D3.js for the 3D globe; there is no build step or framework.

## Run locally

The pages load JSON with `fetch`, so open the folder through a local HTTP server rather than directly as `file://`.

1. Open a terminal in this project folder.
2. Run `python -m http.server 8000`.
3. Visit `http://localhost:8000`.

Stop the server with Ctrl+C. You can also use any static file server.

## Publish changes to app.js or styles.css

Browsers keep old copies of these files for a while, which can break a page that expects the new ones. When you change either file, raise the number after `?v=` for it in `index.html` and `join.html`.

## Edit the text on the main page

The headline, mission, standards, and sign-up wording are in `data/content.json`. `missionHighlights` lists the phrases marked in pink. Each one must match words in `mission` exactly, or it is not marked.

## The intro video

The film at the top of the main page is `intro.mp4`. It plays once without sound, then holds its last frame. Its buttons replay and pause it. Visitors who ask their device for less motion see `art/intro-poster.jpg` until they press Play.

To use a different video:

1. Export it as an MP4 (H.264), 16:9, under 25 MB, the limit for uploading through the GitHub website.
2. Upload it to this repository. The repository is public, so make sure everyone shown has agreed to appear.
3. In `data/content.json`, set `introVideo` to the file name, `introVideoPoster` to a still picture from it, and `introVideoDescription` to the words on screen, for people using a screen reader. Set `introVideoHasSound` to `true` to show the sound button. Browsers do not let a video start with sound.

Leave `introVideo` empty to go back to the microphone picture. A YouTube link does not work here.

To change the film itself, edit `intro-film/film.js` and open `intro-film/film.html` to watch it. `node intro-film/render.cjs intro.mp4` makes the video file, and needs Playwright and ffmpeg. `seek(frame)` shows any frame from 0 to 449.

## Region data and map

- `data/regions.json` defines each region's `id`, `name`, `color`, placeholder `description`, ISO alpha-3 `countries`, `historyOverview`, and `interviewees`.
- Country codes match the `ISO_A3` property in `data/countries.geojson`. To change a region's coverage, edit its `countries` array in `data/regions.json`; use only codes present in the local GeoJSON. A country should be assigned to only one region.
- The map uses Natural Earth 1:50m boundaries stored locally in `data/countries.geojson`, so the boundary file is not downloaded at runtime. globe.gl (version 2.46.2) and D3.js (version 7) are stored in `vendor/`, so the globe does not depend on another website. If 3D graphics are unavailable, the region names beside the globe still open every region.
- While a region has `"placeholder": true`, the site hides its description, history overview, and interviewees. Set it to `false` once they are real.
- Region descriptions, history text, Google Doc URLs, interviewee names, roles, statuses, and notes URLs are placeholders. Replace them with reviewed content and real document links before publishing. Interview status values should be `Not started`, `Scheduled`, or `Completed`.
- The map never substitutes sample names when the public roster is blank or unavailable. The public CSV region column should use the region `id` (for example `north-africa`) or the displayed region name.

## Documents page

The Documents section of `index.html` lists the entries in `data/documents.json`. Choosing a region on the globe filters the list to that region. Visitors can search and filter by region and type. The entries there now are samples with no files behind them.

**This repository and website are public.** Anything in `data/documents.json` can be read by anyone, and deleted text stays in the Git history. Never add private notes, recordings, transcripts, contact details, private Drive links, or the name of an interviewee who has not agreed to be named.

### Set up Google Drive once

Use a shared project Google account if you can. Google shows the owner's name and email address to anyone who opens a publicly shared file.

1. Create a folder named `SIFT Private`. Under **Share > General access**, keep it **Restricted**.
2. Inside it, create one folder per region. Share each region folder only with the coordinators and that region's team. When someone leaves a team, remove their access. Do not share `SIFT Private` itself with teams, because everything inside a shared folder gets the same access.
3. For each folder you share, open the sharing settings and turn off **Allow editors to change permissions and share**.
4. Create a second folder named `SIFT Public`, outside `SIFT Private`. Only approved copies go here.

### Add a document

1. Confirm that the interviewee agreed to publication and that a coordinator approved the final text.
2. Export the approved version as a PDF, so comments and earlier edits stay behind. Check it for names and other private details.
3. Upload the PDF to `SIFT Public`. Set that file to **Anyone with the link** and **Viewer**, then copy its link.
4. Add an entry to `data/documents.json`, with a comma between entries:

   ```json
   {
     "title": "Title shown on the page",
     "type": "interview",
     "region": "south-america",
     "date": "2026-10-05",
     "summary": "Two or three approved sentences.",
     "url": "https://drive.google.com/file/d/FILE_ID/view"
   }
   ```

   `type` is `interview` or `research`. `region` is an `id` from `data/regions.json`. `date` is the publication date, written year-month-day.
5. Open the page in a private browser window and check that the link works without signing in.

Delete the sample entries when you add the first real document. If an entry does not appear, the browser console gives the reason.

## Connect the member questionnaire

1. Create a Google Sheet with a `Responses` tab and a `Public` tab. Set the `Responses` headers in this exact order: `submittedAt`, `firstName`, `lastInitial`, `grade`, `specialty`, `interestLevel`, `firstChoiceRegion`, `secondChoiceRegion`, `whyInterested`, `approved`, `listingConsent`. This puts `firstName` in column B, `approved` in column J, and `listingConsent` in column K. If you already have response rows, move the existing values into this column order before using the updated script. Interview consent is checked by the script but is not saved in the response row. The separate, optional choice to appear on the public map is saved as `yes` or `no` in `listingConsent`. If your sheet already has the first ten headers, the script adds `listingConsent` to K1 with the next response. Then add one more header, `assignedRegion`, in L1. Organizers fill in columns J and L; the script never writes to L.
2. In the response spreadsheet, choose **Extensions > Apps Script** and paste the script below into the editor. Set `RESPONSE_SPREADSHEET_ID` to the ID in that spreadsheet's URL (the text between `/d/` and `/edit`).
3. In Apps Script, choose **Deploy > New deployment > Web app**. Set **Execute as** to your account and select an access level that permits your intended student users to submit. Review your school’s privacy rules before making the deployment available. Authorize and deploy it.
4. Open the deployed `/exec` URL in a browser. The health check should return JSON with `"ok": true`. If it returns `"ok": false`, verify the spreadsheet ID and that the deployment owner can edit that spreadsheet.
5. After changing Apps Script code, update the deployment to a **New version** in **Deploy > Manage deployments**. Copy its web app URL ending in `/exec` into `CONFIG.FORM_ENDPOINT` at the top of `app.js` if the URL changed.
6. On the `Public` tab, set the four headers in cells A1:D1 to `firstName`, `lastInitial`, `specialty`, and `assignedRegion`. Add these formulas in row 2:
   - A2: `=IFNA(FILTER(Responses!B2:B, Responses!J2:J="yes", Responses!K2:K="yes"), "")` — copies first names from column B only for rows with `yes` in both column J (approved by you) and column K (the member agreed to be listed).
   - B2: `=IFNA(FILTER(Responses!C2:C, Responses!J2:J="yes", Responses!K2:K="yes"), "")` — copies each approved and consenting member's last initial from column C.
   - C2: `=IFNA(FILTER(Responses!E2:E, Responses!J2:J="yes", Responses!K2:K="yes"), "")` — copies each approved and consenting member's specialty from column E.
   - D2: `=IFNA(FILTER(Responses!L2:L, Responses!J2:J="yes", Responses!K2:K="yes"), "")` — copies each approved and consenting member's organizer-assigned region from column L. All four formulas return a blank instead of an error when no matching rows exist.
7. Publish the `Public` tab as CSV: choose **File > Share > Publish to web**, select only `Public` and **Comma-separated values (.csv)**, then publish. Put the resulting CSV URL in `CONFIG.MEMBERS_CSV_URL` in `app.js`. This keeps grades, interest levels, first- and second-choice regions, questionnaire answers, and consent records private. The map counts only members who are both approved and agreed to be listed. Never type `yes` in column K for someone who has not agreed.

### Update an existing sheet and script

Do these steps in order. The website is published near the end because the old script would discard a member's choice not to be listed.

1. Open the response spreadsheet and choose **Extensions > Apps Script**.
2. Replace all the code in the editor with the script below, check that `RESPONSE_SPREADSHEET_ID` is your sheet's ID, and save.
3. Choose **Deploy > Manage deployments**, select the pencil icon, set **Version** to **New version**, and choose **Deploy**. Editing the existing deployment keeps the same URL, so `app.js` does not need to change.
4. In the `Responses` tab, type `listingConsent` in cell K1. Members who joined earlier were never asked, so ask each of them and type `yes` in column K only for those who agree.
5. In the `Responses` tab, type `assignedRegion` in cell L1. Fill in column L for every member with `yes` in column J (see "Assign members to regions" below).
6. In the `Public` tab, replace the formulas in A2:D2 with the four in step 6 above. Leave D1 as `region1` for now so the current website keeps working. Anyone without `yes` in column K leaves the map.
7. Publish the updated website.
8. In the `Public` tab, change cell D1 from `region1` to `assignedRegion`. Wait several minutes, reload the map, and check that the message about first-choice regions is gone.
9. Send a test response with the made-up first name `=1+1`. The sheet should show `=1+1`, not `2`. Delete the test row afterwards.
10. Choose **Share** in the spreadsheet. Its ID is in this public README, so **General access** should be **Restricted**, and only people who need the responses should be listed.

The roster CSV must have a header row with `firstName`, `lastInitial`, `specialty`, and `assignedRegion`. Region values may be the region id (for example `south-america`) or its displayed name. If the roster URL is blank, still a placeholder, or the roster is empty, each selected region shows `No members yet.` and a `0 of 3 spots filled` capacity indicator. If the roster cannot be loaded, the selected region says so, and so does a note below the mission section.

## Assign members to regions

Organizers decide where each member goes. The member's first and second choices (columns G and H) are only there to help you decide.

1. In `Responses`, read the member's choices in columns G and H.
2. Type the region in column L, `assignedRegion`: `South America`, `India`, `North Africa`, `Southeast Asia`, or `Eastern Europe`. To prevent typos, you can select L2 to the bottom of the column, choose **Insert > Dropdown**, and add those five names.
3. Type `yes` in column J, `approved`. Only members with `yes` in both column J and column K (`listingConsent`) appear on the map.

To move someone, change column L. Google can take several minutes to refresh the published list.

The map page shows a warning when:

- a region has more than three listed members (everyone is still listed, and the region panel says how far over it is);
- a listed member has no assigned region, or a region name the site does not recognize;
- a listed member is missing a first name, last initial, or specialty.

These warnings are on the public page, so they give counts only, never names. To find the person, look in `Responses` for a row with `yes` in column J and a blank or misspelled column L.

### Count every approved member, including unlisted ones

Members who chose not to be listed still take up a spot, but the public map cannot count them. Add a private tab named `Region check` for the full count. Do not publish it.

1. In A1:C1, type `Region`, `Members`, `Status`.
2. In A2:A6, type the five region names exactly as above. In A7, type `No valid region`.
3. In B2, enter `=COUNTIFS(Responses!J$2:J, "yes", Responses!L$2:L, A2)` and copy it down to B6.
4. In C2, enter `=IF(B2>3, "Over by "&(B2-3), "OK")` and copy it down to C6.
5. In B7, enter `=COUNTIF(Responses!J2:J, "yes")-SUM(B2:B6)`. In C7, enter `=IF(B7>0, "Assign a region", "OK")`.

## Google Apps Script receiver

This example appends each form submission to the explicitly selected spreadsheet. It accepts JSON sent as plain text, which avoids a browser preflight request. Its GET health check verifies spreadsheet access without adding a row. Deploy it only in a way that matches your school’s policies, and restrict spreadsheet access to the project coordinator.

```javascript
// Set this to the ID from the private response spreadsheet's URL.
var RESPONSE_SPREADSHEET_ID = '1KYenm74PWlCp4CDQevNX7SRP-gqhwa2V6rS4Qpfj19k';

// Check the deployment and its permission to open the response spreadsheet.
function doGet() {
  try {
    var spreadsheet = getResponseSpreadsheet();
    return jsonResponse({ ok: true, message: 'Endpoint and response spreadsheet are available.' });
  } catch (error) {
    console.error(error.stack || error);
    return jsonResponse({ ok: false, message: 'Cannot open the response spreadsheet. Check its ID and script access.' });
  }
}

// Receive one JSON response from the member questionnaire.
function doPost(e) {
  try {
    // Read the JSON text sent by the website and turn it into a JavaScript object.
    var data = JSON.parse(e.postData.contents);

    // Keep the response columns explicit and put approval in column J and map consent in column K.
    var headers = [
      'submittedAt', 'firstName', 'lastInitial', 'grade', 'specialty',
      'interestLevel', 'firstChoiceRegion', 'secondChoiceRegion', 'whyInterested', 'approved', 'listingConsent'
    ];

    // Require the basic fields and confirmed consent before saving a response.
    if (!data.firstName || !data.lastInitial || !data.grade || !data.specialty ||
        !data.firstChoiceRegion || !data.secondChoiceRegion || data.consent !== true ||
        !(Number(data.interestLevel) >= 1 && Number(data.interestLevel) <= 5) ||
        String(data.whyInterested || '').length > 300 ||
        data.firstChoiceRegion === data.secondChoiceRegion) {
      return jsonResponse({ ok: false, message: 'Required fields are missing.' });
    }

    // Open the exact spreadsheet instead of relying on an active editor session.
    var spreadsheet = getResponseSpreadsheet();
    var sheet = spreadsheet.getSheetByName('Responses');
    if (!sheet) sheet = spreadsheet.insertSheet('Responses');
    if (sheet.getLastRow() === 0) sheet.appendRow(headers);
    // Sheets made before map consent existed have ten columns; add the new header.
    if (sheet.getMaxColumns() < headers.length) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
    }
    var lastHeader = sheet.getRange(1, headers.length);
    if (lastHeader.getValue() === '') lastHeader.setValue(headers[headers.length - 1]);
    var currentHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (headers.some(function (header, index) { return currentHeaders[index] !== header; })) {
      throw new Error('Responses headers must be: ' + headers.join(', '));
    }

    // Interview consent is validated above but not stored; approval is blank until reviewed.
    // Anything other than a clear yes to the public map is saved as 'no'.
    var row = [
      data.submittedAt || '', data.firstName, data.lastInitial, data.grade, data.specialty,
      data.interestLevel, data.firstChoiceRegion, data.secondChoiceRegion, data.whyInterested, '',
      data.listingConsent === true ? 'yes' : 'no'
    ].map(asPlainText);
    sheet.appendRow(row);
    SpreadsheetApp.flush();

    // Tell the website the submission was accepted.
    return jsonResponse({ ok: true });
  } catch (error) {
    // Keep details in Apps Script Executions, not in the public response.
    console.error(error.stack || error);
    return jsonResponse({ ok: false, message: 'Could not save this response.' });
  }
}

// Sheets can run text starting with =, +, - or @ as a formula. A leading apostrophe
// tells Sheets to keep the answer as plain text.
function asPlainText(value) {
  if (typeof value === 'number') return value;
  var text = String(value === null || value === undefined ? '' : value);
  return /^\s*[=+\-@]/.test(text) ? "'" + text : text;
}

// Open the configured spreadsheet and fail clearly if the setup is incomplete.
function getResponseSpreadsheet() {
  if (!RESPONSE_SPREADSHEET_ID || RESPONSE_SPREADSHEET_ID.indexOf('PASTE_') === 0) {
    throw new Error('Set RESPONSE_SPREADSHEET_ID before deploying this web app.');
  }
  return SpreadsheetApp.openById(RESPONSE_SPREADSHEET_ID);
}

// Format a JSON response for the website and for testing in a browser.
function jsonResponse(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
```

If the form reports that it could not confirm the response, check **Apps Script > Executions** and the `Responses` tab before retrying. Browser cross-origin restrictions can prevent the page from reading an Apps Script response even when a write has already happened, so check the sheet first to avoid duplicate submissions.

The site intentionally does not collect last names, email addresses, phone numbers, or home addresses. Consider limiting retention of response rows and access to the private response sheet. Do not place questionnaire responses in the published member roster.

## Pages

- `index.html`: intro, 3D globe with regional teams, public documents, mission, and the link to the sign-up form.
- `join.html`: validated member-interest form.
- `map.html` and `documents.html`: forward old links to the matching part of `index.html`.

## Look

Colors and type are at the top of `styles.css`. The fonts, Schibsted Grotesk and Source Serif 4, are free to use and stored in `vendor/` with their licenses. The microphone and courthouse pictures in `art/` were made for this project, so they need no credit.

Phase 2 work such as essays, themes, and handbooks is not included.