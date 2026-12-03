/**
 * FIVITEL SERVICE DESK
 * Xác thực tài khoản và phân quyền
 */

/**
 * Lấy Salt dùng để mã hóa mật khẩu
 */
function getPasswordSalt_() {
  const salt = PropertiesService.getScriptProperties()
    .getProperty('FIVITEL_PASSWORD_SALT');

  if (!salt || salt.length < 32) {
    throw new Error(
      'FIVITEL_PASSWORD_SALT chưa được thiết lập hoặc không hợp lệ.'
    );
  }

  return salt;
}

/**
 * Mã hóa mật khẩu bằng SHA-256 + Salt
 */
function hashPassword_(password, salt) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + password,
    Utilities.Charset.UTF_8
  );

  return bytes.map(function(byte) {
    const value = (byte + 256) % 256;
    return value.toString(16).padStart(2, '0');
  }).join('');
}

/**
 * Chuẩn hóa vai trò tài khoản thành CHỮ IN HOA để khớp với APP_CONFIG.ROLES
 */
function normalizeRole_(role) {
  const r = String(role || '').trim().toUpperCase();
  return r === 'ADMIN' ? 'MANAGER' : r;   // tài khoản "Admin" cũ được coi là Quản lý (MVP không có Admin)
}

/** Ghi trạng thái khóa / số lần sai vào sheet Accounts (tự thêm cột nếu thiếu). */
function setAccountFields_(username, fields) {
  const sheet = getSheet_(APP_CONFIG.SHEETS.ACCOUNTS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const uCol = headers.indexOf('Tên đăng nhập');
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][uCol] || '').trim().toLowerCase() === String(username).trim().toLowerCase()) {
      Object.keys(fields).forEach(function (name) {
        let c = headers.indexOf(name);
        if (c === -1) { c = sheet.getLastColumn(); sheet.getRange(1, c + 1).setValue(name); headers.push(name); }
        sheet.getRange(i + 1, c + 1).setValue(fields[name]);
      });
      return true;
    }
  }
  return false;
}

/**
 * Đăng nhập và trả về token + trang.
 * Lưu ý: Hàm getRolePage_() đã được định nghĩa chuẩn ở Config.gs nên không viết trùng ở đây nữa.
 */
function login(username, password) {
  try {
    const cleanUsername = String(username || '').trim();
    const suppliedPassword = String(password || '');

    if (!cleanUsername || !suppliedPassword) {
      return { success: false, message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
    }

    // 1. Lấy danh sách tài khoản
    const accounts = getRowsAsObjects_(APP_CONFIG.SHEETS.ACCOUNTS);

    // 2. Tìm tài khoản (so sánh không phân biệt chữ hoa/thường)
    const account = accounts.find(item =>
      String(item['Tên đăng nhập'] || '').trim().toLowerCase() === cleanUsername.toLowerCase()
    );

    if (!account) {
      return { success: false, message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
    }

    if (String(account['Trạng thái tài khoản'] || 'Hoạt động').trim() === 'Bị khóa') {
      return { success: false, message: 'Tài khoản đang bị khóa. Vui lòng liên hệ Quản lý.' };
    }

    // Tạm khóa 15 phút sau 5 lần đăng nhập sai liên tiếp (UC-01)
    const R = APP_CONFIG.RULES;
    const lockedUntil = account['Khóa đến'] instanceof Date ? account['Khóa đến'] : (account['Khóa đến'] ? new Date(account['Khóa đến']) : null);
    if (lockedUntil && !isNaN(lockedUntil.getTime()) && lockedUntil.getTime() > Date.now()) {
      const left = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000);
      return { success: false, message: 'Tài khoản đang tạm khóa do nhập sai mật khẩu nhiều lần. Vui lòng thử lại sau ' + left + ' phút.' };
    }

    // 3. Kiểm tra mật khẩu
    const storedHash = String(account['Mật khẩu (đã mã hóa)'] || '').trim();
    if (!/^[a-f0-9]{64}$/i.test(storedHash)) {
      return { success: false, message: 'Tài khoản chưa được thiết lập mật khẩu hợp lệ.' };
    }
    const computedHash = hashPassword_(suppliedPassword, getPasswordSalt_());
    if (computedHash !== storedHash.toLowerCase()) {
      const fails = (Number(account['Số lần đăng nhập sai']) || 0) + 1;
      if (fails >= R.LOCK_AFTER_FAILS) {
        setAccountFields_(account['Tên đăng nhập'], {
          'Số lần đăng nhập sai': 0,
          'Khóa đến': new Date(Date.now() + R.LOCK_MINUTES * 60000)
        });
        return { success: false, message: 'Bạn đã nhập sai ' + R.LOCK_AFTER_FAILS + ' lần liên tiếp. Tài khoản tạm khóa ' + R.LOCK_MINUTES + ' phút.' };
      }
      setAccountFields_(account['Tên đăng nhập'], { 'Số lần đăng nhập sai': fails });
      return { success: false, message: 'Tên đăng nhập hoặc mật khẩu không chính xác (còn ' + (R.LOCK_AFTER_FAILS - fails) + ' lần thử).' };
    }
    if (Number(account['Số lần đăng nhập sai']) || account['Khóa đến']) {
      setAccountFields_(account['Tên đăng nhập'], { 'Số lần đăng nhập sai': 0, 'Khóa đến': '' });
    }

    // 4. Kiểm tra vai trò – chuẩn hoá thành chữ IN HOA (VD: "RECEPTIONIST", "STAFF", "MANAGER")
    const role = normalizeRole_(account['Vai trò']);

    const allowedRoles = Object.values(APP_CONFIG.ROLES);
    if (!allowedRoles.includes(role) || role === APP_CONFIG.ROLES.CUSTOMER) {
      return { success: false, message: 'Vai trò tài khoản chưa hợp lệ để đăng nhập.' };
    }

    // 5. Xác định trang điều hướng
    const page = getRolePage_(role);
    if (!page) {
      return { success: false, message: 'Không tìm thấy trang phù hợp với vai trò tài khoản.' };
    }

    // 6. Tạo session token tương ứng với từng vai trò
    let sessionToken = '';
    if (role === APP_CONFIG.ROLES.STAFF) {
      sessionToken = createFivitelSession_(account, role);
    } else if (role === APP_CONFIG.ROLES.RECEPTIONIST) {
      sessionToken = createFivitelReceptionSession_(account, role);
    } else if (role === APP_CONFIG.ROLES.MANAGER) {
      sessionToken = createFivitelManagerSession_(account, role);
    }

    if (!sessionToken) {
      throw new Error('Không tạo được session đăng nhập.');
    }

    // 7. Trả về kết quả
    return {
      success: true,
      role: role,
      name: String(account['Họ tên'] || cleanUsername),
      employeeId: String(account['Mã nhân viên'] || ''),
      page: page,
      sessionToken: sessionToken,
      message: 'Đăng nhập thành công.'
    };
  } catch (e) {
    console.error('Lỗi đăng nhập:', e);
    return { success: false, message: 'Đã xảy ra lỗi trong quá trình đăng nhập. Vui lòng thử lại.' };
  }
}

/**
 * Thiết lập mật khẩu cho tài khoản 
 */
function setupTestAccountPassword() {
  const username = 'TEN_DANG_NHAP';
  const newPassword = 'DOI_MAT_KHAU_TRUOC_KHI_CHAY';

  if (!username || !newPassword) {
    throw new Error('Vui lòng nhập tên đăng nhập và mật khẩu.');
  }

  if (newPassword.length < 10) {
    throw new Error('Mật khẩu phải có ít nhất 10 ký tự.');
  }

  const salt = getPasswordSalt_();
  const passwordHash = hashPassword_(newPassword, salt);

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(APP_CONFIG.SHEETS.ACCOUNTS);

  if (!sheet) {
    throw new Error('Không tìm thấy sheet Accounts.');
  }

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    throw new Error('Sheet Accounts chưa có dữ liệu tài khoản.');
  }

  const headers = data[0].map(function(header) {
    return String(header).trim();
  });

  const usernameColumn = headers.indexOf('Tên đăng nhập');
  const passwordColumn = headers.indexOf('Mật khẩu (đã mã hóa)');

  if (usernameColumn === -1 || passwordColumn === -1) {
    throw new Error('Không tìm thấy cột Tên đăng nhập hoặc Mật khẩu (đã mã hóa).');
  }

  let targetRow = -1;
  for (let i = 1; i < data.length; i++) {
    const currentUsername = String(data[i][usernameColumn] || '').trim().toLowerCase();
    if (currentUsername === username.trim().toLowerCase()) {
      targetRow = i + 1;
      break;
    }
  }

  if (targetRow === -1) {
    throw new Error('Không tìm thấy tài khoản: ' + username);
  }

  sheet.getRange(targetRow, passwordColumn + 1).setValue(passwordHash);
  console.log('Đã thiết lập mật khẩu thành công cho tài khoản: ' + username);

  return {
    success: true,
    message: 'Thiết lập mật khẩu thành công.',
    username: username
  };
}