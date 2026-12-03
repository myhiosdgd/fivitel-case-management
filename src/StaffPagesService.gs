
/**
 * FIVITEL SERVICE DESK
 * BACKEND CHO DASHBOARD NHAN VIEN VA CHI TIET CASE
 *
 * Su dung sheet hien tai:
 * Cases, Accounts va sheet moi Case_History.
 *
 * Khong thay the SheetService, SLAService,
 * AssignmentService hoac GuestService.
 */

const STAFF_CONFIG = {
  CASE_SHEET: 'Cases',
  HISTORY_SHEET: 'Case_History',
  STATUS_NEW: 'Mới tiếp nhận',
  STATUS_ASSIGNED: 'Đã phân công',
  STATUS_PROCESSING: 'Đang xử lý',
  STATUS_WAITING: 'Chờ xác nhận hoàn tất',
  STATUS_COMPLETED: 'Hoàn tất',
  STATUS_CANCELLED: 'Đã hủy',

  SESSION_PREFIX: 'FIVITEL_STAFF_SESSION_',
  SESSION_TTL: 21600
};


/* =====================================================
   1. TAO VA KIEM TRA PHIEN DANG NHAP NHAN VIEN
===================================================== */

// ... existing code ...
function createFivitelSession_(account, role) {
  const token =
    Utilities.getUuid().replace(/-/g, '') +
    Utilities.getUuid().replace(/-/g, '');

  const session = {
    username: String(account['Tên đăng nhập'] || '').trim(),
    role: String(role || '').trim().toUpperCase(),
    employeeId: String(account['Mã nhân viên'] || '').trim(),
    name: String(
      account['Họ tên'] || account['Tên đăng nhập'] || ''
    ).trim(),
    email: String(account['Gmail'] || '').trim().toLowerCase()
  };

  if (session.role !== APP_CONFIG.ROLES.STAFF) {
    throw new Error('Chỉ tạo phiên này cho tài khoản nhân viên.');
  }

  if (!session.employeeId && !session.name) {
    throw new Error(
      'Tài khoản nhân viên chưa có Mã nhân viên hoặc Họ tên.'
    );
  }

  CacheService.getScriptCache().put(
    STAFF_CONFIG.SESSION_PREFIX + token,
    JSON.stringify(session),
    STAFF_CONFIG.SESSION_TTL
  );

  return token;
}


function getFivitelStaffSession_(token) {
  token = String(token || '').trim();

  if (!token) {
    throw new Error('Phiên đăng nhập không tồn tại. Vui lòng đăng nhập lại.');
  }

  const cached = CacheService.getScriptCache().get(
    STAFF_CONFIG.SESSION_PREFIX + token
  );

  if (!cached) {
    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  let session;

  try {
    session = JSON.parse(cached);
  } catch (error) {
    throw new Error('Phiên đăng nhập không hợp lệ.');
  }

  if (!session || String(session.role || '').toUpperCase() !== APP_CONFIG.ROLES.STAFF) {
    throw new Error('Tài khoản không có quyền truy cập khu vực nhân viên.');
  }

  return session;
}
// ... existing code ...

function staffLogout(token) {
  token = String(token || '').trim();

  if (token) {
    CacheService.getScriptCache().remove(
      STAFF_CONFIG.SESSION_PREFIX + token
    );
  }

  return {
    success: true,
    message: 'Đã đăng xuất.'
  };
}


/* =====================================================
   2. DOC DU LIEU SHEET CASES
===================================================== */

function staffGetDatabase_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error('Không tìm thấy Google Sheets FIVITEL.');
  }

  return ss;
}


function staffGetSheetData_(sheetName) {
  const sheet = staffGetDatabase_().getSheetByName(sheetName);

  if (!sheet) {
    throw new Error('Không tìm thấy sheet: ' + sheetName);
  }

  const values = sheet.getDataRange().getValues();

  if (!values || values.length < 1) {
    return {
      sheet: sheet,
      headers: [],
      rows: []
    };
  }

  const headers = values[0].map(function(value) {
    return String(value || '').trim();
  });

  const rows = values.slice(1).map(function(row, index) {
    const item = {};

    headers.forEach(function(header, columnIndex) {
      if (header) {
        item[header] = row[columnIndex];
      }
    });

    item._rowNumber = index + 2;
    return item;

  }).filter(function(item) {
    return String(item['Mã Case'] || '').trim() !== '';
  });

  return {
    sheet: sheet,
    headers: headers,
    rows: rows
  };
}


function staffRequireColumn_(headers, columnName) {
  const index = headers.indexOf(columnName);

  if (index === -1) {
    throw new Error(
      'Sheet Cases thiếu cột "' + columnName + '".'
    );
  }

  return index;
}


function staffNormalize_(value) {
  return String(value == null ? '' : value)
    .trim()
    .toLowerCase();
}


function staffToDate_(value) {
  if (!value) return null;

  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }

  const date = new Date(value);

  return isNaN(date.getTime()) ? null : date;
}


function staffFormatDate_(value) {
  const date = staffToDate_(value);

  if (!date) return '';

  return Utilities.formatDate(
    date,
    APP_CONFIG.TIMEZONE || Session.getScriptTimeZone(),
    'dd/MM/yyyy HH:mm'
  );
}


/* =====================================================
   3. KIEM TRA CASE CO THUOC NHAN VIEN DANG DANG NHAP
===================================================== */

function staffIsAssignedToEmployee_(caseRow, session) {
  const assigned = staffNormalize_(
    caseRow['Người phụ trách']
  );

  if (!assigned) return false;

  const identifiers = [
    session.name,
    session.employeeId,
    session.username
  ].map(staffNormalize_).filter(Boolean);

  return identifiers.indexOf(assigned) !== -1;
}


/* =====================================================
   4. XAC DINH TINH TRANG SLA
===================================================== */

function staffGetSlaStatus_(caseRow) {
  return computeSla_({
    status: String(caseRow['Trạng thái'] || '').trim(),
    deadline: toTime_(caseRow['Hạn SLA']),
    start: toTime_(caseRow['Bắt đầu SLA']),
    doneAt: toTime_(caseRow['Hoàn tất lúc']),
    createdAt: toTime_(caseRow['Tạo lúc'])
  }, Date.now()).label;
}

/* =====================================================
   5. CHUYEN DU LIEU CASE SANG GIAO DIEN
===================================================== */

function staffFormatCase_(row) {
  return {
    caseId: String(row['Mã Case'] || ''),
    room: String(row['Phòng'] || ''),
    guest: String(row['Khách'] || ''),
    caseType: String(row['Loại Case'] || ''),
    category: String(row['Nhóm vấn đề'] || ''),
    status: String(row['Trạng thái'] || ''),
    department: String(row['Bộ phận phụ trách'] || ''),
    assignedEmployee: String(row['Người phụ trách'] || ''),
    createdAt: staffFormatDate_(row['Tạo lúc']),
    deadline: staffFormatDate_(row['Hạn SLA']),
    completedAt: staffFormatDate_(row['Hoàn tất lúc']),
    description: String(row['Mô tả'] || ''),
    resolution: String(row['Kết quả xử lý'] || ''),
    slaStatus: staffGetSlaStatus_(row),
    deadlineMs: toTime_(row['Hạn SLA']) || 0,
    priority: String(row['Mức độ ưu tiên'] || ''),
    reworkCount: Number(row['Số lần xử lý lại']) || 0
  };
}


/* =====================================================
   6. API DASHBOARD NHAN VIEN
===================================================== */

function staffGetDashboardData(sessionToken, filters) {
  const session = getFivitelStaffSession_(sessionToken);

  filters = filters || {};

  const data = staffGetSheetData_(
    STAFF_CONFIG.CASE_SHEET
  );

  const requiredColumns = [
    'Mã Case',
    'Trạng thái',
    'Người phụ trách',
    'Tạo lúc',
    'Hạn SLA',
    'Bộ phận phụ trách'
  ];

  requiredColumns.forEach(function(column) {
    staffRequireColumn_(data.headers, column);
  });

  // Chi lay Case duoc giao cho nhan vien dang dang nhap.
  const allAssigned = data.rows.filter(function(row) {
    return staffIsAssignedToEmployee_(row, session);
  });

  let filtered = allAssigned.slice();

  const statusFilter = String(filters.status || '').trim();
  const slaFilter = String(filters.sla || '').trim();
  const keyword = staffNormalize_(filters.search || '');

  if (statusFilter) {
    filtered = filtered.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() === statusFilter;
    });
  }

  if (slaFilter) {
    filtered = filtered.filter(function(row) {
      return staffGetSlaStatus_(row) === slaFilter;
    });
  }

  if (keyword) {
    filtered = filtered.filter(function(row) {
      const searchText = [
        row['Mã Case'],
        row['Phòng'],
        row['Khách'],
        row['Loại Case'],
        row['Nhóm vấn đề'],
        row['Mô tả']
      ].join(' ');

      return staffNormalize_(searchText).indexOf(keyword) !== -1;
    });
  }

  // Sap xep Case moi nhat len dau.
  filtered.sort(function(a, b) {
    const dateA = staffToDate_(a['Tạo lúc']);
    const dateB = staffToDate_(b['Tạo lúc']);

    return (dateB ? dateB.getTime() : 0) -
           (dateA ? dateA.getTime() : 0);
  });

  const stats = {
    total: allAssigned.length,

    newCases: allAssigned.filter(function(row) {
      const s = String(row['Trạng thái'] || '').trim();
      return s === STAFF_CONFIG.STATUS_NEW || s === STAFF_CONFIG.STATUS_ASSIGNED;
    }).length,

    processing: allAssigned.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() === STAFF_CONFIG.STATUS_PROCESSING;
    }).length,

    waitingConfirmation: allAssigned.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() === STAFF_CONFIG.STATUS_WAITING;
    }).length,

    overdue: allAssigned.filter(function(row) {
      return staffGetSlaStatus_(row) === 'Đang trễ hạn';
    }).length
  };

  return {
    success: true,

    profile: {
      name: session.name,
      employeeId: session.employeeId
    },

    stats: stats,

    cases: filtered.map(staffFormatCase_)
  };
}


/* =====================================================
   7. DOC CHI TIET MOT CASE
===================================================== */

function staffGetCaseDetail(sessionToken, caseId) {
  const session = getFivitelStaffSession_(sessionToken);

  caseId = String(caseId || '').trim().toUpperCase();

  if (!caseId) {
    throw new Error('Thiếu mã Case.');
  }

  const data = staffGetSheetData_(
    STAFF_CONFIG.CASE_SHEET
  );

  const caseRow = data.rows.find(function(row) {
    return String(row['Mã Case'] || '').trim().toUpperCase() === caseId;
  });

  if (!caseRow) {
    throw new Error('Không tìm thấy Case ' + caseId + '.');
  }

  if (!staffIsAssignedToEmployee_(caseRow, session)) {
    throw new Error('Bạn không được phân công Case này.');
  }

  // Doc lich su tu D4 - Case_History.
  const historySheet = staffGetDatabase_().getSheetByName(
    STAFF_CONFIG.HISTORY_SHEET
  );

  let history = [];

  if (historySheet && historySheet.getLastRow() >= 2) {
    const values = historySheet.getDataRange().getValues();

    const headers = values[0].map(function(value) {
      return String(value || '').trim();
    });

    history = values.slice(1).map(function(row) {
      const item = {};

      headers.forEach(function(header, index) {
        if (header) item[header] = row[index];
      });

      return item;

    }).filter(function(item) {
      return String(item['Case_ID'] || '').trim().toUpperCase() === caseId;

    }).map(function(item) {
      return {
        historyId: String(item['History_ID'] || ''),
        status: String(item['Status_Code'] || ''),
        actionType: String(item['Action_Type'] || ''),
        actor: String(item['Actor'] || ''),
        actionAt: staffFormatDate_(item['Action_At']),
        detail: String(item['Action_Detail'] || '')
      };
    });
  }

  history.reverse();

  const currentStatus = String(
    caseRow['Trạng thái'] || ''
  ).trim();

  return {
    success: true,

    profile: {
      name: session.name,
      employeeId: session.employeeId
    },

    case: staffFormatCase_(caseRow),

    history: history,

    canUpdate: [
      STAFF_CONFIG.STATUS_ASSIGNED,
      STAFF_CONFIG.STATUS_PROCESSING
    ].indexOf(currentStatus) !== -1
  };
}


/* =====================================================
   8. TAO / KIEM TRA SHEET CASE_HISTORY
===================================================== */

function staffEnsureHistorySheet_() {
  const ss = staffGetDatabase_();

  let sheet = ss.getSheetByName(
    STAFF_CONFIG.HISTORY_SHEET
  );

  const headers = [
    'History_ID',
    'Case_ID',
    'Status_Code',
    'Action_Type',
    'Actor',
    'Action_At',
    'Action_Detail'
  ];

  if (!sheet) {
    sheet = ss.insertSheet(STAFF_CONFIG.HISTORY_SHEET);

    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers]);

    sheet.setFrozenRows(1);

    return sheet;
  }

  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers]);

    sheet.setFrozenRows(1);

    return sheet;
  }

  const actualHeaders = sheet
    .getRange(1, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0]
    .map(function(value) {
      return String(value || '').trim();
    });

  const missing = headers.filter(function(header) {
    return actualHeaders.indexOf(header) === -1;
  });

  if (missing.length > 0) {
    throw new Error(
      'Sheet Case_History đang thiếu cột: ' +
      missing.join(', ')
    );
  }

  return sheet;
}


// Chay ham nay mot lan trong Apps Script Editor.
function setupStaffHistorySheet() {
  const sheet = staffEnsureHistorySheet_();

  return {
    success: true,
    sheetName: sheet.getName(),
    message: 'Đã kiểm tra hoặc tạo sheet Case_History.'
  };
}


function staffAppendHistory_(
  sheet,
  caseId,
  status,
  actionType,
  actor,
  detail
) {
  const headers = sheet
    .getRange(1, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0]
    .map(function(value) {
      return String(value || '').trim();
    });

  const record = {
    History_ID: 'HIS-' +
      Utilities.getUuid().replace(/-/g, '').substring(0, 12).toUpperCase(),

    Case_ID: caseId,
    Status_Code: status,
    Action_Type: actionType,
    Actor: actor,
    Action_At: new Date(),
    Action_Detail: detail
  };

  const row = headers.map(function(header) {
    return Object.prototype.hasOwnProperty.call(record, header)
      ? record[header]
      : '';
  });

  sheet.appendRow(row);
}


/* =====================================================
   9. NHAN VIEN CAP NHAT TIEN DO / GUI XAC NHAN HOAN TAT
===================================================== */

function staffUpdateCaseProgress(sessionToken, payload) {
  return staffUpdateCaseProgressCore_(getFivitelStaffSession_(sessionToken), payload);
}

/** Dùng chung cho Nhân viên và Quản lý (khi Case của bộ phận Quản lý được giao cho chính Quản lý). */
function staffUpdateCaseProgressCore_(session, payload) {

  payload = payload || {};

  const caseId = String(payload.caseId || '').trim().toUpperCase();
  const newStatus = String(payload.status || '').trim();
  const detail = String(payload.detail || '').trim();
  const resolution = String(payload.resolutionSummary || '').trim();

  if (!caseId) {
    throw new Error('Thiếu mã Case.');
  }

  if (!detail) {
    throw new Error('Vui lòng nhập nội dung cập nhật tiến độ.');
  }

  const allowedStatuses = [
    STAFF_CONFIG.STATUS_PROCESSING,
    STAFF_CONFIG.STATUS_WAITING
  ];

  if (allowedStatuses.indexOf(newStatus) === -1) {
    throw new Error('Trạng thái cập nhật không hợp lệ.');
  }

  if (
    newStatus === STAFF_CONFIG.STATUS_WAITING &&
    !resolution
  ) {
    throw new Error(
      'Vui lòng nhập kết quả xử lý trước khi gửi Lễ tân xác nhận.'
    );
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const data = staffGetSheetData_(
      STAFF_CONFIG.CASE_SHEET
    );

    const caseRow = data.rows.find(function(row) {
      return String(row['Mã Case'] || '').trim().toUpperCase() === caseId;
    });

    if (!caseRow) {
      throw new Error('Không tìm thấy Case ' + caseId + '.');
    }

    if (!staffIsAssignedToEmployee_(caseRow, session)) {
      throw new Error('Bạn không được phân công Case này.');
    }

    const oldStatus = String(
      caseRow['Trạng thái'] || ''
    ).trim();

    if (
      oldStatus === STAFF_CONFIG.STATUS_COMPLETED ||
      oldStatus === STAFF_CONFIG.STATUS_CANCELLED ||
      oldStatus === STAFF_CONFIG.STATUS_WAITING
    ) {
      throw new Error(
        'Case hiện không cho phép cập nhật thêm. Vui lòng liên hệ Lễ tân.'
      );
    }

    if (oldStatus !== STAFF_CONFIG.STATUS_ASSIGNED && oldStatus !== STAFF_CONFIG.STATUS_PROCESSING) {
      throw new Error('Case chưa được Quản lý phân công cho bạn.');
    }

    // Tiếp nhận: chỉ chuyển Đã phân công -> Đang xử lý (không gửi kết quả ngay)
    if (oldStatus === STAFF_CONFIG.STATUS_ASSIGNED && newStatus !== STAFF_CONFIG.STATUS_PROCESSING) {
      throw new Error('Vui lòng bấm Tiếp nhận Case trước khi gửi kết quả.');
    }

    if (
      newStatus === STAFF_CONFIG.STATUS_WAITING &&
      oldStatus !== STAFF_CONFIG.STATUS_PROCESSING
    ) {
      throw new Error(
        'Chỉ gửi xác nhận hoàn tất khi Case đang ở trạng thái Đang xử lý.'
      );
    }

    const sheet = data.sheet;
    const statusColumn = staffRequireColumn_(
      data.headers,
      'Trạng thái'
    ) + 1;

    const rowNumber = caseRow._rowNumber;

    // Cap nhat trang thai hien tai trong Cases.
    sheet.getRange(rowNumber, statusColumn).setValue(newStatus);
    
    // Lần đầu nhân viên nhận việc -> bắt đầu tính SLA (lưu cả giờ bắt đầu và hạn)
    if (newStatus === STAFF_CONFIG.STATUS_PROCESSING && !caseRow['Hạn SLA']) {
      const slaRule = getSLARule_(caseRow['Loại Case'], caseRow['Nhóm vấn đề']);
      const startAt = new Date();
      const dueAt = calculateSLADeadline_(startAt, slaRule['SLA (giờ)']);
      sheet.getRange(rowNumber, staffRequireColumn_(data.headers, 'Hạn SLA') + 1).setValue(dueAt);
      sheet.getRange(rowNumber, ensureCaseColumn_(sheet, 'Bắt đầu SLA')).setValue(startAt);
    }
    // Chi ghi ket qua khi gui xac nhan hoan tat.
    if (newStatus === STAFF_CONFIG.STATUS_WAITING) {
      const resultColumn = staffRequireColumn_(
        data.headers,
        'Kết quả xử lý'
      ) + 1;

      sheet.getRange(rowNumber, resultColumn).setValue(resolution);

      // Nhân viên làm xong -> dừng đồng hồ SLA tại thời điểm này
      const doneColumn = staffRequireColumn_(data.headers, 'Hoàn tất lúc') + 1;
      sheet.getRange(rowNumber, doneColumn).setValue(new Date());

      // Kết quả SLA lần đầu: chỉ ghi ở lần gửi kết quả đầu tiên,
      // giữ nguyên khi xử lý lại hoặc mở lại để báo cáo tỷ lệ đúng hạn.
      if (!String(caseRow['Kết quả SLA lần đầu'] || '').trim()) {
        const firstDeadline = toTime_(caseRow['Hạn SLA']);
        if (firstDeadline) {
          sheet.getRange(rowNumber, ensureCaseColumn_(sheet, 'Kết quả SLA lần đầu'))
            .setValue(Date.now() <= firstDeadline ? 'Đúng hạn' : 'Trễ hạn');
        }
      }
    }

    // Ghi them lich su, khong ghi de lich su cu.
    const historySheet = staffEnsureHistorySheet_();

    const actionType =
      newStatus === STAFF_CONFIG.STATUS_WAITING
        ? 'Gửi kết quả xử lý'
        : oldStatus === STAFF_CONFIG.STATUS_ASSIGNED
          ? 'Tiếp nhận'
          : 'Cập nhật tiến độ';

    const historyDetail =
      newStatus === STAFF_CONFIG.STATUS_WAITING
        ? detail + ' | Kết quả xử lý: ' + resolution
        : detail;

    staffAppendHistory_(
      historySheet,
      caseId,
      newStatus,
      actionType,
      session.name || session.username,
      historyDetail
    );

    SpreadsheetApp.flush();

    // Email cho khách: khi nhân viên Tiếp nhận và khi gửi kết quả xử lý
    let guestMailed = false;
    try {
      if (actionType === 'Tiếp nhận') {
        guestMailed = sendGuestProgressEmail_(caseRow, caseId, 'ACCEPTED', session.name || session.username, '');
      } else if (newStatus === STAFF_CONFIG.STATUS_WAITING) {
        guestMailed = sendGuestProgressEmail_(caseRow, caseId, 'RESOLVED', session.name || session.username, resolution);
      }
    } catch (mailErr) {
      console.error('Email thông báo khách lỗi:', mailErr);
    }

    return {
      success: true,
      caseId: caseId,
      status: newStatus,
      guestMailed: guestMailed,

      message:
        newStatus === STAFF_CONFIG.STATUS_WAITING
          ? 'Đã gửi kết quả. Case chuyển sang Chờ xác nhận hoàn tất, Lễ tân sẽ xác nhận với khách.'
          : oldStatus === STAFF_CONFIG.STATUS_ASSIGNED
            ? 'Đã tiếp nhận Case. Thời hạn SLA bắt đầu tính từ bây giờ.'
            : 'Đã lưu cập nhật tiến độ.'
    };

  } finally {
    lock.releaseLock();
  }
}
