(() => {
  "use strict";

  const TODAY = new Date(2026, 10, 29);
  const SERVICES = ["Маникюр с покрытием", "Укладка и уход", "Архитектура бровей", "Комплексный уход", "Педикюр" ];
  const CLIENTS = [
    ["Амина Садыкова", "АС"], ["Диана Нурланова", "ДН"], ["Малика, \"Mila\"", "ММ"],
    ["Аружан Ким", "АК"], ["София Ахметова", "СА"], ["Камилла Серик", "КС"],
    ["Жанна Омарова", "ЖО"], ["Алия Мусина", "АМ"], ["Лаура Бек", "ЛБ"],
  ];
  const STATUS = ["Новый", "В работе", "Оплачен", "Отменен"];
  const COLORS = { "Новый": "#856fe0", "В работе": "#e0aa5e", "Оплачен": "#66b792", "Отменен": "#e28a8a" };
  const PRICE = [12000, 18000, 9000, 24500, 15000, 13500];

  function makeOrders() {
    const all = [];
    const periods = [
      { year: 2025, month: 10, days: 28, count: 14 },
      { year: 2026, month: 9, days: 28, count: 17 },
      { year: 2026, month: 10, days: 29, count: 27 },
    ];
    periods.forEach((period, pi) => {
      for (let i = 0; i < period.count; i++) {
        const day = 1 + ((i * 7 + Math.floor(i / 3) * 2 + pi) % period.days);
        const date = new Date(period.year, period.month, day, 10 + (i % 8), i % 2 ? 30 : 0);
        const client = CLIENTS[(i * 2 + pi) % CLIENTS.length];
        const status = i % 11 === 3 ? "Отменен" : i % 8 === 1 ? "Новый" : i % 6 === 2 ? "В работе" : "Оплачен";
        const amount = PRICE[(i + pi) % PRICE.length] + (i % 3) * 1500;
        all.push({ id: `${period.year}${String(period.month + 1).padStart(2, "0")}-${String(i + 1).padStart(3, "0")}`, name: client[0], initials: client[1], service: SERVICES[(i + pi) % SERVICES.length], amount, date, status, isNew: i % 4 === 0 });
      }
    });
    return all.sort((a, b) => b.date - a.date || b.id.localeCompare(a.id));
  }

  const orders = makeOrders();
  const state = { period: "month", status: "all", search: "" };
  const $ = (id) => document.getElementById(id);
  const fmtMoney = (value) => `${Math.round(value).toLocaleString("ru-RU")} ₸`;
  const formatDate = (date) => `${date.getDate()} ${["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"][date.getMonth()]}, ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

  function bounds(period, previous = false) {
    let end = new Date(TODAY);
    let start;
    if (period === "week") {
      start = new Date(end); start.setDate(start.getDate() - 6);
      if (previous) { end.setDate(end.getDate() - 7); start.setDate(start.getDate() - 7); }
    } else if (period === "month") {
      start = new Date(end.getFullYear(), end.getMonth(), 1);
      if (previous) { start.setMonth(start.getMonth() - 1); end.setDate(0); }
    } else {
      start = new Date(end.getFullYear(), 0, 1);
      if (previous) { start = new Date(end.getFullYear() - 1, 0, 1); end = new Date(end.getFullYear() - 1, 11, 31, 23, 59, 59); }
    }
    start.setHours(0, 0, 0, 0); end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  function inPeriod(order, period, previous = false) {
    const range = bounds(period, previous);
    return order.date >= range.start && order.date <= range.end;
  }

  function getPeriodOrders(period = state.period, previous = false) {
    return orders.filter((order) => inPeriod(order, period, previous));
  }

  function updateKpis() {
    const current = getPeriodOrders();
    const prev = getPeriodOrders(state.period, true);
    const stats = (list) => {
      const paid = list.filter((o) => o.status === "Оплачен");
      const revenue = paid.reduce((sum, o) => sum + o.amount, 0);
      const ordersCount = list.filter((o) => o.status !== "Отменен").length;
      const leads = list.filter((o) => o.isNew).length;
      return { revenue, ordersCount, average: paid.length ? revenue / paid.length : 0, leads };
    };
    const now = stats(current), before = stats(prev);
    $("kpi-revenue").textContent = fmtMoney(now.revenue);
    $("kpi-orders").textContent = String(now.ordersCount);
    $("kpi-average").textContent = fmtMoney(now.average);
    $("kpi-leads").textContent = String(now.leads);
    $("chart-total").textContent = fmtMoney(now.revenue);
    [["revenue", now.revenue, before.revenue], ["orders", now.ordersCount, before.ordersCount], ["average", now.average, before.average], ["leads", now.leads, before.leads]].forEach(([key, value, base]) => {
      const el = $(`trend-${key}`);
      const pct = base ? Math.round(((value - base) / base) * 100) : value ? 100 : 0;
      el.textContent = `${pct >= 0 ? "↗" : "↘"} ${Math.abs(pct)}%`;
      el.classList.toggle("down", pct < 0);
    });
  }

  function chartBuckets() {
    const list = getPeriodOrders();
    const buckets = [];
    if (state.period === "week") {
      for (let i = 6; i >= 0; i--) { const d = new Date(TODAY); d.setDate(d.getDate() - i); buckets.push({ label: ["вс", "пн", "вт", "ср", "чт", "пт", "сб"][d.getDay()], start: new Date(d.setHours(0, 0, 0, 0)), end: new Date(d.setHours(23, 59, 59, 999)) }); }
    } else if (state.period === "month") {
      for (let i = 0; i < 5; i++) { const start = new Date(2026, 10, 1 + i * 7); if (start > TODAY) continue; const end = new Date(2026, 10, Math.min(29, 7 + i * 7), 23, 59, 59, 999); buckets.push({ label: `${start.getDate()} ноя`, start, end }); }
    } else {
      for (let i = 0; i < 12; i++) { buckets.push({ label: ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"][i], start: new Date(2026, i, 1), end: new Date(2026, i + 1, 0, 23, 59, 59, 999) }); }
    }
    return buckets.map((b) => ({ ...b, value: list.filter((o) => o.status === "Оплачен" && o.date >= b.start && o.date <= b.end).reduce((s, o) => s + o.amount, 0) }));
  }

  function drawChart() {
    const data = chartBuckets();
    const width = 720, height = 210, padX = 4, padY = 12;
    const max = Math.max(10000, ...data.map((d) => d.value));
    const stepX = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;
    const points = data.map((d, i) => ({ x: padX + i * stepX, y: height - padY - (d.value / max) * (height - padY * 2), ...d }));
    const line = points.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
    $("chart-line").setAttribute("d", line);
    $("chart-area").setAttribute("d", `${line} L${points.at(-1).x},${height} L${points[0].x},${height} Z`);
    $("chart-dots").innerHTML = points.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.5"><title>${p.label}: ${fmtMoney(p.value)}</title></circle>`).join("");
    $("chart-grid").innerHTML = [0, 1, 2, 3].map((i) => `<line x1="0" y1="${padY + i * ((height - padY * 2) / 3)}" x2="${width}" y2="${padY + i * ((height - padY * 2) / 3)}"/>`).join("");
    $("y-labels").innerHTML = [1, .66, .33, 0].map((v) => `<span>${Math.round((max * v) / 1000)}k</span>`).join("");
    $("x-labels").innerHTML = data.map((d) => `<span>${d.label}</span>`).join("");
    $("chart-period-label").innerHTML = `${state.period === "week" ? "За неделю" : state.period === "year" ? "За год" : "За месяц"} <span>⌄</span>`;
    $("period-label").textContent = state.period === "week" ? "23 — 29 ноября 2026" : state.period === "year" ? "1 января — 29 ноября 2026" : "1 — 29 ноября 2026";
  }

  function updateDonut() {
    const todays = orders.filter((o) => o.date.toDateString() === TODAY.toDateString());
    const tally = Object.fromEntries(STATUS.map((s) => [s, todays.filter((o) => o.status === s).length]));
    const total = todays.length || 1;
    const palette = ["#785fe0", "#f0b17e", "#6dc3a3", "#e9e7ef"];
    let pos = 0;
    const stops = STATUS.map((status, i) => { const from = pos; pos += (tally[status] / total) * 360; return `${palette[i]} ${from}deg ${pos}deg`; });
    $("status-donut").style.background = `conic-gradient(${stops.join(",")})`;
    $("status-total").textContent = String(todays.length);
    $("status-legend").innerHTML = STATUS.map((s, i) => `<div class="legend-item"><i class="legend-dot" style="background:${palette[i]}"></i>${s}<strong>${tally[s]}</strong></div>`).join("");
  }

  function visibleOrders() {
    return getPeriodOrders().filter((o) => (state.status === "all" || o.status === state.status) && o.name.toLocaleLowerCase("ru").includes(state.search.toLocaleLowerCase("ru")));
  }

  function renderTable() {
    const list = visibleOrders();
    const shown = list.slice(0, 10);
    $("orders-body").innerHTML = shown.map((o, index) => {
      const statusClass = { "Новый": "status-new", "В работе": "status-work", "Оплачен": "status-paid", "Отменен": "status-cancel" }[o.status];
      return `<tr><td><div class="client-cell"><span class="client-avatar a${index % 3 + 1}">${escapeHtml(o.initials)}</span><span><span class="client-name">${escapeHtml(o.name)}</span><small class="client-sub">ID ${escapeHtml(o.id)}</small></span></div></td><td>${escapeHtml(o.service)}</td><td class="amount-cell">${fmtMoney(o.amount)}</td><td class="date-cell">${formatDate(o.date)}</td><td><select class="status-select ${statusClass}" data-status-id="${escapeHtml(o.id)}" aria-label="Статус записи ${escapeHtml(o.name)}">${STATUS.map((s) => `<option${s === o.status ? " selected" : ""}>${s}</option>`).join("")}</select></td><td><button class="row-menu" aria-label="Действия для ${escapeHtml(o.name)}">···</button></td></tr>`;
    }).join("");
    $("empty-state").hidden = list.length !== 0;
    $("orders-body").closest("table").hidden = list.length === 0;
    $("table-count").textContent = String(list.length);
    $("table-summary").textContent = list.length > shown.length ? `Показаны 10 из ${list.length} записей` : `Показано ${list.length} ${list.length === 1 ? "запись" : list.length < 5 ? "записи" : "записей"}`;
    $("nav-count").textContent = String(getPeriodOrders().length);
  }

  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]); }
  function updateStatus(id, status) {
    const order = orders.find((o) => o.id === id);
    if (!order || !STATUS.includes(status)) return;
    order.status = status;
    updateKpis(); drawChart(); updateDonut(); renderTable();
  }

  function csvCell(value) { return `"${String(value ?? "").replace(/"/g, '""')}"`; }
  function exportCsv() {
    const header = ["ID", "Клиент", "Услуга", "Сумма, KZT", "Дата", "Статус"];
    const rows = visibleOrders().map((o) => [o.id, o.name, o.service, o.amount, `${o.date.getFullYear()}-${String(o.date.getMonth() + 1).padStart(2, "0")}-${String(o.date.getDate()).padStart(2, "0")} ${String(o.date.getHours()).padStart(2, "0")}:${String(o.date.getMinutes()).padStart(2, "0")}`, o.status]);
    const contents = "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    const localDate = `${TODAY.getFullYear()}-${String(TODAY.getMonth() + 1).padStart(2, "0")}-${String(TODAY.getDate()).padStart(2, "0")}`;
    anchor.download = `glow-desk-${state.period}-${localDate}.csv`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  document.querySelectorAll("[data-period]").forEach((button) => button.addEventListener("click", () => {
    state.period = button.dataset.period;
    document.querySelectorAll("[data-period]").forEach((b) => { const active = b === button; b.classList.toggle("active", active); b.setAttribute("aria-pressed", String(active)); });
    updateKpis(); drawChart(); renderTable();
  }));
  $("status-filter").addEventListener("change", (e) => { state.status = e.target.value; renderTable(); });
  $("search-input").addEventListener("input", (e) => { state.search = e.target.value.trim(); renderTable(); });
  $("orders-body").addEventListener("change", (e) => { if (e.target.matches("[data-status-id]")) updateStatus(e.target.dataset.statusId, e.target.value); });
  $("export-button").addEventListener("click", exportCsv);
  updateKpis(); drawChart(); updateDonut(); renderTable();
})();
