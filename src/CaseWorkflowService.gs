/**
 * Ma trận chuyển trạng thái Case (khớp workflow trong báo cáo).
 * Actor: CUSTOMER, RECEPTION, MANAGER, STAFF, SYSTEM
 */
function getCaseTransitionRules_() {
  const S = APP_CONFIG.CASE_STATUS;
  return {
    [S.NEW]: {
      [S.PENDING_ASSIGNMENT]: ['RECEPTION'],              // Lễ tân chọn bộ phận cho Case "Khác"
      [S.CANCELLED]: ['RECEPTION', 'CUSTOMER']
    },
    [S.PENDING_ASSIGNMENT]: {
      [S.ASSIGNED]: ['MANAGER'],                          // Quản lý xác nhận phân công
      [S.CANCELLED]: ['RECEPTION', 'CUSTOMER']
    },
    [S.ASSIGNED]: {
      [S.PROCESSING]: ['STAFF']                           // Nhân viên bấm Tiếp nhận -> bắt đầu SLA
    },
    [S.PROCESSING]: {
      [S.WAITING_CONFIRMATION]: ['STAFF']                 // Nhân viên gửi kết quả -> dừng SLA
    },
    [S.WAITING_CONFIRMATION]: {
      [S.COMPLETED]: ['RECEPTION'],                       // A hài lòng / C không hài lòng / không liên hệ được
      [S.PROCESSING]: ['RECEPTION']                       // B còn cần hỗ trợ -> xử lý tiếp
    },
    [S.COMPLETED]: {
      [S.PENDING_ASSIGNMENT]: ['RECEPTION']               // mở lại trong 24 giờ (tối đa 2 lần)
    },
    [S.CANCELLED]: {}
  };
}

function assertCaseTransition_(currentStatus, newStatus, actorType) {
  const rules = getCaseTransitionRules_();
  const allowedActors = rules[currentStatus] && rules[currentStatus][newStatus];
  if (!allowedActors) {
    throw new Error('Không thể chuyển Case từ "' + currentStatus + '" sang "' + newStatus + '".');
  }
  if (allowedActors.indexOf(actorType) === -1) {
    throw new Error('Bạn không có quyền thực hiện chuyển trạng thái này.');
  }
  return true;
}

/** Cập nhật trạng thái dùng chung: kiểm tra ma trận, ghi trạng thái, ghi lịch sử. */
function transitionCase_(sheet, headers, rowNumber, caseId, newStatus, actorType, actorName, actionType, detail) {
  const statusIndex = headers.indexOf('Trạng thái');
  if (statusIndex === -1) throw new Error('Không tìm thấy cột Trạng thái.');

  const currentStatus = String(sheet.getRange(rowNumber, statusIndex + 1).getValue() || '').trim();
  assertCaseTransition_(currentStatus, newStatus, actorType);

  sheet.getRange(rowNumber, statusIndex + 1).setValue(newStatus);

  staffAppendHistory_(
    staffEnsureHistorySheet_(), caseId, newStatus, actionType, actorName,
    currentStatus + ' → ' + newStatus + (detail ? ' | ' + detail : '')
  );

  return { success: true, oldStatus: currentStatus, newStatus: newStatus };
}

/** Ghi nhiều ô của một dòng Case theo tên cột; tự thêm cột nếu sheet chưa có. */
function setRowFields_(sheet, rowNumber, fields) {
  Object.keys(fields).forEach(function (name) {
    const col = ensureCaseColumn_(sheet, name);
    sheet.getRange(rowNumber, col).setValue(fields[name]);
  });
}
