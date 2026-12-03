/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 10_Repository.gs – Lớp truy cập dữ liệu (Data Access).
 *
 * Mọi service chỉ đọc/ghi Google Sheets qua các hàm ở đây, không gọi SpreadsheetApp trực tiếp.
 * Một dòng sheet được trả về dạng object { 'Tên cột': giá trị, _row: số dòng }.
 */

function getTable_(key) {
  const table = APP_CONFIG.TABLES[key];
  if (!table) throw new Error('Không có bảng ' + key + ' trong APP_CONFIG.TABLES');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(table.name);
  if (!sheet) throw new Error('Thiếu sheet "' + table.name + '". Hãy chạy setupDatabase().');
  return { table: table, sheet: sheet };
}

function getHeaders_(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
}

/** Đọc toàn bộ bảng thành mảng object. */
function readTable_(key) {
  const t = getTable_(key);
  const lastRow = t.sheet.getLastRow();
  if (lastRow < 2) return [];
  const headers = getHeaders_(t.sheet);
  const values = t.sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values.map(function (r, i) {
    const o = { _row: i + 2 };
    headers.forEach(function (h, c) { o[h] = r[c]; });
    return o;
  });
}

/** Tìm một dòng theo khóa chính của bảng (cột key trong APP_CONFIG). */
function findByKey_(key, value) {
  const t = getTable_(key);
  if (!t.table.key) throw new Error('Bảng ' + key + ' không có khóa chính');
  const target = String(value).trim();
  return readTable_(key).filter(function (r) {
    return String(r[t.table.key]).trim() === target;
  })[0] || null;
}

/** Thêm một dòng; cột không có trong object để trống. */
function appendRow_(key, obj) {
  const t = getTable_(key);
  const headers = getHeaders_(t.sheet);
  const row = headers.map(function (h) { return obj[h] !== undefined ? obj[h] : ''; });
  t.sheet.appendRow(row);
  return t.sheet.getLastRow();
}

/** Cập nhật một số cột của dòng có khóa = value. */
function updateByKey_(key, value, fields) {
  const found = findByKey_(key, value);
  if (!found) throw new Error('Không tìm thấy ' + value + ' trong ' + key);
  const t = getTable_(key);
  const headers = getHeaders_(t.sheet);
  Object.keys(fields).forEach(function (h) {
    const c = headers.indexOf(h);
    if (c === -1) throw new Error('Sheet ' + t.table.name + ' không có cột "' + h + '"');
    t.sheet.getRange(found._row, c + 1).setValue(fields[h]);
  });
  return found._row;
}

/**
 * CASE_HISTORY chỉ thêm, không sửa/xóa (FR-07, NFR-04).
 * Mọi service ghi lịch sử qua hàm này.
 */
function appendHistory_(caseId, statusCode, actionType, actor, detail) {
  const id = 'HIS-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase();
  appendRow_('HISTORY', {
    'History_ID': id,
    'Case_ID': caseId,
    'Status_Code': statusCode,
    'Action_Type': actionType,
    'Actor': actor,
    'Action_At': Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss'),
    'Action_Detail': detail || ''
  });
  return id;
}
