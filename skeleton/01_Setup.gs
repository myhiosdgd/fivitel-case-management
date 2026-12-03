/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 01_Setup.gs – Khởi tạo database (migration) và kiểm tra môi trường.
 *
 * Chạy trong trình soạn Apps Script (nút Chạy), không gọi từ giao diện web.
 *   1. setupDatabase()  – tạo 7 sheet, ghi tiêu đề cột, nạp trọng số mặc định.
 *   2. healthCheck()    – bằng chứng "môi trường chạy được" cho Environment Readiness Review.
 */

/**
 * Migration: tạo sheet còn thiếu, ghi tiêu đề, bổ sung cột còn thiếu ở sheet đã có.
 * Chạy lại nhiều lần vẫn an toàn: không xóa dữ liệu, không ghi đè cột đã có.
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const log = [];

  Object.keys(APP_CONFIG.TABLES).forEach(function (key) {
    const table = APP_CONFIG.TABLES[key];
    let sheet = ss.getSheetByName(table.name);

    if (!sheet) {
      sheet = ss.insertSheet(table.name);
      sheet.getRange(1, 1, 1, table.headers.length).setValues([table.headers]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, table.headers.length).setFontWeight('bold');
      log.push('Tạo sheet ' + table.name + ' (' + table.headers.length + ' cột)');
      return;
    }

    const lastCol = Math.max(sheet.getLastColumn(), 1);
    const current = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
    const missing = table.headers.filter(function (h) { return current.indexOf(h) === -1; });
    if (missing.length) {
      sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
      log.push('Bổ sung ' + missing.length + ' cột cho ' + table.name + ': ' + missing.join(', '));
    } else {
      log.push('Giữ nguyên ' + table.name);
    }
  });

  // ASSIGNMENT_WEIGHT: nạp 5 tiêu chí nếu sheet còn trống
  const weightSheet = ss.getSheetByName(APP_CONFIG.TABLES.ASSIGN_CONFIG.name);
  if (weightSheet.getLastRow() < 2) {
    const today = Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'dd/MM/yyyy');
    const rows = APP_CONFIG.DEFAULT_WEIGHTS.map(function (w) {
      return [w[0], w[1], w[2], '', 'Hệ thống', today];
    });
    weightSheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
    log.push('Nạp ' + rows.length + ' trọng số phân công mặc định (tổng 100)');
  }

  console.log(log.join('\n'));
  return log;
}

/**
 * Kiểm tra môi trường: sheet, cột, Script Properties, quyền Gmail, URL Web App.
 * Kết quả in ra Nhật ký thực thi; chụp màn hình lưu vào tests/evidence/.
 */
function healthCheck() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const checks = [];
  const add = function (name, ok, detail, infoOnly) {
    checks.push({ name: name, ok: ok, detail: detail || '', infoOnly: !!infoOnly });
  };

  // 1. Database
  Object.keys(APP_CONFIG.TABLES).forEach(function (key) {
    const table = APP_CONFIG.TABLES[key];
    const sheet = ss.getSheetByName(table.name);
    if (!sheet) {
      add('Sheet ' + table.name, false, 'chưa có – chạy setupDatabase()');
      return;
    }
    const header = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String);
    const missing = table.headers.filter(function (h) { return header.indexOf(h) === -1; });
    add('Sheet ' + table.name, missing.length === 0,
      missing.length ? 'thiếu cột: ' + missing.join(', ') : (sheet.getLastRow() - 1) + ' dòng dữ liệu');
  });

  // 2. Trọng số phân công tổng 100
  const weights = readTable_('ASSIGN_CONFIG');
  const total = weights.reduce(function (s, r) { return s + Number(r['Trọng số'] || 0); }, 0);
  add('Trọng số phân công', total === 100, 'tổng = ' + total);

  // 3. Script Properties
  const props = PropertiesService.getScriptProperties();
  APP_CONFIG.REQUIRED_PROPERTIES.forEach(function (p) {
    const v = props.getProperty(p);
    add('Script Property ' + p, !!v && v.length >= 32, v ? 'đã đặt' : 'chưa đặt');
  });

  // 4. Dịch vụ ngoài (Gmail) – chỉ đọc hạn mức, không gửi thư
  try {
    add('Gmail (MailApp)', true, 'còn ' + MailApp.getRemainingDailyQuota() + ' email/ngày');
  } catch (e) {
    add('Gmail (MailApp)', false, 'chưa cấp quyền: ' + e.message);
  }

  // 5. Web App – chỉ để tham khảo: getUrl() trả rỗng khi dự án chưa có bản triển khai,
  //    điều này không chặn môi trường Development.
  const url = ScriptApp.getService().getUrl();
  add('Web App URL', !!url, url || 'chưa có bản triển khai web app (không bắt buộc ở môi trường Development)', true);

  const required = checks.filter(function (c) { return !c.infoOnly; });
  const passed = required.filter(function (c) { return c.ok; }).length;
  const report = [
    APP_CONFIG.APP_NAME + ' – ' + APP_CONFIG.VERSION,
    'Thời điểm: ' + Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss'),
    'Kết quả: ' + passed + '/' + required.length + ' mục bắt buộc đạt',
    ''
  ].concat(checks.map(function (c) {
    const tag = c.ok ? '[OK]   ' : (c.infoOnly ? '[INFO] ' : '[FAIL] ');
    return tag + c.name + ' – ' + c.detail;
  }));

  console.log(report.join('\n'));
  return { passed: passed, total: required.length, checks: checks };
}
