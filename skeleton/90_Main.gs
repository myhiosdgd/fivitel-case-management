/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 90_Main.gs – Điểm vào Web App và điều hướng trang (lớp Client/UI ↔ Backend).
 */

function doGet(e) {
  const params = (e && e.parameter) || {};
  const requested = String(params.page || APP_CONFIG.DEFAULT_PAGE).trim().toLowerCase();
  const page = APP_CONFIG.PAGES[requested] ? requested : APP_CONFIG.DEFAULT_PAGE;

  const template = HtmlService.createTemplateFromFile('page_' + page);
  template.page = page;
  template.pageTitle = APP_CONFIG.PAGES[page].title;
  template.webAppUrl = ScriptApp.getService().getUrl();
  template.room = String(params.room || '').trim();
  template.caseId = String(params.caseId || '').trim();

  return template.evaluate()
    .setTitle(APP_CONFIG.PAGES[page].title + ' | ' + APP_CONFIG.APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Chèn file HTML dùng chung (CSS, thanh điều hướng, chân trang) vào trang.
 * @param {string} name Tên file HTML
 * @param {Object=} vars Biến truyền cho template con, ví dụ { page, webAppUrl }
 */
function include_(name, vars) {
  const t = HtmlService.createTemplateFromFile(name);
  Object.keys(vars || {}).forEach(function (k) { t[k] = vars[k]; });
  return t.evaluate().getContent();
}

/** Giao diện gọi để kiểm tra kết nối tới backend và database. */
function ping() {
  return respond_(function () {
    return {
      app: APP_CONFIG.APP_NAME,
      version: APP_CONFIG.VERSION,
      serverTime: nowText_(),
      sheets: Object.keys(APP_CONFIG.TABLES).map(function (k) { return APP_CONFIG.TABLES[k].name; })
    };
  });
}
