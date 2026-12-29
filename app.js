"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);
const collator = new Intl.Collator("vi");
const formatDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeZone: "UTC" });
const content = $("#content");
const dialog = $("#dialog");
const searchInput = $("#global-search");
const authScreen = $("#auth-screen");
const appShell = $(".app-shell");
const authChannel = typeof BroadcastChannel === "function" ? new BroadcastChannel("tu-sach-moc:auth") : null;
const legacyStoreKey = "tu-sach-moc:v1";
const productName = "Personal Library";
const libraryUrl = "/api/library";
const appOrigin = "http://127.0.0.1:8765";
const projectRepository = "https://github.com/quanle26-wq/Personal-Library";
const hostedOnGitHub = location.hostname.endsWith(".github.io");
const emptyRevision = '"new"';
const serverVersion = "7";
const bookTransferType = "application/vnd.tusachmoc.file";
const bookFileLimit = 50 * 1024 * 1024;
const coverFileLimit = 5 * 1024 * 1024;
const bookExtensions = [".pdf", ".epub", ".mobi", ".azw3", ".docx", ".txt"];
const coverExtensions = [".jpg", ".jpeg", ".png", ".webp"];

const paths = {
  brand: '<path d="M12 7c-2.5-2.5-6.1-3-9-2v13c3-1 6.2-.5 9 2 2.8-2.5 6-3 9-2V5c-2.9-1-6.5-.5-9 2Zm0 0v13M6 9h2m8 0h2M6 13h2m8 0h2"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  books: '<path d="M3 4h4v16H3zM10 4h4v16h-4zM16 5l4-1 4 15-4 1z" transform="translate(0 0) scale(.95 1)"/>',
  loan: '<path d="M4 7h15m-4-4 4 4-4 4m5 6H5m4-4-4 4 4 4"/>',
  chart: '<path d="M3 3v17h18M8 15v-4m5 4V8m5 7V5"/>',
  settings: '<path d="M10 3h4l.6 2.5 1.4.8 2.5-.7 2 3.5-1.8 1.8v1.7l1.8 1.8-2 3.5-2.5-.7-1.4.8L14 21h-4l-.6-2.5-1.4-.8-2.5.7-2-3.5 1.8-1.8v-1.7L3.5 9.6l2-3.5 2.5.7 1.4-.8L10 3Z"/><circle cx="12" cy="12" r="2.7"/>',
  database: '<ellipse cx="12" cy="5.5" rx="7.4" ry="3"/><path d="M4.6 5.5V18c0 1.7 3.3 3 7.4 3s7.4-1.3 7.4-3V5.5M4.6 11.7c0 1.7 3.3 3 7.4 3s7.4-1.3 7.4-3"/>',
  home: '<path d="m3 10 9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  openBook: '<path d="M12 6.5c-2.5-2.2-6.4-2.8-9-1.8v14c2.6-1 6.5-.4 9 1.8 2.5-2.2 6.4-2.8 9-1.8v-14c-2.6-1-6.5-.4-9 1.8Zm0 0v14"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  bookmark: '<path d="M6 3.5h12v17l-6-4-6 4z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  edit: '<path d="m15 5 4 4m-14 6L16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19l-5 1z"/>',
  delete: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-7 4v7m3-7v7"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  upload: '<path d="M12 15V3m-4 4 4-4 4 4M4 16v4h16v-4"/>',
  up: '<path d="m6 10 6-6 6 6m-6-6v16"/>',
  down: '<path d="m6 14 6 6 6-6m-6-10v16"/>',
  print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1"/>',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

const pages = {
  "tong-quan": "Tổng quan", "tu-sach": "Tủ sách", "muon-tra": "Mượn trả",
  "thong-ke": "Thống kê", "cai-dat": "Cài đặt",
};
const statuses = {
  reading: { label: "Đang đọc", icon: "openBook" },
  done: { label: "Đã đọc", icon: "check" },
  unread: { label: "Chưa đọc", icon: "bookmark" },
};
const loanStatuses = {
  active: "Đang cho mượn", overdue: "Quá hạn", returned: "Đã trả",
};
const orderOptions = { newest: "Mới thêm", title: "Tên sách A–Z", author: "Tác giả A–Z" };
const bookFormats = { physical: "Bản cứng", digital: "Bản mềm" };
const bookFormat = (book) => book.format ?? "physical";
const bookChapters = (book) => book?.chapters ?? [];
const bookFiles = (book) => [book.cover, book.attachment, ...bookChapters(book).map((chapter) => chapter.attachment)].filter(Boolean);
let page = "tong-quan";
let statusFilter = "all";
let formatFilter = "all";
let loanFilter = "all";
let view = "grid";
let order = "newest";
let search = "";
let toastTimer;
let dialogOrigin;
let coverPreviewUrl;
let revision = null;
let loading = true;
let saving = false;
let libraryAvailable = false;
let storageIssue = "";
let previewData = null;
let wrongAddress = false;
let account = null;
let authMode = "welcome";
let profiles = [];
let legacyAccounts = [];
let selectedLegacyName = "";
let authPending = false;
let authNotice = "";
let data = { version: 1, books: [], loans: [] };

function dateAtOffset(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function showDate(value) {
  return value ? formatDate.format(new Date(`${value}T00:00:00Z`)) : "—";
}

function makeId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (part) => part.toString(16).padStart(2, "0")).join("");
}

function makeSamples() {
  const records = [
    ["Nhà giả kim", "Paulo Coelho", "Tiểu thuyết", "done", 100, "Kệ A1"],
    ["Hoàng tử bé", "Antoine de Saint-Exupéry", "Văn học", "done", 100, "Kệ A1"],
    ["Thói quen nguyên tử", "James Clear", "Phát triển bản thân", "reading", 60, "Kệ B1"],
    ["Bước chậm lại giữa thế gian vội vã", "Haemin Sunim", "Phát triển bản thân", "unread", 0, "Kệ B1"],
    ["Tôi thấy hoa vàng trên cỏ xanh", "Nguyễn Nhật Ánh", "Văn học", "reading", 35, "Kệ A2"],
    ["Đất rừng phương Nam", "Đoàn Giỏi", "Văn học", "unread", 0, "Kệ A2"],
    ["Ông già và biển cả", "Ernest Hemingway", "Tiểu thuyết", "done", 100, "Kệ A1"],
    ["Totto-chan bên cửa sổ", "Kuroyanagi Tetsuko", "Hồi ký", "unread", 0, "Kệ B2"],
  ];
  const books = records.map(([title, author, genre, status, progress, location], artwork) => ({
    id: `mau-${artwork + 1}`, title, author, genre, status, progress, location, artwork,
    notes: "", createdOn: dateAtOffset(-artwork),
  }));
  return {
    version: 1, books,
    loans: [
      { id: "luot-mau-1", bookId: "mau-6", bookTitle: books[5].title, borrower: "Minh Anh", borrowedOn: dateAtOffset(-3), dueOn: dateAtOffset(4), returnedOn: "" },
      { id: "luot-mau-2", bookId: "mau-7", bookTitle: books[6].title, borrower: "Hoàng Nam", borrowedOn: dateAtOffset(-15), dueOn: dateAtOffset(-1), returnedOn: "" },
      { id: "luot-mau-3", bookId: "mau-1", bookTitle: books[0].title, borrower: "Khánh Linh", borrowedOn: dateAtOffset(-24), dueOn: dateAtOffset(-14), returnedOn: dateAtOffset(-17) },
    ],
  };
}

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validFilename(name, extensions) {
  return typeof name === "string" && name.length <= 255 && !/[\u0000-\u001f<>:"/\\|?*]/.test(name) &&
    extensions.some((extension) => name.toLowerCase().endsWith(extension));
}

function validFile(file, extensions = bookExtensions, limit = bookFileLimit) {
  return validFilename(file.name, extensions) && Number.isInteger(file.size) && file.size > 0 && file.size <= limit;
}

const invalidFileMessage = "Chọn tệp PDF, EPUB, MOBI, AZW3, DOCX hoặc TXT có dung lượng từ 1 byte đến 50 MB.";
const invalidCoverMessage = "Chọn ảnh JPG, PNG hoặc WebP có dung lượng tối đa 5 MB.";

function prepareAttachment(file, existing = null) {
  if (!file) return { attachment: existing, upload: null };
  const id = makeId();
  return { attachment: { id, name: file.name, size: file.size }, upload: { id, file } };
}

function fileSizeLabel(bytes) {
  const unit = bytes >= 1024 * 1024 ? "MB" : bytes >= 1024 ? "KB" : "B";
  const size = bytes / (unit === "MB" ? 1024 * 1024 : unit === "KB" ? 1024 : 1);
  return `${size.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} ${unit}`;
}

function validateBackup(candidate) {
  if (candidate?.version !== 1 || !Array.isArray(candidate.books) || !Array.isArray(candidate.loans)) {
    throw new Error(`Tệp phải là bản sao lưu JSON phiên bản 1 của ${productName}.`);
  }
  const fields = (record, limits) => Object.entries(limits).every(([key, [max, required = false]]) =>
    typeof record[key] === "string" && record[key].length <= max && (!required || record[key].trim().length > 0));
  const validId = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(value);
  const bookIds = new Set();
  const fileIds = new Set();
  const addSavedFile = (file, extensions, limit) => {
    if (typeof file.id !== "string" || !/^[a-f0-9]{32}$/.test(file.id) || fileIds.has(file.id) ||
        !validFile(file, extensions, limit)) return false;
    fileIds.add(file.id);
    return true;
  };
  const loanIds = new Set();
  const activeBooks = new Set();
  const badBook = candidate.books.some((book) => {
    if (!book || !validId(book.id) || bookIds.has(book.id) || !Object.hasOwn(statuses, book.status) ||
        !fields(book, { title: [160, true], author: [120, true], genre: [80, true], location: [80], notes: [1200] }) ||
        !isDate(book.createdOn) || !Number.isInteger(book.progress) || book.progress < 0 || book.progress > 100 ||
        (book.status === "done" && book.progress !== 100) || (book.status === "unread" && book.progress !== 0) ||
        (book.artwork !== null && (!Number.isInteger(book.artwork) || book.artwork < 0 || book.artwork > 7))) return true;
    const chapters = bookChapters(book);
    if (!Object.hasOwn(bookFormats, bookFormat(book)) || !Array.isArray(chapters) ||
        (chapters.length && bookFormat(book) !== "digital")) return true;
    if (book.cover != null && !addSavedFile(book.cover, coverExtensions, coverFileLimit)) return true;
    const chapterIds = new Set();
    for (const chapter of chapters) {
      if (!chapter || typeof chapter.id !== "string" || !/^[a-f0-9]{32}$/.test(chapter.id) ||
          chapterIds.has(chapter.id) || !fields(chapter, { title: [160, true] })) return true;
      chapterIds.add(chapter.id);
    }
    for (const record of [book, ...chapters]) {
      const attachment = record.attachment;
      if (attachment == null) continue;
      if (bookFormat(book) !== "digital" || !addSavedFile(attachment)) return true;
    }
    bookIds.add(book.id);
    return false;
  });
  const badLoan = candidate.loans.some((loan) => {
    if (!loan || !validId(loan.id) || !validId(loan.bookId) || loanIds.has(loan.id) ||
        !fields(loan, { bookTitle: [160, true], borrower: [100, true] }) ||
        !isDate(loan.borrowedOn) || !isDate(loan.dueOn) || loan.dueOn < loan.borrowedOn) return true;
    if (loan.returnedOn !== "") {
      if (!isDate(loan.returnedOn) || loan.returnedOn < loan.borrowedOn) return true;
    } else {
      if (!bookIds.has(loan.bookId) || activeBooks.has(loan.bookId)) return true;
      activeBooks.add(loan.bookId);
    }
    loanIds.add(loan.id);
    return false;
  });
  if (badBook || badLoan) throw new Error("Bản sao lưu chứa thông tin sách hoặc lượt mượn không hợp lệ.");
  return candidate;
}

function readLegacyData() {
  try {
    return localStorage.getItem(legacyStoreKey);
  } catch {
    return null;
  }
}

function writeLibrary(next, uploads = []) {
  const json = JSON.stringify(next, null, 2) + "\n";
  const headers = { "Content-Type": "application/json", "If-Match": revision, "X-Library-Account": account.id };
  let body = json;
  if (uploads.length) {
    const metadata = new Blob([json]);
    headers["Content-Type"] = "application/octet-stream";
    headers["X-Library-Json-Bytes"] = String(metadata.size);
    headers["X-Book-File-Id"] = uploads.map((upload) => upload.id).join(",");
    body = new Blob([metadata, ...uploads.map((upload) => upload.file)]);
  }
  return fetch(libraryUrl, {
    method: "PUT",
    headers, body,
  });
}

async function handleStartupFailure(response, migrateLegacy) {
  revision = null;
  const recognizedServer = response?.headers.get("X-Tu-Sach-Moc") === serverVersion;
  wrongAddress = location.origin !== appOrigin && !recognizedServer;
  if (!wrongAddress) {
    storageIssue = "Không đọc được tủ sách trên máy. Kiểm tra cửa sổ KhoiDong.cmd và thử tải lại.";
    return;
  }

  storageIssue = "Trang này là bản xem trước. Dữ liệu được lưu qua ứng dụng tại 127.0.0.1:8765.";
  if (!migrateLegacy) return;
  const previous = readLegacyData();
  if (previous !== null) {
    try {
      previewData = validateBackup(JSON.parse(previous));
    } catch {
      storageIssue = "Trang này là bản xem trước. Dữ liệu cũ của trình duyệt tại địa chỉ này không đọc được.";
    }
    return;
  }

  if (location.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(location.hostname)) return;
  try {
    const health = await fetch(`${appOrigin}/health`, { cache: "no-store", signal: AbortSignal.timeout(1800) });
    if (health.ok && await health.text() === "tu-sach-moc") {
      storageIssue = "Đang mở ứng dụng tại 127.0.0.1:8765…";
      location.replace(`${appOrigin}/${location.hash}`);
    }
  } catch {
    // The launch screen remains available while the local server is stopped.
  }
}

async function loadData(migrateLegacy = false) {
  let response;
  try {
    response = await fetch(libraryUrl, { cache: "no-store", headers: { "X-Library-Account": account.id } });
    if (response.status === 401) return clearAccount("Phiên đã kết thúc. Hãy đăng nhập lại.");
    revision = response.headers.get("ETag");
    if (!response.ok || !revision || response.headers.get("X-Tu-Sach-Moc") !== serverVersion) throw new Error();
  } catch {
    return handleStartupFailure(response, migrateLegacy);
  }

  storageIssue = "";
  wrongAddress = false;
  if (revision !== emptyRevision) {
    try {
      data = validateBackup(await response.json());
      libraryAvailable = true;
    } catch {
      storageIssue = "Tệp tủ sách có nội dung không hợp lệ. Bạn có thể khôi phục từ bản sao lưu trong Cài đặt.";
    }
    return;
  }

  const previous = migrateLegacy && account.owner ? readLegacyData() : null;
  if (previous === null) {
    data = account.owner ? makeSamples() : { version: 1, books: [], loans: [] };
    libraryAvailable = true;
    return;
  }
  try {
    data = validateBackup(JSON.parse(previous));
    libraryAvailable = true;
  } catch {
    storageIssue = "Không đọc được dữ liệu của phiên bản cũ. Bạn có thể khôi phục từ tệp JSON trong Cài đặt.";
    return;
  }
  try {
    const migrated = await writeLibrary(data);
    if (migrated.status === 401) return clearAccount("Phiên đã kết thúc. Hãy đăng nhập lại.");
    if (migrated.status === 412) return await loadData();
    const tag = migrated.headers.get("ETag");
    if (!migrated.ok || !tag) throw new Error();
    revision = tag;
    notify("Đã chuyển dữ liệu từ trình duyệt sang tệp trên máy.");
  } catch {
    storageIssue = "Chưa chuyển được dữ liệu cũ sang tệp trên máy. Kiểm tra quyền ghi thư mục dữ liệu rồi tải lại trang.";
  }
}

async function commit(next, message, replace = false, uploads = [], onSaved = null) {
  if (saving) return;
  if (!account || !revision || (storageIssue && !replace)) return operationError(storageIssue || "Đang mở tủ sách.");
  const accountId = account.id;
  const form = $("form", dialog);
  const submit = form?.querySelector('[type="submit"]');
  const submitLabel = submit?.textContent;
  saving = true;
  if (submit) {
    submit.disabled = true;
    if (uploads.length) submit.textContent = "Đang lưu tệp…";
  }
  try {
    validateBackup(next);
    const response = await writeLibrary(next, uploads);
    if (account?.id !== accountId) return;
    if (response.status === 401) return clearAccount("Phiên đã kết thúc. Hãy đăng nhập lại.");
    if (response.status === 412) {
      await loadData();
      if (replace && dialog.open) dialog.close();
      render();
      return operationError(storageIssue || "Tệp đã thay đổi từ phiên khác. Hãy kiểm tra dữ liệu mới rồi thực hiện lại thao tác.");
    }
    if (response.status === 413) return operationError("Tủ sách vượt giới hạn 12 MB. Không lưu được thay đổi.");
    if (uploads.length && response.status === 400) return operationError("Không lưu được tệp đính kèm. Kiểm tra định dạng và dung lượng rồi thử lại.");
    const tag = response.headers.get("ETag");
    if (!response.ok || !tag) throw new Error();
    revision = tag;
    data = next;
    libraryAvailable = true;
    storageIssue = "";
    if (!onSaved && dialog.open) dialog.close();
    render();
    onSaved?.();
    if (message) notify(message);
  } catch {
    operationError("Không lưu được vào tệp trên máy. Kiểm tra cửa sổ KhoiDong.cmd và quyền ghi thư mục dữ liệu.");
  } finally {
    saving = false;
    if (submit) {
      submit.disabled = false;
      submit.textContent = submitLabel;
    }
  }
}

const authErrors = {
  credentials: "Tên đăng nhập cần 3–32 ký tự hợp lệ và mật khẩu cần 12–128 ký tự.",
  duplicate: "Tên đăng nhập này đã được sử dụng.",
  incorrect: "Tên đăng nhập hoặc mật khẩu chưa đúng.",
  wait: "Bạn đã thử quá nhiều lần. Hãy thử lại sau một phút.",
  storage: "Không thể mở hoặc ghi thư mục tài khoản trên máy.",
};

function renderAuth() {
  const register = authMode === "register";
  const welcome = authMode === "welcome";
  const choosingLegacy = authMode === "login";
  const title = welcome ? "Mở tủ sách" : register ? "Tạo người dùng" : choosingLegacy ? "Chọn người dùng cũ" : "Mở tủ sách của " + selectedLegacyName;
  authScreen.innerHTML = `<div class="auth-art">
    <div class="brand"><span class="brand-mark">${icon("brand")}</span>
      <span><strong>${productName}</strong><small>THƯ VIỆN CÁ NHÂN</small></span>
    </div>
    <div class="auth-art-copy"><p>Tủ sách của bạn</p></div>
  </div>
  <div class="auth-panel">
    <div class="auth-content">
      <h1>${escapeHtml(title)}</h1>
      ${authNotice ? `<p class="notice auth-notice" role="status">${escapeHtml(authNotice)}</p>` : ""}
      ${welcome ? `<div class="user-actions">
        ${profiles.map((profile) => `<button class="button" type="button" data-action="select-profile" data-id="${escapeHtml(profile.id)}">${escapeHtml(profile.username)}</button>`).join("")}
        <button type="button" class="button primary" data-action="auth-register">Tạo người dùng</button>
        ${legacyAccounts.length ? '<button type="button" class="button" data-action="auth-login">Mở tài khoản cũ</button>' : ""}
      </div>` : `
      <button type="button" class="button back-to-users" data-action="auth-welcome">Quay lại</button>
      ${choosingLegacy ? `<div class="user-actions">
        ${legacyAccounts.map((profile) => `<button type="button" class="button" data-action="choose-legacy" data-id="${escapeHtml(profile.id)}">${escapeHtml(profile.username)}</button>`).join("")}
      </div>` : `<form id="auth-form">
        <label class="field" ${register ? "" : "hidden"}>${register ? "Tên người dùng" : "Tên đăng nhập"}
          <input id="auth-username" name="username" value="${register ? "" : escapeHtml(selectedLegacyName)}" maxlength="${register ? 80 : 32}" autocomplete="${register ? "off" : "username"}" required>
        </label>
        ${register ? "" : '<label class="field">Mật khẩu<input type="password" name="password" autocomplete="current-password" required></label>'}
        <p id="auth-error" class="dialog-error" role="alert" hidden></p>
        <button type="submit" class="button primary">${register ? "Tạo người dùng" : "Đăng nhập"}</button>
      </form>`}`}
      <p class="auth-device">${icon("database")} Tài khoản và tủ sách được lưu trên máy này.</p>
    </div>
  </div>`;
  document.title = `${title} · ${productName}`;
}

function renderProjectDownload() {
  appShell.hidden = true;
  authScreen.hidden = false;
  authScreen.setAttribute("aria-label", "Tải ứng dụng");
  $(".skip-link").hidden = true;
  document.title = productName;
  authScreen.innerHTML = `<div class="auth-art" aria-hidden="true"></div>
    <main class="auth-panel">
      <div class="auth-content">
        <h1>${productName}</h1>
        <p class="auth-description">Ứng dụng quản lý tủ sách cá nhân trên Windows. Theo dõi sách bản cứng, bản mềm, từng chương và lịch sử mượn trả.</p>
        <div class="heading-actions">
          <a class="button primary" href="${projectRepository}/archive/refs/heads/main.zip">${icon("download")}Tải cho Windows</a>
          <a class="button" href="${projectRepository}">Xem mã nguồn</a>
        </div>
        <ol class="project-download-steps">
          <li>Giải nén tệp ZIP.</li>
          <li>Nhấp đúp <code>KhoiDong.cmd</code> để mở ứng dụng.</li>
          <li>Tạo người dùng rồi chọn tên để mở tủ sách riêng.</li>
        </ol>
        <p class="auth-device">${icon("database")} Tủ sách và tệp đính kèm được lưu trên máy của bạn.</p>
      </div>
    </main>`;
}

function setAuthMode(mode) {
  if (authPending || authMode === mode) return;
  authNotice = "";
  authMode = mode;
  renderAuth();
  ($("#auth-username") || $('[data-action="auth-register"]'))?.focus();
}

function clearAccount(message) {
  if (dialog.open) dialog.close();
  account = null;
  revision = null;
  loading = false;
  storageIssue = "";
  wrongAddress = false;
  libraryAvailable = false;
  data = { version: 1, books: [], loans: [] };
  statusFilter = "all";
  formatFilter = "all";
  loanFilter = "all";
  search = "";
  searchInput.value = "";
  $("#account-name").textContent = "";
  authMode = "welcome";
  authNotice = message;
  render();
  ($("#auth-username") || $('[data-action="auth-register"]'))?.focus();
}

function authRequest(action, payload = {}) {
  return fetch(`/api/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

async function startApp() {
  let response;
  try {
    response = await fetch("/health", { cache: "no-store", credentials: "omit" });
    if (!response.ok || response.headers.get("X-Tu-Sach-Moc") !== serverVersion) throw new Error();
    response = await fetch("/api/session", { cache: "no-store" });
    if (!response.ok || response.headers.get("X-Tu-Sach-Moc") !== serverVersion) throw new Error();
    const session = await response.json();
    account = session.account;
    profiles = session.profiles;
    legacyAccounts = session.legacy;
    if (account) await loadData(true);
  } catch {
    await handleStartupFailure(response, true);
  } finally {
    loading = false;
    render();
  }
}

authScreen.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authPending) return;
  const form = event.target;
  const fields = new FormData(form);
  const error = $("#auth-error");
  const showError = (message) => { error.textContent = message; error.hidden = false; };
  const register = authMode === "register";
  const username = String(fields.get("username")).trim();
  const password = String(fields.get("password"));
  if (!username) return showError("Hãy nhập tên người dùng.");
  authPending = true;
  error.hidden = true;
  const submit = $('button[type="submit"]', form);
  submit.disabled = true;
  const label = submit.innerHTML;
  submit.textContent = register ? "Đang tạo tài khoản…" : "Đang đăng nhập…";
  try {
    const response = await authRequest(register ? "create-profile" : "login", register ? { name: username } : { username, password });
    const result = await response.json();
    if (!response.ok) return showError(authErrors[result.code] || "Không thực hiện được. Hãy thử lại.");
    if (register) {
      profiles.push(result.profile);
      authChannel?.postMessage("profiles-changed");
      authMode = "welcome";
      authNotice = "Đã tạo người dùng. Chọn tên để mở tủ sách.";
      renderAuth();
      $(`[data-id="${result.profile.id}"]`, authScreen)?.focus();
      return;
    }
    account = result.account;
    authNotice = "";
    loading = true;
    render();
    authChannel?.postMessage("session-changed");
    await loadData(true);
    if (account) notify(register ? "Đã tạo tài khoản." : "Đã đăng nhập.");
  } catch {
    showError("Không kết nối được với ứng dụng. Hãy kiểm tra KhoiDong.cmd.");
  } finally {
    authPending = false;
    submit.disabled = false;
    submit.innerHTML = label;
    if (loading) {
      loading = false;
      render();
      if (account) content.focus();
    }
  }
});

async function selectProfile(id) {
  if (authPending) return;
  authPending = true;
  try {
    const response = await authRequest("select-profile", { id });
    if (!response.ok) throw new Error();
    account = (await response.json()).account;
    authNotice = "";
    authChannel?.postMessage("session-changed");
    await loadData();
  } catch {
    authNotice = "Không mở được người dùng. Hãy tải lại danh sách và thử lại.";
  } finally {
    authPending = false;
    render();
    if (account) content.focus();
  }
}

async function signOut() {
  if (!account || authPending || loading) return;
  authPending = true;
  const button = $('[data-action="sign-out"]');
  button.disabled = true;
  try {
    const response = await authRequest("logout");
    if (!response.ok) throw new Error();
    clearAccount("Bạn đã đăng xuất.");
    authChannel?.postMessage("session-changed");
  } catch {
    notify("Chưa đăng xuất được. Kiểm tra cửa sổ KhoiDong.cmd và thử lại.");
  } finally {
    authPending = false;
    button.disabled = false;
  }
}

async function verifySession() {
  const id = account?.id;
  if (loading || authPending) return;
  try {
    const response = await fetch("/api/session", { cache: "no-store" });
    if (!response.ok) return;
    const session = await response.json();
    if (account?.id !== id || authPending) return;
    profiles = session.profiles || [];
    legacyAccounts = session.legacy || [];
    if (id && session.account?.id !== id) clearAccount("Phiên đã kết thúc. Hãy đăng nhập lại.");
    else if (!id && authMode === "welcome" && !authScreen.hidden) renderAuth();
  } catch {
    // Keep the current screen available if the local server is restarting.
  }
}

authChannel?.addEventListener("message", verifySession);
window.addEventListener("focus", verifySession);
window.addEventListener("pageshow", (event) => { if (event.persisted) verifySession(); });

function notify(message) {
  const toast = $("#toast");
  clearTimeout(toastTimer);
  toast.hidden = false;
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4500);
}

function operationError(message) {
  const error = $(".dialog-error", dialog);
  if (dialog.open && error) {
    error.textContent = message;
    error.hidden = false;
  } else {
    notify(message);
  }
  return false;
}

function normalizeSearch(value) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/g, "d");
}

// Rebuild each index only when its underlying immutable collection changes.
let indexedBooks;
let indexedLoans;
let booksById = new Map();
let activeLoansByBook = new Map();
const searchableBooks = new WeakMap();

function bookById(id) {
  if (indexedBooks !== data.books) {
    indexedBooks = data.books;
    booksById = new Map(indexedBooks.map((book) => [book.id, book]));
  }
  return booksById.get(id);
}

function currentLoan(bookId) {
  if (indexedLoans !== data.loans) {
    indexedLoans = data.loans;
    activeLoansByBook = new Map(indexedLoans.filter((loan) => !loan.returnedOn).map((loan) => [loan.bookId, loan]));
  }
  return activeLoansByBook.get(bookId);
}

function loanStatus(loan, today = dateAtOffset()) {
  if (loan.returnedOn) return "returned";
  return loan.dueOn < today ? "overdue" : "active";
}

function countsByStatus() {
  const counts = { reading: 0, done: 0, unread: 0 };
  for (const book of data.books) counts[book.status] += 1;
  return counts;
}

function actionButton(label, symbol, action, style = "", id = "") {
  return `<button type="button" class="button ${style}" data-action="${action}" data-id="${id}">${icon(symbol)}${label}</button>`;
}

function pill(label, variant) {
  return `<span class="pill ${variant}">${label}</span>`;
}

function statCards() {
  const counts = countsByStatus();
  const stat = (label, number, symbol, tone = "") => `<div class="stat">
    <span class="stat-icon ${tone}">${icon(symbol)}</span>
    <div><strong>${number}</strong><small>${label}</small></div>
  </div>`;
  return `<section class="stats" aria-label="Số lượng sách">
    ${stat("Tổng số sách", data.books.length, "books")}
    ${Object.entries(statuses).map(([key, status]) => stat(status.label, counts[key], status.icon, key)).join("")}
  </section>`;
}

function coverUrl(cover) {
  return `/api/book-covers/${account.id}/${cover.id}`;
}

function coverImage(book) {
  const art = book.artwork;
  const illustrated = art !== null;
  const className = illustrated ? `illustrated${art === 0 || art === 2 ? " dark-type" : ""}` : "";
  const position = illustrated ? `style="--cover-x: ${(art % 4) * 100 / 3}%; --cover-y: ${Math.floor(art / 4) * 100}%;"` : "";
  const shortTitle = book.id === "mau-4" && book.title === "Bước chậm lại giữa thế gian vội vã" ? "Bước chậm lại" : book.title;
  return `<span class="cover ${className}" ${position} aria-hidden="true">
    <span class="cover-title">${escapeHtml(shortTitle)}</span><span class="cover-author">${escapeHtml(book.author)}</span>
    ${illustrated ? "" : icon("openBook")}
    ${book.cover ? `<img class="custom-cover-image" src="${coverUrl(book.cover)}" alt="" loading="lazy" decoding="async">` : ""}
  </span>`;
}

function bookCard(book) {
  const style = book.artwork === null ? 3 : book.artwork;
  return `<article class="book-card">
    <button type="button" class="book-art tone-${style}" data-action="book-details" data-id="${book.id}" aria-label="Xem sách ${escapeHtml(book.title)}">${coverImage(book)}</button>
    <div class="book-info">
      <h3 class="book-title"><button type="button" data-action="book-details" data-id="${book.id}" title="${escapeHtml(book.title)}">${escapeHtml(book.title)}</button></h3>
      <p class="book-author">${escapeHtml(book.author)}</p>
      <div class="book-meta">${pill(statuses[book.status].label, book.status)}${pill(bookFormats[bookFormat(book)], bookFormat(book))}<span class="book-genre">${escapeHtml(book.genre)}</span></div>
    </div>
  </article>`;
}

function heading(title, subtitle, actions = "") {
  return `<header class="page-heading"><div><h1>${escapeHtml(title)}</h1><p>${subtitle}</p></div>${actions && `<div class="heading-actions">${actions}</div>`}</header>`;
}

function filterButton(label, value, action, selected) {
  return `<button class="filter" type="button" aria-pressed="${value === selected}" data-action="${action}" data-id="${value}">${label}</button>`;
}

function emptyState(symbol, title, description, action = "") {
  return `<div class="empty-state">${icon(symbol)}<h3>${title}</h3><p>${description}</p>${action}</div>`;
}

function librarySection(overview) {
  return `<section aria-label="Bộ sưu tập">
    ${overview ? `<header class="section-heading">
      <div><h2>Bộ sưu tập</h2><p>${data.books.length} cuốn sách trong tủ của bạn</p></div>
      <a class="button" href="#tu-sach">Xem tủ sách ${icon("arrow")}</a>
    </header>` : ""}
    <div class="library-controls">
      <div class="filters" role="group" aria-label="Lọc theo trạng thái đọc">
        ${filterButton("Tất cả", "all", "filter", statusFilter)}
        ${Object.entries(statuses).map(([key, status]) => filterButton(status.label, key, "filter", statusFilter)).join("")}
      </div>
      <div class="view-actions">
        <select id="filter-format" class="sort-control" aria-label="Lọc theo loại sách">
          <option value="all">Mọi loại sách</option>${Object.entries(bookFormats).map(([key, label]) =>
            `<option value="${key}" ${key === formatFilter ? "selected" : ""}>${label}</option>`).join("")}</select>
        <select id="sort-books" class="sort-control" aria-label="Sắp xếp sách">${Object.entries(orderOptions).map(([key, label]) =>
          `<option value="${key}" ${key === order ? "selected" : ""}>${label}</option>`).join("")}</select>
        <div class="view-toggle" role="group" aria-label="Kiểu hiển thị">
          <button type="button" class="icon-button" data-action="view" data-id="grid" aria-pressed="${view === "grid"}" aria-label="Dạng lưới" title="Dạng lưới">${icon("dashboard")}</button>
          <button type="button" class="icon-button" data-action="view" data-id="list" aria-pressed="${view === "list"}" aria-label="Dạng danh sách" title="Dạng danh sách">${icon("list")}</button>
        </div>
      </div>
    </div>
    <div id="collection"></div>
  </section>`;
}

function renderBooks() {
  const collection = $("#collection");
  if (!collection) return;
  const queryWords = normalizeSearch(search).trim().split(/\s+/).filter(Boolean);
  const filtered = data.books.filter((book) => {
    if (statusFilter !== "all" && book.status !== statusFilter) return false;
    if (formatFilter !== "all" && bookFormat(book) !== formatFilter) return false;
    if (!queryWords.length) return true;
    if (!searchableBooks.has(book)) searchableBooks.set(book, normalizeSearch([book.title, book.author, book.genre].join(" ")));
    return queryWords.every((word) => searchableBooks.get(book).includes(word));
  }).sort((first, second) => order === "newest" ? second.createdOn.localeCompare(first.createdOn) :
    collator.compare(first[order], second[order]));
  if (!filtered.length) {
    collection.innerHTML = queryWords.length || statusFilter !== "all" || formatFilter !== "all"
      ? emptyState("search", "Không tìm thấy sách", "Thử nhập từ khóa khác hoặc bỏ bộ lọc.", actionButton("Bỏ bộ lọc", "close", "clear-filters"))
      : emptyState("books", "Tủ sách đang trống", "Thêm cuốn sách đầu tiên vào bộ sưu tập.", actionButton("Thêm sách", "plus", "new-book", "primary"));
    return;
  }
  collection.innerHTML = `<div class="book-grid ${view === "list" ? "list-view" : ""}">${filtered.map(bookCard).join("")}</div>`;
}

function renderLoans() {
  const today = dateAtOffset();
  const loans = data.loans.filter((loan) => loanFilter === "all" || loanStatus(loan, today) === loanFilter)
    .sort((a, b) => Number(Boolean(a.returnedOn)) - Number(Boolean(b.returnedOn)) || b.borrowedOn.localeCompare(a.borrowedOn));
  const table = loans.length ? `<div class="panel table-wrap"><table class="data-table" aria-label="Danh sách lượt mượn">
    <thead><tr><th>Sách</th><th>Người mượn</th><th>Ngày mượn</th><th>Hạn trả</th><th>Ngày trả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
    <tbody>${loans.map((loan) => {
      const status = loanStatus(loan, today);
      const title = escapeHtml(bookById(loan.bookId)?.title ?? loan.bookTitle);
      return `<tr><td><strong>${title}</strong></td><td>${escapeHtml(loan.borrower)}</td>
        <td>${showDate(loan.borrowedOn)}</td><td>${showDate(loan.dueOn)}</td><td>${showDate(loan.returnedOn)}</td>
        <td>${pill(loanStatuses[status], status)}</td>
        <td>${loan.returnedOn ? "—" : actionButton("Nhận trả", "check", "return-loan", "", loan.id)}</td></tr>`;
    }).join("")}</tbody></table></div>`
    : emptyState("loan", "Không có lượt mượn", loanFilter === "all" ? "Các lượt cho mượn bạn ghi nhận sẽ xuất hiện tại đây." : "Không có lượt mượn ở trạng thái này.");
  return `${heading("Mượn trả", "Theo dõi người mượn, hạn trả và lịch sử trả sách.", actionButton("Cho mượn", "plus", "new-loan", "primary"))}
    <div class="library-controls"><div class="filters" role="group" aria-label="Lọc lượt mượn">
      ${filterButton("Tất cả", "all", "loan-filter", loanFilter)}
      ${Object.entries(loanStatuses).map(([key, label]) => filterButton(label, key, "loan-filter", loanFilter)).join("")}
    </div></div>${table}`;
}

function reportData() {
  const statusesCount = countsByStatus();
  const formatsCount = { physical: 0, digital: 0 };
  const groups = new Map();
  for (const book of data.books) {
    formatsCount[bookFormat(book)] += 1;
    const key = book.genre.trim().normalize("NFC").toLocaleLowerCase("vi");
    const item = groups.get(key);
    if (item) item.count += 1;
    else groups.set(key, { label: book.genre, count: 1 });
  }
  const genres = [...groups.values()].sort((a, b) => b.count - a.count || collator.compare(a.label, b.label));
  const loans = { active: 0, overdue: 0, returned: 0 };
  const today = dateAtOffset();
  for (const loan of data.loans) loans[loanStatus(loan, today)] += 1;
  return { statusesCount, formatsCount, genres, loans };
}

function reportBar(label, count, total, variant = "") {
  const percent = total ? Math.round(count / total * 100) : 0;
  return `<li><div class="metric-label"><span>${escapeHtml(label)}</span><strong>${count} · ${percent}%</strong></div>
    <div class="metric-track" aria-hidden="true"><span class="metric-fill ${variant}" style="width: ${percent}%"></span></div></li>`;
}

function renderReport() {
  const { statusesCount, formatsCount, genres, loans } = reportData();
  const total = data.books.length;
  return `${heading("Thống kê", `Số liệu tủ sách đến ngày ${showDate(dateAtOffset())}.`,
    actionButton("Xuất CSV", "download", "export-csv") + actionButton("In báo cáo", "print", "print-report"))}
    ${statCards()}
    <div class="report-grid">
      <section class="panel"><h2>Tiến độ đọc</h2>
        <ul class="metric-list">${Object.entries(statuses).map(([key, status]) => reportBar(status.label, statusesCount[key], total, key)).join("")}</ul>
      </section>
      <section class="panel"><h2>Sách theo thể loại</h2>
        ${genres.length ? `<ul class="metric-list">${genres.map(({ label, count }) => reportBar(label, count, total)).join("")}</ul>` : "<p>Chưa có thể loại nào trong tủ sách.</p>"}
      </section>
      <section class="panel"><h2>Sách theo loại</h2>
        <ul class="metric-list">${Object.entries(bookFormats).map(([key, label]) => reportBar(label, formatsCount[key], total)).join("")}</ul>
      </section>
      <section class="panel"><h2>Tình hình mượn trả</h2><p>${data.loans.length} lượt mượn được ghi nhận</p>
        <ul class="metric-list">${Object.entries(loanStatuses).map(([key, label]) =>
          reportBar(label, loans[key], data.loans.length, key === "overdue" ? "reading" : "")).join("")}</ul>
      </section>
    </div>`;
}

function renderSettings() {
  return `${heading("Cài đặt", 'Mặc định, tủ sách được lưu trong thư mục <code>du-lieu</code> cạnh KhoiDong.cmd. Đường dẫn đang dùng hiển thị trong cửa sổ máy chủ.')}
    <div class="settings-grid">
      <section class="panel"><h2>Sao lưu</h2><p>Tải thông tin sách và lịch sử mượn trả (.json). Sao chép thư mục dữ liệu để sao lưu cả ảnh bìa và tệp bản mềm.</p>
        <div class="heading-actions">${actionButton("Tải bản sao lưu", "download", "export-json", "primary")}</div></section>
      <section class="panel"><h2>Khôi phục</h2><p>Thay thế dữ liệu hiện tại bằng nội dung từ tệp sao lưu.</p>
        <div class="heading-actions">${actionButton("Chọn tệp sao lưu", "upload", "import-json")}</div></section>
      <section class="panel wide-panel"><h2>Tạo tủ sách trống</h2><p>Xóa toàn bộ ${data.books.length} sách và ${data.loans.length} lượt mượn trong tệp dữ liệu.</p>
        <div class="heading-actions">${actionButton("Xóa dữ liệu", "delete", "clear-data", "danger")}</div></section>
    </div>`;
}

function startupNotice() {
  const help = previewData
    ? "<p>Đã tìm thấy dữ liệu cũ ở địa chỉ này. Tải bản sao rồi khôi phục tệp trong Cài đặt của ứng dụng.</p>"
    : "<p>Nếu ứng dụng chưa chạy, hãy mở KhoiDong.cmd trong thư mục dự án.</p>";
  return `<section class="notice"><p role="alert">${escapeHtml(storageIssue)}</p>${help}<div class="heading-actions">
    <a class="button primary" href="${appOrigin}/${page === "tong-quan" ? "" : `#${page}`}">Mở ${productName} ${icon("arrow")}</a>
    ${previewData ? actionButton("Tải bản sao dữ liệu cũ", "download", "export-preview") : ""}
  </div></section>`;
}

function render() {
  const signedOut = !loading && !account && !storageIssue && !wrongAddress;
  authScreen.hidden = !signedOut;
  appShell.hidden = signedOut;
  $("#account-menu").hidden = !account;
  $(".global-search").hidden = !account;
  if (account) $("#account-name").textContent = account.username;
  if (signedOut) {
    content.replaceChildren();
    renderAuth();
    return;
  }
  authScreen.replaceChildren();
  const activeElement = document.activeElement;
  const focusAction = content.contains(activeElement) ? activeElement.dataset.action : null;
  const focusId = focusAction ? activeElement.dataset.id : null;
  const overview = () => `<section class="hero" aria-label="Tủ sách cá nhân"><div class="hero-content">
    <h1>Tủ sách của bạn</h1><p>Lưu bộ sưu tập và theo dõi từng cuốn sách bạn đọc.</p>
    ${actionButton("Thêm sách", "plus", "new-book", "light")}
  </div></section>${statCards()}${librarySection(true)}`;
  const sections = {
    "tong-quan": overview,
    "tu-sach": () => heading("Tủ sách", `${data.books.length} cuốn sách trong bộ sưu tập`, actionButton("Thêm sách", "plus", "new-book", "primary")) + librarySection(false),
    "muon-tra": renderLoans, "thong-ke": renderReport, "cai-dat": renderSettings,
  };
  content.innerHTML = loading
    ? '<p class="notice" role="status">Đang mở tủ sách trên máy…</p>'
    : wrongAddress || !account ? startupNotice()
      : (storageIssue ? `<div class="notice" role="alert">${escapeHtml(storageIssue)}</div>` : "") + sections[page]();
  renderBooks();
  $("#current-page").textContent = pages[page];
  document.title = `${pages[page]} · ${productName}`;
  for (const item of $$("[data-page]")) {
    if (item.dataset.page === page) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  if (focusAction) $$("[data-action]", content).find((item) =>
    item.dataset.action === focusAction && item.dataset.id === focusId)?.focus({ preventScroll: true });
}

function navigate() {
  const next = location.hash.slice(1);
  const previous = page;
  page = Object.hasOwn(pages, next) ? next : "tong-quan";
  if (page !== "tu-sach" && page !== "tong-quan") {
    search = "";
    searchInput.value = "";
  }
  render();
  if (previous !== page) {
    window.scrollTo(0, 0);
    if (document.activeElement !== searchInput) content.focus({ preventScroll: true });
  }
}

function openDialog(title, body) {
  if (!dialog.open) dialogOrigin = document.activeElement;
  releaseCoverPreview();
  dialog.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${title}</h2>
    <button class="icon-button" type="button" data-action="close" aria-label="Đóng">${icon("close")}</button></div>${body}`;
  if (!dialog.open) dialog.showModal();
  const focus = $("[autofocus]", dialog) || $("button", dialog);
  focus?.focus();
}

function bookDetails(book) {
  if (!book) return;
  const loan = currentLoan(book.id);
  openDialog(escapeHtml(book.title), `<div class="detail-hero">
    ${coverImage(book)}
    <div class="detail-copy"><p><strong>${escapeHtml(book.author)}</strong></p>
      <p>${escapeHtml(book.genre)}</p>${pill(statuses[book.status].label, book.status)}
    </div>
  </div>
  <dl class="detail-facts"><dt>Loại sách</dt><dd>${bookFormats[bookFormat(book)]}</dd>
    <dt>Tiến độ đọc</dt><dd>${book.progress}%</dd>
    ${bookFormat(book) === "physical" ? `<dt>Vị trí</dt><dd>${escapeHtml(book.location || "Chưa ghi vị trí")}</dd>` : ""}
    <dt>Ngày thêm</dt><dd>${showDate(book.createdOn)}</dd>
    <dt>Ghi chú</dt><dd>${escapeHtml(book.notes || "Chưa có ghi chú")}</dd>
    ${loan ? `<dt>Người mượn</dt><dd>${escapeHtml(loan.borrower)} · hạn trả ${showDate(loan.dueOn)}</dd>` : ""}
  </dl>
  ${bookFormat(book) === "digital" ? `<div class="book-file">
    <div><strong>Tệp cả cuốn</strong>
      <p>${book.attachment ? `${escapeHtml(book.attachment.name)} · ${fileSizeLabel(book.attachment.size)}` : "Chưa đính kèm tệp"}</p>
    </div>
    ${canRead(book.attachment) ? actionButton("Đọc ngay", "openBook", "read-book", "primary", book.id) : ""}
    ${book.attachment ? actionButton("Tải tệp", "download", "download-book", "", book.id) : ""}
  </div>${renderChapters(book)}` : ""}
  <div class="dialog-actions">
    ${loan ? actionButton("Nhận trả", "check", "return-loan", "", loan.id) : actionButton("Xóa", "delete", "delete-book", "danger", book.id)}
    ${loan ? "" : actionButton("Cho mượn", "loan", "new-loan", "", book.id)}
    ${actionButton("Chỉnh sửa", "edit", "edit-book", "primary", book.id)}
  </div>`);
}

function renderChapters(book) {
  const chapters = bookChapters(book);
  const chapterButton = (chapter, label, symbol, action, disabled = false) =>
    `<button type="button" class="icon-button" data-action="${action}" data-id="${chapter.id}" aria-label="${escapeHtml(`${label} — ${chapter.title}`)}" title="${label}" ${disabled ? "disabled" : ""}>${icon(symbol)}</button>`;
  return `<section id="book-chapters" class="book-chapters" tabindex="-1" aria-labelledby="chapters-title" data-book-id="${book.id}">
    <header><h3 id="chapters-title">Chương${chapters.length ? ` <span>${chapters.length}</span>` : ""}</h3>
      ${actionButton("Thêm chương", "plus", "new-chapter", "", book.id)}</header>
    ${chapters.length ? `<ol class="chapter-list" role="list">${chapters.map((chapter, index) => `<li class="chapter-row">
      <span class="chapter-number" aria-hidden="true">${index + 1}</span>
      <div class="chapter-copy"><strong>${escapeHtml(chapter.title)}</strong>
        <p>${chapter.attachment ? `${escapeHtml(chapter.attachment.name)} · ${fileSizeLabel(chapter.attachment.size)}` : "Chưa đính kèm tệp"}</p>
      </div>
      <div class="chapter-actions">
        ${canRead(chapter.attachment) ? chapterButton(chapter, "Đọc chương", "openBook", "read-chapter") : ""}
        ${chapter.attachment ? chapterButton(chapter, "Tải tệp", "download", "download-chapter") : ""}
        ${chapterButton(chapter, "Chỉnh sửa chương", "edit", "edit-chapter")}
        ${chapterButton(chapter, "Đưa lên", "up", "chapter-up", index === 0)}
        ${chapterButton(chapter, "Đưa xuống", "down", "chapter-down", index === chapters.length - 1)}
      </div>
    </li>`).join("")}</ol>` : '<p class="field-hint">Chưa có chương.</p>'}
  </section>`;
}

function formActions(saveLabel, bookId = "", secondary = "") {
  return `<p class="dialog-error" role="alert" hidden></p>
    <div class="dialog-actions">${secondary}<button class="button" type="button" data-action="${bookId ? "book-details" : "close"}" data-id="${bookId}">Hủy</button>
    <button class="button primary" type="submit">${saveLabel}</button></div>`;
}

function attachmentFields(attachment, label) {
  return `<label class="field">${attachment ? "Chọn tệp thay thế" : label}
    <input type="file" name="bookFile" accept="${bookExtensions.join(",")}" aria-describedby="book-file-help">
  </label>
  <p id="book-file-help" class="field-hint">PDF, EPUB, MOBI, AZW3, DOCX hoặc TXT. Tối đa 50 MB.</p>
  ${attachment ? `<p class="field-hint">Tệp hiện tại · ${escapeHtml(attachment.name)}</p>
    <label class="file-remove"><input type="checkbox" name="removeBookFile"> Gỡ tệp hiện tại</label>` : ""}`;
}

function releaseCoverPreview() {
  if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
  coverPreviewUrl = null;
}

function refreshCoverPreview(form) {
  const input = form.elements.coverFile;
  const preview = $("#book-cover-preview", form);
  const current = bookById(form.dataset.id)?.cover;
  releaseCoverPreview();
  const file = input.files[0];
  if (file && validFile(file, coverExtensions, coverFileLimit)) {
    coverPreviewUrl = URL.createObjectURL(file);
  } else if (file) {
    input.value = "";
    operationError(invalidCoverMessage);
  }
  const src = coverPreviewUrl || (current && !form.elements.removeCover?.checked ? coverUrl(current) : "");
  if (src) preview.src = src;
  else preview.removeAttribute("src");
  preview.hidden = !src;
}

function bookForm(book) {
  const values = book ?? { title: "", author: "", genre: "", status: "unread", progress: 0, location: "", notes: "" };
  const selectedFormat = book ? bookFormat(book) : formatFilter === "digital" ? "digital" : "physical";
  const digital = selectedFormat === "digital";
  const chapterCount = bookChapters(book).length;
  const textField = (name, label, max, options = "") => `<label class="field">${label}
    <input name="${name}" maxlength="${max}" ${options} value="${escapeHtml(values[name])}"></label>`;
  const genres = [...new Set(data.books.map((item) => item.genre))].sort(collator.compare);
  openDialog(book ? "Chỉnh sửa sách" : "Thêm sách", `<form id="book-form" data-id="${book?.id ?? ""}">
    <div class="form-grid">
      <div class="wide">${textField("title", "Tên sách", 160, "required autofocus")}</div>
      ${textField("author", "Tác giả", 120, "required")}
      ${textField("genre", "Thể loại", 80, 'required list="genres"')}
      <datalist id="genres">${genres.map((genre) => `<option value="${escapeHtml(genre)}"></option>`).join("")}</datalist>
      <label class="field">Loại sách<select name="format">${Object.entries(bookFormats).map(([key, label]) =>
        `<option value="${key}" ${key === selectedFormat ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      <label class="field">Trạng thái đọc<select name="status">${Object.entries(statuses).map(([key, status]) =>
        `<option value="${key}" ${key === values.status ? "selected" : ""}>${status.label}</option>`).join("")}</select></label>
      <label class="field" id="progress-field" ${values.status === "reading" ? "" : "hidden"}>Tiến độ đọc (%)
        <input type="number" name="progress" min="0" max="100" value="${values.progress}" ${values.status === "reading" ? "" : "disabled"}></label>
      <div id="location-field" class="wide" ${digital ? "hidden" : ""}>${textField("location", "Vị trí trong tủ", 80, 'placeholder="Ví dụ: Kệ A1"')}</div>
      ${chapterCount ? `<label id="book-format-warning" class="file-remove wide" ${digital ? "hidden" : ""}>
        <input type="checkbox" name="confirmChapterRemoval"> Xóa ${chapterCount} chương và các tệp bản mềm khi chuyển sang Bản cứng.
      </label>` : book?.attachment ? `<p id="book-format-warning" class="field-hint wide" ${digital ? "hidden" : ""}>Tệp hiện tại sẽ được gỡ khi lưu dưới dạng Bản cứng.</p>` : ""}
      <div id="book-file-field" class="wide book-file-field" ${digital ? "" : "hidden"}>
        ${attachmentFields(book?.attachment, "Tệp cả cuốn")}
      </div>
      <div class="cover-field wide">
        <span class="cover-picker-preview" aria-hidden="true">${icon("openBook")}
          <img id="book-cover-preview" class="custom-cover-image" alt="" ${book?.cover ? `src="${coverUrl(book.cover)}"` : "hidden"}>
        </span>
        <div>
          <label class="field">Ảnh bìa<input type="file" name="coverFile" accept="${coverExtensions.join(",")}" aria-describedby="cover-file-help"></label>
          <p id="cover-file-help" class="field-hint">JPG, PNG hoặc WebP. Tối đa 5 MB.</p>
          ${book?.cover ? '<label class="file-remove"><input type="checkbox" name="removeCover"> Gỡ ảnh bìa hiện tại</label>' : ""}
        </div>
      </div>
      <label class="field wide">Ghi chú<textarea name="notes" maxlength="1200" rows="3">${escapeHtml(values.notes)}</textarea></label>
    </div>${formActions("Lưu sách")}
  </form>`);
}

async function saveBook(form) {
  if (saving) return;
  const fields = new FormData(form);
  const get = (name) => String(fields.get(name) ?? "").trim();
  const id = form.dataset.id;
  const original = bookById(id);
  if (id && !original) return operationError("Cuốn sách này đã được xóa.");
  const status = get("status");
  const format = get("format");
  if (!Object.hasOwn(bookFormats, format)) return operationError("Hãy chọn loại sách.");
  const digital = format === "digital";
  if (!digital && bookChapters(original).length && !fields.has("confirmChapterRemoval")) {
    return operationError("Hãy xác nhận xóa các chương khi chuyển sang Bản cứng.");
  }
  const file = digital ? form.elements.bookFile.files[0] : null;
  if (file && !validFile(file)) return operationError(invalidFileMessage);
  const coverFile = form.elements.coverFile.files[0];
  if (coverFile && !validFile(coverFile, coverExtensions, coverFileLimit)) return operationError(invalidCoverMessage);
  const existing = digital && !fields.has("removeBookFile") ? original?.attachment : null;
  const { attachment, upload } = prepareAttachment(file, existing);
  const { attachment: cover, upload: coverUpload } = prepareAttachment(coverFile, fields.has("removeCover") ? null : original?.cover);
  const book = {
    id: id || makeId(),
    title: get("title"), author: get("author"), genre: get("genre"),
    status, progress: status === "done" ? 100 : status === "reading" ? Number(get("progress")) : 0,
    ...(digital && original?.bookmark ? { bookmark: original.bookmark } : {}),
    format, attachment, chapters: digital ? bookChapters(original) : [], location: digital ? "" : get("location"),
    notes: get("notes"), cover, artwork: original?.artwork ?? null,
    createdOn: original?.createdOn ?? dateAtOffset(),
  };
  if (!book.title || !book.author || !book.genre) return operationError("Hãy điền tên sách, tác giả và thể loại.");
  if (coverFile) {
    const submit = $('button[type="submit"]', form);
    submit.disabled = true;
    try {
      const image = await createImageBitmap(coverFile);
      image.close();
    } catch {
      return operationError("Không mở được ảnh bìa. Hãy chọn tệp ảnh khác.");
    } finally {
      submit.disabled = false;
    }
    if (!dialog.open || !form.isConnected || form.elements.coverFile.files[0] !== coverFile) return;
  }
  const books = id ? data.books.map((item) => item.id === id ? book : item) : [book, ...data.books];
  const loans = original && original.title !== book.title
    ? data.loans.map((loan) => loan.bookId === book.id ? { ...loan, bookTitle: book.title } : loan)
    : data.loans;
  commit({ ...data, books, loans }, id ? "Đã cập nhật sách." : "Đã thêm sách vào tủ.", false, [upload, coverUpload].filter(Boolean));
}

function chapterForm(book, chapter) {
  if (!book || bookFormat(book) !== "digital") return;
  openDialog(chapter ? "Chỉnh sửa chương" : "Thêm chương", `<form id="chapter-form" data-book-id="${book.id}" data-id="${chapter?.id ?? ""}">
    <p class="dialog-copy chapter-book-title">${escapeHtml(book.title)}</p>
    <label class="field">Tên chương<input name="title" maxlength="160" value="${escapeHtml(chapter?.title ?? "")}" required autofocus></label>
    <div class="book-file-field">${attachmentFields(chapter?.attachment, "Tệp chương")}</div>
    ${formActions("Lưu chương", book.id, chapter ? actionButton("Xóa chương", "delete", "delete-chapter", "danger", chapter.id) : "")}
  </form>`);
}

function saveChapters(book, chapters, message, upload = null) {
  const books = data.books.map((item) => item.id === book.id ? { ...item, chapters } : item);
  commit({ ...data, books }, message, false, upload ? [upload] : [], () => {
    bookDetails(bookById(book.id));
    $("#book-chapters", dialog)?.focus();
  });
}

function saveChapter(form) {
  const book = bookById(form.dataset.bookId);
  if (!book || bookFormat(book) !== "digital") return operationError("Sách bản mềm này không còn trong tủ.");
  const chapters = bookChapters(book);
  const id = form.dataset.id;
  const original = chapters.find((chapter) => chapter.id === id);
  if (id && !original) return operationError("Chương này đã bị xóa.");
  const title = form.elements.title.value.trim();
  if (!title) return operationError("Hãy điền tên chương.");
  const file = form.elements.bookFile.files[0];
  if (file && !validFile(file)) return operationError(invalidFileMessage);
  const { attachment, upload } = prepareAttachment(file, form.elements.removeBookFile?.checked ? null : original?.attachment);
  const chapter = { id: id || makeId(), title, attachment };
  const updated = id ? chapters.map((item) => item.id === id ? chapter : item) : [...chapters, chapter];
  saveChapters(book, updated, id ? "Đã cập nhật chương." : "Đã thêm chương.", upload);
}

function moveChapter(id, offset) {
  const book = bookById($("#book-chapters", dialog)?.dataset.bookId);
  const chapters = [...bookChapters(book)];
  const index = chapters.findIndex((chapter) => chapter.id === id);
  const target = index + offset;
  if (index < 0 || target < 0 || target >= chapters.length) return;
  [chapters[index], chapters[target]] = [chapters[target], chapters[index]];
  saveChapters(book, chapters, "Đã đổi thứ tự chương.");
}

function deleteChapter(id) {
  const book = bookById($("#chapter-form", dialog)?.dataset.bookId);
  const chapter = bookChapters(book).find((item) => item.id === id);
  if (!chapter) return;
  const fileNotice = chapter.attachment ? " Tệp đính kèm của chương cũng sẽ bị xóa." : "";
  confirmDialog("Xóa chương", `Xóa “${escapeHtml(chapter.title)}” khỏi sách?${fileNotice}`, "Xóa chương", () => {
    const latest = bookById(book.id);
    if (!latest || bookFormat(latest) !== "digital") return operationError("Sách bản mềm này không còn trong tủ.");
    saveChapters(latest, bookChapters(latest).filter((item) => item.id !== id), "Đã xóa chương.");
  }, true, book.id);
}

function loanForm(bookId) {
  const available = data.books.filter((book) => !currentLoan(book.id)).sort((a, b) => collator.compare(a.title, b.title));
  if (!available.length) return notify("Chưa có sách sẵn để cho mượn.");
  openDialog("Ghi nhận cho mượn", `<form id="loan-form"><div class="form-grid">
    <label class="field wide">Sách<select name="bookId" required>
      <option value="">Chọn sách</option>${available.map((book) =>
        `<option value="${book.id}" ${book.id === bookId ? "selected" : ""}>${escapeHtml(book.title)} · ${escapeHtml(book.author)}</option>`).join("")}</select></label>
    <label class="field wide">Người mượn<input name="borrower" maxlength="100" required autofocus></label>
    <label class="field">Ngày mượn<input name="borrowedOn" type="date" value="${dateAtOffset()}" max="${dateAtOffset()}" required></label>
    <label class="field">Hạn trả<input name="dueOn" type="date" value="${dateAtOffset(14)}" required></label>
  </div>${formActions("Lưu lượt mượn")}</form>`);
}

function saveLoan(form) {
  const fields = new FormData(form);
  const book = bookById(fields.get("bookId"));
  const borrower = String(fields.get("borrower") ?? "").trim();
  const borrowedOn = fields.get("borrowedOn");
  const dueOn = fields.get("dueOn");
  if (!book || currentLoan(book.id)) return operationError("Sách đã được cho mượn hoặc không còn trong tủ.");
  if (!borrower) return operationError("Hãy nhập tên người mượn.");
  if (!isDate(borrowedOn) || borrowedOn > dateAtOffset() || !isDate(dueOn) || dueOn < borrowedOn) {
    return operationError("Ngày mượn phải từ hôm nay trở về trước và hạn trả phải bằng hoặc sau ngày mượn.");
  }
  const loans = [{ id: makeId(), bookId: book.id, bookTitle: book.title, borrower, borrowedOn, dueOn, returnedOn: "" }, ...data.loans];
  commit({ ...data, loans }, "Đã ghi nhận lượt cho mượn.");
}

function returnForm(id) {
  const loan = data.loans.find((item) => item.id === id && !item.returnedOn);
  if (!loan) return notify("Lượt mượn này đã kết thúc.");
  openDialog("Nhận trả sách", `<form id="return-form" data-id="${id}">
    <p class="dialog-copy">${escapeHtml(loan.bookTitle)} · ${escapeHtml(loan.borrower)}</p>
    <label class="field">Ngày trả<input name="returnedOn" type="date" min="${loan.borrowedOn}" max="${dateAtOffset()}" value="${dateAtOffset()}" required autofocus></label>
    ${formActions("Xác nhận trả")}
  </form>`);
}

function saveReturn(form) {
  const loan = data.loans.find((item) => item.id === form.dataset.id && !item.returnedOn);
  if (!loan) return operationError("Lượt mượn này đã kết thúc.");
  const returnedOn = new FormData(form).get("returnedOn");
  if (!isDate(returnedOn) || returnedOn < loan.borrowedOn || returnedOn > dateAtOffset()) {
    return operationError("Ngày trả phải từ ngày mượn đến hôm nay.");
  }
  const loans = data.loans.map((item) => item.id === loan.id ? { ...item, returnedOn } : item);
  commit({ ...data, loans }, "Đã ghi nhận trả sách.");
}

function confirmDialog(title, description, label, onConfirm, danger = false, bookId = "") {
  openDialog(title, `<form id="confirm-form"><p class="dialog-copy">${description}</p>
    <p class="dialog-error" role="alert" hidden></p><div class="dialog-actions">
      <button class="button" type="button" data-action="${bookId ? "book-details" : "close"}" data-id="${bookId}" autofocus>Hủy</button>
      <button class="button ${danger ? "danger" : "primary"}" type="submit">${label}</button>
    </div></form>`);
  $("#confirm-form").addEventListener("submit", (event) => {
    event.preventDefault();
    onConfirm();
  });
}

function deleteBook(id) {
  const book = bookById(id);
  if (!book || currentLoan(id)) return notify("Cần nhận trả sách trước khi xóa khỏi tủ.");
  const chapterCount = bookChapters(book).length;
  const chapterNotice = chapterCount ? ` ${chapterCount} chương cũng sẽ bị xóa.` : "";
  const fileNotice = bookFiles(book).length ? " Các tệp đính kèm cũng sẽ bị xóa." : "";
  confirmDialog("Xóa sách", `Xóa “${escapeHtml(book.title)}” khỏi tủ sách? Lịch sử mượn đã trả vẫn được giữ.${chapterNotice}${fileNotice}`,
    "Xóa sách", () => commit({ ...data, books: data.books.filter((item) => item.id !== id) }, "Đã xóa sách."), true);
}

function download(filename, type, contentToSave) {
  saveDownload(filename, new Blob([contentToSave], { type }));
}

function saveDownload(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

function canRead(file) {
  return file && /\.(pdf|txt)$/i.test(file.name);
}

async function openReader(book, chapter = null) {
  const file = (chapter || book)?.attachment;
  if (!account || !canRead(file)) return;
  const accountId = account.id;
  openDialog(escapeHtml(chapter?.title || book.title), `<section class="reader">
    <div class="reader-page" aria-busy="true"></div>
    <p class="dialog-error" role="alert" hidden></p>
    <div class="reader-nav"><button class="button" type="button" disabled>Trang trước</button>
      <span role="status">Đang mở tệp…</span><button class="button" type="button" disabled>Trang sau</button></div>
  </section>`);
  const reader = $(".reader", dialog);
  const area = $(".reader-page", reader);
  const label = $('[role="status"]', reader);
  const [prev, next] = $$("button", reader);
  const active = () => reader.isConnected && dialog.open && account?.id === accountId;
  let pdf;
  const controller = new AbortController();
  const cleanup = () => {
    controller.abort();
  };
  dialog.addEventListener("close", cleanup, { once: true });
  try {
    const response = await fetch(`/api/book-files/${file.id}`, {
      headers: { "X-Library-Account": accountId }, signal: controller.signal,
    });
    if (response.status === 401 && active()) return clearAccount("Phiên đã kết thúc. Hãy đăng nhập lại.");
    if (!response.ok || response.headers.get("Content-Type") !== bookTransferType) throw new Error();
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.size) throw new Error();
    if (!active()) return;
    let textPages;
    if (/\.pdf$/i.test(file.name)) {
      const pdfjs = await import("/assets/pdfjs/pdf.min.mjs");
      if (!active()) return;
      pdfjs.GlobalWorkerOptions.workerSrc = "/assets/pdfjs/pdf.worker.min.mjs";
      const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false });
      controller.signal.addEventListener("abort", () => { task.destroy().catch(() => {}); }, { once: true });
      pdf = await task.promise;
    } else {
      textPages = new TextDecoder().decode(bytes).match(/[\s\S]{1,2400}(?:\s|$)|[\s\S]{1,2400}/gu) || [""];
    }
    const total = pdf ? pdf.numPages : textPages.length;
    async function show(number) {
      if (!active() || saving) return;
      prev.disabled = next.disabled = true;
      area.setAttribute("aria-busy", "true");
      try {
        if (pdf) {
          const page = await pdf.getPage(number);
          const unit = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(1600 / unit.width, 2200 / unit.height) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvas, viewport }).promise;
          if (!active()) return;
          area.replaceChildren(canvas);
        } else {
          area.textContent = textPages[number - 1];
        }
        area.scrollTop = 0;
        const current = bookById(book.id);
        if (!current || !active()) return;
        const chapters = bookChapters(current);
        const index = chapter ? chapters.findIndex((item) => item.id === chapter.id && item.attachment?.id === file.id) : 0;
        if (index < 0 || (!chapter && current.attachment?.id !== file.id)) throw new Error();
        const fraction = (index + number / total) / (chapter ? chapters.length : 1);
        const progress = Math.max(current.progress, fraction === 1 ? 100 : Math.min(99, Math.max(1, Math.floor(100 * fraction))));
        label.textContent = `Trang ${number}/${total} · Đang lưu…`;
        if (current.bookmark?.file !== file.id || current.bookmark.page !== number || current.progress !== progress) {
          const updated = { ...current, progress, status: progress === 100 ? "done" : "reading", bookmark: { file: file.id, page: number } };
          await commit({ ...data, books: data.books.map((item) => item.id === current.id ? updated : item) }, "", false, [], () => {});
        }
        if (!active()) return;
        const saved = bookById(book.id);
        const persisted = saved?.bookmark?.file === file.id && saved.bookmark.page === number;
        label.textContent = `Trang ${number}/${total} · ${saved?.progress ?? 0}%${persisted ? "" : " · Chưa lưu vị trí"}`;
        prev.onclick = () => show(number - 1);
        next.onclick = () => show(number + 1);
        prev.disabled = number === 1;
        next.disabled = number === total;
      } catch {
        if (active()) operationError("Không hiển thị được trang. Hãy đóng và mở lại tệp.");
      } finally {
        area.setAttribute("aria-busy", "false");
      }
    }
    const mark = book.bookmark;
    await show(mark?.file === file.id && Number.isInteger(mark.page) && mark.page >= 1 && mark.page <= total ? mark.page : 1);
  } catch {
    if (active()) {
      label.textContent = "";
      operationError("Không mở được tệp trong trình đọc. Bạn có thể tải tệp từ chi tiết sách.");
    }
  }
}

async function downloadAttachment(attachment, button) {
  if (!account || !attachment) return;
  const accountId = account.id;
  button.disabled = true;
  try {
    const response = await fetch(`/api/book-files/${attachment.id}`, { headers: { "X-Library-Account": accountId } });
    if (account?.id !== accountId) return;
    if (response.status === 401) return clearAccount("Phiên đã kết thúc. Hãy đăng nhập lại.");
    if (response.status === 404) return notify("Không tìm thấy tệp trên máy. Bạn có thể đính kèm lại trong Chỉnh sửa.");
    if (response.status === 204 || (response.ok && response.headers.get("Content-Type") !== bookTransferType)) {
      return notify("Lượt tải bị gián đoạn trước khi nhận được dữ liệu tệp.");
    }
    if (response.status !== 200) throw new Error();
    const bytes = await response.arrayBuffer();
    if (account?.id !== accountId) return;
    if (bytes.byteLength !== attachment.size) return notify("Tệp tải xuống thiếu dữ liệu. Hãy thử lại.");
    const type = /\.pdf$/i.test(attachment.name) ? "application/pdf" : "application/octet-stream";
    saveDownload(attachment.name, new Blob([bytes], { type }));
  } catch {
    notify("Không tải được tệp sách. Hãy thử lại.");
  } finally {
    button.disabled = false;
  }
}

function exportCsv() {
  const { statusesCount, formatsCount, genres, loans } = reportData();
  const rows = [
    ["Nhóm thống kê", "Chỉ mục", "Số lượng"],
    ["Bộ sưu tập", "Tổng số sách", data.books.length],
    ...Object.entries(bookFormats).map(([key, label]) => ["Loại sách", label, formatsCount[key]]),
    ...Object.entries(statuses).map(([key, status]) => ["Trạng thái đọc", status.label, statusesCount[key]]),
    ...genres.map(({ label, count }) => ["Thể loại", label, count]),
    ...Object.entries(loanStatuses).map(([key, label]) => ["Mượn trả", label, loans[key]]),
  ];
  const csvField = (value) => {
    const cell = /^[\s]*[=+\-@]/.test(String(value)) ? `'${value}` : String(value);
    return `"${cell.replaceAll('"', '""')}"`;
  };
  const csv = rows.map((row) => row.map(csvField).join(",")).join("\r\n");
  download(`bao-cao-tu-sach-${dateAtOffset()}.csv`, "text/csv;charset=utf-8", "\uFEFF" + csv);
}

async function importBackup(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 12 * 1024 * 1024) return notify("Tệp sao lưu vượt quá giới hạn 12 MB.");
  let replacement;
  try {
    replacement = validateBackup(JSON.parse(await file.text()));
  } catch (error) {
    return notify(error instanceof SyntaxError ? "Tệp không có định dạng JSON hợp lệ." : error.message);
  }
  const currentFiles = new Map(data.books.flatMap(bookFiles).map((file) => [file.id, file]));
  const keptFiles = new Set();
  let missing = 0;
  const restoreFile = (record, key = "attachment") => {
    const original = record[key];
    if (!original) return record;
    const current = currentFiles.get(original.id);
    if (current && current.name === original.name && current.size === original.size) {
      keptFiles.add(current.id);
      return record;
    }
    missing += 1;
    return { ...record, [key]: null };
  };
  replacement.books = replacement.books.map((book) => {
    const restored = restoreFile(restoreFile(book), "cover");
    return book.chapters ? { ...restored, chapters: book.chapters.map((chapter) => restoreFile(chapter)) } : restored;
  });
  const removed = currentFiles.size - keptFiles.size;
  const missingNotice = missing ? ` Có ${missing} tệp sách hoặc ảnh bìa cần đính kèm lại sau khi khôi phục.` : "";
  const removedNotice = removed ? ` Thao tác sẽ xóa ${removed} tệp đang đính kèm mà bản sao lưu này không tham chiếu.` : "";
  confirmDialog("Khôi phục dữ liệu", `Thay thế dữ liệu hiện tại bằng ${replacement.books.length} sách và ${replacement.loans.length} lượt mượn?${missingNotice}${removedNotice}`,
    "Khôi phục", () => commit(replacement, "Đã khôi phục dữ liệu.", true));
}

const actions = {
  "new-book": () => bookForm(),
  "book-details": (id) => bookDetails(bookById(id)),
  "edit-book": (id) => bookForm(bookById(id)),
  "read-book": (id) => openReader(bookById(id)),
  "read-chapter": (id) => {
    const book = bookById($("#book-chapters", dialog)?.dataset.bookId);
    const chapter = bookChapters(book).find((item) => item.id === id);
    if (chapter) openReader(book, chapter);
  },
  "download-book": (id, button) => downloadAttachment(bookById(id)?.attachment, button),
  "new-chapter": (id) => chapterForm(bookById(id)),
  "edit-chapter": (id) => {
    const book = bookById($("#book-chapters", dialog)?.dataset.bookId);
    const chapter = bookChapters(book).find((item) => item.id === id);
    if (chapter) chapterForm(book, chapter);
  },
  "download-chapter": (id, button) => {
    const book = bookById($("#book-chapters", dialog)?.dataset.bookId);
    const chapter = bookChapters(book).find((item) => item.id === id);
    downloadAttachment(chapter?.attachment, button);
  },
  "delete-chapter": deleteChapter,
  "chapter-up": (id) => moveChapter(id, -1),
  "chapter-down": (id) => moveChapter(id, 1),
  "delete-book": deleteBook,
  "new-loan": loanForm,
  "return-loan": returnForm,
  filter: (id) => { statusFilter = id; render(); },
  "loan-filter": (id) => { loanFilter = id; render(); },
  view: (id) => { view = id; render(); },
  "clear-filters": () => {
    search = "";
    searchInput.value = "";
    statusFilter = "all";
    formatFilter = "all";
    render();
    searchInput.focus();
  },
  close: () => dialog.close(),
  "export-csv": exportCsv,
  "print-report": () => window.print(),
  "sign-out": signOut,
  "select-profile": selectProfile,
  "auth-welcome": () => setAuthMode("welcome"),
  "choose-legacy": (id) => {
    const profile = legacyAccounts.find((item) => item.id === id);
    if (!profile) return;
    selectedLegacyName = profile.username;
    setAuthMode("verify");
    $('#auth-form [name="password"]').focus();
  },
  "auth-login": () => setAuthMode("login"),
  "auth-register": () => setAuthMode("register"),
  "export-preview": () => {
    if (previewData) download(`personal-library-cu-${dateAtOffset()}.json`, "application/json;charset=utf-8", JSON.stringify(previewData, null, 2));
  },
  "export-json": () => {
    if (!libraryAvailable) return notify("Chưa có dữ liệu hợp lệ để sao lưu.");
    download(`personal-library-${dateAtOffset()}.json`, "application/json;charset=utf-8", JSON.stringify(data, null, 2));
  },
  "import-json": () => $("#import-file").click(),
  "clear-data": () => confirmDialog("Xóa toàn bộ dữ liệu", "Thông tin sách, ảnh bìa, tệp bản mềm và lịch sử mượn trả sẽ bị xóa.",
    "Xóa toàn bộ", () => commit({ version: 1, books: [], loans: [] }, "Đã tạo tủ sách trống.", true), true),
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button && !saving) actions[button.dataset.action]?.(button.dataset.id, button);
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (target.id === "sort-books") {
    order = target.value;
    renderBooks();
  }
  if (target.id === "filter-format") {
    formatFilter = target.value;
    renderBooks();
  }
  if (target.form?.id === "book-form" && target.name === "status") {
    $("#progress-field", dialog).hidden = target.value !== "reading";
    target.form.elements.progress.disabled = target.value !== "reading";
  }
  if (target.form?.id === "book-form" && target.name === "format") {
    const digital = target.value === "digital";
    $("#book-file-field", dialog).hidden = !digital;
    $("#location-field", dialog).hidden = digital;
    const warning = $("#book-format-warning", dialog);
    if (warning) warning.hidden = digital;
    if (digital && target.form.elements.confirmChapterRemoval) target.form.elements.confirmChapterRemoval.checked = false;
  }
  if (target.form?.id === "book-form" && target.name === "coverFile") {
    if (target.files.length && target.form.elements.removeCover) target.form.elements.removeCover.checked = false;
    refreshCoverPreview(target.form);
  }
  if (target.form?.id === "book-form" && target.name === "removeCover") {
    if (target.checked) target.form.elements.coverFile.value = "";
    refreshCoverPreview(target.form);
  }
});

document.addEventListener("error", (event) => {
  if (event.target instanceof HTMLImageElement && event.target.classList.contains("custom-cover-image")) {
    event.target.hidden = true;
  }
}, true);

dialog.addEventListener("submit", (event) => {
  const handlers = { "book-form": saveBook, "chapter-form": saveChapter, "loan-form": saveLoan, "return-form": saveReturn };
  const handler = handlers[event.target.id];
  if (!handler) return;
  event.preventDefault();
  handler(event.target);
});

dialog.addEventListener("close", () => {
  if (dialog.open) return;
  releaseCoverPreview();
  if (dialogOrigin?.isConnected && dialogOrigin !== document.body) dialogOrigin.focus({ preventScroll: true });
  else content.focus({ preventScroll: true });
  dialogOrigin = null;
});
dialog.addEventListener("cancel", (event) => {
  if (saving) event.preventDefault();
});

searchInput.addEventListener("input", () => {
  search = searchInput.value;
  if (page !== "tong-quan" && page !== "tu-sach") {
    statusFilter = "all";
    formatFilter = "all";
    location.hash = "tu-sach";
  } else {
    renderBooks();
  }
});

document.addEventListener("keydown", (event) => {
  if (account && !dialog.open && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

$(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  const target = authScreen.hidden ? content : ($("#auth-username") || $("button, a", authScreen));
  target.focus();
  target.scrollIntoView({ block: "start" });
});
$("#import-file").addEventListener("change", importBackup);
for (const item of $$("[data-icon]")) item.innerHTML = icon(item.dataset.icon);
if (hostedOnGitHub) {
  renderProjectDownload();
} else {
  window.addEventListener("hashchange", navigate);
  navigate();
  startApp();
}
