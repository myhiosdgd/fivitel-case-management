
/**
 * FIVITEL SERVICE DESK
 * 
 * Kết nối và thao tác với Google Sheets
 */


/* ==========================================
   1. KẾT NỐI GOOGLE SPREADSHEET
========================================== */

function getSpreadsheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error(
      'Không tìm thấy Google Sheets. ' +
      'Hãy mở Apps Script từ file Google Sheets FIVITEL.'
    );
  }

  return ss;
}


/* ==========================================
   2. LẤY SHEET THEO TÊN
========================================== */

function getSheet_(sheetName) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);

  if (!sheet) {
    throw new Error(
      'Không tìm thấy sheet "' + sheetName + '". ' +
      'Vui lòng kiểm tra lại tên tab trong Google Sheets.'
    );
  }

  return sheet;
}


/* ==========================================
   3. ĐỌC DỮ LIỆU DƯỚI DẠNG OBJECT
========================================== */

function getRowsAsObjects_(sheetName) {
  const sheet = getSheet_(sheetName);
  const values = sheet.getDataRange().getValues();

  if (values.length < 2) return [];

  const headers = values[0].map(function (header) {
    return String(header).trim();
  });

  return values.slice(1)
    .filter(function (row) {
      return row.some(function (cell) {
        return cell !== '' && cell !== null;
      });
    })
    .map(function (row) {
      const item = {};

      headers.forEach(function (header, index) {
        if (header) {
          item[header] = row[index];
        }
      });

      return item;
    });
}


/* ==========================================
   4. KIỂM TRA CẤU TRÚC DATABASE
========================================== */

function checkDatabaseStructure() {

  const requiredHeaders = {

    Cases: [
      'Mã Case',
      'Phòng',
      'Khách',
      'Số điện thoại',
      'Email',
      'Người tạo',
      'Loại Case',
      'Nhóm vấn đề',
      'Trạng thái',
      'Bộ phận phụ trách',
      'Người phụ trách',
      'Tạo lúc',
      'Hạn SLA',
      'Hoàn tất lúc',
      'Đánh giá',
      'Góp ý',
      'Mô tả',
      'Kết quả xử lý'
    ],

    Accounts: [
      'Tên đăng nhập',
      'Mật khẩu (đã mã hóa)',
      'Vai trò',
      'Mã nhân viên',
      'Họ tên',
      'Gmail'
    ],

    Config_SLA: [
      'Loại Case',
      'Nhóm vấn đề',
      'Mức độ ưu tiên',
      'SLA (giờ)',
      'Bộ phận phụ trách',
      'Trạng thái áp dụng',
      'Ghi chú'
    ]

  };

  const report = [];

  Object.keys(requiredHeaders).forEach(function (sheetName) {

    const sheet = getSheet_(sheetName);
    const lastColumn = sheet.getLastColumn();

    const actualHeaders = lastColumn > 0
      ? sheet.getRange(1, 1, 1, lastColumn)
          .getDisplayValues()[0]
          .map(function (header) {
            return String(header).trim();
          })
      : [];

    const missing = requiredHeaders[sheetName].filter(
      function (header) {
        return actualHeaders.indexOf(header) === -1;
      }
    );

    report.push({
      sheet: sheetName,
      status: missing.length === 0 ? 'OK' : 'THIẾU CỘT',
      missingHeaders: missing
    });

  });

  console.log(JSON.stringify(report, null, 2));

  return report;
}


/* ==========================================
   5. NÂNG CẤP DATABASE THEO BÁO CÁO (chạy MỘT LẦN)
   Chạy hàm setupPhanHeV2 trong Apps Script Editor.
========================================== */

function addColumnsIfMissing_(sheet, names) {
  const added = [];
  names.forEach(function (n) {
    const lastCol = Math.max(sheet.getLastColumn(), 1);
    const headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (h) { return String(h).trim(); });
    if (headers.indexOf(n) === -1) {
      // cột trống có thể còn quy tắc xác thực cũ -> xóa trước khi thêm tiêu đề
      sheet.getRange(1, lastCol + 1, sheet.getMaxRows(), 1).clearDataValidations();
      sheet.getRange(1, lastCol + 1).setValue(n); added.push(n);
    }
  });
  return added;
}

function setupAssignConfigSheet_() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.ASSIGN_CONFIG);
  if (sheet) return sheet;
  sheet = ss.insertSheet(APP_CONFIG.SHEETS.ASSIGN_CONFIG);
  const rows = [['Mã tiêu chí', 'Tiêu chí', 'Trọng số', 'Cách tính', 'Cập nhật bởi', 'Cập nhật lúc'],
    ['T', 'Tải công việc hiện tại', 30, '1 − số Case đang mở / tải tối đa', 'Hệ thống', new Date()],
    ['R', 'Thời gian rảnh', 25, 'min(số phút rảnh / 60, 1)', 'Hệ thống', new Date()],
    ['K', 'Kỹ năng phù hợp', 20, '1 kỹ năng chính, 0,5 kỹ năng phụ, 0 không có', 'Hệ thống', new Date()],
    ['H', 'Hiệu suất 30 ngày', 15, 'trung bình (tỷ lệ đúng hạn, CSAT/5); nhân viên mới 0,7', 'Hệ thống', new Date()],
    ['V', 'Vị trí / khu vực', 10, '1 cùng tầng, 0,5 tầng kề, 0 xa', 'Hệ thống', new Date()]];
  sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
  return sheet;
}

function setupPhanHeV2() {
  const report = {};
  const ss = getSpreadsheet_();

  // 1. Cases: thêm cột, đổi trạng thái cũ, điền mức ưu tiên
  const cases = getSheet_(APP_CONFIG.SHEETS.CASES);
  report.casesAdded = addColumnsIfMissing_(cases, APP_CONFIG.CASE_EXTRA_COLUMNS);
  const rules = getActiveSLARules_();
  const cv = cases.getDataRange().getValues();
  const ch = cv[0].map(function (h) { return String(h).trim(); });
  let fixedStatus = 0, fixedPriority = 0;
  for (let i = 1; i < cv.length; i++) {
    if (!String(cv[i][ch.indexOf('Mã Case')] || '').trim()) continue;
    if (String(cv[i][ch.indexOf('Trạng thái')]).trim() === 'Chờ khách phản hồi') {
      cases.getRange(i + 1, ch.indexOf('Trạng thái') + 1).setValue(APP_CONFIG.CASE_STATUS.WAITING_CONFIRMATION); fixedStatus++;
    }
    const pc = ch.indexOf('Mức độ ưu tiên');
    if (pc !== -1 && !String(cv[i][pc] || '').trim()) {
      const rule = rules.find(function (r) {
        return String(r['Loại Case']).trim() === String(cv[i][ch.indexOf('Loại Case')]).trim() &&
          String(r['Nhóm vấn đề']).trim() === String(cv[i][ch.indexOf('Nhóm vấn đề')]).trim();
      });
      cases.getRange(i + 1, pc + 1).setValue(rule && rule['Mức độ ưu tiên'] ? rule['Mức độ ưu tiên'] : 'Bình thường'); fixedPriority++;
    }
  }
  report.casesStatusFixed = fixedStatus; report.casesPriorityFilled = fixedPriority;

  // 2. Accounts: cột khóa tài khoản; Admin -> Manager (MVP không có Admin)
  const acc = getSheet_(APP_CONFIG.SHEETS.ACCOUNTS);
  report.accountsAdded = addColumnsIfMissing_(acc, ['Trạng thái tài khoản', 'Số lần đăng nhập sai', 'Khóa đến']);
  const av = acc.getDataRange().getValues();
  const ah = av[0].map(function (h) { return String(h).trim(); });
  let admins = 0;
  for (let i = 1; i < av.length; i++) {
    if (!String(av[i][ah.indexOf('Tên đăng nhập')] || '').trim()) continue;
    if (String(av[i][ah.indexOf('Vai trò')]).trim().toUpperCase() === 'ADMIN') { acc.getRange(i + 1, ah.indexOf('Vai trò') + 1).setValue('Manager'); admins++; }
    if (!String(av[i][ah.indexOf('Trạng thái tài khoản')] || '').trim()) acc.getRange(i + 1, ah.indexOf('Trạng thái tài khoản') + 1).setValue('Hoạt động');
  }
  report.adminToManager = admins;

  // 3. NhanVien: Khu vực, Cấp độ (Thử việc / Chính thức)
  const nv = getSheet_(APP_CONFIG.SHEETS.NHAN_VIEN);
  report.staffAdded = addColumnsIfMissing_(nv, ['Kỹ năng', 'Cấp độ', 'Khu vực', 'Kinh nghiệm (năm)', 'Tải tối đa (Case)']);
  const nvv = nv.getDataRange().getValues();
  const nh = nvv[0].map(function (h) { return String(h).trim(); });
  let levels = 0;
  // Danh sách Cấp độ cũ (Trưởng ca / Nhân viên / Thử việc) -> chỉ còn Thử việc / Chính thức
  const lvCol = nh.indexOf('Cấp độ') + 1;
  const lvRange = nv.getRange(2, lvCol, Math.max(nv.getMaxRows() - 1, 1), 1);
  lvRange.clearDataValidations();
  for (let i = 1; i < nvv.length; i++) {
    if (!String(nvv[i][nh.indexOf('Mã nhân viên')] || '').trim()) continue;
    const lv = String(nvv[i][nh.indexOf('Cấp độ')] || '').trim();
    if (lv !== 'Thử việc' && lv !== 'Chính thức') { nv.getRange(i + 1, nh.indexOf('Cấp độ') + 1).setValue('Chính thức'); levels++; }
  }
  lvRange.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['Thử việc', 'Chính thức'], true)
    .setAllowInvalid(false)
    .setHelpText('Chỉ chọn Thử việc hoặc Chính thức. Thử việc không nhận Case Khiếu nại / Khẩn cấp.')
    .build());
  report.staffLevelSet = levels;

  // 4. Config_SLA: Kỹ năng yêu cầu, điền SLA còn trống theo mức ưu tiên
  const sla = getSheet_(APP_CONFIG.SHEETS.SLA);
  report.slaAdded = addColumnsIfMissing_(sla, ['Kỹ năng yêu cầu']);
  const sv = sla.getDataRange().getValues();
  const sh = sv[0].map(function (h) { return String(h).trim(); });
  const defaults = { 'khẩn cấp': 0.5, 'cao': 1, 'bình thường': 2 };
  const filled = [];
  for (let i = 1; i < sv.length; i++) {
    if (!String(sv[i][sh.indexOf('Nhóm vấn đề')] || '').trim()) continue;
    const pr = String(sv[i][sh.indexOf('Mức độ ưu tiên')] || '').trim();
    if (!pr) sla.getRange(i + 1, sh.indexOf('Mức độ ưu tiên') + 1).setValue('Bình thường');
    const hours = sv[i][sh.indexOf('SLA (giờ)')];
    if (hours === '' || hours === null || !(Number(hours) > 0)) {
      const v = defaults[(pr || 'bình thường').toLowerCase()] || 2;
      sla.getRange(i + 1, sh.indexOf('SLA (giờ)') + 1).setValue(v);
      filled.push(sv[i][sh.indexOf('Loại Case')] + ' / ' + sv[i][sh.indexOf('Nhóm vấn đề')] + ' = ' + v + ' giờ');
    }
  }
  report.slaFilled = filled;

  // 5. Sheet trọng số phân công
  setupAssignConfigSheet_();
  report.assignConfig = APP_CONFIG.SHEETS.ASSIGN_CONFIG;

  SpreadsheetApp.flush();
  console.log(JSON.stringify(report, null, 2));
  return report;
}



/* =====================================================
   DỮ LIỆU TEST (mã Case bắt đầu bằng FV-TS)
   - taoDuLieuTest(): thêm ~22 Case phủ mọi trạng thái/tình huống
   - xoaDuLieuTest(): xóa toàn bộ Case FV-TS và lịch sử của chúng
   Không gửi email nào.
===================================================== */
const TEST_EMAIL_ = 'khachthu@example.com'; // đổi thành email nhận thử khi chạy

function taoDuLieuTest() {
  const sheet = getSheet_(APP_CONFIG.SHEETS.CASES);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0]
    .map(function (h) { return String(h).trim(); });
  const existing = getRowsAsObjects_(APP_CONFIG.SHEETS.CASES).some(function (r) {
    return String(r['Mã Case'] || '').indexOf('FV-TS') === 0;
  });
  if (existing) throw new Error('Đã có dữ liệu test FV-TS. Chạy xoaDuLieuTest() trước nếu muốn tạo lại.');

  const S = APP_CONFIG.CASE_STATUS;
  const now = Date.now();
  const MIN = 60000;
  const rules = readSLARules_();
  const staff = readStaff_();
  const defaultHours = { 'Khẩn cấp': 0.5, 'Cao': 1, 'Bình thường': 2 };

  function rule(type, group) {
    const r = rules.find(function (x) { return x.type === type && x.group === group; });
    if (!r) throw new Error('Config_SLA không có: ' + type + ' / ' + group);
    return { dept: r.dept, priority: r.priority || 'Bình thường', hours: r.hours || defaultHours[r.priority] || 2 };
  }
  const used = {};
  function pick(dept, prefer) {
    const list = staff.filter(function (s) { return s.dept.toLowerCase() === String(dept).toLowerCase(); });
    if (prefer) {
      const p = list.find(function (s) { return s.name === prefer || s.code === prefer; });
      if (p) return p.name;
    }
    const official = list.filter(function (s) { return s.level.toLowerCase() !== 'thử việc'; });
    const pool = official.length ? official : list;
    if (!pool.length) return '';
    pool.sort(function (a, b) { return (used[a.name] || 0) - (used[b.name] || 0); });
    used[pool[0].name] = (used[pool[0].name] || 0) + 1;
    return pool[0].name;
  }

  // [mã, phòng, khách, loại, nhóm, trạng thái, mô tả, tuỳ chọn]
  const specs = [
    ['TS01', '203', 'Nguyễn Minh Anh', 'Khác', 'Vấn đề khác', S.NEW, 'Cho mình mượn ổ cắm chuyển đổi chuẩn UK để sạc laptop.', { created: 5 }],
    ['TS02', '508', 'Trần Quốc Bảo', 'Khác', 'Vấn đề khác', S.NEW, 'Muốn đặt bánh kem bất ngờ cho vợ lúc 20h tối nay, nhờ khách sạn hỗ trợ.', { created: 40 }],
    ['TS03', '702', 'Emily Carter', 'Sự cố thiết bị', 'Mất điện / sự cố nghiêm trọng', S.PENDING_ASSIGNMENT, 'Phòng mất điện toàn bộ, có mùi khét ở ổ cắm cạnh giường.', { created: 3 }],
    ['TS04', '305', 'Lê Thu Hà', 'Khiếu nại chung', 'Tiếng ồn / thái độ phục vụ', S.PENDING_ASSIGNMENT, 'Phòng bên cạnh mở nhạc lớn từ 23h, đã gọi lễ tân nhưng chưa ai xử lý.', { created: 25 }],
    ['TS05', '410', 'Phạm Gia Huy', 'Yêu cầu dịch vụ', 'Khăn, nước uống, vật dụng bổ sung', S.PENDING_ASSIGNMENT, 'Cần thêm 2 khăn tắm và 4 chai nước suối.', { created: 8 }],
    ['TS06', '412', 'Hoàng Mai Linh', 'Vệ sinh phòng', 'Phòng chưa sạch / cần dọn bổ sung', S.PENDING_ASSIGNMENT, 'Phòng tắm còn tóc và vết nước, nhờ dọn lại.', { created: 12 }],
    ['TS07', '601', 'Võ Đức Thắng', 'Phản hồi ẩm thực', 'Sai món / thiếu món', S.ASSIGNED, 'Gọi phở bò tái nhưng mang lên phở gà, thiếu 1 ly cam ép.', { created: 35, assigned: 20 }],
    ['TS08', '105', 'Kim Ji-woo', 'Yêu cầu dịch vụ', 'Hỗ trợ hành lý', S.ASSIGNED, 'Nhờ mang 3 vali từ sảnh lên phòng giúp mình.', { created: 10, assigned: 5 }],
    ['TS09', '307', 'Đặng Thảo Vy', 'Sự cố thiết bị', 'Điều hòa, tivi, đèn, điện', S.PROCESSING, 'Điều hòa chạy nhưng không mát, đã chỉnh 18 độ.', { created: 30, assigned: 25, startAgoPct: 0.1 }],
    ['TS10', '309', 'Bùi Văn Long', 'Vệ sinh phòng', 'Thay ga giường / khăn', S.PROCESSING, 'Ga giường bị đổ cà phê, nhờ thay mới.', { created: 120, assigned: 115, startAgoPct: 0.85 }],
    ['TS11', '211', 'Ngô Quỳnh Như', 'Sự cố thiết bị', 'Rò rỉ nước / tắc thoát nước', S.PROCESSING, 'Bồn rửa mặt bị tắc, nước tràn ra sàn.', { created: 120, assigned: 110, startAgoPct: 1.3 }],
    ['TS12', '115', 'Michael Brown', 'Hỗ trợ sau lưu trú', 'Thất lạc hành lý/tài sản', S.PROCESSING, 'Đã trả phòng sáng nay, để quên sạc điện thoại và đồng hồ trong ngăn kéo.', { created: 50, assigned: 45, startAgoPct: 0.4 }],
    ['TS13', '801', 'Trịnh Hoài Nam', 'Thanh toán / hóa đơn', 'Yêu cầu hoàn tiền / tranh chấp', S.ASSIGNED, 'Bị trừ tiền 2 lần cho cùng một đêm, đề nghị hoàn lại.', { created: 30, assigned: 10, dept: 'Quản lý', who: 'Ngô Thị Dung' }],
    ['TS14', '402', 'Lý Bảo Ngọc', 'Yêu cầu dịch vụ', 'Khăn, nước uống, vật dụng bổ sung', S.WAITING_CONFIRMATION, 'Xin thêm 1 bộ bàn chải và dao cạo.', { created: 60, assigned: 50, startAgoMin: 40, doneAgo: 10, result: 'Đã mang lên 1 bộ bàn chải, dao cạo và kem đánh răng.' }],
    ['TS15', '306', 'Châu Minh Tú', 'Khiếu nại chung', 'Tiếng ồn / thái độ phục vụ', S.WAITING_CONFIRMATION, 'Nhân viên buồng phòng gõ cửa liên tục lúc 7h dù đã treo biển Không làm phiền.', { created: 120, assigned: 100, startAgoMin: 90, doneAgo: 30, result: 'Đã nhắc nhở nhân viên ca sáng, cập nhật ghi chú phòng không dọn trước 10h.' }],
    ['TS16', '705', 'Sarah Johnson', 'Khiếu nại chung', 'Vấn đề nghiêm trọng / khẩn cấp', S.WAITING_CONFIRMATION, 'Phát hiện rệp trên giường, yêu cầu đổi phòng ngay.', { created: 300, assigned: 290, startAgoMin: 285, doneAgo: 180, result: 'Đã chuyển khách sang phòng 707, phun khử trùng phòng 705, tặng voucher ăn sáng.', dept: 'Quản lý', who: 'Ngô Thị Dung' }],
    ['TS17', '503', 'Đỗ Khánh Linh', 'Phản hồi ẩm thực', 'Đồ ăn, bữa sáng, dịch vụ F&B', S.WAITING_CONFIRMATION, 'Bữa sáng buffet hết món chay từ 8h.', { created: 200, assigned: 190, startAgoMin: 180, doneAgo: 15, rework: 1, result: 'Lần 2: Bếp đã bổ sung 3 món chay và giữ đến 10h.' }],
    ['TS18', '204', 'Phan Thanh Tâm', 'Vệ sinh phòng', 'Thay ga giường / khăn', S.COMPLETED, 'Nhờ thay khăn tắm mới.', { created: 240, assigned: 230, startAgoMin: 225, doneAgo: 200, closedAgo: 120, result: 'Đã thay toàn bộ khăn tắm.', confirm: 'A - Khách hài lòng' }],
    ['TS19', '606', 'David Lee', 'Sự cố thiết bị', 'Điều hòa, tivi, đèn, điện', S.COMPLETED, 'Tivi không vào được kênh quốc tế.', { created: 2000, assigned: 1990, startAgoMin: 1985, doneAgo: 1900, closedAgo: 1800, result: 'Đã dò lại kênh, hướng dẫn khách dùng remote.', confirm: 'A - Khách hài lòng', rating: 5, comment: 'Kỹ thuật đến rất nhanh, cảm ơn!' }],
    ['TS20', '308', 'Hồ Ngọc Diệp', 'Vệ sinh phòng', 'Phòng chưa sạch / cần dọn bổ sung', S.COMPLETED, 'Sàn phòng còn cát, nhờ hút bụi lại.', { created: 400, assigned: 390, startAgoMin: 385, doneAgo: 360, closedAgo: 180, reopen: 2, result: 'Đã hút bụi lại lần 3, lau sàn ban công.', confirm: 'A - Khách hài lòng' }],
    ['TS21', '409', 'Vũ Hải Đăng', 'Phản hồi ẩm thực', 'Sai món / thiếu món', S.COMPLETED, 'Room service giao trễ 50 phút, đồ ăn nguội.', { created: 600, assigned: 590, startAgoMin: 585, doneAgo: 480, closedAgo: 470, result: 'Đã làm lại món và miễn phí đơn hàng.', confirm: 'C - Chưa hài lòng, không cần hỗ trợ thêm', dissatisfied: true, rating: 2, comment: 'Chờ quá lâu.' }],
    ['TS22', '210', 'Mai Phương Thảo', 'Yêu cầu dịch vụ', 'Hỗ trợ thông tin / tiện ích', S.CANCELLED, 'Hỏi giờ mở cửa hồ bơi (khách đã tự tìm được).', { created: 90 }]
  ];

  const rows = [];
  const hist = [];
  specs.forEach(function (sp, i) {
    const o = sp[7];
    const isOther = sp[3] === 'Khác';
    const r = rule(sp[3], sp[4]);
    const dept = isOther ? '' : (o.dept || r.dept);
    const ms = r.hours * 3600000;
    const rec = {
      'Mã Case': 'FV-' + sp[0] + String(1000 + i).slice(1),
      'Phòng': sp[1], 'Khách': sp[2], 'Email': TEST_EMAIL_,
      'Số điện thoại': "'09" + String(10000000 + i * 1234567).slice(0, 8),
      'Người tạo': i % 3 === 0 ? 'Lễ tân - dữ liệu test' : 'Khách hàng',
      'Loại Case': sp[3], 'Nhóm vấn đề': sp[4], 'Trạng thái': sp[5],
      'Bộ phận phụ trách': dept, 'Mức độ ưu tiên': r.priority,
      'Tạo lúc': new Date(now - o.created * MIN), 'Mô tả': sp[6],
      'Số lần xử lý lại': o.rework || 0, 'Số lần mở lại': o.reopen || 0
    };
    if (o.assigned) {
      rec['Người phụ trách'] = o.who || pick(dept);
      rec['Phân công lúc'] = new Date(now - o.assigned * MIN);
    }
    let start = null;
    if (o.startAgoPct !== undefined) start = now - o.startAgoPct * ms;
    if (o.startAgoMin !== undefined) start = now - o.startAgoMin * MIN;
    if (start) {
      rec['Bắt đầu SLA'] = new Date(start);
      rec['Hạn SLA'] = new Date(start + ms);
    }
    if (o.doneAgo !== undefined) rec['Hoàn tất lúc'] = new Date(now - o.doneAgo * MIN);
    if (o.result) rec['Kết quả xử lý'] = o.result;
    if (o.closedAgo !== undefined) {
      rec['Đóng lúc'] = new Date(now - o.closedAgo * MIN);
      rec['Kết quả xác nhận'] = o.confirm || '';
      rec['Không hài lòng'] = o.dissatisfied ? 'Có' : '';
      if (o.dissatisfied) rec['Ghi chú đóng'] = 'Khách phàn nàn thời gian chờ.';
    }
    if (o.rating) { rec['Đánh giá'] = o.rating; rec['Góp ý'] = o.comment || ''; }

    rows.push(headers.map(function (h) { return Object.prototype.hasOwnProperty.call(rec, h) ? rec[h] : ''; }));

    const id = rec['Mã Case'];
    hist.push([id, isOther ? S.NEW : S.PENDING_ASSIGNMENT, 'Tạo Case', rec['Người tạo'], '[TEST] Tạo Case. Bộ phận: ' + (dept || 'chưa xác định')]);
    if (rec['Người phụ trách']) hist.push([id, S.ASSIGNED, 'Phân công', 'Quản lý (test)', '[TEST] Giao cho ' + rec['Người phụ trách']]);
    if (start) hist.push([id, S.PROCESSING, 'Tiếp nhận', rec['Người phụ trách'], '[TEST] Tiếp nhận Case, bắt đầu tính SLA']);
    if (o.rework) hist.push([id, S.PROCESSING, 'Xử lý tiếp', 'Lễ tân (test)', '[TEST] B - Còn cần hỗ trợ, xử lý tiếp']);
    if (o.result) hist.push([id, S.WAITING_CONFIRMATION, 'Gửi kết quả xử lý', rec['Người phụ trách'], '[TEST] Kết quả: ' + o.result]);
    if (o.reopen) hist.push([id, S.PENDING_ASSIGNMENT, 'Mở lại Case', 'Lễ tân (test)', '[TEST] Đã mở lại ' + o.reopen + ' lần']);
    if (o.closedAgo !== undefined) hist.push([id, S.COMPLETED, 'Đóng Case', 'Lễ tân (test)', '[TEST] ' + (o.confirm || '')]);
    if (o.rating) hist.push([id, S.COMPLETED, 'Khách đánh giá', 'Khách hàng', '[TEST] Đánh giá ' + o.rating + '/5']);
    if (sp[5] === S.CANCELLED) hist.push([id, S.CANCELLED, 'Hủy Case', 'Khách hàng', '[TEST] Khách tự hủy yêu cầu.']);
  });

  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
  const hs = staffEnsureHistorySheet_();
  hist.forEach(function (h) { staffAppendHistory_(hs, h[0], h[1], h[2], h[3], h[4]); });
  SpreadsheetApp.flush();
  const msg = 'Đã tạo ' + rows.length + ' Case test (FV-TS…) và ' + hist.length + ' dòng lịch sử. Email khách: ' + TEST_EMAIL_;
  console.log(msg);
  return msg;
}

function xoaDuLieuTest() {
  let removed = 0;
  [[APP_CONFIG.SHEETS.CASES, 'Mã Case'], [APP_CONFIG.SHEETS.HISTORY, 'Case_ID']].forEach(function (p) {
    const sh = getSpreadsheet_().getSheetByName(p[0]);
    if (!sh || sh.getLastRow() < 2) return;
    const values = sh.getDataRange().getValues();
    const col = values[0].map(function (h) { return String(h).trim(); }).indexOf(p[1]);
    if (col === -1) return;
    for (let r = values.length - 1; r >= 1; r--) {
      if (String(values[r][col] || '').indexOf('FV-TS') === 0) { sh.deleteRow(r + 1); removed++; }
    }
  });
  SpreadsheetApp.flush();
  const msg = 'Đã xóa ' + removed + ' dòng dữ liệu test (Cases + Case_History).';
  console.log(msg);
  return msg;
}
