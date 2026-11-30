// Builds the sample export and checks its CSV encoding and cell escaping.
const fs = require("node:fs");
const assert = require("node:assert/strict");

const clients = ["Амина Садыкова", "Диана Нурланова", 'Малика, "Mila"', "Аружан Ким", "София Ахметова", "Камилла Серик", "Жанна Омарова", "Алия Мусина", "Лаура Бек"];
const services = ["Маникюр с покрытием", "Укладка и уход", "Архитектура бровей", "Комплексный уход", "Педикюр"];
const statuses = ["Новый", "В работе", "Оплачен", "Отменен"];
const prices = [12000, 18000, 9000, 24500, 15000, 13500];
const orders = [];
for (let i = 0; i < 27; i++) {
  const day = 1 + ((i * 7 + Math.floor(i / 3) * 2 + 2) % 29);
  const date = new Date(2026, 10, day, 10 + (i % 8), i % 2 ? 30 : 0);
  const status = i % 11 === 3 ? statuses[3] : i % 8 === 1 ? statuses[0] : i % 6 === 2 ? statuses[1] : statuses[2];
  orders.push({ id: `202611-${String(i + 1).padStart(3, "0")}`, name: clients[(i * 2 + 2) % clients.length], service: services[(i + 2) % services.length], amount: prices[(i + 2) % prices.length] + (i % 3) * 1500, date, status });
}
orders.sort((a, b) => b.date - a.date || b.id.localeCompare(a.id));
const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
const header = ["ID", "Клиент", "Услуга", "Сумма, KZT", "Дата", "Статус"];
const rows = orders.map((o) => [o.id, o.name, o.service, o.amount, `${o.date.getFullYear()}-${String(o.date.getMonth() + 1).padStart(2, "0")}-${String(o.date.getDate()).padStart(2, "0")} ${String(o.date.getHours()).padStart(2, "0")}:${String(o.date.getMinutes()).padStart(2, "0")}`, o.status]);
const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
assert.ok(csv.startsWith("\uFEFF"), "UTF-8 BOM present");
assert.ok(csv.includes('"Малика, ""Mila"""'), "comma and quotes in client name are escaped within one field");
assert.equal((csv.match(/\r\n/g) || []).length, orders.length, "all order rows are written");
fs.writeFileSync("glow-desk-month-2026-11-29.csv", csv, "utf8");
console.log(`PASS: BOM, UTF-8, quoted cells, comma handling, ${orders.length} demo rows.`);
