
/**
 * FIVITEL SERVICE DESK
 * BACKEND CHO KHU VUC LE TAN
 */

const RECEPTION_CONFIG = {
  CASE_SHEET: 'Cases',
  HISTORY_SHEET: 'Case_History',
  SESSION_PREFIX: 'FIVITEL_RECEPTION_SESSION_',
  SESSION_TTL: 21600,

  STATUS_NEW: 'Mới tiếp nhận',
  STATUS_PENDING_ASSIGNMENT: 'Chờ phân công',
  STATUS_PROCESSING: 'Đang xử lý',
  STATUS_WAITING: 'Chờ xác nhận hoàn tất',
  STATUS_COMPLETED: 'Hoàn tất',
  STATUS_CANCELLED: 'Đã hủy',
  RECEPTION_DEPARTMENT: 'Lễ tân'
};


/* =====================================================
   1. SESSION LE TAN
===================================================== */

function createFivitelReceptionSession_(account, role) {
  if (String(role || '').trim().toUpperCase() !==
    APP_CONFIG.ROLES.RECEPTIONIST) {
  throw new Error('Chỉ tạo phiên cho tài khoản lễ tân.');
}

  const token =
    Utilities.getUuid().replace(/-/g, '') +
    Utilities.getUuid().replace(/-/g, '');

  const session = {
    username: String(account['Tên đăng nhập'] || '').trim(),
    role: String(role).trim().toUpperCase(),
    employeeId: String(account['Mã nhân viên'] || '').trim(),
    name: String(
      account['Họ tên'] || account['Tên đăng nhập'] || ''
    ).trim(),
    email: String(account['Gmail'] || '').trim().toLowerCase()
  };

  CacheService.getScriptCache().put(
    RECEPTION_CONFIG.SESSION_PREFIX + token,
    JSON.stringify(session),
    RECEPTION_CONFIG.SESSION_TTL
  );

  return token;
}


function getFivitelReceptionSession_(token) {
  token = String(token || '').trim();

  if (!token) {
    throw new Error('Phiên đăng nhập không tồn tại. Vui lòng đăng nhập lại.');
  }

  const cached = CacheService.getScriptCache().get(
    RECEPTION_CONFIG.SESSION_PREFIX + token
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

  if (!session ||
      session.role !== APP_CONFIG.ROLES.RECEPTIONIST) {
    throw new Error('Bạn không có quyền truy cập khu vực lễ tân.');
  }

  return session;
}


function receptionLogout(token) {
  token = String(token || '').trim();

  if (token) {
    CacheService.getScriptCache().remove(
      RECEPTION_CONFIG.SESSION_PREFIX + token
    );
  }

  return {
    success: true,
    message: 'Đã đăng xuất.'
  };
}


/* =====================================================
   2. DOC DU LIEU CASES
===================================================== */

function receptionGetCaseData_() {
  const sheet = getSheet_(RECEPTION_CONFIG.CASE_SHEET);
  const values = sheet.getDataRange().getValues();

  if (!values.length) {
    throw new Error('Sheet Cases chưa có tiêu đề.');
  }

  const headers = values[0].map(function(value) {
    return String(value || '').trim();
  });

  const rows = values.slice(1).map(function(row, index) {
    const item = {};

    headers.forEach(function(header, columnIndex) {
      if (header) item[header] = row[columnIndex];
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


function receptionRequireColumn_(headers, columnName) {
  const index = headers.indexOf(columnName);

  if (index === -1) {
    throw new Error('Sheet Cases thiếu cột "' + columnName + '".');
  }

  return index;
}


function receptionToDate_(value) {
  if (!value) return null;

  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }

  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
}


function receptionFormatDate_(value) {
  const date = receptionToDate_(value);

  if (!date) return '';

  return Utilities.formatDate(
    date,
    APP_CONFIG.TIMEZONE || Session.getScriptTimeZone(),
    'dd/MM/yyyy HH:mm'
  );
}


function receptionGetSlaStatus_(row) {
  return computeSla_({
    status: String(row['Trạng thái'] || '').trim(),
    deadline: toTime_(row['Hạn SLA']),
    start: toTime_(row['Bắt đầu SLA']),
    doneAt: toTime_(row['Hoàn tất lúc']),
    createdAt: toTime_(row['Tạo lúc'])
  }, Date.now()).label;
}


function receptionFormatCase_(row) {
  return {
    caseId: String(row['Mã Case'] || ''),
    room: String(row['Phòng'] || ''),
    guest: String(row['Khách'] || ''),
    email: String(row['Email'] || ''),
    caseType: String(row['Loại Case'] || ''),
    category: String(row['Nhóm vấn đề'] || ''),
    status: String(row['Trạng thái'] || ''),
    department: String(row['Bộ phận phụ trách'] || ''),
    assignedEmployee: String(row['Người phụ trách'] || ''),
    createdAt: receptionFormatDate_(row['Tạo lúc']),
    deadline: receptionFormatDate_(row['Hạn SLA']),
    completedAt: receptionFormatDate_(row['Hoàn tất lúc']),
    description: String(row['Mô tả'] || ''),
    resolution: String(row['Kết quả xử lý'] || ''),
    slaStatus: receptionGetSlaStatus_(row),
    priority: String(row['Mức độ ưu tiên'] || ''),
    closedAt: receptionFormatDate_(row['Đóng lúc']),
    confirmResult: String(row['Kết quả xác nhận'] || ''),
    closeNote: String(row['Ghi chú đóng'] || ''),
    dissatisfied: String(row['Không hài lòng'] || ''),
    reworkCount: Number(row['Số lần xử lý lại']) || 0,
    reopenCount: Number(row['Số lần mở lại']) || 0,
    relatedCaseId: String(row['Case liên quan'] || ''),
    deadlineMs: toTime_(row['Hạn SLA']) || 0,
    createdMs: toTime_(row['Tạo lúc']) || 0,
    completedMs: toTime_(row['Hoàn tất lúc']) || 0,
    closedMs: toTime_(row['Đóng lúc']) || 0
  };
}


/* =====================================================
   3. DASHBOARD LE TAN
===================================================== */

function receptionGetDashboardData(sessionToken, filters) {
  const session = getFivitelReceptionSession_(sessionToken);
  filters = filters || {};

  const data = receptionGetCaseData_();

  let cases = data.rows.slice();

  const statusFilter = String(filters.status || '').trim();
  const departmentFilter = String(filters.department || '').trim();
  const slaFilter = String(filters.sla || '').trim();
  const keyword = String(filters.search || '').trim().toLowerCase();

  if (statusFilter) {
    cases = cases.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() === statusFilter;
    });
  }

  if (departmentFilter) {
    cases = cases.filter(function(row) {
      return String(row['Bộ phận phụ trách'] || '').trim() === departmentFilter;
    });
  }

  if (slaFilter) {
    cases = cases.filter(function(row) {
      return receptionGetSlaStatus_(row) === slaFilter;
    });
  }

  if (keyword) {
    cases = cases.filter(function(row) {
      const text = [
        row['Mã Case'],
        row['Phòng'],
        row['Khách'],
        row['Email'],
        row['Loại Case'],
        row['Nhóm vấn đề'],
        row['Mô tả']
      ].join(' ').toLowerCase();

      return text.indexOf(keyword) !== -1;
    });
  }

  cases.sort(function(a, b) {
    const dateA = receptionToDate_(a['Tạo lúc']);
    const dateB = receptionToDate_(b['Tạo lúc']);

    return (dateB ? dateB.getTime() : 0) -
           (dateA ? dateA.getTime() : 0);
  });

  const allCases = data.rows;

  const stats = {
    total: allCases.length,

    newCases: allCases.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() ===
        RECEPTION_CONFIG.STATUS_NEW;
    }).length,

    processing: allCases.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() ===
        RECEPTION_CONFIG.STATUS_PROCESSING;
    }).length,

    waitingConfirmation: allCases.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() ===
        RECEPTION_CONFIG.STATUS_WAITING;
    }).length,

    completed: allCases.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() ===
        RECEPTION_CONFIG.STATUS_COMPLETED;
    }).length,

    overdue: allCases.filter(function(row) {
      return receptionGetSlaStatus_(row) === 'Đang trễ hạn';
    }).length
  };

  const departments = Array.from(new Set(
    allCases.map(function(row) {
      return String(row['Bộ phận phụ trách'] || '').trim();
    }).filter(Boolean)
  ));

  // Case Quản lý giao cho chính lễ tân này (mọi trạng thái, để theo dõi cả Case đã gửi kết quả / đã đóng).
  const receptionCases = allCases.filter(function(row) {
    return staffIsAssignedToEmployee_(row, session);
  }).sort(function(a, b) {
    const dateA = receptionToDate_(a['Tạo lúc']);
    const dateB = receptionToDate_(b['Tạo lúc']);
    return (dateB ? dateB.getTime() : 0) - (dateA ? dateA.getTime() : 0);
  });

  // Danh sách bộ phận hợp lệ dùng cho thao tác chọn bộ phận ngay trên bảng.
  const classificationDepartments = receptionClassOptions_();

  return {
    success: true,
    profile: {
      name: session.name,
      employeeId: session.employeeId
    },
    stats: stats,
    departments: departments,
    classificationDepartments: classificationDepartments,
    cases: cases.map(receptionFormatCase_),
    receptionCases: receptionCases.map(receptionFormatCase_),
    // Tab Quản lý Case: mọi Case Lễ tân có thể thao tác (chọn bộ phận, hủy, xác nhận hoàn tất, khách phản hồi lại).
    // Không phụ thuộc bộ lọc của tab Tổng quan; trang tự lọc theo thao tác được chọn.
    manageCases: allCases.filter(function(row) {
      const st = String(row['Trạng thái'] || '').trim();
      return [
        RECEPTION_CONFIG.STATUS_NEW,
        RECEPTION_CONFIG.STATUS_PENDING_ASSIGNMENT,
        RECEPTION_CONFIG.STATUS_WAITING,
        RECEPTION_CONFIG.STATUS_COMPLETED
      ].indexOf(st) !== -1;
    }).map(receptionFormatCase_),
    // Case mọi bộ phận đã có kết quả, chờ Lễ tân xác nhận với khách
    waitingCases: allCases.filter(function(row) {
      return String(row['Trạng thái'] || '').trim() === RECEPTION_CONFIG.STATUS_WAITING;
    }).sort(function(a, b) {
      const dateA = receptionToDate_(a['Hoàn tất lúc']);
      const dateB = receptionToDate_(b['Hoàn tất lúc']);
      return (dateA ? dateA.getTime() : 0) - (dateB ? dateB.getTime() : 0);
    }).map(receptionFormatCase_)
  };
}


/* =====================================================
   4. CHI TIET CASE VA LICH SU
===================================================== */

function receptionGetCaseDetail(sessionToken, caseId) {
  const session = getFivitelReceptionSession_(sessionToken);

  caseId = String(caseId || '').trim().toUpperCase();

  if (!caseId) throw new Error('Thiếu mã Case.');

  const data = receptionGetCaseData_();

  const row = data.rows.find(function(item) {
    return String(item['Mã Case'] || '').trim().toUpperCase() === caseId;
  });

  if (!row) throw new Error('Không tìm thấy Case ' + caseId + '.');

  let history = [];
  const historySheet = getSpreadsheet_().getSheetByName(
    RECEPTION_CONFIG.HISTORY_SHEET
  );

  if (historySheet && historySheet.getLastRow() >= 2) {
    const values = historySheet.getDataRange().getValues();
    const headers = values[0].map(function(value) {
      return String(value || '').trim();
    });

    history = values.slice(1).map(function(record) {
      const item = {};

      headers.forEach(function(header, index) {
        if (header) item[header] = record[index];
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
        actionAt: receptionFormatDate_(item['Action_At']),
        detail: String(item['Action_Detail'] || '')
      };
    });
  }

  history.reverse();

  return {
    success: true,
    profile: {
      name: session.name,
      employeeId: session.employeeId
    },
    case: receptionFormatCase_(row),
    history: history,
    canConfirm: String(row['Trạng thái'] || '').trim() === RECEPTION_CONFIG.STATUS_WAITING,
    isMine: staffIsAssignedToEmployee_(row, session),
    canReopen: String(row['Trạng thái'] || '').trim() === RECEPTION_CONFIG.STATUS_COMPLETED,
    reopenInfo: receptionReopenInfo_(row),
    noContactReadyAt: receptionNoContactReadyAt_(row),
    canClassify:
      String(row['Trạng thái'] || '').trim() === RECEPTION_CONFIG.STATUS_NEW &&
      (String(row['Loại Case'] || '').trim().toLocaleLowerCase('vi') === 'khác' ||
        !String(row['Bộ phận phụ trách'] || '').trim()),
    canCancel: [RECEPTION_CONFIG.STATUS_NEW, RECEPTION_CONFIG.STATUS_PENDING_ASSIGNMENT].indexOf(String(row['Trạng thái'] || '').trim()) !== -1,
    departments: receptionClassOptions_()
  };
}


/* =====================================================
   5. LE TAN XAC NHAN KET QUA VOI KHACH VA DONG CASE (UC-12)
   outcome: SATISFIED (A) | REWORK (B) | DISSATISFIED (C) | NO_CONTACT
===================================================== */

const CLOSE_OUTCOMES_ = {
  SATISFIED: 'A - Khách hài lòng',
  REWORK: 'B - Còn cần hỗ trợ, xử lý tiếp',
  DISSATISFIED: 'C - Chưa hài lòng, không cần hỗ trợ thêm',
  NO_CONTACT: 'Không liên hệ được khách'
};

/** Thời điểm được phép đóng "không liên hệ được" (NO_CONTACT_HOURS giờ sau khi nhân viên gửi kết quả). */
function receptionMustContact_(row) {
  const t = String(row['Loại Case'] || '').trim().toLocaleLowerCase('vi');
  return t.indexOf('khiếu nại') === 0 || t.indexOf('sự cố') === 0;
}

function receptionNoContactReadyAt_(row) {
  const done = receptionToDate_(row['Hoàn tất lúc']);
  if (!done) return '';
  return receptionFormatDate_(new Date(done.getTime() + APP_CONFIG.RULES.NO_CONTACT_HOURS * 3600000));
}

function receptionCloseCase(sessionToken, caseId, outcome, note) {
  const session = getFivitelReceptionSession_(sessionToken);
  const S = APP_CONFIG.CASE_STATUS;
  const R = APP_CONFIG.RULES;

  caseId = String(caseId || '').trim().toUpperCase();
  outcome = String(outcome || '').trim().toUpperCase();
  note = String(note || '').trim();
  if (!caseId) throw new Error('Thiếu mã Case.');
  if (!CLOSE_OUTCOMES_[outcome]) throw new Error('Vui lòng chọn kết quả xác nhận với khách.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = receptionGetCaseData_();
    const row = data.rows.find(function (item) {
      return String(item['Mã Case'] || '').trim().toUpperCase() === caseId;
    });
    if (!row) throw new Error('Không tìm thấy Case ' + caseId + '.');
    if (String(row['Trạng thái'] || '').trim() !== S.WAITING_CONFIRMATION) {
      throw new Error('Chỉ xác nhận Case đang ở trạng thái Chờ xác nhận hoàn tất (nhân viên đã gửi kết quả).');
    }

    const mustContact = receptionMustContact_(row);   // Khiếu nại và Sự cố bắt buộc liên hệ khách
    const actor = session.name || session.username;

    if ((outcome === 'REWORK' || outcome === 'DISSATISFIED' || outcome === 'NO_CONTACT') && !note) {
      throw new Error('Vui lòng ghi chú nội dung trao đổi với khách.');
    }
    if (outcome === 'NO_CONTACT' && mustContact) {
      const done = receptionToDate_(row['Hoàn tất lúc']);
      if (done && Date.now() - done.getTime() < R.NO_CONTACT_HOURS * 3600000) {
        throw new Error('Case Khiếu nại/Sự cố bắt buộc liên hệ khách. Chỉ được đóng "không liên hệ được" sau ' +
          R.NO_CONTACT_HOURS + ' giờ kể từ khi nhân viên gửi kết quả (từ ' + receptionNoContactReadyAt_(row) + ').');
      }
    }

    // B: quay lại nhân viên xử lý tiếp (giữ nguyên hạn SLA, tăng số lần xử lý lại)
    if (outcome === 'REWORK') {
      transitionCase_(data.sheet, data.headers, row._rowNumber, caseId, S.PROCESSING, 'RECEPTION', actor,
        'Xử lý tiếp', CLOSE_OUTCOMES_.REWORK + ' | ' + note);
      setRowFields_(data.sheet, row._rowNumber, {
        'Số lần xử lý lại': (Number(row['Số lần xử lý lại']) || 0) + 1,
        'Kết quả xác nhận': CLOSE_OUTCOMES_.REWORK
      });
      SpreadsheetApp.flush();
      try { notifyStaffRework_(row, caseId, note); } catch (e) { console.error('Email xử lý tiếp lỗi:', e); }
      return { success: true, caseId: caseId, status: S.PROCESSING,
        message: 'Đã chuyển Case ' + caseId + ' về nhân viên ' + (row['Người phụ trách'] || '') + ' để xử lý tiếp.' };
    }

    // A, C, không liên hệ được: đóng Case
    transitionCase_(data.sheet, data.headers, row._rowNumber, caseId, S.COMPLETED, 'RECEPTION', actor,
      'Đóng Case', CLOSE_OUTCOMES_[outcome] + (note ? ' | ' + note : ''));
    const fields = {
      'Đóng lúc': new Date(),
      'Kết quả xác nhận': CLOSE_OUTCOMES_[outcome],
      'Ghi chú đóng': note,
      'Không hài lòng': outcome === 'DISSATISFIED' ? 'Có' : ''
    };
    if (!row['Hoàn tất lúc']) fields['Hoàn tất lúc'] = new Date();
    setRowFields_(data.sheet, row._rowNumber, fields);
    SpreadsheetApp.flush();

    try { sendGuestCompletionEmail_(row, caseId); } catch (e) { console.error('Email hoàn tất lỗi:', e); }

    return { success: true, caseId: caseId, status: S.COMPLETED,
      message: 'Đã đóng Case ' + caseId + ' (' + CLOSE_OUTCOMES_[outcome] + ').' };
  } finally {
    lock.releaseLock();
  }
}

/** Giữ tên hàm cũ: xác nhận hoàn tất = khách hài lòng (A). */
function receptionConfirmCaseCompleted(sessionToken, caseId, note) {
  return receptionCloseCase(sessionToken, caseId, 'SATISFIED', note);
}

function notifyStaffRework_(row, caseId, note) {
  const staffName = String(row['Người phụ trách'] || '').trim().toLowerCase();
  if (!staffName) return;
  const s = readStaff_().find(function (x) { return x.name.toLowerCase() === staffName; });
  if (!s || !s.gmail) return;
  MailApp.sendEmail({
    to: s.gmail,
    subject: '[FIVITEL] Case ' + caseId + ' cần xử lý tiếp',
    body: 'Chào ' + s.name + ',\n\nLễ tân đã liên hệ khách: khách còn cần hỗ trợ cho Case ' + caseId +
      ' (phòng ' + (row['Phòng'] || '') + ').\n- Phản hồi của khách: ' + note +
      '\n\nVui lòng tiếp tục xử lý và gửi lại kết quả: ' + ScriptApp.getService().getUrl() + '?page=login\n\nFIVITEL Service Desk',
    name: APP_CONFIG.APP_NAME
  });
}


/* =====================================================
   5b. MO LAI CASE HOAC TAO CASE LIEN KET (UC-13, BRULE-09)
===================================================== */

function receptionReopenInfo_(row) {
  const closed = receptionToDate_(row['Đóng lúc']) || receptionToDate_(row['Hoàn tất lúc']);
  const count = Number(row['Số lần mở lại']) || 0;
  if (!closed) return { canReopen: false, mode: 'LINK', text: 'Case chưa có thời điểm đóng; phản hồi mới sẽ tạo Case liên kết.' };
  const hours = (Date.now() - closed.getTime()) / 3600000;
  const R = APP_CONFIG.RULES;
  if (hours <= R.REOPEN_HOURS && count < R.MAX_REOPEN) {
    return { canReopen: true, mode: 'REOPEN', text: 'Đóng cách đây ' + Math.floor(hours) + ' giờ, đã mở lại ' + count + '/' + R.MAX_REOPEN + ' lần: được mở lại Case cũ.' };
  }
  return { canReopen: false, mode: 'LINK', text: (hours > R.REOPEN_HOURS ? 'Đã quá ' + R.REOPEN_HOURS + ' giờ kể từ khi đóng' : 'Đã mở lại đủ ' + R.MAX_REOPEN + ' lần') + ': phản hồi mới sẽ tạo Case liên kết.' };
}

function receptionReopenCase(sessionToken, caseId, note, complainedAboutStaff) {
  const session = getFivitelReceptionSession_(sessionToken);
  const S = APP_CONFIG.CASE_STATUS;
  caseId = String(caseId || '').trim().toUpperCase();
  note = String(note || '').trim();
  if (!caseId) throw new Error('Thiếu mã Case.');
  if (!note) throw new Error('Vui lòng nhập nội dung khách phản hồi lại.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let linkPayload = null;
  try {
    const data = receptionGetCaseData_();
    const row = data.rows.find(function (item) {
      return String(item['Mã Case'] || '').trim().toUpperCase() === caseId;
    });
    if (!row) throw new Error('Không tìm thấy Case ' + caseId + '.');
    if (String(row['Trạng thái'] || '').trim() !== S.COMPLETED) {
      throw new Error('Chỉ mở lại hoặc tạo Case liên kết từ Case đã Hoàn tất.');
    }

    const info = receptionReopenInfo_(row);
    const actor = session.name || session.username;

    if (info.mode === 'REOPEN') {
      transitionCase_(data.sheet, data.headers, row._rowNumber, caseId, S.PENDING_ASSIGNMENT, 'RECEPTION', actor,
        'Mở lại Case', note + (complainedAboutStaff ? ' | Khách phàn nàn về nhân viên ' + (row['Người phụ trách'] || '') : ''));
      setRowFields_(data.sheet, row._rowNumber, {
        'Số lần mở lại': (Number(row['Số lần mở lại']) || 0) + 1,
        'Nhân viên bị phàn nàn': complainedAboutStaff ? String(row['Người phụ trách'] || '') : '',
        'Người phụ trách': '',
        'Hạn SLA': '', 'Bắt đầu SLA': '', 'Hoàn tất lúc': '', 'Đóng lúc': '',
        'Phân công lúc': '', 'Kết quả xác nhận': '', 'Ghi chú đóng': ''
      });
      SpreadsheetApp.flush();
      return { success: true, mode: 'REOPEN', caseId: caseId,
        message: 'Đã mở lại Case ' + caseId + '. Case chuyển về Chờ phân công để Quản lý phân công lại.' };
    }

    linkPayload = {
      room: row['Phòng'], guest: row['Khách'], email: row['Email'], phone: row['Số điện thoại'],
      caseType: row['Loại Case'], category: row['Nhóm vấn đề'],
      description: note + ' (phản hồi lại Case ' + caseId + ')', relatedCaseId: caseId
    };
  } finally {
    lock.releaseLock();
  }

  const created = createCase_(linkPayload, 'Lễ tân - ' + (session.name || session.username));
  if (!created.success) throw new Error(created.message || 'Không tạo được Case liên kết.');
  return { success: true, mode: 'LINK', caseId: created.caseId,
    message: 'Đã tạo Case liên kết ' + created.caseId + ' (liên quan ' + caseId + ').' };
}


/* =====================================================
   6. TAO CASE TU TRANG LE TAN
===================================================== */

function receptionSubmitCase(sessionToken, payload) {
  const session = getFivitelReceptionSession_(sessionToken);
  return createCase_(payload || {}, 'Lễ tân - ' + (session.name || session.username));
}

/**
 * Danh sách bộ phận để Lễ tân chọn cho Case "Khác"
 * (lấy từ Config_SLA đang áp dụng, bỏ "Cần phân loại").
 */
function receptionClassOptions_() {
  const seen = {};
  getActiveSLARules_().forEach(function (r) {
    const dept = String(r['Bộ phận phụ trách'] || '').trim();
    if (dept && dept.toLocaleLowerCase('vi') !== 'cần phân loại') seen[dept] = 1;
  });
  return Object.keys(seen).sort(function (x, y) { return x.localeCompare(y, 'vi'); });
}

function receptionConfirmClassification(
    sessionToken,
    caseId,
    department,
    note
) {

    const session = getFivitelReceptionSession_(sessionToken);

    caseId = String(caseId || '').trim().toUpperCase();
    department = String(department || '').trim();

    // Lễ tân chỉ chọn BỘ PHẬN xử lý; Loại Case "Khác", Nhóm vấn đề và mức ưu tiên giữ nguyên
    // (SLA vẫn tính theo dòng Config_SLA của loại "Khác").
    if (!department || receptionClassOptions_().indexOf(department) === -1) {
        throw new Error('Bộ phận không hợp lệ. Vui lòng tải lại trang và chọn lại.');
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {

        const data = receptionGetCaseData_();

        const row = data.rows.find(function (r) {
            return String(r['Mã Case'] || '')
                .trim()
                .toUpperCase() === caseId;
        });

        if (!row) {
            throw new Error(
                'Không tìm thấy Case ' + caseId + '.'
            );
        }

        // Chỉ được chọn bộ phận khi Case đang ở trạng thái NEW
        if (
            String(row['Trạng thái'] || '').trim() !==
            RECEPTION_CONFIG.STATUS_NEW
        ) {
            throw new Error(
                'Chỉ chọn bộ phận cho Case đang ở trạng thái "Mới tiếp nhận".'
            );
        }

        // Chỉ cho phép lễ tân chọn bộ phận thủ công với Loại Case = "Khác".
        const caseType = String(row['Loại Case'] || '').trim().toLocaleLowerCase('vi');
        // Ngoại lệ: Case loại khác nhưng Config_SLA chưa có bộ phận (bị đưa về Mới tiếp nhận) cũng được chọn.
        if (caseType !== 'khác' && String(row['Bộ phận phụ trách'] || '').trim()) {
            throw new Error(
                'Chỉ Case có Loại "Khác" (hoặc chưa có bộ phận) mới cần lễ tân chọn bộ phận xử lý. Các loại còn lại được hệ thống tự động gán bộ phận.'
            );
        }

        // Ghi nhận bộ phận cũ để đưa vào lịch sử
        const oldDept =
            String(row['Bộ phận phụ trách'] || '').trim();

        // 1. Chỉ gán bộ phận phụ trách
        setRowFields_(data.sheet, row._rowNumber, {
            'Bộ phận phụ trách': department
        });

        // 2. Chuyển trạng thái thông qua Workflow Service
        transitionCase_(
            data.sheet,
            data.headers,
            row._rowNumber,
            caseId,
            APP_CONFIG.CASE_STATUS.PENDING_ASSIGNMENT,
            'RECEPTION',
            session.name || session.username,
            'Chọn bộ phận',
            'Bộ phận: ' + (oldDept ? oldDept + ' → ' : '') + department +
            (note ? ' | ' + note : '')
        );

        SpreadsheetApp.flush();

        return {
            success: true,
            message:
                'Đã chuyển Case ' + caseId + ' cho bộ phận ' + department + '. Case chuyển sang Chờ phân công.'
        };

    } finally {
        lock.releaseLock();
    }
}

/* =====================================================
   7. LE TAN HUY CASE
   Chi cho phep huy khi Moi tiep nhan / Cho phan cong
===================================================== */

/**
 * Lễ tân tự xử lý Case được Quản lý giao cho mình (Tiếp nhận / Gửi kết quả),
 * dùng chung quy tắc với trang Nhân viên.
 */
function receptionUpdateOwnCase(sessionToken, payload) {
  const session = getFivitelReceptionSession_(sessionToken);
  return staffUpdateCaseProgressCore_(session, payload);
}

function receptionCancelCase(sessionToken, caseId, reason) {
  const session = getFivitelReceptionSession_(sessionToken);

  caseId = String(caseId || '').trim().toUpperCase();
  reason = String(reason || '').trim();

  if (!caseId) throw new Error('Thiếu mã Case.');
  if (!reason) throw new Error('Vui lòng nhập lý do hủy Case.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const data = receptionGetCaseData_();
    const row = data.rows.find(function(item) {
      return String(item['Mã Case'] || '').trim().toUpperCase() === caseId;
    });

    if (!row) throw new Error('Không tìm thấy Case ' + caseId + '.');

    const currentStatus = String(row['Trạng thái'] || '').trim();
    const cancellableStatuses = [
      RECEPTION_CONFIG.STATUS_NEW,
      RECEPTION_CONFIG.STATUS_PENDING_ASSIGNMENT
    ];

    if (cancellableStatuses.indexOf(currentStatus) === -1) {
      throw new Error(
        'Chỉ được hủy Case ở trạng thái Mới tiếp nhận hoặc Chờ phân công.'
      );
    }

    transitionCase_(
      data.sheet,
      data.headers,
      row._rowNumber,
      caseId,
      RECEPTION_CONFIG.STATUS_CANCELLED,
      'RECEPTION',
      session.name || session.username,
      'Hủy Case',
      reason
    );

    SpreadsheetApp.flush();

    return {
      success: true,
      caseId: caseId,
      status: RECEPTION_CONFIG.STATUS_CANCELLED,
      message: 'Đã hủy Case ' + caseId + '.'
    };

  } finally {
    lock.releaseLock();
  }
}
