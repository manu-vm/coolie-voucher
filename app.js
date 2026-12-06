const form = document.querySelector('#receiptForm');
const diversionForm = document.querySelector('#diversionForm');
const receiptForms = [form, diversionForm];
const STORE_KEY = 'idukki-receipts-v2';
const ARCHIVE_KEY = 'idukki-receipts-monthly-v1';
const BACKUP_KEY = 'idukki-receipts-auto-backup-v1';
const UNDO_KEY = 'idukki-receipts-csv-delete-undo-v1';
const DELETED_KEY = 'idukki-receipts-csv-deleted-v1';
const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
const monthlyArchive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '{}');
const deletedCsvEntries = JSON.parse(localStorage.getItem(DELETED_KEY) || '{}');
let pendingUndo = JSON.parse(localStorage.getItem(UNDO_KEY) || 'null');
const ones = ['', 'ഒന്ന്', 'രണ്ട്', 'മൂന്ന്', 'നാല്', 'അഞ്ച്', 'ആറ്', 'ഏഴ്', 'എട്ട്', 'ഒൻപത്'];
const teens = ['', 'പതിനൊന്ന്', 'പന്ത്രണ്ട്', 'പതിമൂന്ന്', 'പതിനാല്', 'പതിനഞ്ച്', 'പതിനാറ്', 'പതിനേഴ്', 'പതിനെട്ട്', 'പത്തൊമ്പത്'];
const tens = ['', '', 'ഇരുപത്', 'മുപ്പത്', 'നാൽപ്പത്', 'അമ്പത്', 'അറുപത്', 'എഴുപത്', 'എൺപത്', 'തൊണ്ണൂറ്'];
const endings = ['', 'ത്തൊന്ന്', 'ത്തിരണ്ട്', 'ത്തിമൂന്ന്', 'ത്തിനാല്', 'ത്തഞ്ച്', 'ത്താറ്', 'ത്തിയേഴ്', 'ത്തെട്ട്', 'ത്തൊമ്പത്'];
const hundreds = ['', 'നൂറ്', 'ഇരുന്നൂറ്', 'മുന്നൂറ്', 'നാനൂറ്', 'അഞ്ഞൂറ്', 'അറുനൂറ്', 'എഴുന്നൂറ്', 'എണ്ണൂറ്', 'തൊള്ളായിരം'];
const hundredPrefixes = ['', 'നൂറ്റി', 'ഇരുന്നൂറ്റി', 'മുന്നൂറ്റി', 'നാനൂറ്റി', 'അഞ്ഞൂറ്റി', 'അറുനൂറ്റി', 'എഴുന്നൂറ്റി', 'എണ്ണൂറ്റി', 'തൊള്ളായിരത്തി'];

function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function setDate(container, value) {
  for (const input of container.querySelectorAll('[name="date"]')) input.value = value;
}
for (const group of document.querySelectorAll('[data-voucher]')) {
  const index = group.dataset.voucher;
  const values = saved[index] || {};
  for (const input of group.querySelectorAll('[name]')) if (values[input.name] !== undefined) input.value = values[input.name];
  if (!group.querySelector('[name="date"]').value) setDate(group, localDate());
}

function underHundred(n) {
  if (n < 10) return ones[n] || 'പൂജ്യം';
  if (n === 10) return 'പത്ത്';
  if (n < 20) return teens[n - 10];
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (!u) return tens[t];
  if (t === 9) return `തൊണ്ണൂ${['', 'റ്റൊന്ന്', 'റ്റിരണ്ട്', 'റ്റിമൂന്ന്', 'റ്റിനാല്', 'റ്റഞ്ച്', 'റ്റാറ്', 'റ്റിയേഴ്', 'റ്റെട്ട്', 'റ്റൊമ്പത്'][u]}`;
  return `${tens[t].replace(/ത്$/, '')}${endings[u]}`;
}
function underThousand(n) {
  if (n < 100) return underHundred(n);
  const h = Math.floor(n / 100);
  const r = n % 100;
  const prefix = hundredPrefixes[h];
  return r ? `${prefix} ${underHundred(r)}` : (h === 1 ? 'നൂറ്' : hundreds[h]);
}
function numberWords(n) {
  if (!Number.isFinite(n) || n < 0 || n > 99999999) return '';
  n = Math.floor(n);
  if (n === 0) return 'പൂജ്യം രൂപ മാത്രം';
  const chunks = [];
  const lakh = Math.floor(n / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (lakh) chunks.push(`${underThousand(lakh)} ലക്ഷം`);
  if (thousand) chunks.push(`${underThousand(thousand)} ആയിരം`);
  if (rest) chunks.push(underThousand(rest));
  return `${chunks.join(' ')} രൂപ മാത്രം`;
}
function dateLabel(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(`${value}T00:00:00`));
}
function renderGroup(group) {
  const index = group.dataset.voucher;
  const values = Object.fromEntries([...group.querySelectorAll('[name]')].map(input => [input.name, input.value.trim()]));
  const count = Number(values.bundles) || 0;
  const perBundle = Number(values.bundleCharge) || 0;
  const total = count * perBundle;
  const words = numberWords(total);
  const preview = document.querySelector(`[data-copy="${index}"]`);
  preview.querySelectorAll('[data-field]').forEach(el => {
    const field = el.dataset.field;
    const value = field === 'date' ? dateLabel(values.date) : values[field];
    if (value) el.textContent = value;
  });
  preview.querySelectorAll('[data-total]').forEach(el => el.textContent = total ? total.toLocaleString('en-IN') : '________');
  preview.querySelectorAll('[data-words]').forEach(el => el.textContent = total ? words : '____________________________________');
  group.querySelector('[data-total]').textContent = `₹ ${total.toLocaleString('en-IN')}`;
  group.querySelector('[data-words]').textContent = words;
  saved[index] = values;
}
function saveArchiveAndBackup() {
  localStorage.setItem(ARCHIVE_KEY, JSON.stringify(monthlyArchive));
  localStorage.setItem(DELETED_KEY, JSON.stringify(deletedCsvEntries));
  localStorage.setItem(BACKUP_KEY, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), saved, monthlyArchive, deletedCsvEntries }));
  const backupStatus = document.querySelector('#backupStatus');
  if (backupStatus) backupStatus.textContent = `ഓട്ടോമാറ്റിക് ബാക്കപ്പ് സജ്ജമാണ് · ${new Date().toLocaleString()}`;
}
function render() {
  document.querySelectorAll('[data-voucher]').forEach(renderGroup);
  localStorage.setItem(STORE_KEY, JSON.stringify(saved));
  saveArchiveAndBackup();
}
receiptForms.forEach(receiptForm => {
  const handleFormUpdate = event => {
    const group = event.target.closest('[data-voucher]');
    if (group) {
      const date = group.querySelector('[name="date"]').value;
      delete deletedCsvEntries[`${date.slice(0, 7)}|${group.dataset.voucher}`];
    }
    render();
  };
  receiptForm.addEventListener('input', handleFormUpdate);
  receiptForm.addEventListener('change', handleFormUpdate);
});
document.querySelector('#printButton').addEventListener('click', () => window.print());
const justifyButton = document.querySelector('#justifyButton');
const paper = document.querySelector('#paper');
justifyButton.addEventListener('click', () => {
  const justified = paper.classList.toggle('justified');
  justifyButton.setAttribute('aria-pressed', String(justified));
});
document.querySelector('#previewPrintButton').addEventListener('click', () => window.print());
document.querySelector('#updateReceiptCsvButton').addEventListener('click', () => updateCsvForVouchers([1, 2]));
const diversionCopies = document.querySelectorAll('.diversion-copy');
const diversionJustifyButton = document.querySelector('#diversionJustifyButton');
diversionJustifyButton.addEventListener('click', () => {
  const justified = !diversionCopies[0].classList.contains('justified');
  diversionCopies.forEach(copy => copy.classList.toggle('justified', justified));
  diversionJustifyButton.setAttribute('aria-pressed', String(justified));
});
const orientationStyle = document.querySelector('#pageOrientation');
document.querySelector('#diversionPrintButton').addEventListener('click', () => {
  document.body.classList.add('print-diversion');
  orientationStyle.textContent = '@page{size:297mm 210mm;margin:8mm}';
  window.print();
});
document.querySelector('#updateDiversionCsvButton').addEventListener('click', () => updateCsvForVouchers([3, 4]));
window.addEventListener('afterprint', () => {
  document.body.classList.remove('print-diversion');
  orientationStyle.textContent = '@page{size:297mm 210mm;margin:8mm}';
});
const FONT_SCALE_KEY = 'idukki-receipt-font-scale';
let fontScale = Number(localStorage.getItem(FONT_SCALE_KEY)) || 1;
const fontSizeLabel = document.querySelector('#fontSizeLabel');
const diversionFontSizeLabel = document.querySelector('#diversionFontSizeLabel');
function updateFontScale() {
  fontScale = Math.min(1.5, Math.max(0.8, fontScale));
  document.querySelectorAll('.print-paper').forEach(element => element.style.setProperty('--receipt-font-scale', fontScale));
  fontSizeLabel.textContent = `${Math.round(fontScale * 100)}%`;
  diversionFontSizeLabel.textContent = `${Math.round(fontScale * 100)}%`;
  localStorage.setItem(FONT_SCALE_KEY, String(fontScale));
}
function changeFontScale(amount) {
  fontScale += amount;
  updateFontScale();
}
document.querySelector('#fontDown').addEventListener('click', () => {
  changeFontScale(-0.1);
});
document.querySelector('#fontUp').addEventListener('click', () => {
  changeFontScale(0.1);
});
document.querySelector('#diversionFontDown').addEventListener('click', () => changeFontScale(-0.1));
document.querySelector('#diversionFontUp').addEventListener('click', () => changeFontScale(0.1));
updateFontScale();
document.querySelector('#clearButton').addEventListener('click', () => {
  receiptForms.forEach(receiptForm => {
    receiptForm.reset();
    receiptForm.querySelectorAll('[data-voucher]').forEach(group => setDate(group, localDate()));
  });
  for (const key of Object.keys(saved)) delete saved[key];
  render();
});
render();

function downloadFile(fileName, contents, mimeType) {
  const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function updateCsvForVouchers(voucherIds) {
  const months = new Set();
  const records = [];
  for (const voucherId of voucherIds) {
    const group = document.querySelector(`[data-voucher="${voucherId}"]`);
    const values = Object.fromEntries([...group.querySelectorAll('[name]')].map(input => [input.name, input.value.trim()]));
    const month = values.date?.slice(0, 7);
    const hasEntry = values.draw || values.tickets || values.bundles || values.bundleCharge;
    if (month && hasEntry) {
      months.add(month);
      records.push({ month, voucherId, values });
    }
  }
  render();
  const recordedAt = Date.now();
  records.forEach(({ month, voucherId, values }, index) => {
    // Preserve existing rows and append each explicit CSV update as a new row.
    const uniqueId = `${recordedAt.toString(36)}-${index}-${Math.random().toString(36).slice(2, 8)}`;
    monthlyArchive[`${month}|${voucherId}|${uniqueId}`] = { voucherId, ...values, recordedAt };
  });
  saveArchiveAndBackup();
  refreshCsvRows();
  for (const month of months) downloadMonthCsv(month, false);
  if (months.size) {
    document.querySelector('#exportStatus').textContent = 'നിലവിലെ മാസത്തെ CSV പുതുക്കി ഡൗൺലോഡ് ചെയ്തു.';
  } else {
    document.querySelector('#exportStatus').textContent = 'CSV പുതുക്കാൻ വൗച്ചർ വിവരങ്ങൾ നൽകുക.';
  }
  return months.size > 0;
}
function monthNow() {
  return localDate().slice(0, 7);
}
const exportMonth = document.querySelector('#exportMonth');
exportMonth.value = monthNow();
const deleteCsvButton = document.querySelector('#deleteCsvButton');
const undoCsvDeleteButton = document.querySelector('#undoCsvDeleteButton');
const csvRowSelect = document.querySelector('#csvRowSelect');
const loadCsvRowButton = document.querySelector('#loadCsvRowButton');
const deleteCsvRowButton = document.querySelector('#deleteCsvRowButton');
undoCsvDeleteButton.disabled = !pendingUndo;
deleteCsvButton.disabled = Boolean(pendingUndo);
deleteCsvRowButton.disabled = Boolean(pendingUndo);
if (pendingUndo) document.querySelector('#exportStatus').textContent = `${pendingUndo.entries.length} CSV വരികൾ മായ്ച്ചു · Undo ഉപയോഗിച്ച് തിരിച്ചെടുക്കാം.`;
refreshCsvRows();
document.querySelector('#downloadBackupButton').addEventListener('click', () => {
  const backup = { version: 1, savedAt: new Date().toISOString(), saved, monthlyArchive, deletedCsvEntries };
  downloadFile(`idukki-voucher-backup-${monthNow()}.json`, JSON.stringify(backup, null, 2), 'application/json');
});
const importCsvInput = document.querySelector('#importCsvInput');
document.querySelector('#importCsvButton').addEventListener('click', () => importCsvInput.click());
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(values => values.some(value => value.trim() !== ''));
}
function csvDate(value) {
  const clean = value.trim().replace(/^=\s*"(.+)"$/, '$1').replace(/^['"]|['"]$/g, '');
  let match = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (match) return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? clean : '';
}
importCsvInput.addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const rows = parseCsv((await file.text()).replace(/^\ufeff/, ''));
    const headers = rows.shift()?.map(value => value.trim());
    const dateIndex = headers?.indexOf('തീയതി') ?? -1;
    const typeIndex = headers?.indexOf('Diverstion Ticket?') ?? -1;
    const drawIndex = headers?.indexOf('ലോട്ടറി നറുക്കെടുപ്പ്') ?? -1;
    const ticketsIndex = headers?.indexOf('ടിക്കറ്റുകൾ') ?? -1;
    const bundlesIndex = headers?.indexOf('കെട്ടുകൾ') ?? -1;
    const chargeIndex = headers?.indexOf('ഒരു കെട്ടിന്റെ കൂലി') ?? -1;
    if ([dateIndex, typeIndex, drawIndex, ticketsIndex, bundlesIndex, chargeIndex].some(index => index < 0)) throw new Error('Unsupported CSV headers');
    const importedAt = Date.now();
    let imported = 0;
    let lastMonth = '';
    rows.forEach((values, index) => {
      const date = csvDate(values[dateIndex] || '');
      if (!date) return;
      const voucherId = /^yes$/i.test((values[typeIndex] || '').trim()) ? 3 : 1;
      const month = date.slice(0, 7);
      const entry = {
        voucherId, date,
        draw: values[drawIndex]?.trim() || '',
        tickets: values[ticketsIndex]?.trim() || '',
        bundles: values[bundlesIndex]?.trim() || '',
        bundleCharge: values[chargeIndex]?.trim() || '',
        recordedAt: importedAt + index
      };
      const uniqueId = `${(importedAt + index).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      monthlyArchive[`${month}|${voucherId}|${uniqueId}`] = entry;
      lastMonth = month;
      imported++;
    });
    if (!imported) throw new Error('No valid rows found');
    saveArchiveAndBackup();
    if (lastMonth) exportMonth.value = lastMonth;
    refreshCsvRows();
    document.querySelector('#backupStatus').textContent = `${imported} CSV വരികൾ ബാക്കപ്പിലേക്ക് ചേർത്തു.`;
    document.querySelector('#exportStatus').textContent = 'ഇറക്കുമതി ചെയ്ത വരികൾ പഴയ ഡാറ്റ നിലനിർത്തി ചേർത്തു.';
  } catch {
    document.querySelector('#backupStatus').textContent = 'ഈ CSV വായിക്കാൻ കഴിഞ്ഞില്ല. ആപ്പിൽ നിന്ന് എക്സ്പോർട്ട് ചെയ്ത CSV തിരഞ്ഞെടുക്കുക.';
  }
  event.target.value = '';
});
document.querySelector('#restoreBackupInput').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (!backup.saved || typeof backup.saved !== 'object' || !backup.monthlyArchive || typeof backup.monthlyArchive !== 'object') throw new Error('Invalid backup format');
    Object.keys(saved).forEach(key => delete saved[key]);
    Object.assign(saved, backup.saved);
    Object.keys(monthlyArchive).forEach(key => delete monthlyArchive[key]);
    Object.assign(monthlyArchive, backup.monthlyArchive);
    Object.keys(deletedCsvEntries).forEach(key => delete deletedCsvEntries[key]);
    Object.assign(deletedCsvEntries, backup.deletedCsvEntries || {});
    pendingUndo = null;
    localStorage.removeItem(UNDO_KEY);
    for (const group of document.querySelectorAll('[data-voucher]')) {
      const values = saved[group.dataset.voucher] || {};
      for (const input of group.querySelectorAll('[name]')) input.value = values[input.name] ?? '';
      if (!group.querySelector('[name="date"]').value) setDate(group, localDate());
    }
    render();
    undoCsvDeleteButton.disabled = true;
    deleteCsvButton.disabled = false;
    document.querySelector('#backupStatus').textContent = 'ബാക്കപ്പ് പുനഃസ്ഥാപിച്ചു.';
  } catch {
    document.querySelector('#backupStatus').textContent = 'ഈ ബാക്കപ്പ് ഫയൽ വായിക്കാൻ കഴിഞ്ഞില്ല.';
  }
  event.target.value = '';
});
function rowsForMonth(month) {
  return Object.entries(monthlyArchive)
    .filter(([key]) => key.startsWith(`${month}|`))
    .map(([key, entry]) => ({ key, entry }))
    .sort((a, b) => String(a.entry.date || '').localeCompare(String(b.entry.date || '')) || Number(a.entry.voucherId) - Number(b.entry.voucherId) || Number(a.entry.recordedAt || 0) - Number(b.entry.recordedAt || 0));
}
function refreshCsvRows(preferredKey = '') {
  const entries = rowsForMonth(exportMonth.value);
  csvRowSelect.replaceChildren();
  if (!entries.length) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'ഈ മാസത്തിൽ വരികളില്ല';
    csvRowSelect.append(option);
  } else {
    entries.forEach(({ key, entry }, index) => {
      const option = document.createElement('option');
      const voucherType = Number(entry.voucherId) >= 3 ? 'Diversion' : 'രസീത്';
      option.value = key;
      option.textContent = `${dateLabel(entry.date)} · ${voucherType} ${entry.voucherId} · ${entry.draw || '—'} · ${index + 1}`;
      csvRowSelect.append(option);
    });
    if (preferredKey && entries.some(({ key }) => key === preferredKey)) csvRowSelect.value = preferredKey;
  }
  const hasSelection = Boolean(csvRowSelect.value);
  loadCsvRowButton.disabled = !hasSelection;
  deleteCsvRowButton.disabled = Boolean(pendingUndo) || !hasSelection;
}
function downloadMonthCsv(month, showEmptyStatus = true, allowEmptyDownload = false) {
  const rows = rowsForMonth(month).map(({ entry }) => entry);
  if (!rows.length && !allowEmptyDownload) {
    if (showEmptyStatus) document.querySelector('#exportStatus').textContent = 'ഈ മാസത്തിൽ എക്സ്പോർട്ട് ചെയ്യാനുള്ള വിവരങ്ങളില്ല.';
    return false;
  }
  const headings = ['തീയതി', 'Diverstion Ticket?', 'ലോട്ടറി നറുക്കെടുപ്പ്', 'ടിക്കറ്റുകൾ', 'കെട്ടുകൾ', 'ഒരു കെട്ടിന്റെ കൂലി', 'ആകെ കൂലി'];
  const escape = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csvRows = rows.map(entry => {
    const total = (Number(entry.bundles) || 0) * (Number(entry.bundleCharge) || 0);
    const dateAsText = entry.date ? dateLabel(entry.date) : '';
    const isDiversion = Number(entry.voucherId) >= 3;
    return [dateAsText, isDiversion ? 'Yes' : 'No', entry.draw, entry.tickets, entry.bundles, entry.bundleCharge, total];
  });
  const csv = `\ufeff${[headings, ...csvRows].map(row => row.map(escape).join(',')).join('\r\n')}`;
  downloadFile(`idukki-vouchers-${month}.csv`, csv, 'text/csv;charset=utf-8');
  if (showEmptyStatus) document.querySelector('#exportStatus').textContent = `${rows.length} രസീത് വിവരങ്ങൾ CSV ആയി ഡൗൺലോഡ് ചെയ്തു.`;
  return true;
}
document.querySelector('#exportCsvButton').addEventListener('click', () => {
  downloadMonthCsv(exportMonth.value);
});
exportMonth.addEventListener('change', () => refreshCsvRows());
document.querySelector('#loadCsvRowButton').addEventListener('click', () => {
  const entry = monthlyArchive[csvRowSelect.value];
  if (!entry) return;
  const group = document.querySelector(`[data-voucher="${entry.voucherId}"]`);
  if (!group) return;
  for (const input of group.querySelectorAll('[name]')) input.value = entry[input.name] ?? '';
  render();
  document.querySelector('#csvRowStatus').textContent = `CSV വരി ${dateLabel(entry.date)} ഇൻപുട്ടിൽ ചേർത്തു.`;
});
deleteCsvRowButton.addEventListener('click', () => {
  const key = csvRowSelect.value;
  const entry = monthlyArchive[key];
  if (!entry || pendingUndo) return;
  const month = String(entry.date || '').slice(0, 7);
  pendingUndo = { month, entries: [[key, entry]] };
  localStorage.setItem(UNDO_KEY, JSON.stringify(pendingUndo));
  delete monthlyArchive[key];
  deletedCsvEntries[key] = true;
  saveArchiveAndBackup();
  undoCsvDeleteButton.disabled = false;
  deleteCsvButton.disabled = true;
  refreshCsvRows();
  document.querySelector('#csvRowStatus').textContent = 'തിരഞ്ഞെടുത്ത CSV വരി മായ്ച്ചു. Undo ഉപയോഗിച്ച് തിരിച്ചെടുക്കാം.';
  downloadMonthCsv(month, false, true);
});
deleteCsvButton.addEventListener('click', () => {
  const month = exportMonth.value;
  const entries = Object.entries(monthlyArchive).filter(([key]) => key.startsWith(`${month}|`));
  if (!entries.length) {
    document.querySelector('#exportStatus').textContent = 'ഈ മാസത്തിൽ മായ്ക്കാനുള്ള വിവരങ്ങളില്ല.';
    return;
  }
  pendingUndo = { month, entries };
  localStorage.setItem(UNDO_KEY, JSON.stringify(pendingUndo));
  entries.forEach(([key]) => {
    delete monthlyArchive[key];
    deletedCsvEntries[key] = true;
  });
  saveArchiveAndBackup();
  undoCsvDeleteButton.disabled = false;
  deleteCsvButton.disabled = true;
  refreshCsvRows();
  document.querySelector('#exportStatus').textContent = `${month} മാസത്തെ ${entries.length} റെക്കോർഡുകൾ മായ്ച്ചു. Undo അമർത്തി തിരിച്ചെടുക്കാം.`;
});
undoCsvDeleteButton.addEventListener('click', () => {
  if (!pendingUndo) return;
  const month = pendingUndo.month;
  pendingUndo.entries.forEach(([key, value]) => {
    monthlyArchive[key] = value;
    delete deletedCsvEntries[key];
  });
  pendingUndo = null;
  localStorage.removeItem(UNDO_KEY);
  saveArchiveAndBackup();
  undoCsvDeleteButton.disabled = true;
  deleteCsvButton.disabled = false;
  refreshCsvRows();
  document.querySelector('#exportStatus').textContent = 'മായ്ച്ച ഡാറ്റ തിരിച്ചെടുത്തു.';
  if (month) downloadMonthCsv(month, false);
});
