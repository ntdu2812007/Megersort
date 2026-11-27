// generate_svg_charts.js
// Generates one interactive SVG chart per data distribution directly from results.csv.
// Each chart includes all N sizes present in results.csv as distinct colored lines
// across the full CUTOFF range (0-100), using a log10 Y-axis so small N and large N
// curves are all clearly visible and inspectable.

const fs = require('fs');

/**
 * Parse results.csv where ',' is used both as field separator and decimal separator.
 * Expected columns (15 parts per row):
 *   0: Distribution
 *   1: N
 *   2: Cutoff
 *   3: Repetitions
 *   4: NumTestFiles
 *   5-6: MeanTimeMs
 *   7-8: MedianTimeMs
 *   9-10: StdDevMs
 *   11-12: MinTimeMs
 *   13-14: MaxTimeMs
 */
function parseCSV(filePath) {
    const raw = fs.readFileSync(filePath, 'utf-8').trim();
    const lines = raw.split(/\r?\n/);
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const parts = line.split(',');
        if (parts.length !== 15) continue;
        const combine = idx => parseFloat(parts[idx] + '.' + parts[idx + 1]);
        rows.push({
            dist: parts[0],
            n: parseInt(parts[1], 10),
            cutoff: parseInt(parts[2], 10),
            reps: parseInt(parts[3], 10),
            numFiles: parseInt(parts[4], 10),
            mean: combine(5),
            median: combine(7),
            stdDev: combine(9),
            min: combine(11),
            max: combine(13)
        });
    }
    return rows;
}

function escapeXml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function formatMs(val) {
    if (val >= 100) return val.toFixed(2);
    if (val >= 10) return val.toFixed(3);
    if (val >= 1) return val.toFixed(4);
    return val.toFixed(5);
}

function formatTickMs(val) {
    if (val >= 1) return String(Math.round(val));
    // Avoid floating point noise like 0.0010000000000000002
    const exp = Math.round(-Math.log10(val));
    return val.toFixed(exp);
}

/**
 * Build a high-resolution interactive SVG chart for a single distribution.
 * Y-axis uses log10 scale because N spans 100 to 1,000,000 (~0.00045 ms to ~515 ms).
 */
function buildSVG(title, subtitle, seriesList, width = 1400, height = 780) {
    const padLeft = 95;
    const padRight = 285;
    const padTop = 78;
    const padBottom = 85;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // Determine exact X bounds from data
    let minX = Infinity;
    let maxX = -Infinity;
    let minPositiveY = Infinity;
    let maxPositiveY = -Infinity;

    for (const s of seriesList) {
        for (const pt of s.points) {
            if (pt.x < minX) minX = pt.x;
            if (pt.x > maxX) maxX = pt.x;
            if (pt.y > 0) {
                if (pt.y < minPositiveY) minPositiveY = pt.y;
                if (pt.y > maxPositiveY) maxPositiveY = pt.y;
            }
        }
    }

    if (!Number.isFinite(minX)) minX = 0;
    if (!Number.isFinite(maxX)) maxX = 100;
    if (!Number.isFinite(minPositiveY)) minPositiveY = 0.0001;
    if (!Number.isFinite(maxPositiveY)) maxPositiveY = 1000;

    // Log10 bounds rounded to clean powers of 10
    const minExp = Math.floor(Math.log10(minPositiveY));
    const maxExp = Math.ceil(Math.log10(maxPositiveY));

    const scaleX = x => padLeft + ((x - minX) / (maxX - minX)) * plotW;
    const scaleY = y => {
        const safeY = Math.max(y, Math.pow(10, minExp));
        const logVal = Math.log10(safeY);
        return padTop + plotH - ((logVal - minExp) / (maxExp - minExp)) * plotH;
    };

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background:#ffffff;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">`);

    // Background & plot frame
    parts.push(`  <rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>`);
    parts.push(`  <rect x="${padLeft}" y="${padTop}" width="${plotW}" height="${plotH}" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`);

    // Titles
    parts.push(`  <text x="${padLeft + plotW / 2}" y="34" text-anchor="middle" font-size="20" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`);
    parts.push(`  <text x="${padLeft + plotW / 2}" y="58" text-anchor="middle" font-size="13" fill="#475569">${escapeXml(subtitle)}</text>`);

    // Horizontal Y gridlines (log10 major + subtle minor ticks at 2, 3, 5)
    for (let exp = minExp; exp <= maxExp; exp++) {
        const majorVal = Math.pow(10, exp);
        const yMajor = scaleY(majorVal);
        parts.push(`  <line x1="${padLeft}" y1="${yMajor.toFixed(2)}" x2="${padLeft + plotW}" y2="${yMajor.toFixed(2)}" stroke="#cbd5e1" stroke-width="1"/>`);
        parts.push(`  <text x="${padLeft - 10}" y="${(yMajor + 4).toFixed(2)}" text-anchor="end" font-size="11.5" font-weight="600" fill="#475569">${formatTickMs(majorVal)} ms</text>`);

        if (exp < maxExp) {
            for (const mult of [2, 3, 5]) {
                const minorVal = mult * majorVal;
                const yMinor = scaleY(minorVal);
                parts.push(`  <line x1="${padLeft}" y1="${yMinor.toFixed(2)}" x2="${padLeft + plotW}" y2="${yMinor.toFixed(2)}" stroke="#e2e8f0" stroke-width="0.7" stroke-dasharray="3,3"/>`);
            }
        }
    }

    // Vertical X gridlines & ticks (every 5 cutoffs across full 0..100 range)
    const xStep = 5;
    for (let xv = minX; xv <= maxX; xv += xStep) {
        const xPos = scaleX(xv);
        const isMajor = xv % 10 === 0;
        parts.push(`  <line x1="${xPos.toFixed(2)}" y1="${padTop}" x2="${xPos.toFixed(2)}" y2="${padTop + plotH}" stroke="${isMajor ? '#cbd5e1' : '#e2e8f0'}" stroke-width="${isMajor ? 1 : 0.7}" ${isMajor ? '' : 'stroke-dasharray="2,3"'}/>`);
        parts.push(`  <text x="${xPos.toFixed(2)}" y="${padTop + plotH + 22}" text-anchor="middle" font-size="11.5" font-weight="${isMajor ? '600' : '400'}" fill="#475569">${xv}</text>`);
    }

    // Axes lines & labels
    parts.push(`  <line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + plotH}" stroke="#64748b" stroke-width="1.5"/>`);
    parts.push(`  <line x1="${padLeft}" y1="${padTop + plotH}" x2="${padLeft + plotW}" y2="${padTop + plotH}" stroke="#64748b" stroke-width="1.5"/>`);
    parts.push(`  <text x="${padLeft + plotW / 2}" y="${height - 24}" text-anchor="middle" font-size="14" font-weight="600" fill="#1e293b">CUTOFF (${minX} – ${maxX})</text>`);
    parts.push(`  <text x="24" y="${padTop + plotH / 2}" text-anchor="middle" transform="rotate(-90 24 ${padTop + plotH / 2})" font-size="14" font-weight="600" fill="#1e293b">Thời gian trung bình MeanTime (ms, thang log10)</text>`);

    // Legend box on right side
    const legendX = padLeft + plotW + 20;
    const legendW = padRight - 36;
    const legendHeaderY = padTop + 20;
    const rowHeight = 58;
    const legendBoxH = 34 + seriesList.length * rowHeight;
    parts.push(`  <rect x="${legendX - 8}" y="${padTop}" width="${legendW}" height="${Math.min(legendBoxH, plotH)}" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`);
    parts.push(`  <text x="${legendX + 4}" y="${legendHeaderY}" font-size="13" font-weight="700" fill="#0f172a">Kích thước mảng (N)</text>`);

    // Prepare compact client-side data for smooth hover tracking across the entire curve
    const interactiveSeries = [];

    seriesList.forEach((s, idx) => {
        let path = '';
        let bestPt = null;
        const ptsCoords = [];

        s.points.forEach((pt, pi) => {
            if (pt.y > 0 && (!bestPt || pt.y < bestPt.y)) {
                bestPt = pt;
            }
            const x = scaleX(pt.x);
            const y = scaleY(pt.y);
            path += (pi === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`);
            ptsCoords.push({
                x: pt.x,
                y: pt.y,
                med: pt.median,
                px: Number(x.toFixed(2)),
                py: Number(y.toFixed(2))
            });
        });

        interactiveSeries.push({
            name: s.name,
            color: s.color,
            pts: ptsCoords
        });

        // Series polyline
        parts.push(`  <path d="${path}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`);

        // Data points (every cutoff 0..100)
        for (const p of ptsCoords) {
            parts.push(`  <circle cx="${p.px}" cy="${p.py}" r="2.4" fill="${s.color}" stroke="#ffffff" stroke-width="0.8"/>`);
        }

        // Best cutoff highlight marker on curve
        if (bestPt) {
            const xB = scaleX(bestPt.x);
            const yB = scaleY(bestPt.y);
            parts.push(`  <circle cx="${xB.toFixed(2)}" cy="${yB.toFixed(2)}" r="5.5" fill="#ffffff" stroke="${s.color}" stroke-width="2.5"/>`);
            parts.push(`  <circle cx="${xB.toFixed(2)}" cy="${yB.toFixed(2)}" r="2.5" fill="#dc2626"/>`);
        }

        // Legend entry inside right panel
        const ly = legendHeaderY + 26 + idx * rowHeight;
        parts.push(`  <line x1="${legendX + 4}" y1="${ly}" x2="${legendX + 28}" y2="${ly}" stroke="${s.color}" stroke-width="3" stroke-linecap="round"/>`);
        parts.push(`  <circle cx="${legendX + 16}" cy="${ly}" r="3.5" fill="${s.color}" stroke="#ffffff" stroke-width="1"/>`);
        parts.push(`  <text x="${legendX + 36}" y="${ly + 4}" font-size="12.5" font-weight="700" fill="#1e293b">${escapeXml(s.name)}</text>`);
        if (bestPt) {
            parts.push(`  <text x="${legendX + 36}" y="${ly + 20}" font-size="11" fill="#475569">Tối ưu: C=${bestPt.x} (${formatMs(bestPt.y)} ms)</text>`);
        }
    });

    // Legend footer hint for best marker
    const hintY = Math.min(padTop + legendBoxH + 22, height - padBottom - 10);
    if (hintY < height - 20) {
        parts.push(`  <circle cx="${legendX + 10}" cy="${hintY - 4}" r="5" fill="#ffffff" stroke="#334155" stroke-width="2"/>`);
        parts.push(`  <circle cx="${legendX + 10}" cy="${hintY - 4}" r="2.2" fill="#dc2626"/>`);
        parts.push(`  <text x="${legendX + 22}" y="${hintY}" font-size="11.5" fill="#475569">Điểm có MeanTime nhỏ nhất</text>`);
        parts.push(`  <text x="${legendX}" y="${hintY + 18}" font-size="11" fill="#64748b">Di chuột trên biểu đồ để xem (x, y)</text>`);
    }

    // Crosshair + active point highlight + dynamic tooltip (initially hidden)
    parts.push(`  <line id="crosshair-x" x1="0" y1="${padTop}" x2="0" y2="${padTop + plotH}" stroke="#64748b" stroke-width="1" stroke-dasharray="4,4" visibility="hidden" pointer-events="none"/>`);
    parts.push(`  <circle id="active-dot" cx="0" cy="0" r="6" fill="none" stroke="#0f172a" stroke-width="2" visibility="hidden" pointer-events="none"/>`);
    parts.push(`  <g id="tooltip" visibility="hidden" pointer-events="none">`);
    parts.push(`    <rect id="tooltip-bg" x="0" y="0" width="240" height="58" rx="6" fill="#0f172a" fill-opacity="0.93" stroke="#334155" stroke-width="1"/>`);
    parts.push(`    <text id="tooltip-line1" x="10" y="20" font-size="12.5" font-weight="700" fill="#f8fafc"></text>`);
    parts.push(`    <text id="tooltip-line2" x="10" y="38" font-size="12" fill="#cbd5e1"></text>`);
    parts.push(`    <text id="tooltip-line3" x="10" y="53" font-size="11" fill="#94a3b8"></text>`);
    parts.push(`  </g>`);

    // Transparent hover capture area covering the entire plot
    parts.push(`  <rect id="hover-capture" x="${padLeft}" y="${padTop}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair;" onmousemove="onPlotMove(evt)" onmouseleave="hideTracker()"/>`);

    // Embedded SVG script for smooth cursor tracking along curves
    parts.push(`  <script><![CDATA[
    const SERIES_DATA = ${JSON.stringify(interactiveSeries)};
    const PLOT_LEFT = ${padLeft};
    const PLOT_RIGHT = ${padLeft + plotW};
    const PLOT_TOP = ${padTop};
    const PLOT_BOTTOM = ${padTop + plotH};
    const MIN_X = ${minX};
    const MAX_X = ${maxX};

    function fmtMs(v) {
      if (v >= 100) return v.toFixed(2);
      if (v >= 10) return v.toFixed(3);
      if (v >= 1) return v.toFixed(4);
      return v.toFixed(5);
    }

    function onPlotMove(evt) {
      const svg = evt.currentTarget.ownerSVGElement;
      const pt = svg.createSVGPoint();
      pt.x = evt.clientX;
      pt.y = evt.clientY;
      const cursor = pt.matrixTransform(svg.getScreenCTM().inverse());

      // Clamp cursor to plot area and snap X to nearest CUTOFF integer
      const clampedX = Math.max(PLOT_LEFT, Math.min(PLOT_RIGHT, cursor.x));
      const ratioX = (clampedX - PLOT_LEFT) / (PLOT_RIGHT - PLOT_LEFT);
      const targetCutoff = Math.round(MIN_X + ratioX * (MAX_X - MIN_X));

      // Find nearest series point at this CUTOFF vertically to cursor.y
      let bestMatch = null;
      let bestDist = Infinity;

      for (let i = 0; i < SERIES_DATA.length; i++) {
        const s = SERIES_DATA[i];
        // Direct lookup since cutoffs are contiguous integers 0..100, with fallback
        let p = s.pts[targetCutoff - MIN_X];
        if (!p || p.x !== targetCutoff) {
          p = s.pts.find(item => item.x === targetCutoff);
        }
        if (!p) continue;
        const d = Math.abs(cursor.y - p.py);
        if (d < bestDist) {
          bestDist = d;
          bestMatch = { series: s, pt: p };
        }
      }

      if (!bestMatch) {
        hideTracker();
        return;
      }

      const crosshair = document.getElementById('crosshair-x');
      crosshair.setAttribute('x1', bestMatch.pt.px);
      crosshair.setAttribute('x2', bestMatch.pt.px);
      crosshair.setAttribute('visibility', 'visible');

      const dot = document.getElementById('active-dot');
      dot.setAttribute('cx', bestMatch.pt.px);
      dot.setAttribute('cy', bestMatch.pt.py);
      dot.setAttribute('stroke', bestMatch.series.color);
      dot.setAttribute('fill', '#ffffff');
      dot.setAttribute('visibility', 'visible');

      const l1 = document.getElementById('tooltip-line1');
      const l2 = document.getElementById('tooltip-line2');
      const l3 = document.getElementById('tooltip-line3');
      l1.textContent = bestMatch.series.name + '  |  CUTOFF = ' + bestMatch.pt.x;
      l2.textContent = '(x, y) = (' + bestMatch.pt.x + ', ' + fmtMs(bestMatch.pt.y) + ' ms)';
      l3.textContent = 'Median: ' + fmtMs(bestMatch.pt.med) + ' ms';

      const w1 = l1.getComputedTextLength ? l1.getComputedTextLength() : 200;
      const w2 = l2.getComputedTextLength ? l2.getComputedTextLength() : 200;
      const w3 = l3.getComputedTextLength ? l3.getComputedTextLength() : 160;
      const boxW = Math.max(w1, w2, w3) + 22;
      const boxH = 62;

      let tx = bestMatch.pt.px + 14;
      let ty = bestMatch.pt.py - boxH - 10;
      if (tx + boxW > PLOT_RIGHT) tx = bestMatch.pt.px - boxW - 14;
      if (ty < PLOT_TOP) ty = bestMatch.pt.py + 14;
      if (ty + boxH > PLOT_BOTTOM) ty = PLOT_BOTTOM - boxH - 4;

      const bg = document.getElementById('tooltip-bg');
      bg.setAttribute('x', tx);
      bg.setAttribute('y', ty);
      bg.setAttribute('width', boxW);
      bg.setAttribute('height', boxH);

      l1.setAttribute('x', tx + 11);
      l1.setAttribute('y', ty + 20);
      l2.setAttribute('x', tx + 11);
      l2.setAttribute('y', ty + 38);
      l3.setAttribute('x', tx + 11);
      l3.setAttribute('y', ty + 54);

      document.getElementById('tooltip').setAttribute('visibility', 'visible');
    }

    function hideTracker() {
      document.getElementById('crosshair-x').setAttribute('visibility', 'hidden');
      document.getElementById('active-dot').setAttribute('visibility', 'hidden');
      document.getElementById('tooltip').setAttribute('visibility', 'hidden');
    }
  ]]></script>`);

    parts.push('</svg>');
    return parts.join('\n');
}

// Load real data from results.csv
const rows = parseCSV('results.csv');
console.log(`Đã đọc ${rows.length} dòng dữ liệu từ results.csv`);

// Extract all unique N sizes sorted ascending directly from results.csv
const nSizes = [...new Set(rows.map(r => r.n))].sort((a, b) => a - b);

// 9 distinct high-contrast colors for the 9 N sizes
const nColors = [
    '#06b6d4', // 100 - Cyan
    '#10b981', // 500 - Emerald
    '#84cc16', // 1,000 - Lime
    '#eab308', // 10,000 - Amber
    '#f97316', // 30,000 - Orange
    '#ef4444', // 50,000 - Red
    '#ec4899', // 100,000 - Pink
    '#8b5cf6', // 500,000 - Violet
    '#2563eb'  // 1,000,000 - Royal Blue
];

const distConfigs = [
    {key: 'RANDOM', label: 'Ngẫu nhiên (RANDOM)'},
    {key: 'SORTED', label: 'Đã sắp xếp tăng dần (SORTED)'},
    {key: 'REVERSED', label: 'Đảo ngược giảm dần (REVERSED)'},
    {key: 'NEARLY_SORTED', label: 'Gần sắp xếp (NEARLY_SORTED)'},
    {key: 'FEW_UNIQUE', label: 'Ít giá trị trùng lặp nhiều (FEW_UNIQUE)'}
];

for (const d of distConfigs) {
    const series = nSizes.map((n, idx) => {
        const subset = rows
            .filter(r => r.dist === d.key && r.n === n)
            .sort((a, b) => a.cutoff - b.cutoff);
        if (subset.length === 0) return null;
        return {
            name: `N = ${n.toLocaleString('en-US')}`,
            color: nColors[idx % nColors.length],
            points: subset.map(r => ({x: r.cutoff, y: r.mean, median: r.median}))
        };
    }).filter(Boolean);

    if (series.length === 0) continue;

    const reps = rows.find(r => r.dist === d.key)?.reps ?? 5;
    const numFiles = rows.find(r => r.dist === d.key)?.numFiles ?? 10;
    const fileName = `chart_${d.key.toLowerCase()}_vs_n.svg`;

    const svgContent = buildSVG(
        `Thời gian chạy theo CUTOFF (0–100) — Kiểu dữ liệu: ${d.label}`,
        `Dữ liệu thực tế từ results.csv (${series.length} kích thước N từ ${nSizes[0].toLocaleString('en-US')} đến ${nSizes[nSizes.length - 1].toLocaleString('en-US')}, ${numFiles} file × ${reps} lần lặp/điểm)`,
        series
    );

    fs.writeFileSync(fileName, svgContent, 'utf-8');
    console.log(`>>> Đã tạo file: ${fileName} (${series.length} đường N, ${series[0].points.length} điểm/đường)`);
}
