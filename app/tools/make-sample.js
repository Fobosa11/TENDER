/* Генерация примера HTML-отчёта из выгрузки — проверка того же кода, что и в приложении. */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const Model = require('../renderer/model.js');
const Report = require('../renderer/report.js');

const src = process.argv[2];
const out = process.argv[3];
if (!src || !out) {
  console.error('usage: node tools/make-sample.js <input.xlsx> <output.html>');
  process.exit(1);
}

const wb = XLSX.readFile(src);
let aoa = null;
for (const name of wb.SheetNames) {
  const cand = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null, blankrows: false });
  if (cand.some((r) => (r || []).some((c) => String(c || '').toLowerCase().includes('предмет')))) { aoa = cand; break; }
}
if (!aoa) throw new Error('Лист с колонкой «Предмет закупки» не найден');

const rows = Model.parseTable(aoa);
const result = Model.compute(rows, { calcDate: '2026-10-22' });
const html = Report.buildReport(result, {
  fileName: path.basename(src),
  calcDate: '2026-10-22',
  calcDateRu: '22.10.2026',
});
fs.writeFileSync(out, html, 'utf8');

const k = result.kpi;
console.log(JSON.stringify({
  rows: k.total,
  active: k.active,
  go: k.go,
  portfolio_mln: +k.portfolio.toFixed(1),
  gm: +(k.gm * 100).toFixed(1),
  ros: +(k.ros * 100).toFixed(1),
  exp_mln: +k.exp.toFixed(2),
  variable: result.P.variable,
  minNmc: result.P.minNmc,
  bytes: Buffer.byteLength(html),
}, null, 2));
