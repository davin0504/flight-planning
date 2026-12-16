// Flight Planning: daily unsold-space report.
// Usage: node report.js <data.json>
// data.json = {"settings": {...} | null, "flights": [ {flight,date,route,kg,m3,capKg,revenue,cost,note}, ... ]}  (money in MYR)
// Writes ../reports/flight-planning-YYYY-MM-DD.pdf and prints the copy-paste text.
const fs = require('fs'), path = require('path');
const { jsPDF } = require('jspdf'); require('jspdf-autotable');

const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const S = { capKg: 21000, capM3: null, target: 80, horizon: 7, defCost: 75000, fbRate: null, tm: 15, sell: 100, ...(data.settings || {}) };
const has = v => v != null && v !== '' && !isNaN(+v);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return ymd(d); };
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const fD = s => { const d = toD(s); return `${DOW[d.getDay()]} ${pad(d.getDate())} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const RM = v => v == null ? '-' : (v < 0 ? '-' : '') + 'MYR ' + Math.round(Math.abs(v)).toLocaleString('en-GB');
const pm = v => (Math.round(v * 10) / 10).toFixed(1) + '%';
const r2 = v => (Math.round(v * 100) / 100).toFixed(2);
const n0 = v => Math.round(v).toLocaleString('en-GB'), n1 = v => (Math.round(v * 10) / 10).toLocaleString('en-GB'), pc = v => Math.round(v) + '%';

// Skip records that are incomplete rather than guessing.
const skipped = [];
const F = (data.flights || []).filter(f => {
  const ok = f && f.flight && /^\d{4}-\d{2}-\d{2}$/.test(f.date || '') && typeof f.kg === 'number' && f.kg >= 0;
  if (!ok) skipped.push(f && f.flight || '(no flight no.)');
  return ok;
});
function M(f) {
  const ck = +f.capKg || S.capKg, cv = +S.capM3 || null;
  const pk = f.kg / ck * 100, pv = (cv && f.m3 != null && f.m3 !== '') ? f.m3 / cv * 100 : null;
  const freeKg = Math.max(0, ck - f.kg);
  const rev = has(f.revenue) ? +f.revenue : null;
  const cost = has(f.cost) ? +f.cost : has(S.defCost) ? +S.defCost : null;
  const mg = rev != null && cost != null ? rev - cost : null, mgp = mg != null && rev > 0 ? mg / rev * 100 : null;
  const yl = rev != null && f.kg > 0 ? rev / f.kg : null, ur = yl ?? (has(S.fbRate) ? +S.fbRate : null);
  const tm = has(S.tm) ? +S.tm : 15, sellKg = freeKg * (has(S.sell) ? +S.sell : 100) / 100; let px = null;
  if (rev != null && cost != null && sellKg >= 1) { const tgt = cost / (1 - tm / 100); px = { be: Math.max(0, (cost - rev) / sellKg), tr: Math.max(0, (tgt - rev) / sellKg), tm, sellKg, met: rev >= tgt }; px.sug = yl != null ? Math.max(px.tr, yl) : px.tr; }
  return { px, rev, cost, mg, mgp, stake: ur != null ? freeKg * ur : null, ck, cv, pk, pv, fill: Math.max(pk, pv ?? 0), freeKg, freeM3: pv != null ? Math.max(0, cv - f.m3) : null, lim: pv != null && pv > pk ? 'volume' : 'weight', over: pk > 100 || (pv ?? 0) > 100 };
}
const t = ymd(new Date());
const list = F.filter(f => f.date >= t && f.date < addD(t, S.horizon)).sort((a, b) => a.date.localeCompare(b.date) || a.flight.localeCompare(b.flight));
let tR = 0, tC = 0, tK = 0, cap = 0, kg = 0, vc = 0, vu = 0, vn = 0, rev = 0, rn = 0, cost = 0, cn = 0, mr = 0, mc = 0, mn = 0, stake = 0, sn = 0;
for (const f of list) { const m = M(f); cap += m.ck; kg += Math.min(f.kg, m.ck); if (m.pv != null) { vc += m.cv; vu += Math.min(+f.m3, m.cv); vn++; }
  if (m.rev != null) { rev += m.rev; rn++; } if (m.cost != null) { cost += m.cost; cn++; } if (m.mg != null) { mr += m.rev; mc += m.cost; mn++; } if (m.stake != null && m.freeKg > 0) { stake += m.stake; sn++; }
  if (m.rev != null && m.cost != null) { tR += m.rev; tC += m.cost; tK += m.px ? m.px.sellKg : 0; } }
const tNeed = tC / (1 - S.tm / 100) - tR, tRate = tNeed > 0 && tK >= 1 ? tNeed / tK : null, beRate = tC - tR > 0 && tK >= 1 ? (tC - tR) / tK : null;
const tgtLine = !(tR || tC) ? null : tNeed <= 0 ? `TARGET RATE: ${S.tm}% margin already reached.` : tRate != null ? `TARGET RATE for the balance ${n0(tK)} kg: MYR ${r2(tRate)}/kg (${S.tm}% margin, ${RM(tNeed)} more revenue needed${beRate != null ? `; break-even MYR ${r2(beRate)}/kg` : ''}).` : `TARGET RATE: no balance space left; ${RM(tNeed)} short of ${S.tm}% margin.`;
const mg = mr - mc, mgp = mr > 0 ? mg / mr * 100 : null;
const moneyLine = (rn || cn) ? `Revenue ${RM(rev)} (${rn} flights), cost ${RM(cost)} (${cn} flights).` + (mn ? ` Margin ${RM(mg)}${mgp != null ? ' (' + pm(mgp) + ')' : ''} on ${mn} flights with both.` : '') : null;
const s = { n: list.length, cap, kg, free: cap - kg, pct: cap ? kg / cap * 100 : 0, below: list.filter(f => M(f).fill < S.target), over: list.filter(f => M(f).over) };
const label = `next ${S.horizon} days (${fD(t)} to ${fD(addD(t, S.horizon - 1))})`;

// Text
const L = [`FLIGHT PLANNING - unsold space, ${label}`, `Aircraft: 737-800 Freighter, ${n0(S.capKg)} kg per flight${S.capM3 ? `, ${n1(S.capM3)} m3` : ''}`];
if (!s.n) L.push('No flights recorded in this window.');
else {
  L.push(`Booked ${n0(s.kg)} of ${n0(s.cap)} kg (${pc(s.pct)} utilised). Unsold: ${n0(s.free)} kg (${pc(100 - s.pct)}) across ${s.n} flights.`);
  if (s.over.length) L.push(`Overbooked, check: ${s.over.map(f => f.flight + ' ' + fD(f.date)).join('; ')}`);
  if (vn) L.push(`Volume: ${n1(vu)} of ${n1(vc)} m3 used, ${n1(vc - vu)} m3 free.`);
  if (moneyLine) L.push(moneyLine);
  if (sn) L.push(`Unsold space worth about ${RM(stake)} if sold at current rates.`);
  if (tgtLine) L.push(tgtLine);
  L.push(`Sell rates: quote = your current average or the target rate if higher; floor covers the MYR cost per flight; target gives ${S.tm}% margin, assuming ${S.sell}% of free space sells.`);
  L.push('', s.below.length ? `Flights below ${S.target}% full:` : `All flights at or above ${S.target}% full.`);
  for (const f of s.below) { const m = M(f); L.push(`- ${fD(f.date)}  ${f.flight}  ${f.route || ''}  ${n0(m.freeKg)} kg free${m.freeM3 != null ? `, ${n1(m.freeM3)} m3 free` : ''}  (${pc(m.fill)} full${m.lim === 'volume' ? ' by volume' : ''})${m.stake != null ? `  worth ~${RM(m.stake)}` : ''}${m.mg != null ? `  margin now ${RM(m.mg)}` : ''}${m.px && m.px.sug != null ? `\n    ${m.px.met ? `Target met; quote MYR ${r2(m.px.sug)}/kg` : `TARGET RATE MYR ${r2(m.px.tr)}/kg for the balance ${n0(m.px.sellKg)} kg (quote MYR ${r2(m.px.sug)}/kg, ${m.px.be > 0 ? `floor MYR ${r2(m.px.be)}/kg` : 'cost already covered'})`}` : ''}`); }
}
if (skipped.length) L.push('', `Skipped ${skipped.length} incomplete record(s): ${skipped.join(', ')}`);

// PDF
const now = new Date(), d = new jsPDF({ unit: 'pt', format: 'a4' }), W = d.internal.pageSize.getWidth();
d.setFillColor(11, 11, 11); d.rect(0, 0, W, 10, 'F');
d.setFont('helvetica', 'bold'); d.setFontSize(22); d.text('Flight Planning', 40, 50);
d.setFontSize(12); d.setFont('helvetica', 'normal'); d.text(`Daily unsold-space report, ${label}`, 40, 70);
d.setTextColor(95); d.setFontSize(9);
d.text(d.splitTextToSize(`Generated ${fD(t)} ${pad(now.getHours())}:${pad(now.getMinutes())} (${Intl.DateTimeFormat().resolvedOptions().timeZone}). 737-800 Freighter, ${n0(S.capKg)} kg payload per flight${S.capM3 ? `, ${n1(S.capM3)} m3 usable volume` : ''}. Fill target ${S.target}%. Sell rates: floor = break-even on cost, target = ${S.tm}% margin, assuming ${S.sell}% of free space sells; floor 0.00 = cost already covered. Quote = current average, or the target rate if higher. "vol" = volume fills first.`, W - 80), 40, 86);
d.setTextColor(0); let y = 132;
if (s.n) {
  d.setFont('helvetica', 'bold'); d.setFontSize(40); d.text(pc(s.pct), 40, y + 10); d.setTextColor(228, 0, 43); d.text(pc(100 - s.pct), 220, y + 10); d.setTextColor(0);
  d.setFontSize(10); d.setFont('helvetica', 'normal'); d.text(`Utilised: ${n0(s.kg)} of ${n0(s.cap)} kg`, 40, y + 28); d.text(`Unutilised, to sell: ${n0(s.free)} kg`, 220, y + 28);
  y += 44; d.setFillColor(235); d.rect(40, y, W - 80, 12, 'F'); d.setFillColor(11, 11, 11); d.rect(40, y, (W - 80) * Math.min(1, s.pct / 100), 12, 'F'); y += 30;
  if (s.over.length) { d.setTextColor(228, 0, 43); d.text(`Overbooked, check with load control: ${s.over.map(f => f.flight + ' ' + fD(f.date)).join('; ')}`, 40, y); d.setTextColor(0); y += 18; }
  if (vn) { d.text(`Volume: ${n1(vu)} of ${n1(vc)} m3 used (${pc(vu / vc * 100)}), ${n1(vc - vu)} m3 free.`, 40, y); y += 18; }
  if (moneyLine) { d.text(moneyLine, 40, y); y += 16; }
  if (sn) { d.text(`Unsold space worth about ${RM(stake)} at current rates`, 40, y); y += 16; }
  if (tgtLine) { d.setFont('helvetica', 'bold'); d.setFontSize(14); d.setTextColor(228, 0, 43); d.text(tNeed <= 0 ? `Target rate: ${S.tm}% margin already reached` : tRate != null ? `Target rate for the balance ${n0(tK)} kg: MYR ${r2(tRate)}/kg` : 'Target rate: no balance space left', 40, y + 4); d.setFontSize(10); d.setFont('helvetica', 'normal'); if (tNeed > 0) { d.text(`${S.tm}% margin needs ${RM(tNeed)} more revenue${beRate != null ? `; break-even MYR ${r2(beRate)}/kg` : '; cost already covered'}.`, 40, y + 18); y += 6; } d.setTextColor(0); y += 26; }
  d.setFont('helvetica', 'bold'); d.setFontSize(13); d.text(s.below.length ? `Flights to sell: ${s.below.length} below ${S.target}% full` : `All ${s.n} flights at or above ${S.target}% full`, 40, y + 10); y += 20;
  const head = [['Date', 'Flight', 'Route', 'Free kg', ...(S.capM3 ? ['Free m3'] : []), 'Fill', 'Revenue MYR', 'Margin MYR', 'Floor /kg', 'Target /kg', 'Quote /kg', 'Unsold worth']];
  const row = f => { const m = M(f); return [fD(f.date).slice(0, 10), f.flight, f.route || '-', n0(m.freeKg), ...(S.capM3 ? [m.freeM3 != null ? n1(m.freeM3) : '-'] : []), pc(m.fill) + (m.lim === 'volume' ? ' vol' : '') + (m.over ? ' OVER' : ''), m.rev != null ? n0(m.rev) : '-', m.mg != null ? n0(m.mg) + (m.mgp != null ? ' (' + pm(m.mgp) + ')' : '') : '-', m.px ? r2(m.px.be) : '-', m.px ? (m.px.met ? 'Met' : r2(m.px.tr)) : '-', m.px && m.px.sug != null ? r2(m.px.sug) : '-', m.stake != null && m.freeKg > 0 ? n0(m.stake) : '-']; };
  const st = { styles: { fontSize: 8, cellPadding: 4 }, headStyles: { fillColor: [11, 11, 11] }, margin: { left: 40, right: 40 } };
  if (s.below.length) { d.autoTable({ ...st, startY: y, head, body: s.below.map(row), didParseCell: c => { if (c.section === 'body' && ['Free kg', 'Target /kg'].includes(head[0][c.column.index])) { c.cell.styles.textColor = [228, 0, 43]; c.cell.styles.fontStyle = 'bold'; } } }); y = d.lastAutoTable.finalY + 24; }
  d.setFont('helvetica', 'bold'); d.setFontSize(13); d.text('All flights in the window', 40, y);
  d.autoTable({ ...st, startY: y + 8, head, body: list.map(row), didParseCell: c => { if (c.section === 'body' && head[0][c.column.index] === 'Target /kg') { c.cell.styles.textColor = [228, 0, 43]; c.cell.styles.fontStyle = 'bold'; } } });
} else { d.setFontSize(12); d.text('No flights recorded in this window.', 40, y); }
for (let i = 1; i <= d.getNumberOfPages(); i++) { d.setPage(i); d.setFontSize(8); d.setTextColor(120); d.text('Based on booked weight, volume, revenue and cost entered in Flight Planning (MYR). Confirm final payload with load control.', 40, d.internal.pageSize.getHeight() - 24); }
const outDir = path.join(__dirname, '..', 'reports'); fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `flight-planning-${t}.pdf`);
fs.writeFileSync(out, Buffer.from(d.output('arraybuffer')));
console.log(L.join('\n')); console.log('\nPDF: ' + out);
