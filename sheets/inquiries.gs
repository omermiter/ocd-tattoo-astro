/**
 * Google Apps Script: receives WhatsApp-inquiry rows from the Cloudflare Worker and appends them to this Sheet.
 * Setup is in README.md (same folder). Nothing here is visible to the public: the Web App URL is only known to the Worker,
 * and every request must carry the secret stored in Script Properties.
 */
const SHEET_NAME = 'Inquiries';
const HEADERS = ['Time (Israel)', 'Button', 'Page', 'Language', 'Prefilled message', 'Campaign (utm)', 'Referrer', 'Status', 'Notes'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || d.secret !== secret) return out_('forbidden');

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    }
    const when = Utilities.formatDate(new Date(d.time), 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm:ss');
    // Status and Notes stay empty for you to fill in (e.g. "Replied", "Booked", "No answer").
    sh.appendRow([when, d.cta, d.page, d.lang, d.message, d.campaign, d.referrer, 'New', '']);
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function out_(s) { return ContentService.createTextOutput(s); }
