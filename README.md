# SIFT Project

A four-page static website for a high-school anti-corruption interviewing project. It uses plain HTML, CSS, vanilla JavaScript, and D3.js for the map; there is no build step or framework.

## Run locally

The pages load JSON with `fetch`, so open the folder through a local HTTP server rather than directly as `file://`.

1. Open a terminal in this project folder.
2. Run `python -m http.server 8000`.
3. Visit `http://localhost:8000`.

Stop the server with Ctrl+C. You can also use any static file server.

## Edit mission content

All mission-page copy, including section labels and the call to action, is in `data/content.json`.

## Region data and map

- `data/regions.json` defines each region's `id`, `name`, `color`, placeholder `description`, ISO alpha-3 `countries`, `historyOverview`, and `interviewees`.
- Country codes match the `ISO_A3` property in `data/countries.geojson`. To change a region's coverage, edit its `countries` array in `data/regions.json`; use only codes present in the local GeoJSON. A country should be assigned to only one region.
- The map uses Natural Earth 1:50m boundaries stored locally in `data/countries.geojson`, so the boundary file is not downloaded at runtime. D3.js itself loads from its CDN.
- Region descriptions, history text, Google Doc URLs, interviewee names, roles, statuses, and notes URLs are placeholders. Replace them with reviewed content and real document links before publishing. Interview status values should be `Not started`, `Scheduled`, or `Completed`.
- The map never substitutes sample names when the public roster is blank or unavailable. The public CSV region column should use the region `id` (for example `north-africa`) or the displayed region name.

## Documents page

`documents.html` lists the entries in `data/documents.json`. Visitors can search and filter by region and type. The entries there now are samples with no files behind them.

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

1. Create a Google Sheet with a `Responses` tab and a `Public` tab. Set the `Responses` headers in this exact order: `submittedAt`, `firstName`, `lastInitial`, `grade`, `specialty`, `interestLevel`, `firstChoiceRegion`, `secondChoiceRegion`, `whyInterested`, `approved`. This puts `firstName` in column B and `approved` in column J. If you already have response rows, move the existing values into this column order before using the updated script. Consent is checked by the script but is not saved in the response row.
2. In the response spreadsheet, choose **Extensions > Apps Script** and paste the script below into the editor. Set `RESPONSE_SPREADSHEET_ID` to the ID in that spreadsheet's URL (the text between `/d/` and `/edit`).
3. In Apps Script, choose **Deploy > New deployment > Web app**. Set **Execute as** to your account and select an access level that permits your intended student users to submit. Review your school’s privacy rules before making the deployment available. Authorize and deploy it.
4. Open the deployed `/exec` URL in a browser. The health check should return JSON with `"ok": true`. If it returns `"ok": false`, verify the spreadsheet ID and that the deployment owner can edit that spreadsheet.
5. After changing Apps Script code, update the deployment to a **New version** in **Deploy > Manage deployments**. Copy its web app URL ending in `/exec` into `CONFIG.FORM_ENDPOINT` at the top of `app.js` if the URL changed.
6. On the `Public` tab, set the four headers in cells A1:D1 to `firstName`, `lastInitial`, `specialty`, and `region1`. Add these formulas in row 2:
   - A2: `=IFNA(FILTER(Responses!B2:B, Responses!J2:J="yes"), "")` — copies first names from column B only for rows approved with `yes` in column J.
   - B2: `=IFNA(FILTER(Responses!C2:C, Responses!J2:J="yes"), "")` — copies each approved member's last initial from column C.
   - C2: `=IFNA(FILTER(Responses!E2:E, Responses!J2:J="yes"), "")` — copies each approved member's specialty from column E.
   - D2: `=IFNA(FILTER(Responses!G2:G, Responses!J2:J="yes"), "")` — copies each approved member's first-choice region from column G. All four formulas return a blank instead of an error when no matching rows exist.
7. Publish the `Public` tab as CSV: choose **File > Share > Publish to web**, select only `Public` and **Comma-separated values (.csv)**, then publish. Put the resulting CSV URL in `CONFIG.MEMBERS_CSV_URL` in `app.js`. This keeps grades, interest levels, second-choice regions, questionnaire answers, and consent records private. The map counts only members included by the approval-filtered public tab.

The roster CSV must have a header row with `firstName`, `lastInitial`, `specialty`, and `region1`. Region values may be the region id (for example `south-america`) or its displayed name. If the roster URL is blank, still a placeholder, empty, or unavailable, each selected region shows `No members yet.` and a `0 of 3 spots filled` capacity indicator.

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

    // Keep the response columns explicit and put approval in column J.
    var headers = [
      'submittedAt', 'firstName', 'lastInitial', 'grade', 'specialty',
      'interestLevel', 'firstChoiceRegion', 'secondChoiceRegion', 'whyInterested', 'approved'
    ];

    // Require the basic fields and confirmed consent before saving a response.
    if (!data.firstName || !data.lastInitial || !data.grade || !data.specialty ||
        !data.firstChoiceRegion || !data.secondChoiceRegion || data.consent !== true ||
        Number(data.interestLevel) < 1 || Number(data.interestLevel) > 5 ||
        String(data.whyInterested || '').length > 300 ||
        data.firstChoiceRegion === data.secondChoiceRegion) {
      return jsonResponse({ ok: false, message: 'Required fields are missing.' });
    }

    // Open the exact spreadsheet instead of relying on an active editor session.
    var spreadsheet = getResponseSpreadsheet();
    var sheet = spreadsheet.getSheetByName('Responses');
    if (!sheet) sheet = spreadsheet.insertSheet('Responses');
    if (sheet.getLastRow() === 0) sheet.appendRow(headers);
    var currentHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (headers.some(function (header, index) { return currentHeaders[index] !== header; })) {
      throw new Error('Responses headers must be: ' + headers.join(', '));
    }

    // Consent is validated above but not stored; approval is blank until reviewed.
    var row = [
      data.submittedAt || '', data.firstName, data.lastInitial, data.grade, data.specialty,
      data.interestLevel, data.firstChoiceRegion, data.secondChoiceRegion, data.whyInterested, ''
    ];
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

- `index.html`: editable mission, process, end product, and standards.
- `join.html`: validated member-interest form.
- `map.html`: zoomable, pannable Natural Earth map and regional member/interview details.
- `documents.html`: searchable list of public interviews and research.

Phase 2 work such as essays, themes, and handbooks is not included.