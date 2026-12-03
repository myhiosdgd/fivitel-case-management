
/**
 * FIVITEL SERVICE DESK
 * ĐIỂM KHỞI CHẠY WEB APP
 * Điều hướng các trang và truyền dữ liệu đăng nhập,
 * mã Case sang giao diện HTML.
 */

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};

  // 1. Xác định trang cần mở
  const page = String(params.page || 'login')
    .trim()
    .toLowerCase();

  // 2. Danh sách trang được phép truy cập
  const allowedPages = [
    'home',
    'login',
    'reception',
    'staff',
    'staffcase',
    'manager',
    'track'
  ];

  const selectedPage = allowedPages.includes(page)
    ? page
    : 'home';

  // 3. Nạp đúng file HTML
  const template =
    HtmlService.createTemplateFromFile(selectedPage);

  // 4. Truyền URL Web App
  template.webAppUrl = ScriptApp.getService().getUrl();

  // 5. Truyền token đăng nhập
  template.token = String(params.token || '').trim();

  // 6. Truyền dữ liệu Case
  template.caseId = String(params.caseId || '').trim();
  template.room = String(params.room || '').trim();

  // 7. Truyền điểm đánh giá
  const rate = Number(params.rate);
  template.rate = (rate >= 1 && rate <= 5)
    ? String(Math.round(rate))
    : '';

  // 8. Tiêu đề trang
  const pageTitle = selectedPage === 'staffcase'
    ? 'Chi tiết Case | FIVITEL'
    : (APP_CONFIG.APP_NAME || 'FIVITEL SERVICE DESK');

  // 9. Hiển thị giao diện
  return template.evaluate()
    .setTitle(pageTitle)
    .addMetaTag(
      'viewport',
      'width=device-width, initial-scale=1'
    );
}
