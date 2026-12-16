/* Тендер-контур: разбор выгрузки и экономика закупки.
   Работает и в Electron, и в Node (для генерации примера отчёта). */
(function (root) {
  'use strict';

  const SUBJ = {
    'moskva-gorod': 'Москва', 'moskovskaya-oblast': 'Московская обл.',
    'sankt-peterburg-gorod': 'Санкт-Петербург', 'leningradskaya-oblast': 'Ленинградская обл.',
    'tatarstan-respublika': 'Татарстан', 'bashkortostan-respublika': 'Башкортостан',
    'udmurtskaya-respublika': 'Удмуртия', 'marij-el-respublika': 'Марий Эл',
    'krym-respublika': 'Крым', 'kareliya-respublika': 'Карелия',
    'saha-yakutiya-respublika': 'Саха (Якутия)', 'krasnodarskij-kraj': 'Краснодарский край',
    'krasnoyarskij-kraj': 'Красноярский край', 'stavropolskij-kraj': 'Ставропольский край',
    'permskij-kraj': 'Пермский край', 'primorskij-kraj': 'Приморский край',
    'habarovskij-kraj': 'Хабаровский край', 'kamchatskij-kraj': 'Камчатский край',
    'sverdlovskaya-oblast': 'Свердловская обл.', 'nijegorodskaya-oblast': 'Нижегородская обл.',
    'novosibirskaya-oblast': 'Новосибирская обл.', 'samarskaya-oblast': 'Самарская обл.',
    'saratovskaya-oblast': 'Саратовская обл.', 'rostovskaya-oblast': 'Ростовская обл.',
    'ryazanskaya-oblast': 'Рязанская обл.', 'tulskaya-oblast': 'Тульская обл.',
    'tverskaya-oblast': 'Тверская обл.', 'kalujskaya-oblast': 'Калужская обл.',
    'kaliningradskaya-oblast': 'Калининградская обл.', 'irkutskaya-oblast': 'Иркутская обл.',
    'kemerovskaya-oblast': 'Кемеровская обл.', 'orenburgskaya-oblast': 'Оренбургская обл.',
    'penzenskaya-oblast': 'Пензенская обл.', 'ulyanovskaya-oblast': 'Ульяновская обл.',
    'voronejskaya-oblast': 'Воронежская обл.', 'magadanskaya-oblast': 'Магаданская обл.',
    'sahalinskaya-oblast': 'Сахалинская обл.',
    'hanty-mansijskij-avtonomnyj-okrug---yugra-avtonomnyj-okrug': 'ХМАО — Югра',
  };
  const CITY = {
    'sterlitamak': 'Стерлитамак', 'habarovsk': 'Хабаровск', 'hanty-mansijsk': 'Ханты-Мансийск',
    'nefteyugansk': 'Нефтеюганск', 'irkutsk': 'Иркутск', 'kaluga': 'Калуга',
    'petropavlovsk-kamchatskij': 'Петропавловск-Камчатский', 'segeja': 'Сегежа',
    'kemerovo': 'Кемерово', 'anapa': 'Анапа', 'gelendjik': 'Геленджик', 'krasnodar': 'Краснодар',
    'kodinsk': 'Кодинск', 'krasnoyarsk': 'Красноярск', 'norilsk': 'Норильск',
    'simferopol': 'Симферополь', 'sosnovyj-bor': 'Сосновый Бор', 'magadan': 'Магадан',
    'joshkar-ola': 'Йошкар-Ола', 'elektrostal': 'Электросталь', 'lyubercy': 'Люберцы',
    'orehovo-zuevo': 'Орехово-Зуево', 'serpuhov': 'Серпухов', 'solnechnogorsk': 'Солнечногорск',
    'nijnij-novgorod': 'Нижний Новгород', 'novosibirsk': 'Новосибирск', 'orenburg': 'Оренбург',
    'serdobsk': 'Сердобск', 'vladivostok': 'Владивосток', 'rostov-na-donu': 'Ростов-на-Дону',
    'ryazan': 'Рязань', 'lensk': 'Ленск', 'yakutsk': 'Якутск', 'samara': 'Самара',
    'essentuki': 'Ессентуки', 'ekaterinburg': 'Екатеринбург', 'polevskoj': 'Полевской',
    'kazan': 'Казань', 'naberejnye-chelny': 'Набережные Челны', 'nijnekamsk': 'Нижнекамск',
    'tula': 'Тула', 'glazov': 'Глазов', 'ijevsk': 'Ижевск', 'dimitrovgrad': 'Димитровград',
    'voronej': 'Воронеж',
  };
  const CATS = [
    ['прямо про иностранных', 'Иностранный персонал'],
    ['грузчики', 'ПРР / грузчики'],
    ['кухня', 'Пищеблок'],
    ['производство', 'Производство'],
    ['обслуживанию зданий', 'Эксплуатация зданий'],
    ['разнорабочие', 'Разнорабочие'],
    ['сельхоз', 'Сельхоз'],
    ['склад', 'Склад'],
    ['стройка', 'Строительство'],
    ['уборка', 'Клининг'],
    ['подбор под вакансии', 'Подбор (RPO)'],
  ];
  const CAT_LIST = CATS.map((c) => c[1]).concat(['Не определён']);

  const DEFAULT_PARAMS = {
    rate: 1.05, salaryInr: 28000, contr: 0.30, housing: 8000, food: 6500, ppe: 2000,
    transp: 2500, admin: 0.08, one: 40000 + 45000 + 12000, fixed: 60000 + 40000,
    guar: 0.02, money: 0.18, delay: 45, prepay: 0.30, vat: 0.20, turnover: 0.06,
    profit: 0.25, market: 110000, disc: 0.05, term: 12, pwin: 0.35, minSafe: 0.10,
    minVol: 6, mode: 'ОСНО', calcDate: '2026-10-22',
  };

  function prepareParams(p) {
    const P = Object.assign({}, DEFAULT_PARAMS, p || {});
    P.salary = P.salaryInr * P.rate;
    P.variable = halfUp((P.salary * (1 + P.contr) + P.housing + P.food + P.ppe + P.transp) * (1 + P.admin));
    // Ставка рынка указана с НДС. Объём контракта = НМЦ с НДС / ставка с НДС —
    // не зависит от режима налогообложения исполнителя.
    P.rateVol = P.market / (1 + P.vat);
    P.minNmc = halfUp(P.rateVol * (1 + P.vat) * P.minVol);
    P.calc = toDate(P.calcDate);
    return P;
  }

  function halfUp(x) { return x >= 0 ? Math.floor(x + 0.5) : -Math.floor(-x + 0.5); }
  function round2(x) { return Math.round(x * 100) / 100; }

  function pad(n) { return String(n).padStart(2, '0'); }

  function toDate(value) {
    if (!value) return null;
    if (value instanceof Date && !isNaN(value)) {
      return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
    }
    if (typeof value === 'number') {
      // серийный номер Excel
      const ms = Math.round((value - 25569) * 86400 * 1000);
      const d = new Date(ms);
      return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    }
    const s = String(value).replace(/\u00a0/g, ' ').trim();
    let m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})/);
    if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
    m = s.match(/^(\d{2})\.(\d{2})\.(\d{2})$/);
    if (m) return new Date(Date.UTC(2000 + +m[3], +m[2] - 1, +m[1]));
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return null;
  }

  function parseMoney(value) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'number') return value > 0 ? value : null;
    const s = String(value).replace(/\u00a0/g, ' ').replace(/₽/g, '').replace(/\u2009/g, '').trim();
    if (!s || s === '—' || s === '-') return null;
    const digits = s.replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : null;
  }

  function normalizeRegion(raw) {
    const s = String(raw || '').trim();
    if (!s || s.startsWith('Закупки')) return 'Регион не указан';
    const parts = s.split(' / ').map((x) => x.trim());
    const subj = SUBJ[parts[0]] || parts[0];
    return parts.length > 1 ? subj + ' / ' + (CITY[parts[1]] || parts[1]) : subj;
  }

  function normalizeCat(why) {
    const low = String(why || '').toLowerCase();
    for (let i = 0; i < CATS.length; i++) {
      if (low.indexOf(CATS[i][0]) >= 0) return CATS[i][1];
    }
    return 'Не определён';
  }

  /* aoa — массив строк листа (sheet_to_json header:1). Ищем шапку по «Предмет закупки». */
  function parseTable(aoa) {
    let headRow = -1;
    for (let i = 0; i < Math.min(aoa.length, 15); i++) {
      const line = (aoa[i] || []).map((c) => String(c === null || c === undefined ? '' : c).toLowerCase());
      if (line.some((c) => c.indexOf('предмет') >= 0)) { headRow = i; break; }
    }
    if (headRow < 0) throw new Error('Не нашёл шапку таблицы (колонку «Предмет закупки»). Это точно выгрузка РосТендер?');

    const header = (aoa[headRow] || []).map((c) => String(c === null || c === undefined ? '' : c).toLowerCase());
    const find = (keys, fallback) => {
      for (const k of keys) {
        const idx = header.findIndex((h) => h.indexOf(k) >= 0);
        if (idx >= 0) return idx;
      }
      return fallback;
    };
    const col = {
      eval: find(['оценка'], 0),
      why: find(['почему'], 1),
      status: find(['приём', 'прием'], 2),
      pub: find(['опубликован'], 3),
      end: find(['окончание'], 4),
      region: find(['регион'], 5),
      nmc: find(['нмц'], 6),
      subject: find(['предмет'], 7),
      url: find(['карточка', 'ссылка'], 8),
    };

    const rows = [];
    for (let i = headRow + 1; i < aoa.length; i++) {
      const line = aoa[i] || [];
      const subject = line[col.subject];
      if (!subject || String(subject).trim() === '') continue;
      const evalRaw = String(line[col.eval] || '').trim().toLowerCase();
      const statusRaw = String(line[col.status] || '').trim().toLowerCase();
      const urlCell = line[col.url];
      rows.push({
        eval: evalRaw.indexOf('подход') >= 0 ? 'подходит' : 'уточнить',
        why: String(line[col.why] || '').trim(),
        status: statusRaw.indexOf('идёт') >= 0 || statusRaw.indexOf('идет') >= 0 ? 'идёт' : 'закончен',
        pub: toDate(line[col.pub]),
        end: toDate(line[col.end]),
        regionRaw: String(line[col.region] || '').trim(),
        region: normalizeRegion(line[col.region]),
        nmc: parseMoney(line[col.nmc]),
        subject: String(subject).trim(),
        cat: normalizeCat(line[col.why]),
        url: typeof urlCell === 'string' && /^https?:/i.test(urlCell) ? urlCell : null,
        raw: line,
      });
    }
    if (!rows.length) throw new Error('В таблице не нашлось ни одной закупки.');
    return rows;
  }

  function modelRow(d, P) {
    const m = {};
    m.days = d.end ? Math.round((d.end - P.calc) / 86400000) : null;
    m.nmcNet = d.nmc ? d.nmc / (1 + P.vat) : null;
    m.price = d.nmc ? d.nmc * (1 - P.disc) : null;
    m.rev = m.price ? m.price / (1 + P.vat) : null;
    if (m.rev) {
      // объём задаёт заказчик: он пропорционален НМЦ, а не нашей цене со скидкой.
      // Скидка снижает цену человеко-месяца, но не объём работ.
      m.vol = Math.max(1, halfUp(m.nmcNet / P.rateVol));
      m.people = Math.max(1, halfUp(m.vol / P.term));
      if (m.vol >= P.minVol) {
        m.var = m.vol * P.variable;
        m.one = m.people * P.one;
        m.fixedCost = P.fixed
          + m.nmcNet * P.guar * P.money * P.term / 12
          + Math.max(0, (m.var + m.one + P.fixed) * (1 - P.prepay)) * P.money * P.delay / 365;
        m.cost = m.var + m.one + m.fixedCost;
        m.gross = m.rev - m.cost;
        // ОСНО: 25% с прибыли. УСН: 6% с оборота (выручки без НДС).
        m.tax = P.mode === 'УСН' ? m.rev * P.turnover : Math.max(0, m.gross) * P.profit;
        m.net = m.gross - m.tax;
        m.gm = m.gross / m.rev;
        m.ros = m.net / m.rev;
        // ТБ в цене без НДС. При УСН 6% — налог с оборота, поэтому делим на (1-ставка).
        // ОСНО: налог на прибыль уже учтён в net, но не меняет цену безубыточности.
        m.bep = (m.cost / m.vol) / (1 - (P.mode === 'УСН' ? P.turnover : 0));
        m.safe = (m.rev / m.vol - m.bep) / (m.rev / m.vol);
      }
    }
    m.pwin = d.status !== 'закончен' ? P.pwin : null;
    m.exp = m.net !== null && m.net !== undefined && m.pwin ? m.net * m.pwin : null;

    const c1 = d.eval === 'подходит' ? 5 : 2.5;
    let c2 = 3;
    if (m.gm !== undefined) {
      c2 = m.gm >= 0.15 ? 5 : m.gm >= 0.10 ? 4 : m.gm >= 0.05 ? 3 : m.gm >= 0 ? 2 : 1;
    }
    let c3 = 0;
    if (d.status !== 'закончен' && m.days !== null) {
      c3 = m.days >= 10 ? 5 : m.days >= 5 ? 4 : m.days >= 2 ? 3 : 1;
    }
    const c4 = d.nmc ? 4 : 2.5;
    m.score = round2(P_W(0.35, c1) + P_W(0.30, c2) + P_W(0.20, c3) + P_W(0.15, c4));

    if (d.status === 'закончен') { m.dec = 'Закрыт'; m.stage = 'Завершена'; }
    else if (m.days === null) { m.dec = 'Уточнить'; m.stage = '—'; }
    else if (m.days < 0) { m.dec = 'Просрочена'; m.stage = 'Просрочена'; }
    else {
      if (m.vol !== undefined && m.vol < P.minVol) m.dec = 'No-Go';
      else if (m.score >= 3.6 && m.safe !== undefined && m.safe >= P.minSafe) m.dec = 'Go';
      else if (m.score >= 2.8) m.dec = 'Уточнить';
      else m.dec = 'No-Go';
      m.stage = m.days <= 3 ? 'Подача' : m.days <= 10 ? 'Подготовка заявки'
        : m.days <= 22 ? 'Оценка и экономика' : 'Наблюдение';
    }
    return m;
  }

  function P_W(w, v) { return w * v; }

  function compute(rows, params) {
    const P = prepareParams(params);
    const model = rows.map((d) => modelRow(d, P));
    const active = rows.filter((d) => d.status === 'идёт');
    const sum = (arr) => arr.reduce((a, b) => a + (b || 0), 0);
    const avg = (arr) => {
      const v = arr.filter((x) => x !== null && x !== undefined && !isNaN(x));
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
    };

    const safes = active
      .map((d) => model[rows.indexOf(d)].safe)
      .filter((v) => v !== undefined && v !== null);
    const kpi = {
      total: rows.length,
      active: active.length,
      closed: rows.length - active.length,
      portfolio: sum(active.map((d) => d.nmc)) / 1e6,
      gm: avg(active.map((d, i) => model[rows.indexOf(d)].gm)),
      ros: avg(active.map((d) => model[rows.indexOf(d)].ros)),
      exp: sum(active.map((d) => model[rows.indexOf(d)].exp)) / 1e6,
      go: model.filter((m) => m.dec === 'Go').length,
      soon: model.filter((m, i) => rows[i].status === 'идёт' && m.days !== null && m.days >= -7 && m.days <= 7).length,
      safe: avg(active.map((d) => model[rows.indexOf(d)].safe)),
      minSafe: safes.length ? Math.min.apply(null, safes) : 0,
      withNmc: rows.filter((d) => d.nmc).length,
    };

    const categories = CAT_LIST.map((cat) => {
      const idx = [];
      rows.forEach((d, i) => { if (d.cat === cat) idx.push(i); });
      return {
        cat,
        count: idx.length,
        nmc: sum(idx.map((i) => rows[i].nmc)) / 1e6,
        gm: avg(idx.map((i) => model[i].gm)),
      };
    }).filter((c) => c.count > 0).sort((a, b) => b.nmc - a.nmc);

    const decisions = ['Go', 'Уточнить', 'No-Go', 'Закрыт', 'Просрочена']
      .map((k) => ({ key: k, count: model.filter((m) => m.dec === k).length }));

    const flags = [
      { label: 'Просроченные закупки', value: model.filter((m) => m.dec === 'Просрочена').length },
      { label: 'Активные без НМЦ', value: rows.filter((d) => d.status === 'идёт' && !d.nmc).length },
      { label: 'Отрицательная маржа', value: rows.filter((d, i) => d.status === 'идёт' && model[i].gm !== undefined && model[i].gm < 0).length },
      { label: 'Запас прочности < 10%', value: rows.filter((d, i) => d.status === 'идёт' && model[i].safe !== undefined && model[i].safe >= 0 && model[i].safe < 0.1).length },
      { label: 'Ниже порога мобилизации', value: rows.filter((d) => d.nmc && d.nmc < P.minNmc).length },
      { label: 'Нет данных о НМЦ', value: rows.filter((d) => !d.nmc).length },
    ];

    // Гант: 14 ближайших активных, приоритет — закупки выше порога мобилизации
    const cand = rows.map((d, i) => ({ d, m: model[i] }))
      .filter((x) => x.d.status === 'идёт' && x.d.end)
      .sort((a, b) => a.d.end - b.d.end);
    const withNmc = cand.filter((x) => x.d.nmc && x.d.nmc >= P.minNmc);
    const gsel = (withNmc.length >= 10 ? withNmc : cand).slice(0, 14);
    let gantt = null;
    if (gsel.length) {
      const minEnd = gsel[0].d.end;
      let start = new Date(minEnd.getTime() - 49 * 86400000);
      const wd = (start.getUTCDay() + 6) % 7;
      start = new Date(start.getTime() - wd * 86400000);
      const weeks = [];
      for (let i = 0; i < 28; i++) weeks.push(new Date(start.getTime() + i * 7 * 86400000));
      // пик нагрузки: максимум дедлайнов в скользящем окне 7 дней
      let peak = { count: 0, from: null };
      gsel.forEach(({ d }) => {
        const c = gsel.filter((x) => x.d.end >= d.end && x.d.end - d.end <= 6 * 86400000).length;
        if (c > peak.count) peak = { count: c, from: d.end };
      });
      gantt = {
        weeks,
        peak,
        rows: gsel.map(({ d }) => {
          const e = d.end;
          return {
            title: d.subject, nmc: d.nmc, end: e,
            stages: [
              [addDays(e, -22), addDays(e, -15)],
              [addDays(e, -15), e],
              [e, addDays(e, 5)],
              [addDays(e, 5), addDays(e, 30)],
              [addDays(e, 30), addDays(e, 30 + Math.min(120, 30 * P.term))],
            ],
          };
        }),
      };
    }

    return { rows, model, kpi, categories, decisions, flags, gantt, P };
  }

  function addDays(d, n) { return new Date(d.getTime() + n * 86400000); }

  root.TenderModel = {
    parseTable, compute, prepareParams, toDate, parseMoney, normalizeRegion,
    normalizeCat, CAT_LIST, DEFAULT_PARAMS, halfUp, formatDate: (d) => d ? pad(d.getUTCDate()) + '.' + pad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear() : '',
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TenderModel;
})(typeof window !== 'undefined' ? window : globalThis);
