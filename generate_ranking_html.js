// generate_ranking_html.js
// Reads results.csv and builds a standalone, zero-dependency ranking_chart.html
// containing full 101-rank matrices (CUTOFF 0..100) for all 5 data distributions.

const fs = require('fs');

function parseCSV(filePath) {
    const raw = fs.readFileSync(filePath, 'utf-8').trim();
    const lines = raw.split(/\r?\n/);
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const p = line.split(',');
        if (p.length !== 15) continue;
        const combine = idx => parseFloat(p[idx] + '.' + p[idx + 1]);
        rows.push({
            dist: p[0],
            n: parseInt(p[1], 10),
            cutoff: parseInt(p[2], 10),
            reps: parseInt(p[3], 10),
            numFiles: parseInt(p[4], 10),
            mean: combine(5),
            median: combine(7),
            stdDev: combine(9),
            min: combine(11),
            max: combine(13)
        });
    }
    return rows;
}

const rows = parseCSV('results.csv');
const nSizes = [...new Set(rows.map(r => r.n))].sort((a, b) => a - b);
const cutoffs = [...new Set(rows.map(r => r.cutoff))].sort((a, b) => a - b);

const distConfigs = [
    { key: 'RANDOM', label: 'Ngẫu nhiên (RANDOM)' },
    { key: 'SORTED', label: 'Đã sắp xếp tăng dần (SORTED)' },
    { key: 'REVERSED', label: 'Đảo ngược giảm dần (REVERSED)' },
    { key: 'NEARLY_SORTED', label: 'Gần sắp xếp (NEARLY_SORTED)' },
    { key: 'FEW_UNIQUE', label: 'Ít giá trị trùng lặp nhiều (FEW_UNIQUE)' }
];

// Build ranking structures per distribution
const rankingsData = distConfigs.map(dc => {
    const distRows = rows.filter(r => r.dist === dc.key);
    const byN = {};
    const cutoffStats = {};
    for (const c of cutoffs) {
        cutoffStats[c] = { cutoff: c, rankSum: 0, ratioProd: 1, count: 0 };
    }

    for (const n of nSizes) {
        const subset = distRows
            .filter(r => r.n === n)
            .sort((a, b) => a.mean - b.mean || a.median - b.median || a.cutoff - b.cutoff);
        const bestMean = subset.length > 0 ? subset[0].mean : 1;

        byN[n] = subset.map((item, idx) => {
            const rank = idx + 1;
            const ratio = bestMean > 0 ? item.mean / bestMean : 1;
            const cs = cutoffStats[item.cutoff];
            if (cs) {
                cs.rankSum += rank;
                cs.ratioProd *= ratio;
                cs.count += 1;
            }
            return {
                rank,
                cutoff: item.cutoff,
                mean: item.mean,
                median: item.median,
                stdDev: item.stdDev,
                min: item.min,
                max: item.max,
                pctSlower: (ratio - 1) * 100
            };
        });
    }

    const overall = Object.values(cutoffStats)
        .filter(cs => cs.count > 0)
        .map(cs => ({
            cutoff: cs.cutoff,
            avgRank: cs.rankSum / cs.count,
            geoRatio: Math.pow(cs.ratioProd, 1 / cs.count)
        }))
        .sort((a, b) => a.avgRank - b.avgRank || a.geoRatio - b.geoRatio || a.cutoff - b.cutoff)
        .map((item, idx) => ({
            rank: idx + 1,
            cutoff: item.cutoff,
            avgRank: item.avgRank,
            pctOverBest: (item.geoRatio - 1) * 100
        }));

    return {
        key: dc.key,
        label: dc.label,
        totalCutoffs: cutoffs.length,
        overall,
        byN
    };
});

// Build Top-10 frequency summary across all 45 (Distribution x N) datasets
// and across the 5 Overall (Distribution) columns
const top10FreqMap = {};
for (const c of cutoffs) {
    top10FreqMap[c] = {
        cutoff: c,
        totalIn45: 0,
        top1In45: 0,
        top3In45: 0,
        byDist: { RANDOM: 0, SORTED: 0, REVERSED: 0, NEARLY_SORTED: 0, FEW_UNIQUE: 0 },
        overallTop10Count: 0,
        overallTop10Details: []
    };
}

for (const d of rankingsData) {
    for (const n of nSizes) {
        const top10 = d.byN[n].slice(0, 10);
        top10.forEach((cell, idx) => {
            const entry = top10FreqMap[cell.cutoff];
            if (!entry) return;
            entry.totalIn45 += 1;
            entry.byDist[d.key] += 1;
            if (idx === 0) entry.top1In45 += 1;
            if (idx < 3) entry.top3In45 += 1;
        });
    }
    d.overall.slice(0, 10).forEach((ov, idx) => {
        const entry = top10FreqMap[ov.cutoff];
        if (!entry) return;
        entry.overallTop10Count += 1;
        entry.overallTop10Details.push(`${d.key} (#${idx + 1})`);
    });
}

const top10Summary = Object.values(top10FreqMap)
    .filter(item => item.totalIn45 > 0 || item.overallTop10Count > 0)
    .sort((a, b) =>
        b.totalIn45 - a.totalIn45 ||
        b.top3In45 - a.top3In45 ||
        b.top1In45 - a.top1In45 ||
        b.overallTop10Count - a.overallTop10Count ||
        a.cutoff - b.cutoff
    );

const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Bảng Ranking CUTOFF theo Kiểu Dữ Liệu (results.csv)</title>
<style>
  :root {
    --bg: #f8fafc;
    --card: #ffffff;
    --border: #cbd5e1;
    --text: #0f172a;
    --muted: #475569;
    --accent: #2563eb;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px 24px 48px;
    font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
    background: var(--bg);
    color: var(--text);
  }
  header {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 18px 22px;
    margin-bottom: 16px;
  }
  h1 {
    margin: 0 0 6px;
    font-size: 22px;
    color: #0f172a;
  }
  .subtitle {
    margin: 0;
    color: var(--muted);
    font-size: 13.5px;
    line-height: 1.5;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px 16px;
    margin-bottom: 16px;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tab-btn {
    border: 1px solid #cbd5e1;
    background: #f1f5f9;
    color: #1e293b;
    padding: 7px 13px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .tab-btn:hover { background: #e2e8f0; }
  .tab-btn.active {
    background: var(--accent);
    color: #ffffff;
    border-color: var(--accent);
  }
  .search-box {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
  .search-box input {
    width: 120px;
    padding: 6px 10px;
    border: 1px solid #94a3b8;
    border-radius: 6px;
    font-size: 13px;
  }
  .search-box button {
    padding: 6px 10px;
    border: 1px solid #cbd5e1;
    background: #f1f5f9;
    border-radius: 6px;
    cursor: pointer;
    font-size: 12.5px;
  }
  .dist-section {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 18px;
    margin-bottom: 24px;
  }
  .dist-section.hidden { display: none; }
  .dist-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 12px;
  }
  .dist-header h2 {
    margin: 0;
    font-size: 18px;
    color: #0f172a;
  }
  .summary-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 10px;
    margin-bottom: 14px;
  }
  .summary-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 12.5px;
  }
  .summary-card strong {
    display: block;
    font-size: 13.5px;
    color: #0f172a;
    margin-bottom: 3px;
  }
  .table-wrap {
    max-height: 75vh;
    overflow: auto;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 12px;
    min-width: 1180px;
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 3;
    background: #1e293b;
    color: #f8fafc;
    padding: 9px 7px;
    text-align: center;
    border-bottom: 2px solid #0f172a;
    border-right: 1px solid #334155;
    white-space: nowrap;
  }
  thead th.col-rank {
    position: sticky;
    left: 0;
    z-index: 4;
    background: #0f172a;
    width: 58px;
  }
  thead th.col-overall {
    background: #1d4ed8;
  }
  tbody td {
    padding: 5px 6px;
    border-bottom: 1px solid #e2e8f0;
    border-right: 1px solid #e2e8f0;
    text-align: center;
    vertical-align: middle;
    line-height: 1.28;
    white-space: nowrap;
  }
  tbody td.col-rank {
    position: sticky;
    left: 0;
    z-index: 2;
    font-weight: 700;
    background: #f1f5f9;
    border-right: 2px solid #cbd5e1;
  }
  tbody td.col-overall {
    background: #eff6ff;
    border-right: 2px solid #93c5fd;
  }
  .c-val { font-weight: 700; color: #0f172a; display: block; }
  .t-val { font-size: 11px; color: #334155; display: block; }
  .tier-1 td.col-rank, td.cell-rank-1 { background: #15803d !important; color: #ffffff !important; }
  td.cell-rank-1 .c-val, td.cell-rank-1 .t-val { color: #ffffff !important; }
  .tier-top3 td.col-rank { background: #16a34a; color: #ffffff; }
  .tier-top10 td.col-rank { background: #dcfce7; color: #166534; }
  .tier-bottom td.col-rank { background: #fee2e2; color: #991b1b; }

  td.cell-top3 { background: #dcfce7; }
  td.cell-top10 { background: #f0fdf4; }
  td.cell-bottom { background: #fef2f2; }

  td[data-cutoff="10"] {
    background: #2563eb !important;
    color: #ffffff !important;
    outline: 2px solid #1e40af;
    outline-offset: -2px;
  }
  td[data-cutoff="10"] .c-val,
  td[data-cutoff="10"] .t-val {
    color: #ffffff !important;
  }

  td.highlight-cutoff {
    outline: 3px solid #f59e0b;
    outline-offset: -3px;
    background: #fef3c7 !important;
  }
  td.highlight-cutoff .c-val, td.highlight-cutoff .t-val {
    color: #92400e !important;
  }
  .legend-note {
    margin-top: 8px;
    font-size: 12px;
    color: var(--muted);
  }
  .freq-bar-wrap {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: 150px;
    justify-content: flex-start;
  }
  .freq-bar-track {
    flex: 1;
    height: 10px;
    background: #e2e8f0;
    border-radius: 999px;
    overflow: hidden;
  }
  .freq-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #2563eb, #10b981);
    border-radius: 999px;
  }
  .badge-hit {
    display: inline-block;
    padding: 2px 7px;
    border-radius: 999px;
    font-weight: 700;
    font-size: 11.5px;
    background: #dbeafe;
    color: #1e40af;
  }
  .badge-zero {
    color: #94a3b8;
  }
</style>
</head>
<body>

<header>
  <h1>Bảng Xếp Hạng (Ranking) CUTOFF 0–100 theo từng Kiểu Dữ Liệu</h1>
  <p class="subtitle">
    Nguồn dữ liệu: <strong>results.csv</strong> (${rows.length.toLocaleString('en-US')} dòng: 5 kiểu dữ liệu × ${nSizes.length} kích thước N × ${cutoffs.length} mức CUTOFF).<br>
    Tiêu chí xếp hạng: <strong>MeanTimeMs</strong> (thời gian chạy trung bình, nhỏ hơn = xếp hạng cao hơn; Hạng 1 = nhanh nhất).
    Cột <strong>Tổng hợp</strong> xếp hạng dựa trên <em>Hạng trung bình (Avg Rank)</em> qua cả ${nSizes.length} kích thước N (nếu bằng hạng trung bình thì xét thêm mức chênh lệch hình học so với tối ưu).
  </p>
</header>

<div class="controls">
  <div class="tabs" id="tabBar">
    <button class="tab-btn active" data-target="ALL">Tất cả (5 bảng + Tổng hợp Top 10)</button>
    ${distConfigs.map(d => `<button class="tab-btn" data-target="${d.key}">${d.key}</button>`).join('\n    ')}
    <button class="tab-btn" data-target="TOP10_SUMMARY">Tổng hợp Top 10</button>
  </div>
  <div class="search-box">
    <label for="cutoffSearch">Highlight CUTOFF:</label>
    <input id="cutoffSearch" type="number" min="0" max="100" placeholder="VD: 16"/>
    <button id="clearSearch" type="button">Xóa</button>
  </div>
</div>

<div id="tablesRoot"></div>

<script>
const N_SIZES = ${JSON.stringify(nSizes)};
const RANKINGS = ${JSON.stringify(rankingsData)};
const TOP10_SUMMARY = ${JSON.stringify(top10Summary)};

function fmtMs(v) {
  if (v >= 100) return v.toFixed(2);
  if (v >= 10) return v.toFixed(3);
  if (v >= 1) return v.toFixed(4);
  return v.toFixed(5);
}

function buildSection(distData) {
  const sec = document.createElement('section');
  sec.className = 'dist-section';
  sec.dataset.dist = distData.key;

  const top1 = distData.overall[0];
  const top2 = distData.overall[1];
  const top3 = distData.overall[2];
  const smallBest = distData.byN[100][0];
  const medBest = distData.byN[10000][0];
  const largeBest = distData.byN[1000000][0];

  sec.innerHTML = \`
    <div class="dist-header">
      <h2>Kiểu dữ liệu: \${distData.label}</h2>
      <span style="font-size:12.5px;color:#475569;">Đầy đủ \${distData.totalCutoffs} hạng (CUTOFF 0–100)</span>
    </div>
    <div class="summary-strip">
      <div class="summary-card">
        <strong>Top 3 Tổng hợp (qua mọi N)</strong>
        #1: C=\${top1.cutoff} (Hạng TB \${top1.avgRank.toFixed(1)}, +\${top1.pctOverBest.toFixed(1)}%)<br>
        #2: C=\${top2.cutoff} (Hạng TB \${top2.avgRank.toFixed(1)}, +\${top2.pctOverBest.toFixed(1)}%)<br>
        #3: C=\${top3.cutoff} (Hạng TB \${top3.avgRank.toFixed(1)}, +\${top3.pctOverBest.toFixed(1)}%)
      </div>
      <div class="summary-card">
        <strong>Nhanh nhất theo từng nhóm kích thước</strong>
        N=100: C=\${smallBest.cutoff} (\${fmtMs(smallBest.mean)} ms)<br>
        N=10,000: C=\${medBest.cutoff} (\${fmtMs(medBest.mean)} ms)<br>
        N=1,000,000: C=\${largeBest.cutoff} (\${fmtMs(largeBest.mean)} ms)
      </div>
    </div>
  \`;

  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const table = document.createElement('table');

  const thead = document.createElement('thead');
  const hRow = document.createElement('tr');
  hRow.innerHTML =
    '<th class="col-rank">Hạng</th>' +
    '<th class="col-overall">Tổng hợp<br><span style="font-weight:400;font-size:11px;">(Avg Rank qua mọi N)</span></th>' +
    N_SIZES.map(n => \`<th>N = \${n.toLocaleString('en-US')}</th>\`).join('');
  thead.appendChild(hRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (let i = 0; i < distData.totalCutoffs; i++) {
    const rank = i + 1;
    const tr = document.createElement('tr');
    if (rank === 1) tr.className = 'tier-1';
    else if (rank <= 3) tr.className = 'tier-top3';
    else if (rank <= 10) tr.className = 'tier-top10';
    else if (rank >= distData.totalCutoffs - 9) tr.className = 'tier-bottom';

    const tdRank = document.createElement('td');
    tdRank.className = 'col-rank';
    tdRank.textContent = '#' + rank;
    tr.appendChild(tdRank);

    const ov = distData.overall[i];
    const tdOv = document.createElement('td');
    tdOv.className = 'col-overall' + (rank === 1 ? ' cell-rank-1' : rank <= 3 ? ' cell-top3' : '');
    tdOv.dataset.cutoff = String(ov.cutoff);
    tdOv.title = \`CUTOFF=\${ov.cutoff} | Hạng TB: \${ov.avgRank.toFixed(2)} | Trung bình chậm hơn tối ưu từng N: +\${ov.pctOverBest.toFixed(2)}%\`;
    tdOv.innerHTML = \`<span class="c-val">C = \${ov.cutoff}</span><span class="t-val">TB: \${ov.avgRank.toFixed(1)} (+\${ov.pctOverBest.toFixed(1)}%)</span>\`;
    tr.appendChild(tdOv);

    for (const n of N_SIZES) {
      const cell = distData.byN[n][i];
      const td = document.createElement('td');
      td.dataset.cutoff = String(cell.cutoff);
      if (rank === 1) td.className = 'cell-rank-1';
      else if (rank <= 3) td.className = 'cell-top3';
      else if (rank <= 10) td.className = 'cell-top10';
      else if (rank >= distData.totalCutoffs - 9) td.className = 'cell-bottom';

      td.title =
        \`\${distData.key} | N=\${n.toLocaleString('en-US')} | Hạng #\${rank}\\n\` +
        \`CUTOFF = \${cell.cutoff}\\n\` +
        \`Mean = \${fmtMs(cell.mean)} ms (+\${cell.pctSlower.toFixed(1)}% so với #1)\\n\` +
        \`Median = \${fmtMs(cell.median)} ms | Min..Max = \${fmtMs(cell.min)}..\${fmtMs(cell.max)} ms | StdDev = \${fmtMs(cell.stdDev)} ms\`;
      td.innerHTML = \`<span class="c-val">C = \${cell.cutoff}</span><span class="t-val">\${fmtMs(cell.mean)} ms</span>\`;
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  sec.appendChild(wrap);

  const note = document.createElement('div');
  note.className = 'legend-note';
  note.textContent = 'Mẹo: Di chuột vào bất kỳ ô nào để xem thêm Median, Min, Max, StdDev và % chậm hơn hạng #1.';
  sec.appendChild(note);

  return sec;
}

function buildTop10SummarySection() {
  const sec = document.createElement('section');
  sec.className = 'dist-section';
  sec.dataset.dist = 'TOP10_SUMMARY';

  const totalSeries = RANKINGS.length * N_SIZES.length;
  const maxHits = TOP10_SUMMARY.length ? TOP10_SUMMARY[0].totalIn45 : 1;
  const topLeader = TOP10_SUMMARY[0];
  const topThreeText = TOP10_SUMMARY.slice(0, 5)
    .map((item, i) => \`#\${i + 1}: C=\${item.cutoff} (\${item.totalIn45}/\${totalSeries} lần)\`)
    .join(' &nbsp;|&nbsp; ');

  // Top cutoff per distribution in Top 10
  const distKeys = ['RANDOM', 'SORTED', 'REVERSED', 'NEARLY_SORTED', 'FEW_UNIQUE'];
  const distBestText = distKeys.map(dk => {
    let bestHits = 0;
    TOP10_SUMMARY.forEach(item => {
      if (item.byDist[dk] > bestHits) bestHits = item.byDist[dk];
    });
    const winners = TOP10_SUMMARY
      .filter(item => item.byDist[dk] === bestHits && bestHits > 0)
      .map(item => 'C=' + item.cutoff)
      .join(', ');
    return \`<strong>\${dk}:</strong> \${winners} (\${bestHits}/\${N_SIZES.length} mức N)\`;
  }).join('<br>');

  // Most frequent in 5 Overall columns
  const maxOvHits = Math.max(...TOP10_SUMMARY.map(x => x.overallTop10Count));
  const ovWinners = TOP10_SUMMARY
    .filter(x => x.overallTop10Count === maxOvHits && maxOvHits > 0)
    .map(x => 'C=' + x.cutoff)
    .join(', ');

  sec.innerHTML = \`
    <div class="dist-header">
      <h2>Bảng Tổng Hợp: Tần Suất CUTOFF Xuất Hiện Trong Top 10 (#1–#10)</h2>
      <span style="font-size:12.5px;color:#475569;">Thống kê trên toàn bộ \${totalSeries} bộ dữ liệu (5 kiểu × \${N_SIZES.length} kích thước N) và 5 cột Tổng hợp</span>
    </div>
    <div class="summary-strip">
      <div class="summary-card">
        <strong>CUTOFF xuất hiện nhiều nhất trong Top 10 (\${totalSeries} bộ)</strong>
        Nhiều nhất: <strong>C = \${topLeader.cutoff}</strong> (\${topLeader.totalIn45}/\${totalSeries} lần = \${(topLeader.totalIn45 * 100 / totalSeries).toFixed(1)}%, gồm \${topLeader.top1In45} lần #1)<br>
        Top 5 tần suất cao nhất:<br>\${topThreeText}
      </div>
      <div class="summary-card">
        <strong>Xuất hiện nhiều nhất trong Top 10 theo từng Kiểu Dữ Liệu</strong>
        \${distBestText}
      </div>
      <div class="summary-card">
        <strong>Xuất hiện nhiều nhất ở Top 10 cột Tổng hợp (/5 kiểu)</strong>
        Cao nhất đạt \${maxOvHits}/5 kiểu dữ liệu:<br>\${ovWinners}
      </div>
    </div>
  \`;

  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const table = document.createElement('table');

  const thead = document.createElement('thead');
  const hRow = document.createElement('tr');
  hRow.innerHTML =
    '<th class="col-rank">Hạng</th>' +
    '<th class="col-overall">CUTOFF</th>' +
    '<th>Số lần vào Top 10<br><span style="font-weight:400;font-size:11px;">(trên 45 bộ Kiểu × N)</span></th>' +
    '<th>Lần Hạng #1<br><span style="font-weight:400;font-size:11px;">(/45 bộ)</span></th>' +
    '<th>Lần Top 3<br><span style="font-weight:400;font-size:11px;">(/45 bộ)</span></th>' +
    '<th>Top 10 Tổng hợp<br><span style="font-weight:400;font-size:11px;">(/5 kiểu dữ liệu)</span></th>' +
    '<th>RANDOM<br><span style="font-weight:400;font-size:11px;">(/9 N)</span></th>' +
    '<th>SORTED<br><span style="font-weight:400;font-size:11px;">(/9 N)</span></th>' +
    '<th>REVERSED<br><span style="font-weight:400;font-size:11px;">(/9 N)</span></th>' +
    '<th>NEARLY_SORTED<br><span style="font-weight:400;font-size:11px;">(/9 N)</span></th>' +
    '<th>FEW_UNIQUE<br><span style="font-weight:400;font-size:11px;">(/9 N)</span></th>';
  thead.appendChild(hRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  TOP10_SUMMARY.forEach((item, idx) => {
    const rank = idx + 1;
    const tr = document.createElement('tr');
    if (rank === 1) tr.className = 'tier-1';
    else if (rank <= 3) tr.className = 'tier-top3';
    else if (rank <= 10) tr.className = 'tier-top10';

    const tdRank = document.createElement('td');
    tdRank.className = 'col-rank';
    tdRank.textContent = '#' + rank;
    tr.appendChild(tdRank);

    const tdCutoff = document.createElement('td');
    tdCutoff.className = 'col-overall' + (rank === 1 ? ' cell-rank-1' : rank <= 3 ? ' cell-top3' : '');
    tdCutoff.dataset.cutoff = String(item.cutoff);
    tdCutoff.innerHTML = \`<span class="c-val">C = \${item.cutoff}</span>\`;
    tr.appendChild(tdCutoff);

    const pct = (item.totalIn45 * 100 / totalSeries).toFixed(1);
    const barW = Math.round((item.totalIn45 / maxHits) * 100);
    const tdTotal = document.createElement('td');
    tdTotal.innerHTML = \`<div class="freq-bar-wrap"><div class="freq-bar-track"><div class="freq-bar-fill" style="width:\${barW}%"></div></div><strong>\${item.totalIn45}</strong> <span style="color:#475569;font-size:11px;">(\${pct}%)</span></div>\`;
    tr.appendChild(tdTotal);

    const tdTop1 = document.createElement('td');
    tdTop1.innerHTML = item.top1In45 > 0 ? \`<span class="badge-hit">\${item.top1In45}</span>\` : '<span class="badge-zero">0</span>';
    tr.appendChild(tdTop1);

    const tdTop3 = document.createElement('td');
    tdTop3.innerHTML = item.top3In45 > 0 ? \`<span class="badge-hit">\${item.top3In45}</span>\` : '<span class="badge-zero">0</span>';
    tr.appendChild(tdTop3);

    const tdOv = document.createElement('td');
    tdOv.style.whiteSpace = 'normal';
    tdOv.style.minWidth = '180px';
    tdOv.innerHTML = item.overallTop10Count > 0
      ? \`<strong>\${item.overallTop10Count}/5</strong> <span style="font-size:11px;color:#334155;">(\${item.overallTop10Details.join(', ')})</span>\`
      : '<span class="badge-zero">0/5</span>';
    tr.appendChild(tdOv);

    distKeys.forEach(dk => {
      const cnt = item.byDist[dk];
      const tdDist = document.createElement('td');
      if (cnt >= 5) tdDist.className = 'cell-top3';
      else if (cnt >= 2) tdDist.className = 'cell-top10';
      tdDist.innerHTML = cnt > 0 ? \`<strong>\${cnt}</strong>\` : '<span class="badge-zero">0</span>';
      tr.appendChild(tdDist);
    });

    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  sec.appendChild(wrap);

  const note = document.createElement('div');
  note.className = 'legend-note';
  note.textContent = \`Ghi chú: Chỉ liệt kê các mức CUTOFF (\${TOP10_SUMMARY.length}/\${RANKINGS[0].totalCutoffs}) từng xuất hiện ít nhất 1 lần trong Top 10 của một cặp (Kiểu dữ liệu × N) hoặc cột Tổng hợp.\`;
  sec.appendChild(note);

  return sec;
}

const root = document.getElementById('tablesRoot');
RANKINGS.forEach(d => root.appendChild(buildSection(d)));
root.appendChild(buildTop10SummarySection());

// Tab switching
document.getElementById('tabBar').addEventListener('click', e => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const target = btn.dataset.target;
  document.querySelectorAll('.dist-section').forEach(sec => {
    if (target === 'ALL' || sec.dataset.dist === target) {
      sec.classList.remove('hidden');
    } else {
      sec.classList.add('hidden');
    }
  });
});

// Highlight specific CUTOFF across all tables
const searchInput = document.getElementById('cutoffSearch');
function applyHighlight() {
  const val = searchInput.value.trim();
  document.querySelectorAll('td[data-cutoff]').forEach(td => {
    if (val !== '' && td.dataset.cutoff === val) {
      td.classList.add('highlight-cutoff');
    } else {
      td.classList.remove('highlight-cutoff');
    }
  });
}
searchInput.addEventListener('input', applyHighlight);
document.getElementById('clearSearch').addEventListener('click', () => {
  searchInput.value = '';
  applyHighlight();
});
</script>
</body>
</html>
`;

fs.writeFileSync('ranking_chart.html', html, 'utf-8');
console.log('>>> Đã tạo ranking_chart.html thành công!');
for (const r of rankingsData) {
    console.log(
        `${r.key}: Top 5 Tổng hợp = ` +
        r.overall.slice(0, 5).map(o => `#${o.rank} C=${o.cutoff} (avgRank=${o.avgRank.toFixed(1)}, +${o.pctOverBest.toFixed(1)}%)`).join(', ')
    );
}
