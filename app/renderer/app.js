'use strict';

const state = { fileName: null, rows: null, result: null, html: null };
const $ = (id) => document.getElementById(id);

function paramsFromForm() {
  return {
    salaryInr: Number($('p-salary').value) || 0,
    market: Number($('p-market').value) || 0,
    term: Math.max(1, Number($('p-term').value) || 1),
    disc: Math.min(0.9, Math.max(0, (Number($('p-disc').value) || 0) / 100)),
    mode: $('p-mode').value,
    calcDate: $('p-date').value || '2026-10-22',
  };
}

function setStatus(text, kind) {
  const el = $('status');
  el.textContent = text;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function readWorkbook(bytes) {
  const wb = XLSX.read(bytes, { type: 'array' });
  let aoa = null;
  for (const name of wb.SheetNames) {
    const cand = XLSX.utils.sheet_to_json(wb.Sheets[name], {
      header: 1, raw: true, defval: null, blankrows: false,
    });
    const hasHeader = cand.some((r) => (r || []).some((c) => String(c || '').toLowerCase().includes('предмет')));
    if (hasHeader) { aoa = cand; break; }
  }
  if (!aoa) {
    aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
      header: 1, raw: true, defval: null, blankrows: false,
    });
  }
  return { rows: TenderModel.parseTable(aoa), sheet: wb.SheetNames[0] };
}

function render() {
  if (!state.rows) return;
  const params = paramsFromForm();
  const result = TenderModel.compute(state.rows, params);
  const calc = result.P.calc;
  const meta = {
    fileName: state.fileName,
    calcDate: calc.toISOString().slice(0, 10),
    calcDateRu: TenderModel.formatDate(calc),
  };
  state.result = result;
  state.html = TenderReport.buildReport(result, meta);

  const view = $('view');
  view.srcdoc = state.html;
  view.hidden = false;
  $('empty').hidden = true;
  $('save').disabled = false;
  $('print').disabled = false;

  const k = result.kpi;
  setStatus(
    'Загружено: ' + k.total + ' закупок · активных ' + k.active +
    ' · Go ' + k.go + ' · ср. маржа ' + (k.gm * 100).toFixed(1) + '%',
    'ok'
  );
}

async function loadFromBytes(bytes, name) {
  try {
    setStatus('Читаю файл…');
    const parsed = readWorkbook(bytes);
    state.rows = parsed.rows;
    state.fileName = name;
    render();
  } catch (err) {
    console.error(err);
    state.rows = null;
    state.html = null;
    $('view').hidden = true;
    $('empty').hidden = false;
    $('save').disabled = true;
    $('print').disabled = true;
    setStatus('Не удалось прочитать файл: ' + err.message, 'err');
  }
}

async function pickFile() {
  if (window.api) {
    const res = await window.api.openFile();
    if (res) await loadFromBytes(res.data, res.name);
  } else {
    $('file').click();
  }
}

async function saveReport() {
  if (!state.html) return;
  const base = (state.fileName || 'выгрузка').replace(/\.(xlsx|xlsm|xls)$/i, '');
  const defaultName = 'Тендер-отчёт_' + base + '.html';
  if (window.api) {
    const saved = await window.api.saveHtml({ html: state.html, defaultName });
    if (saved) setStatus('Отчёт сохранён: ' + saved, 'ok');
  } else {
    const blob = new Blob([state.html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = defaultName;
    a.click();
    URL.revokeObjectURL(a.href);
  }
}

function printReport() {
  const frame = $('view');
  if (frame && frame.contentWindow) frame.contentWindow.print();
}

/* ------------------------------ события ------------------------------ */
$('pick').addEventListener('click', (e) => { e.stopPropagation(); pickFile(); });
$('drop').addEventListener('click', pickFile);
$('save').addEventListener('click', saveReport);
$('print').addEventListener('click', printReport);
$('recalc').addEventListener('click', () => { if (state.rows) render(); });
['p-salary', 'p-market', 'p-term', 'p-disc', 'p-mode', 'p-date'].forEach((id) => {
  $(id).addEventListener('change', () => { if (state.rows) render(); });
});

$('file').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const buf = await f.arrayBuffer();
  await loadFromBytes(new Uint8Array(buf), f.name);
});

['dragenter', 'dragover'].forEach((evt) => {
  window.addEventListener(evt, (e) => { e.preventDefault(); $('drop').classList.add('hot'); });
});
['dragleave', 'drop'].forEach((evt) => {
  window.addEventListener(evt, (e) => { e.preventDefault(); $('drop').classList.remove('hot'); });
});
window.addEventListener('drop', async (e) => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!f) return;
  const buf = await f.arrayBuffer();
  await loadFromBytes(new Uint8Array(buf), f.name);
});

if (window.api) {
  window.api.onMenuOpen(() => pickFile());
  window.api.onMenuSave(() => saveReport());
  window.api.onOpenFile((payload) => {
    if (payload && payload.data) loadFromBytes(new Uint8Array(payload.data), payload.name);
  });
}
