/**
 * =========================================================
 * FIVITEL SERVICE DESK
 * GUEST SERVICE (bản sửa hoàn chỉnh)
 * - Tiếp nhận yêu cầu từ Khách và Lễ tân (dùng chung createCase_)
 * - Tra cứu bằng Email + (Mã Case hoặc Số phòng)
 * - Khách hủy Case, khách đánh giá, email xác nhận, email hoàn tất
 *
 * Cần có sẵn ở các file khác: getSheet_, getRowsAsObjects_ (SheetService),
 * getSLARule_ (SLAService), caseRowNumber_ (managerservice),
 * staffEnsureHistorySheet_, staffAppendHistory_ (staffpagesservice),
 * APP_CONFIG.CASE_STATUS có PENDING_ASSIGNMENT (config.gs).
 * =========================================================
 */


/* =========================================================
   1. TIẾP NHẬN YÊU CẦU
========================================================= */

/** Khách tự gửi yêu cầu (từ home.html) */
function submitGuestCase(data) {
  return createCase_(data, 'Khách hàng');
}

/**
 * Tạo Case dùng chung cho Khách và Lễ tân.
 * creator: 'Khách hàng' hoặc 'Lễ tân - <tên>' (server tự điền, khách không giả mạo được).
 */
function createCase_(data, creator) {
  try {
    if (!data) throw new Error('Không nhận được dữ liệu yêu cầu.');

    ['room', 'guest', 'email', 'caseType', 'category', 'description'].forEach(function (f) {
      if (!String(data[f] || '').trim()) {
        throw new Error('Vui lòng nhập đầy đủ thông tin.');
      }
    });

    const email = String(data.email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Địa chỉ email không hợp lệ.');
    }

    
// Bộ phận lấy từ Config_SLA theo Loại Case + Nhóm vấn đề
let rule;
try {
  rule = getSLARule_(data.caseType, data.category);
} catch (e) {
  throw new Error('Nhóm yêu cầu này tạm thời chưa được hỗ trợ. Vui lòng liên hệ lễ tân.');
}

const S = APP_CONFIG.CASE_STATUS;

// Nhận diện Case cần Lễ tân chọn bộ phận
const isOtherCaseType =
  String(data.caseType || '').trim().toLocaleLowerCase('vi') === 'khác';

const departmentFromRule =
  String(rule['Bộ phận phụ trách'] || '').trim();

// Case loại "Khác" hoặc chưa xác định được bộ phận
// đều cần ở trạng thái Mới tiếp nhận để Lễ tân xác nhận.
const needsReview = isOtherCaseType || !departmentFromRule;

const department = needsReview ? '' : departmentFromRule;

const status = needsReview
  ? S.NEW
  : S.PENDING_ASSIGNMENT;

    const sheet = getSheet_(APP_CONFIG.SHEETS.CASES);
    ensureCaseColumn_(sheet, 'Kênh tiếp nhận');
    const headers = sheet
      .getRange(1, 1, 1, sheet.getLastColumn())
      .getDisplayValues()[0]
      .map(function (h) { return String(h).trim(); });

    const caseId = 'FV-' + Utilities.getUuid()
      .replace(/-/g, '').substring(0, 8).toUpperCase();

    const record = {
      'Mã Case': caseId,
      'Phòng': String(data.room).trim(),
      'Khách': String(data.guest).trim(),
      'Email': email,
      'Người tạo': creator,
      'Loại Case': String(data.caseType).trim(),
      'Nhóm vấn đề': String(data.category).trim(),
      'Trạng thái': status,
      'Bộ phận phụ trách': department,
      'Người phụ trách': '',
      'Tạo lúc': new Date(),
      'Hạn SLA': '',          // SLA chỉ bắt đầu khi nhân viên bấm nhận (Đang xử lý)
      'Hoàn tất lúc': '',
      'Đánh giá': '',
      'Góp ý': '',
      'Mô tả': String(data.description).trim(),
      'Kết quả xử lý': ''
    };

    const missing = Object.keys(record).filter(function (k) {
      return headers.indexOf(k) === -1;
    });
    if (missing.length) {
      throw new Error('Sheet Cases đang thiếu cột: ' + missing.join(', '));
    }

    // Cột bổ sung (ghi nếu sheet đã có cột): ưu tiên lấy từ Config_SLA, Case liên kết (BRULE-09)
    const extra = {
      'Số điện thoại': String(data.phone || '').trim(),
      // Kênh tiếp nhận tự gán: Lễ tân tạo thay khách = Tại quầy, khách tự gửi = Web
      'Kênh tiếp nhận': /^lễ tân/i.test(String(creator || '')) ? 'Tại quầy' : 'Web',
      'Mức độ ưu tiên': String(rule['Mức độ ưu tiên'] || 'Bình thường').trim(),
      'Case liên quan': String(data.relatedCaseId || '').trim(),
      'Số lần xử lý lại': 0,
      'Số lần mở lại': 0
    };
    Object.keys(extra).forEach(function (k) {
      if (headers.indexOf(k) !== -1) record[k] = extra[k];
    });

    const row = headers.map(function (h) {
      return Object.prototype.hasOwnProperty.call(record, h) ? record[h] : '';
    });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet.appendRow(row);
      staffAppendHistory_(
        staffEnsureHistorySheet_(), caseId, status, 'Tạo Case', creator,
        'Tạo Case mới. Bộ phận: ' + (department || 'chưa xác định')
      );
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }

    // Case loại "Khác": báo Lễ tân qua email (giao diện Lễ tân cũng hiện thông báo)
    if (needsReview) {
      try { notifyReceptionOtherCase_(caseId, data); } catch (e) { console.error('Email báo Lễ tân lỗi:', e); }
    }

    let emailSent = false;
    let emailError = '';
    try {
      sendGuestConfirmationEmail_(data, caseId);
      emailSent = true;
    } catch (e) {
      console.error('Lỗi gửi email:', e);
      emailError = e.message || 'Không thể gửi email.';
    }

    return {
      success: true,
      caseId: caseId,
      department: department,
      emailSent: emailSent,
      message: emailSent
        ? 'Yêu cầu đã được ghi nhận và email xác nhận đã được gửi.'
        : 'Yêu cầu đã được ghi nhận nhưng email xác nhận chưa gửi được.',
      emailError: emailError
    };

  } catch (error) {
    console.error('createCase_ error:', error);
    return {
      success: false,
      message: error.message || 'Không thể gửi yêu cầu.'
    };
  }
}


/* =========================================================
   2. TRA CỨU: EMAIL + (MÃ CASE HOẶC SỐ PHÒNG)
   Giữ tên hàm getGuestCasesByContact để track.html không phải đổi chỗ gọi.
   Tham số thứ nhất giờ là "Mã Case hoặc số phòng".
========================================================= */

function getGuestCasesByContact(caseOrRoom, email) {
  try {
    const key = String(caseOrRoom || '').trim().toLowerCase();
    const searchEmail = String(email || '').trim().toLowerCase();

    if (!key || !searchEmail) {
      return {
        success: false,
        message: 'Vui lòng nhập đầy đủ mã Case hoặc số phòng, và email.'
      };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(searchEmail)) {
      return { success: false, message: 'Địa chỉ email không hợp lệ.' };
    }

    const fmt = function (v) {
      if (!v) return '';
      const d = v instanceof Date ? v : new Date(v);
      return isNaN(d.getTime())
        ? String(v)
        : Utilities.formatDate(d, APP_CONFIG.TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss");
    };

    const cases = getRowsAsObjects_(APP_CONFIG.SHEETS.CASES)
      .filter(function (r) {
        const id = String(r['Mã Case'] || '').trim().toLowerCase();
        if (!id) return false;

        const sameEmail =
          String(r['Email'] || '').trim().toLowerCase() === searchEmail;
        const sameKey =
          id === key ||
          String(r['Phòng'] || '').trim().toLowerCase() === key;

        return sameEmail && sameKey;
      })
      .map(function (r) {
        return {
          caseId: String(r['Mã Case'] || ''),
          guest: String(r['Khách'] || ''),
          room: String(r['Phòng'] || ''),
          caseType: String(r['Loại Case'] || ''),
          category: String(r['Nhóm vấn đề'] || ''),
          status: String(r['Trạng thái'] || ''),
          department: String(r['Bộ phận phụ trách'] || ''),
          createdAt: fmt(r['Tạo lúc']),
          deadline: fmt(r['Hạn SLA']),
          completedAt: fmt(r['Hoàn tất lúc']),
          closedAt: fmt(r['Đóng lúc']),
          description: String(r['Mô tả'] || ''),
          resolution: String(r['Kết quả xử lý'] || ''),
          rating: Number(r['Đánh giá']) || null
        };
      });

    if (!cases.length) {
      return {
        success: false,
        message: 'Không tìm thấy yêu cầu phù hợp. Vui lòng kiểm tra lại mã Case (hoặc số phòng) và email đã dùng khi gửi yêu cầu.'
      };
    }

    cases.sort(function (a, b) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return { success: true, count: cases.length, cases: cases };

  } catch (error) {
    console.error('getGuestCasesByContact error:', error);
    return {
      success: false,
      message: error.message || 'Không thể tra cứu yêu cầu lúc này.'
    };
  }
}


/* =========================================================
   3. HÀM DÙNG CHUNG: TÌM CASE THEO MÃ + KIỂM TRA ĐÚNG EMAIL
========================================================= */

function findGuestCaseRow_(caseId, email) {
  caseId = String(caseId || '').trim().toUpperCase();
  email = String(email || '').trim().toLowerCase();

  const sheet = getSheet_(APP_CONFIG.SHEETS.CASES);
  const found = caseRowNumber_(sheet, caseId);   // có sẵn ở managerservice.gs
  const values = sheet
    .getRange(found.row, 1, 1, found.headers.length)
    .getValues()[0];

  const col = function (name) { return found.headers.indexOf(name); };

  if (String(values[col('Email')] || '').trim().toLowerCase() !== email) {
    throw new Error('Không tìm thấy yêu cầu phù hợp.');
  }

  return {
    sheet: sheet,
    row: found.row,
    headers: found.headers,
    values: values,
    col: col,
    caseId: caseId
  };
}


/* =========================================================
   4. UC-03: KHÁCH TỰ HỦY CASE (không cần lý do)
========================================================= */

function guestCancelCase(caseId, email) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = findGuestCaseRow_(caseId, email);
    const S = APP_CONFIG.CASE_STATUS;
    const status = String(f.values[f.col('Trạng thái')] || '').trim();

    if (status !== S.NEW && status !== S.PENDING_ASSIGNMENT) {
      throw new Error(
        'Chỉ hủy được yêu cầu chưa được xử lý. Vui lòng liên hệ lễ tân qua điện thoại phòng.'
      );
    }

    f.sheet.getRange(f.row, f.col('Trạng thái') + 1).setValue(S.CANCELLED);

    staffAppendHistory_(
      staffEnsureHistorySheet_(), f.caseId, S.CANCELLED,
      'Hủy Case', 'Khách hàng', 'Khách tự hủy yêu cầu.'
    );

    SpreadsheetApp.flush();
    return { success: true, message: 'Đã hủy yêu cầu ' + f.caseId + '.' };

  } catch (e) {
    return { success: false, message: e.message };
  } finally {
    lock.releaseLock();
  }
}


/* =========================================================
   5. UC-07: KHÁCH ĐÁNH GIÁ 1–5 SAO (mỗi Case một lần)
========================================================= */

function submitGuestFeedback(caseId, email, rating, comment) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const f = findGuestCaseRow_(caseId, email);
    const stars = Number(rating);

    if (!(stars >= 1 && stars <= 5)) {
      throw new Error('Điểm đánh giá phải từ 1 đến 5.');
    }

    const status = String(f.values[f.col('Trạng thái')] || '').trim();
    const hasResult = String(f.values[f.col('Kết quả xử lý')] || '').trim() !== '';
    const ratable = status === APP_CONFIG.CASE_STATUS.COMPLETED ||
      (status === APP_CONFIG.CASE_STATUS.WAITING_CONFIRMATION && hasResult);
    if (!ratable) {
      throw new Error('Bạn có thể đánh giá khi yêu cầu đã có kết quả xử lý.');
    }

    if (String(f.values[f.col('Đánh giá')] || '').trim()) {
      throw new Error('Yêu cầu này đã được đánh giá.');
    }

    const note = String(comment || '').trim();

    f.sheet.getRange(f.row, f.col('Đánh giá') + 1).setValue(stars);
    f.sheet.getRange(f.row, f.col('Góp ý') + 1).setValue(note);

    staffAppendHistory_(
      staffEnsureHistorySheet_(), f.caseId, status,
      'Khách đánh giá', 'Khách hàng',
      'Đánh giá ' + stars + '/5' + (note ? ' | ' + note : '')
    );

    SpreadsheetApp.flush();
    return { success: true, message: 'Cảm ơn bạn đã gửi đánh giá!' };

  } catch (e) {
    return { success: false, message: e.message };
  } finally {
    lock.releaseLock();
  }
}


/* =========================================================
   6. EMAIL XÁC NHẬN KHI GỬI YÊU CẦU
========================================================= */

function sendGuestConfirmationEmail_(data, caseId) {
  const recipient = String(data.email || '').trim();

  if (!recipient) {
    throw new Error('Không có địa chỉ email khách hàng.');
  }

  const subject = '[FIVITEL] Xác nhận tiếp nhận yêu cầu - ' + caseId;

  const htmlBody = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: auto; color: #263746; line-height: 1.7; border: 1px solid #e9e7e1; border-radius: 8px; overflow: hidden;">

      <div style="background: #173447; padding: 28px 30px; text-align: center; color: white;">
        <div style="color: #e3c48d; font-size: 12px; letter-spacing: 3px;">FIVITEL BOUTIQUE DANANG</div>
        <h2 style="font-weight: normal; margin: 12px 0 0;">Xác nhận tiếp nhận yêu cầu</h2>
      </div>

      <div style="padding: 30px;">
        <p>Xin chào <strong>${escapeEmailHtml_(data.guest)}</strong>,</p>

        <p>
          Cảm ơn bạn đã liên hệ với FIVITEL. Chúng tôi xác nhận yêu cầu hỗ trợ
          của bạn đã được ghi nhận thành công trên hệ thống.
        </p>

        <div style="background: #f8f6f1; border-left: 4px solid #c6a66b; padding: 18px; margin: 22px 0;">
          <p style="margin: 0 0 8px;">Mã yêu cầu của bạn:</p>
          <div style="font-size: 24px; font-weight: bold; color: #173447; letter-spacing: 1px;">
            ${escapeEmailHtml_(caseId)}
          </div>
          <p style="margin: 8px 0 0; font-size: 13px; color: #78858d;">
            Vui lòng lưu lại mã này để tra cứu khi cần hỗ trợ (kể cả sau khi trả phòng).
          </p>
        </div>

        <h3 style="color: #173447;">Thông tin yêu cầu</h3>

        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 8px 0; color: #78858d;">Số phòng</td>
            <td style="padding: 8px 0;"><strong>${escapeEmailHtml_(data.room)}</strong></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78858d;">Loại yêu cầu</td>
            <td style="padding: 8px 0;">${escapeEmailHtml_(data.caseType)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78858d;">Nhóm vấn đề</td>
            <td style="padding: 8px 0;">${escapeEmailHtml_(data.category)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #78858d;">Nội dung</td>
            <td style="padding: 8px 0;">${escapeEmailHtml_(data.description)}</td>
          </tr>
        </table>

        <p style="margin-top: 22px;">
          Đội ngũ FIVITEL sẽ tiếp nhận và xử lý yêu cầu của bạn. Bạn có thể dùng
          <strong>mã yêu cầu (hoặc số phòng) cùng địa chỉ email này</strong>
          để tra cứu tiến độ.
        </p>

        <p>
          Trân trọng,<br>
          <strong>FIVITEL Boutique Danang</strong><br>
          <span style="color: #78858d; font-size: 13px;">Guest Service · Chăm sóc trải nghiệm lưu trú</span>
        </p>
      </div>

      <div style="background: #f8f6f1; padding: 16px; text-align: center; color: #78858d; font-size: 12px;">
        Đây là email tự động từ hệ thống FIVITEL Service Desk. Vui lòng không trả lời email này.
      </div>
    </div>
  `;

  const plainBody =
    'Xin chào ' + data.guest + ',\n\n' +
    'FIVITEL đã tiếp nhận yêu cầu hỗ trợ của bạn.\n\n' +
    'Mã Case: ' + caseId + '\n' +
    'Số phòng: ' + data.room + '\n' +
    'Loại yêu cầu: ' + data.caseType + '\n' +
    'Nhóm vấn đề: ' + data.category + '\n' +
    'Nội dung: ' + data.description + '\n\n' +
    'Bạn có thể dùng mã Case (hoặc số phòng) cùng địa chỉ email này ' +
    'để tra cứu tiến độ xử lý.\n\n' +
    'Trân trọng,\n' +
    'FIVITEL Boutique Danang';

  MailApp.sendEmail({
    to: recipient,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
    name: 'FIVITEL Boutique Danang'
  });
}


/* =========================================================
   7. EMAIL BÁO HOÀN TẤT + MỜI ĐÁNH GIÁ
   Gọi từ receptionConfirmCaseCompleted (receptionservice.gs)
========================================================= */

/**
 * Khối 5 ngôi sao trong email: mỗi sao là một liên kết mở trang Tra cứu,
 * điền sẵn mã Case và chọn sẵn số sao; khách chỉ cần nhập Gmail để xác minh rồi bấm Gửi.
 */
function guestRatingStarsHtml_(caseId) {
  const base = ScriptApp.getService().getUrl() + '?page=track&caseId=' + encodeURIComponent(caseId) + '&rate=';
  const labels = ['', 'Rất không hài lòng', 'Chưa hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];
  let cells = '';
  for (let n = 1; n <= 5; n++) {
    cells +=
      '<td align="center" style="padding:0 4px">' +
      '<a href="' + base + n + '" title="' + labels[n] + '" ' +
      'style="text-decoration:none;font-size:36px;line-height:40px;color:#c6a66b">&#9733;</a>' +
      '<div style="font-size:11px;color:#78858d;font-family:Arial,sans-serif">' + n + ' sao</div></td>';
  }
  return '<p style="margin:18px 0 6px;font-family:Arial,sans-serif;color:#263746">' +
    '<b>Bạn hài lòng với kết quả xử lý ở mức nào?</b><br>' +
    '<span style="font-size:13px;color:#78858d">Bấm vào số sao muốn chấm, trang đánh giá sẽ mở sẵn mã yêu cầu.</span></p>' +
    '<table role="presentation" cellspacing="0" cellpadding="0"><tr>' + cells + '</tr></table>';
}

function guestEmailHtml_(guest, paragraphs, extraHtml) {
  return '<div style="font-family:Arial,sans-serif;color:#263746;font-size:15px;line-height:1.55;max-width:560px">' +
    '<p>Xin chào ' + escapeEmailHtml_(guest) + ',</p>' +
    paragraphs.map(function (p) { return '<p>' + p + '</p>'; }).join('') +
    (extraHtml || '') +
    '<p style="margin-top:22px">Trân trọng,<br><b>FIVITEL Boutique Danang</b></p></div>';
}

function sendGuestCompletionEmail_(row, caseId) {
  const to = String(row['Email'] || '').trim();
  if (!to) return;

  const link = ScriptApp.getService().getUrl() + '?page=track';
  const rated = String(row['Đánh giá'] || '').trim() !== '';
  const guest = String(row['Khách'] || '').trim() || 'Quý khách';
  const result = String(row['Kết quả xử lý'] || '');

  MailApp.sendEmail({
    to: to,
    subject: rated
      ? '[FIVITEL] Yêu cầu ' + caseId + ' đã hoàn tất – cảm ơn bạn đã đánh giá'
      : '[FIVITEL] Yêu cầu ' + caseId + ' đã hoàn tất – mời bạn đánh giá',
    htmlBody: guestEmailHtml_(guest, [
      'Yêu cầu <b>' + escapeEmailHtml_(caseId) + '</b> của bạn đã được xử lý xong và đã đóng.',
      result ? 'Kết quả xử lý: ' + escapeEmailHtml_(result) : ''
    ].filter(Boolean), rated
      ? '<p>Cảm ơn bạn đã dành thời gian đánh giá dịch vụ.</p>'
      : guestRatingStarsHtml_(caseId)),
    body:
      'Xin chào ' + String(row['Khách'] || '') + ',\n\n' +
      'Yêu cầu ' + caseId + ' của bạn đã được xử lý xong.\n' +
      'Kết quả: ' + String(row['Kết quả xử lý'] || '') + '\n\n' +
      'Mời bạn dành 1 phút đánh giá mức độ hài lòng tại:\n' + link + '\n' +
      '(Nhập mã Case ' + caseId + ' và email đã dùng khi gửi yêu cầu)\n\n' +
      'Trân trọng,\nFIVITEL Boutique Danang',
    name: 'FIVITEL Boutique Danang'
  });
}


/* =========================================================
   7b. EMAIL BÁO LỄ TÂN KHI CÓ CASE LOẠI "KHÁC"
========================================================= */

function notifyReceptionOtherCase_(caseId, data) {
  const to = getRowsAsObjects_(APP_CONFIG.SHEETS.ACCOUNTS)
    .filter(function (a) {
      return normalizeRole_(a['Vai trò']) === APP_CONFIG.ROLES.RECEPTIONIST &&
        String(a['Trạng thái tài khoản'] || 'Hoạt động').trim() !== 'Bị khóa' &&
        String(a['Gmail'] || '').trim();
    })
    .map(function (a) { return String(a['Gmail']).trim(); })
    .filter(function (g, i, arr) { return arr.indexOf(g) === i; });
  if (!to.length) return;
  MailApp.sendEmail({
    to: to.join(','),
    subject: '[FIVITEL] Case loại "Khác" cần chọn bộ phận xử lý – ' + caseId,
    body: 'Có Case mới loại "Khác" cần Lễ tân xác nhận bộ phận phụ trách.\n' +
      '- Mã Case: ' + caseId + '\n- Phòng: ' + (data.room || '') + '\n- Khách: ' + (data.guest || '') +
      '\n- Nội dung: ' + (data.description || '') +
      '\n\nMở trang Lễ tân để chọn bộ phận: ' + ScriptApp.getService().getUrl() + '?page=login\n\nFIVITEL Service Desk',
    name: APP_CONFIG.APP_NAME
  });
}


/* =========================================================
   8. HÀM PHỤ
========================================================= */

/** Làm sạch nội dung đưa vào email HTML */
/**
 * Thông báo tiến độ cho khách qua Gmail.
 * kind = 'ACCEPTED' (nhân viên đã tiếp nhận) | 'RESOLVED' (nhân viên đã xử lý xong, chờ Lễ tân xác nhận)
 * Trả về true nếu đã gửi.
 */
function sendGuestProgressEmail_(row, caseId, kind, staffName, resolution) {
  const to = String(row['Email'] || '').trim();
  if (!to || to.indexOf('@') === -1) return false;

  const guest = String(row['Khách'] || '').trim() || 'Quý khách';
  const issue = String(row['Loại Case'] || '') + ' – ' + String(row['Nhóm vấn đề'] || '');
  const link = ScriptApp.getService().getUrl() + '?page=track';
  let subject;
  let body;
  let htmlBody = '';

  if (kind === 'ACCEPTED') {
    subject = '[FIVITEL] Yêu cầu ' + caseId + ' đang được xử lý';
    body =
      'Xin chào ' + guest + ',\n\n' +
      'Yêu cầu ' + caseId + ' (' + issue + ', phòng ' + String(row['Phòng'] || '') + ') ' +
      'đã được nhân viên ' + (staffName || 'của khách sạn') + ' tiếp nhận và đang xử lý.\n\n' +
      'Bạn có thể theo dõi tiến độ tại: ' + link + '\n' +
      '(Nhập mã Case ' + caseId + ' và email đã dùng khi gửi yêu cầu)\n\n' +
      'Trân trọng,\nFIVITEL Boutique Danang';
  } else if (kind === 'RESOLVED') {
    subject = '[FIVITEL] Yêu cầu ' + caseId + ' đã được xử lý xong – mời bạn đánh giá';
    body =
      'Xin chào ' + guest + ',\n\n' +
      'Yêu cầu ' + caseId + ' (' + issue + ') đã được nhân viên ' + (staffName || 'của khách sạn') + ' xử lý xong.\n' +
      (resolution ? 'Kết quả: ' + resolution + '\n' : '') +
      '\nLễ tân sẽ liên hệ để xác nhận bạn đã hài lòng trước khi đóng yêu cầu.\n' +
      'Mời bạn đánh giá 1–5 sao tại: ' + link + '&caseId=' + encodeURIComponent(caseId) + '\n\n' +
      'Trân trọng,\nFIVITEL Boutique Danang';
    htmlBody = guestEmailHtml_(guest, [
      'Yêu cầu <b>' + escapeEmailHtml_(caseId) + '</b> (' + escapeEmailHtml_(issue) + ') đã được nhân viên ' +
        escapeEmailHtml_(staffName || 'của khách sạn') + ' xử lý xong.',
      resolution ? '<b>Kết quả xử lý:</b> ' + escapeEmailHtml_(resolution) : '',
      'Lễ tân sẽ liên hệ để xác nhận bạn đã hài lòng trước khi đóng yêu cầu. Nếu vấn đề vẫn chưa được giải quyết, vui lòng báo lại Lễ tân.'
    ].filter(Boolean), guestRatingStarsHtml_(caseId));
  } else {
    return false;
  }

  const mail = { to: to, subject: subject, body: body, name: 'FIVITEL Boutique Danang' };
  if (htmlBody) mail.htmlBody = htmlBody;
  MailApp.sendEmail(mail);
  return true;
}

function escapeEmailHtml_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Chạy MỘT LẦN trong Apps Script để cấp quyền gửi email */
function authorizeGuestEmail() {
  const remaining = MailApp.getRemainingDailyQuota();
  Logger.log('Số email còn có thể gửi hôm nay: ' + remaining);
  return remaining;
}