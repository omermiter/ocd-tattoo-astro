/**
 * Google Apps Script: receives WhatsApp-inquiry rows from the Cloudflare Worker and appends them to this Sheet.
 * Setup is in README.md (same folder). Nothing here is visible to the public: the Web App URL is only known to the Worker,
 * and every request must carry the secret stored in Script Properties.
 */
const SHEET_NAME = 'Inquiries';
const HEADERS = ['Time (Israel)', 'Button', 'Page', 'Language', 'Prefilled message', 'Campaign (utm)', 'Referrer', 'Status', 'Notes'];
const LEAD_SHEET = 'Leads';
const LEAD_HEADERS = ['Time (Israel)', 'Name', 'Phone', 'Email', 'Language', 'Page', 'Privacy policy version', 'Status', 'Notes'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || d.secret !== secret) return out_('forbidden');

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const lead = d.kind === 'lead';
    const sh = sheet_(ss, lead ? LEAD_SHEET : SHEET_NAME, lead ? LEAD_HEADERS : HEADERS);
    const when = Utilities.formatDate(new Date(d.time), 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm:ss');
    if (lead) {
      sh.appendRow([when, d.name, '', d.email, d.lang, d.page, d.privacy_version, 'New', '']);
      // Write the phone as text AFTER appending: Sheets would otherwise turn "0501234567" into the number 501234567.
      sh.getRange(sh.getLastRow(), 3).setNumberFormat('@').setValue(String(d.phone));
      return out_('ok');
    }
    // Status and Notes stay empty for you to fill in (e.g. "Replied", "Booked", "No answer").
    sh.appendRow([when, d.cta, d.page, d.lang, d.message, d.campaign, d.referrer, 'New', '']);
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function sheet_(ss, name, headers) {
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    // Keep phone numbers as text so the leading zero is not dropped (Leads: column C).
    if (name === LEAD_SHEET) sh.getRange('C:C').setNumberFormat('@');
  }
  return sh;
}

function out_(s) { return ContentService.createTextOutput(s); }
