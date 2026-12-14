/**
 * ============================================================================
 * PERSONA 27 — Executive Portfolio & Interactive CV Web App
 * Owner   : Muhammad Amri Imaduddin Al Maghribi
 * Runtime : Google Apps Script (V8)
 * ============================================================================
 * Cara Deploy:
 * 1. Buka https://script.google.com -> New Project.
 * 2. Paste kode ini ke file `Code.gs`.
 * 3. Buat file HTML baru bernama persis `Index` (File -> + -> HTML -> `Index`).
 * 4. Paste seluruh kode HTML ke `Index.html`.
 * 5. Klik Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone.
 */

/**
 * Konfigurasi opsional backend untuk menerima pesan dari form Contact.
 * Isi NOTIFICATION_EMAIL dengan email Anda agar pesan form langsung terkirim ke inbox.
 * Isi SPREADSHEET_ID (opsional) jika ingin mencatat pesan masuk ke Google Sheets.
 */
const SERVER_CONFIG = {
  APP_TITLE: 'Amri Imaduddin — Facility Management Manager & Civil Engineer',
  NOTIFICATION_EMAIL: 'amriimaduddin@gmail.com',
  SPREADSHEET_ID: '1ELZg0nKGUsSEam4a57AV_cE77-1-75t8KzyWyao5Oqg',     // Opsional: ID Google Spreadsheet untuk log pesan kontak
  SHEET_NAME: 'Contact_Messages'
};

/**
 * Entry point HTTP GET untuk merender Index.html sebagai Web App responsif.
 * @param {GoogleAppsScript.Events.DoGet} e
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet(e) {
  try {
    const template = HtmlService.createTemplateFromFile('Index');
    const output = template.evaluate()
      .setTitle(SERVER_CONFIG.APP_TITLE)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=5.0')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);

    return output;
  } catch (error) {
    Logger.log('doGet Error: ' + error.toString());
    return HtmlService.createHtmlOutput(
      '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:40px;">' +
      '<h2>Application Initialization Error</h2>' +
      '<p>Pastikan file HTML bernama persis <code>Index.html</code> ada di project Google Apps Script Anda.</p>' +
      '<pre>' + error.toString() + '</pre></body></html>'
    );
  }
}

/**
 * Helper opsional jika suatu saat ingin menyisipkan partial HTML via <?!= include('file') ?>.
 * @param {string} filename
 * @returns {string}
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Mengembalikan metadata server ringan untuk verifikasi koneksi GAS dari sisi klien.
 * @returns {Object}
 */
function getServerMeta() {
  return {
    status: 'connected',
    runtime: 'Google Apps Script Web App',
    timestamp: new Date().toISOString(),
    timezone: Session.getScriptTimeZone() || 'Asia/Jakarta'
  };
}

/**
 * Menerima pengiriman form kontak dari klien (Index.html).
 * - Memvalidasi input dasar.
 * - Mengirim notifikasi email ke pemilik CV (jika izin MailApp aktif).
 * - Menyimpan log ke Google Sheets (jika SPREADSHEET_ID diisi).
 *
 * @param {{name: string, email: string, subject: string, message: string}} payload
 * @returns {{ok: boolean, message: string, timestamp: string}}
 */
function submitContactMessage(payload) {
  try {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Payload data tidak valid.');
    }

    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim();
    const subject = String(payload.subject || 'Portfolio Inquiry').trim();
    const message = String(payload.message || '').trim();

    if (!name || !email || !message) {
      return {
        ok: false,
        message: 'Mohon lengkapi nama, alamat email, dan isi pesan Anda.',
        timestamp: new Date().toISOString()
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        ok: false,
        message: 'Format alamat email tidak valid.',
        timestamp: new Date().toISOString()
      };
    }

    const timestamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss z');

    // 1. Opsional: Log pesan ke Google Sheets jika SPREADSHEET_ID dikonfigurasi
    if (SERVER_CONFIG.SPREADSHEET_ID) {
      try {
        const ss = SpreadsheetApp.openById(SERVER_CONFIG.SPREADSHEET_ID);
        let sheet = ss.getSheetByName(SERVER_CONFIG.SHEET_NAME);
        if (!sheet) {
          sheet = ss.insertSheet(SERVER_CONFIG.SHEET_NAME);
          sheet.appendRow(['Timestamp', 'Name', 'Email', 'Subject', 'Message']);
          sheet.getRange(1, 1, 1, 5).setFontWeight('bold');
        }
        sheet.appendRow([timestamp, name, email, subject, message]);
      } catch (sheetErr) {
        Logger.log('Spreadsheet log warning: ' + sheetErr.toString());
      }
    }

    // 2. Kirim notifikasi email ke pemilik portofolio
    const recipient = SERVER_CONFIG.NOTIFICATION_EMAIL || Session.getEffectiveUser().getEmail();
    if (recipient) {
      try {
        const mailSubject = '[Portfolio Inquiry] ' + subject + ' — dari ' + name;
        const plainBody =
          'Anda menerima pesan baru melalui website portofolio PERSONA 27:\n\n' +
          'Waktu   : ' + timestamp + '\n' +
          'Nama    : ' + name + '\n' +
          'Email   : ' + email + '\n' +
          'Subjek  : ' + subject + '\n\n' +
          'Pesan:\n' + message + '\n';

        MailApp.sendEmail({
          to: recipient,
          replyTo: email,
          subject: mailSubject,
          body: plainBody
        });
      } catch (mailErr) {
        Logger.log('MailApp notification warning: ' + mailErr.toString());
      }
    }

    return {
      ok: true,
      message: 'Message received. Thank you for reaching out — I will respond shortly.',
      timestamp: timestamp
    };
  } catch (err) {
    Logger.log('submitContactMessage Error: ' + err.toString());
    return {
      ok: false,
      message: 'Unable to send message right now. Please use direct email or LinkedIn.',
      timestamp: new Date().toISOString()
    };
  }
}
