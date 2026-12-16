/* Сборка самодостаточного HTML-отчёта из результата расчёта. */
(function (root) {
  'use strict';

  const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const pad = (n) => String(n).padStart(2, '0');

  const money = (v) => v === null || v === undefined || isNaN(v) ? '—'
    : Math.round(v).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₽';
  const mln = (v) => v === null || v === undefined || isNaN(v) ? '—'
    : v.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' млн ₽';
  const pct = (v) => v === null || v === undefined || isNaN(v) ? '—'
    : (v * 100).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
  const num = (v) => v === null || v === undefined || isNaN(v) ? '—'
    : Math.round(v).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
  const dstr = (d) => d ? pad(d.getUTCDate()) + '.' + pad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear() : '—';
  const esc = (s) => String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const DEC_CLASS = { 'Go': 'ok', 'Уточнить': 'warn', 'No-Go': 'bad', 'Просрочена': 'bad', 'Закрыт': 'mute' };

  function kpiCards(k) {
    const items = [
      ['Активных закупок', num(k.active), 'из ' + num(k.total) + ' в выгрузке'],
      ['Портфель НМЦ', mln(k.portfolio), 'сумма НМЦ активных закупок'],
      ['Средняя валовая маржа', pct(k.gm), 'по сделкам, прошедшим порог объёма'],
      ['Средняя рентабельность', pct(k.ros), 'чистая прибыль / выручка'],
      ['Ожидаемая маржа', mln(k.exp), 'маржа × вероятность победы'],
      ['Решений «Go»', num(k.go), 'готовы к подаче заявки'],
      ['Дедлайны ±7 дней', num(k.soon), 'истекли или требуют действий на этой неделе'],
      ['Минимальный запас прочности', pct(k.minSafe), 'худшая сделка портфеля; порог — 10%'],
    ];
    return items.map(([label, value, note]) => `
      <div class="kpi">
        <div class="kpi-label">${esc(label)}</div>
        <div class="kpi-value">${esc(value)}</div>
        <div class="kpi-note">${esc(note)}</div>
      </div>`).join('');
  }

  function barChart(categories) {
    const W = 560, H = 300, L = 46, B = 96, T = 16, R = 10;
    const iw = W - L - R, ih = H - T - B;
    const max = Math.max(1, ...categories.map((c) => c.nmc));
    const step = iw / Math.max(1, categories.length);
    const bw = Math.min(42, step * 0.62);
    const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const y = T + ih - ih * f;
      return `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="#E3E9EF" stroke-width="1"/>
              <text x="${L - 8}" y="${y + 4}" text-anchor="end" class="axis">${(max * f).toFixed(0)}</text>`;
    }).join('');
    const bars = categories.map((c, i) => {
      const h = (c.nmc / max) * ih;
      const x = L + step * i + (step - bw) / 2;
      const y = T + ih - h;
      const label = c.cat.length > 14 ? c.cat.slice(0, 13) + '…' : c.cat;
      return `<g>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="#24506F" rx="2"/>
        <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" class="val">${c.nmc.toFixed(1)}</text>
        <text x="${(x + bw / 2).toFixed(1)}" y="${T + ih + 14}" text-anchor="end" class="axis"
              transform="rotate(-38 ${(x + bw / 2).toFixed(1)} ${T + ih + 14})">${esc(label)}</text>
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="НМЦ по категориям">${grid}${bars}</svg>`;
  }

  function doughnut(decisions) {
    const total = decisions.reduce((a, b) => a + b.count, 0) || 1;
    const colors = { 'Go': '#1F7A63', 'Уточнить': '#C9A227', 'No-Go': '#A93226', 'Закрыт': '#8C9BAA', 'Просрочена': '#5B7FA6' };
    const r = 62, c = 2 * Math.PI * r;
    let offset = 0;
    const segs = decisions.filter((d) => d.count > 0).map((d) => {
      const len = (d.count / total) * c;
      const seg = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${colors[d.key] || '#999'}"
        stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 90 90)"/>`;
      offset += len;
      return seg;
    }).join('');
    const legend = decisions.map((d) => `
      <li><span class="dot" style="background:${colors[d.key] || '#999'}"></span>
      <b>${d.count}</b> ${esc(d.key)}</li>`).join('');
    return `<div class="donut-wrap">
      <svg viewBox="0 0 180 180" class="donut" role="img" aria-label="Решения по закупкам">
        ${segs}
        <text x="90" y="86" text-anchor="middle" class="donut-total">${total}</text>
        <text x="90" y="106" text-anchor="middle" class="axis">закупок</text>
      </svg>
      <ul class="legend">${legend}</ul>
    </div>`;
  }

  function ganttBlock(g, calcDate) {
    if (!g) return '<p class="empty">Активных закупок с датой окончания нет — Гант не строится.</p>';
    const LBL = 300, WK = 26, ROW = 27, HEAD = 46;
    const W = LBL + WK * g.weeks.length + 16;
    const H = HEAD + ROW * g.rows.length + 46;
    const colors = ['#2E7D6B', '#D9A93A', '#C0503F', '#5B7FA6', '#8FB08A'];
    const x0 = LBL;

    let grid = '';
    g.weeks.forEach((w, i) => {
      const x = x0 + i * WK;
      const isMonthStart = i === 0 || w.getUTCMonth() !== g.weeks[i - 1].getUTCMonth();
      grid += `<line x1="${x}" y1="${HEAD - 14}" x2="${x}" y2="${H - 40}" stroke="${isMonthStart ? '#C7D5E2' : '#EDF2F7'}" stroke-width="1"/>`;
      if (isMonthStart) {
        grid += `<text x="${x + 3}" y="${HEAD - 20}" class="month">${MONTHS[w.getUTCMonth()]}</text>`;
      }
      grid += `<text x="${x + WK / 2}" y="${HEAD - 4}" text-anchor="middle" class="axis">${pad(w.getUTCDate())}</text>`;
    });

    const rows = g.rows.map((row, i) => {
      const y = HEAD + i * ROW;
      const label = row.title.length > 46 ? row.title.slice(0, 45) + '…' : row.title;
      const stripe = i % 2 ? `<rect x="0" y="${y}" width="${W}" height="${ROW}" fill="#FAFCFE"/>` : '';
      let bars = '';
      row.stages.forEach(([a, b], si) => {
        const startWeek = Math.floor((a - g.weeks[0]) / (7 * 86400000));
        const endWeek = Math.ceil((b - g.weeks[0]) / (7 * 86400000));
        const s = Math.max(0, startWeek), e = Math.min(g.weeks.length, endWeek);
        if (e <= s) return;
        const x = x0 + s * WK + 1;
        const w = (e - s) * WK - 2;
        bars += `<rect x="${x.toFixed(1)}" y="${y + 6}" width="${w.toFixed(1)}" height="${ROW - 12}"
                 rx="3" fill="${colors[si]}"><title>${esc(row.title)} — этап ${si + 1}: ${dstr(a)} … ${dstr(b)}</title></rect>`;
      });
      const dz = x0 + (row.end - g.weeks[0]) / (7 * 86400000) * WK;
      const marker = dz >= x0 - 4 ? `<polygon points="${dz.toFixed(1)},${y + ROW - 2} ${(dz - 5).toFixed(1)},${y + ROW + 4} ${(dz + 5).toFixed(1)},${y + ROW + 4}" fill="#16324F"/>` : '';
      return `<g>
        ${stripe}
        <text x="4" y="${y + ROW / 2 + 4}" class="rowlbl">${esc(label)}</text>
        <text x="${LBL - 8}" y="${y + ROW / 2 + 4}" text-anchor="end" class="axis">${row.nmc ? (row.nmc / 1e6).toFixed(1) : '—'}</text>
        ${bars}${marker}
      </g>`;
    }).join('');

    let today = '';
    if (calcDate && calcDate >= g.weeks[0]) {
      const tx = x0 + (calcDate - g.weeks[0]) / (7 * 86400000) * WK;
      if (tx < x0 + WK * g.weeks.length) {
        today = `<line x1="${tx.toFixed(1)}" y1="${HEAD - 14}" x2="${tx.toFixed(1)}" y2="${H - 40}"
                 stroke="#16324F" stroke-width="1.5" stroke-dasharray="4 3"/>
                 <text x="${(tx + 4).toFixed(1)}" y="${H - 26}" class="axis">дата расчёта</text>`;
      }
    }

    const legend = ['Анализ и экономика', 'Подготовка заявки', 'Подача и торги', 'Договор и мобилизация', 'Исполнение']
      .map((t, i) => `<li><span class="dot" style="background:${colors[i]}"></span>${esc(t)}</li>`).join('');

    const peakNote = g.peak && g.peak.count > 2
      ? `<p class="gantt-note">Пик нагрузки: <b>${g.peak.count}</b> закупок с дедлайном в одну неделю начиная с ${dstr(g.peak.from)}. Это аргумент за шаблоны заявок и ограничение «не более 5 в работе».</p>`
      : '';
    return `
      <div class="gantt-scroll">
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Диаграмма Ганта">
          ${grid}
          <text x="4" y="${HEAD - 4}" class="month">Закупка</text>
          <text x="${LBL - 8}" y="${HEAD - 4}" text-anchor="end" class="axis">НМЦ, млн</text>
          ${rows}${today}
        </svg>
      </div>
      <ul class="legend legend-row">${legend}</ul>${peakNote}`;
  }

  function risksBlock(flags) {
    return flags.map((f) => `
      <div class="risk ${f.value ? '' : 'risk-empty'}">
        <div class="risk-value">${num(f.value)}</div>
        <div class="risk-label">${esc(f.label)}</div>
      </div>`).join('');
  }

  function tableBlock(data) {
    const { rows, model } = data;
    const order = { 'Go': 0, 'Уточнить': 1, 'No-Go': 2, 'Просрочена': 3, 'Закрыт': 4 };
    const idx = rows.map((d, i) => i).sort((a, b) => {
      const oa = order[model[a].dec], ob = order[model[b].dec];
      if (oa !== ob) return oa - ob;
      return (model[b].exp || -1e12) - (model[a].exp || -1e12);
    });
    const body = idx.map((i) => {
      const d = rows[i], m = model[i];
      const cls = m.gm === undefined ? '' : m.gm >= 0.15 ? 'cell-ok' : m.gm >= 0.05 ? 'cell-warn' : 'cell-bad';
      const title = d.url
        ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.subject)}</a>`
        : esc(d.subject);
      return `<tr>
        <td class="c">${i + 1}</td>
        <td class="subj"><div class="t">${title}</div><div class="s">${esc(d.region)} · ${esc(d.cat)}</div></td>
        <td class="r">${d.nmc ? num(d.nmc) : '—'}</td>
        <td class="c">${m.vol ? num(m.vol) : '—'}</td>
        <td class="r">${m.cost ? num(m.cost) : '—'}</td>
        <td class="r">${m.net !== undefined ? num(m.net) : '—'}</td>
        <td class="c ${cls}">${pct(m.gm)}</td>
        <td class="c">${pct(m.ros)}</td>
        <td class="c">${m.bep ? num(m.bep) : '—'}</td>
        <td class="c">${pct(m.safe)}</td>
        <td class="c"><span class="badge b-${DEC_CLASS[m.dec] || 'mute'}">${esc(m.dec)}</span></td>
      </tr>`;
    }).join('');
    return `
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th class="c">№</th><th>Закупка</th><th class="r">НМЦ, ₽</th><th class="c">Объём,<br>ч-мес</th>
            <th class="r">Себестоимость, ₽</th><th class="r">Чистая<br>прибыль, ₽</th>
            <th class="c">Маржа</th><th class="c">Рент.</th><th class="c">ТБ цены,<br>₽/ч-мес</th>
            <th class="c">Запас</th><th class="c">Решение</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }

  function paramsBlock(P) {
    const items = [
      ['Переменные затраты на 1 чел.-мес', money(P.variable)],
      ['Разовые затраты на работника', money(P.one)],
      ['Постоянные затраты проекта', money(P.fixed)],
      ['НМЦ в расчёте на 1 чел.-мес (с НДС)', money(P.market)],
      ['Скидка к НМЦ', pct(P.disc)],
      ['Срок проекта', P.term + ' мес'],
      ['Режим налогообложения', P.mode],
      ['Налог с оборота / прибыли', P.mode === 'ОСНО' ? pct(P.profit) + ' с прибыли' : pct(P.turnover) + ' с оборота'],
      ['Отсрочка / аванс', P.delay + ' дн. / ' + pct(P.prepay)],
      ['Порог объёма сделки', P.minVol + ' чел.-мес'],
      ['Минимальная НМЦ для входа', money(P.minNmc)],
      ['Вероятность победы', pct(P.pwin)],
    ];
    return `<div class="params">${items.map(([k, v]) => `
      <div class="param"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
  }

  function buildReport(data, meta) {
    const { kpi, categories, decisions, gantt, flags, P } = data;
    const calc = meta.calcDate ? new Date(meta.calcDate) : null;
    const gen = new Date();
    return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Тендер-контур · отчёт по портфелю закупок</title>
<style>
:root{--navy:#16324F;--navy2:#24506F;--teal:#1F7A63;--amber:#B8860B;--red:#A93226;
--ink:#1D2B3A;--muted:#5B6B7C;--line:#DCE4EC;--bg:#F4F7FA;--card:#FFFFFF}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:"Segoe UI",-apple-system,Roboto,Arial,sans-serif;color:var(--ink);
background:var(--bg);font-size:13px;line-height:1.45}
a{color:var(--navy2);text-decoration:none;border-bottom:1px solid rgba(36,80,111,.25)}
a:hover{border-bottom-color:var(--navy2)}
.hero{background:linear-gradient(135deg,#16324F 0%,#1E4A70 60%,#24506F 100%);color:#fff;
padding:38px 48px 30px}
.brand{font-size:11px;letter-spacing:.22em;text-transform:uppercase;opacity:.72;margin-bottom:14px}
.hero h1{margin:0 0 10px;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-.01em}
.hero .meta{font-size:12.5px;opacity:.82}
main{max-width:1220px;margin:0 auto;padding:28px 40px 60px}
section{margin:0 0 30px}
h2{font-size:17px;margin:0 0 4px;color:var(--navy);font-weight:600}
h2 .n{display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:6px;
background:var(--navy);color:#fff;font-size:12px;margin-right:9px;vertical-align:2px}
.lead{color:var(--muted);font-size:12.5px;margin:0 0 16px 35px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}
.kpi-label{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:600}
.kpi-value{font-size:26px;font-weight:600;color:var(--navy);margin:5px 0 3px;letter-spacing:-.02em}
.kpi-note{font-size:10.5px;color:var(--muted)}
.charts{display:grid;grid-template-columns:1.35fr 1fr;gap:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 18px}
.card h3{margin:0 0 10px;font-size:12.5px;color:var(--navy);font-weight:600}
svg{display:block;max-width:100%;height:auto}
.axis{font-size:10px;fill:#7A8899}
.val{font-size:10px;fill:#5B6B7C}
.month{font-size:10.5px;fill:var(--navy);font-weight:600}
.rowlbl{font-size:11px;fill:var(--ink)}
.donut-wrap{display:flex;align-items:center;gap:14px}
.donut{width:190px;flex:0 0 190px}
.donut-total{font-size:22px;font-weight:600;fill:var(--navy)}
.legend{list-style:none;margin:0;padding:0;font-size:11.5px;color:var(--ink)}
.legend li{display:flex;align-items:center;gap:7px;margin:0 0 6px}
.legend b{font-weight:600}
.dot{width:9px;height:9px;border-radius:50%;display:inline-block;flex:0 0 9px}
.gantt-scroll{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}
.legend-row{display:flex;gap:18px;flex-wrap:wrap;margin:10px 0 0}
.gantt-note{font-size:11.5px;color:var(--muted);margin:10px 0 0}
.gantt-note b{color:var(--navy)}
.risks{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}
.risk{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--red);border-radius:8px;padding:11px 13px}
.risk-empty{border-left-color:var(--teal)}
.risk-value{font-size:20px;font-weight:600;color:var(--navy)}
.risk-label{font-size:10.5px;color:var(--muted);margin-top:2px}
.table-wrap{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:auto}
table{width:100%;border-collapse:collapse;font-size:11.5px}
thead th{position:sticky;top:0;background:#EDF2F7;color:var(--navy);font-weight:600;font-size:10.5px;
text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);white-space:nowrap;z-index:2}
tbody td{padding:7px 8px;border-bottom:1px solid #EFF3F7;vertical-align:top}
tbody tr:nth-child(even){background:#FAFCFE}
.subj .t{font-weight:500}
.subj .s{font-size:10px;color:var(--muted);margin-top:1px}
td.r,th.r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
td.c,th.c{text-align:center}
.cell-ok{background:#E4F2EB!important;color:#14533F;font-weight:600}
.cell-warn{background:#FBF1D6!important;color:#6F5000;font-weight:600}
.cell-bad{background:#F8DFDA!important;color:#8B2417;font-weight:600}
.badge{display:inline-block;padding:2px 8px;border-radius:20px;font-size:10.5px;font-weight:600;white-space:nowrap}
.b-ok{background:#D6EFE4;color:#14533F}.b-warn{background:#FBEFCB;color:#7A5400}
.b-bad{background:#F8D9D3;color:#8B2417}.b-mute{background:#E9EDF1;color:#5B6B7C}
.params{display:grid;grid-template-columns:repeat(3,1fr);gap:0 24px;background:var(--card);
border:1px solid var(--line);border-radius:10px;padding:8px 18px}
.param{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px dashed #E7EDF3;font-size:12px}
.param span{color:var(--muted)}
.param b{font-weight:600;color:var(--navy);white-space:nowrap}
.formulas{display:grid;grid-template-columns:repeat(2,1fr);gap:10px 24px;margin-top:14px;font-size:12px;color:var(--ink)}
.formulas div{background:#fff;border-left:3px solid var(--navy2);padding:7px 12px;border-radius:0 6px 6px 0}
.formulas code{font-family:Consolas,monospace;font-size:11.5px;color:var(--navy2)}
.note-line{font-size:11.5px;color:var(--muted);margin:12px 0 0;max-width:900px}
.props{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.prop{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column}
.prop-hi{border-top:3px solid var(--teal)}
.prop-head{display:flex;gap:9px;align-items:baseline;margin-bottom:7px}
.prop-num{font-size:10.5px;color:#fff;background:var(--navy);border-radius:5px;padding:1px 7px;font-weight:600}
.prop-title{font-weight:600;font-size:12.5px;color:var(--navy);line-height:1.3}
.prop p{margin:0 0 10px;font-size:11.5px;color:#3C4A59;flex:1}
.prop-foot{display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted)}
.prio{font-weight:600;color:var(--teal)}
.roadmap{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:14px}
.phase{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 16px}
.phase b{display:block;color:var(--navy);font-size:13px;margin-bottom:6px}
.phase p{margin:0;font-size:11.5px;color:#3C4A59}
.rules{background:#fff;border:1px solid var(--line);border-radius:10px;padding:6px 20px;margin-top:14px}
.rules ul{margin:0;padding:10px 0 10px 18px}
.rules li{font-size:12px;margin:0 0 7px;color:#3C4A59}
.foot{border-top:1px solid var(--line);margin-top:36px;padding-top:16px;font-size:11px;color:var(--muted);
display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}
.empty{color:var(--muted);font-size:12px}
@media (max-width:1024px){
  .kpis{grid-template-columns:repeat(2,1fr)}.charts{grid-template-columns:1fr}
  .risks{grid-template-columns:repeat(3,1fr)}.props{grid-template-columns:repeat(2,1fr)}
  .params{grid-template-columns:1fr 1fr}.roadmap{grid-template-columns:1fr}
  main{padding:20px}
}
@media print{
  body{background:#fff;font-size:10.5px}
  .hero{padding:22px 26px}
  main{padding:14px 26px;max-width:none}
  section{page-break-inside:avoid}
  .table-wrap{max-height:none;overflow:visible}
  .gantt-scroll{overflow:visible}
  thead th{position:static}
  .props{grid-template-columns:repeat(3,1fr)}
  a{color:inherit;border:0}
}
</style>
</head>
<body>
<header class="hero">
  <div class="brand">Dewan Consultants · тендер-контур</div>
  <h1>Портфель закупок под персонал из Индии:<br>экономика, риски и план подготовки</h1>
  <div class="meta">
    Файл: ${esc(meta.fileName || '—')} &nbsp;·&nbsp; Закупок в выгрузке: ${num(kpi.total)}
    &nbsp;·&nbsp; Дата расчёта: ${esc(meta.calcDateRu || '—')}
    &nbsp;·&nbsp; Отчёт сформирован: ${pad(gen.getDate())}.${pad(gen.getMonth() + 1)}.${gen.getFullYear()}, ${pad(gen.getHours())}:${pad(gen.getMinutes())}
  </div>
</header>
<main>

<section id="kpi">
  <h2><span class="n">1</span>Ключевые показатели</h2>
  <p class="lead">Расчёт по всем закупкам выгрузки. Экономика считается только по сделкам, прошедшим порог объёма — мелкие закупки не окупают мобилизацию работника.</p>
  <div class="kpis">${kpiCards(kpi)}</div>
</section>

<section id="charts">
  <h2><span class="n">2</span>Структура портфеля</h2>
  <p class="lead">Слева — где сосредоточены деньги по видам работ. Справа — сколько закупок дошло до решения и с каким итогом.</p>
  <div class="charts">
    <div class="card"><h3>НМЦ по категориям, млн ₽</h3>${barChart(categories)}</div>
    <div class="card"><h3>Решения по закупкам</h3>${doughnut(decisions)}</div>
  </div>
</section>

<section id="gantt">
  <h2><span class="n">3</span>Диаграмма Ганта: подготовка и мобилизация</h2>
  <p class="lead">14 активных закупок с ближайшим дедлайном. Полоса — этап работ относительно даты подачи: анализ, заявка, торги, договор, исполнение.</p>
  ${ganttBlock(gantt, calc)}
</section>

<section id="risks">
  <h2><span class="n">4</span>Флаги риска</h2>
  <p class="lead">Красная полоса — проблема, которую надо снять. Зелёная — показатель в норме.</p>
  <div class="risks">${risksBlock(flags)}</div>
</section>

<section id="table">
  <h2><span class="n">5</span>Экономика закупок</h2>
  <p class="lead">Отсортировано по решению: сначала Go, затем «уточнить», затем отказы. Маржа и рентабельность — от выручки без НДС.</p>
  ${tableBlock(data)}
</section>

<section id="method">
  <h2><span class="n">6</span>Методика и допущения</h2>
  <p class="lead">Все числа пересчитываются из этих параметров. Замените их на фактические тарифы — отчёт пересоберётся.</p>
  ${paramsBlock(P)}
  <div class="formulas">
    <div><b>Валовая маржа</b><br><code>(Выручка − Себестоимость) / Выручка</code></div>
    <div><b>Рентабельность продаж</b><br><code>Чистая прибыль / Выручка</code></div>
    <div><b>Точка безубыточности по цене</b><br><code>(Переменные + Постоянные / Объём) / (1 − налог)</code></div>
    <div><b>Запас прочности</b><br><code>(Цена − ТБ) / Цена</code></div>
    <div><b>Объём контракта</b><br><code>НМЦ без НДС / рыночная ставка чел.-мес</code></div>
    <div><b>Ожидаемая маржа</b><br><code>Чистая прибыль × вероятность победы</code></div>
  </div>
  <p class="note-line">При ОСНО запас прочности численно совпадает с валовой маржой: налог на прибыль берётся только
  при положительной прибыли, поэтому «нулевая» цена покрывает ровно себестоимость. При УСН запас чуть выше маржи —
  в цене заложен налог с оборота.</p>
</section>

<div class="foot">
  <div>ООО «ДЕВАН КОНСАЛТЕНТС» · ИНН 7811816385 · Санкт-Петербург, пр. Обуховской Обороны, 86, лит. К</div>
  <div>Отчёт носит управленческий характер и не является инвестиционной рекомендацией.</div>
</div>
</main>
</body>
</html>`;
  }

  root.TenderReport = { buildReport };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TenderReport;
})(typeof window !== 'undefined' ? window : globalThis);
