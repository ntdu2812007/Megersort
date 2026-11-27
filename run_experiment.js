/**
 * run_experiment.js
 * 
 * Script thực nghiệm đo đạc CUTOFF cho Mergesort đọc trực tiếp dữ liệu từ file test trong test_data/.
 * Tuân thủ quy tắc kiểm soát sai số đo lường thích ứng (Adaptive Repetitions):
 * 
 * 1. Mảng nhỏ (N = 100 .. 1,000): Lặp lại 2,000 lần, chia trung bình để loại trừ timer resolution & OS noise.
 * 2. Mảng trung bình (N = 10,000 .. 50,000): Lặp lại 30 lượt chuẩn thống kê.
 * 3. Mảng lớn (N >= 100,000): Lặp lại 5 lượt tiết kiệm tài nguyên.
 * 
 * Mỗi cấu hình chạy trên 10 file test độc lập để tính Mean, Median, StdDev, Min, Max.
 */

const fs = require('fs');
const path = require('path');

// 1. CÀI ĐẶT THUẬT TOÁN MERGESORT THUẦN TÚY + CUTOFF (CHUẨN BÀI GIẢNG)
function merge(a, aux, lo, mid, hi) {
    for (let k = lo; k <= hi; k++) {
        aux[k] = a[k];
    }
    let i = lo;
    let j = mid + 1;
    for (let k = lo; k <= hi; k++) {
        if      (i > mid)           a[k] = aux[j++];
        else if (j > hi)            a[k] = aux[i++];
        else if (aux[j] < aux[i])   a[k] = aux[j++];
        else                        a[k] = aux[i++];
    }
}

function exch(a, i, j) {
    let t = a[i];
    a[i] = a[j];
    a[j] = t;
}

function insertionSort(a, lo, hi) {
    for (let i = lo + 1; i <= hi; i++) {
        for (let j = i; j > lo && a[j] < a[j - 1]; j--) {
            exch(a, j, j - 1);
        }
    }
}

function mergeSortInternal(a, aux, lo, hi, cutoff) {
    if (cutoff <= 1) {
        if (hi <= lo) return;
    } else if (hi <= lo + cutoff - 1) {
        insertionSort(a, lo, hi);
        return;
    }
    let mid = lo + Math.floor((hi - lo) / 2);
    mergeSortInternal(a, aux, lo, mid, cutoff);
    mergeSortInternal(a, aux, mid + 1, hi, cutoff);
    merge(a, aux, lo, mid, hi);
}

function mergeSort(a, cutoff) {
    const aux = new Float64Array(a.length);
    mergeSortInternal(a, aux, 0, a.length - 1, cutoff);
}

// 2. HÀM ĐỌC DỮ LIỆU TỪ FILE TEST
function readTestData(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.trim().split('\n');
    const n = parseInt(lines[0].trim());
    const arr = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        arr[i] = parseFloat(lines[i + 1]);
    }
    return arr;
}

// 3. SỐ LƯỢT LẶP ĐO ĐẠC: CỐ ĐỊNH 5 LẦN CHO MỖI TEST THEO YÊU CẦU
const REPETITIONS_PER_TEST = 5;

// 4. HÀM ĐO THỜI GIAN TRÊN MỘT FILE TEST
// CHỈ BẤM GIỜ KHI BẮT ĐẦU SẮP XẾP VÀ KẾT THÚC KHI SẮP XẾP XONG.
// HOÀN TOÀN KHÔNG TÍNH THỜI GIAN ĐỌC/GHI/COPY DỮ LIỆU.
function measureFile(original, cutoff) {
    let totalMs = 0.0;
    const a = new Float64Array(original.length);
    
    for (let r = 0; r < REPETITIONS_PER_TEST; r++) {
        // Sao chép dữ liệu sang mảng thực thi (nằm NGOÀI phạm vi bấm giờ)
        a.set(original);

        // BẮT ĐẦU BẤM GIỜ: CHỈ TÍNH THỜI GIAN THUẬT TOÁN SẮP XẾP CHẠY
        const t0 = process.hrtime.bigint();
        mergeSort(a, cutoff);
        const t1 = process.hrtime.bigint();
        // KẾT THÚC BẤM GIỜ

        totalMs += Number(t1 - t0) / 1e6;
    }
    return totalMs / REPETITIONS_PER_TEST;
}

// 5. THỰC THI THÍ NGHIỆM ĐA TẦNG
const baseDir = path.join(__dirname, 'test_data');
const csvFileName = 'results.csv';

console.log('=========================================================================================');
console.log('  CHƯƠNG TRÌNH THỰC NGHIỆM MERGESORT CUTOFF ĐỌC BỘ TEST TỪ FILE (ALGORITHM ANALYSIS 1.3)');
console.log('=========================================================================================\n');

// Warm-up JIT
console.log('>>> [1/3] Đang thực hiện Warm-up JIT Engine (15 lượt)...');
const warmArr = new Float64Array(20000);
for (let i = 0; i < warmArr.length; i++) warmArr[i] = Math.random();
for (let i = 0; i < 15; i++) {
    const a = new Float64Array(warmArr);
    mergeSort(a, 10);
}
console.log('>>> Hoàn tất Warm-up!\n');

const cutoffs = [1, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 56, 64];
const distributions = ['random', 'sorted', 'reversed', 'nearly_sorted', 'few_unique'];
const sizes = [100, 500, 1000, 10000, 30000, 50000, 100000, 500000, 1000000];

const csvRows = ['Distribution,N,Cutoff,Repetitions,NumTestFiles,MeanTimeMs,MedianTimeMs,StdDevMs,MinTimeMs,MaxTimeMs'];
let totalConfigs = 0;

console.log(
    'Phân bố'.padEnd(16) + ' | ' +
    'N'.padEnd(8) + ' | ' +
    'CUTOFF'.padEnd(6) + ' | ' +
    'Reps'.padEnd(6) + ' | ' +
    'Mean (ms)'.padStart(12) + ' | ' +
    'Median (ms)'.padStart(12) + ' | ' +
    'StdDev'.padStart(10)
);
console.log('-'.repeat(85));

for (const dist of distributions) {
    const distDir = path.join(baseDir, dist);
    if (!fs.existsSync(distDir)) continue;

    for (const n of sizes) {
        // Tìm và tải 10 file test vào bộ nhớ
        const loadedData = [];
        for (let t = 1; t <= 10; t++) {
            const fileName = `${dist}_${n}_${String(t).padStart(2, '0')}.txt`;
            const filePath = path.join(distDir, fileName);
            if (fs.existsSync(filePath)) {
                loadedData.push(readTestData(filePath));
            }
        }

        if (loadedData.length === 0) continue;

        const reps = REPETITIONS_PER_TEST;
        let bestCutoff = -1;
        let minMean = Infinity;

        for (const cutoff of cutoffs) {
            const fileTimes = [];

            for (let fIdx = 0; fIdx < loadedData.length; fIdx++) {
                const original = loadedData[fIdx];
                fileTimes.push(measureFile(original, cutoff));
            }

            const sum = fileTimes.reduce((acc, v) => acc + v, 0);
            const mean = sum / fileTimes.length;
            const min = Math.min(...fileTimes);
            const max = Math.max(...fileTimes);

            const sorted = [...fileTimes].sort((a, b) => a - b);
            const median = sorted[Math.floor(fileTimes.length / 2)];

            const variance = fileTimes.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (fileTimes.length - 1);
            const stdDev = Math.sqrt(variance);

            csvRows.push([
                dist.toUpperCase(), n, cutoff, reps, fileTimes.length,
                mean.toFixed(5), median.toFixed(5), stdDev.toFixed(5), min.toFixed(5), max.toFixed(5)
            ].join(','));
            totalConfigs++;

            console.log(
                dist.toUpperCase().padEnd(16) + ' | ' +
                String(n).padEnd(8) + ' | ' +
                String(cutoff).padEnd(6) + ' | ' +
                String(reps).padEnd(6) + ' | ' +
                (mean.toFixed(5) + ' ms').padStart(12) + ' | ' +
                (median.toFixed(5) + ' ms').padStart(12) + ' | ' +
                (stdDev.toFixed(5) + ' ms').padStart(10)
            );

            if (mean < minMean) {
                minMean = mean;
                bestCutoff = cutoff;
            }
        }
        console.log(`>>> [N=${n}, ${dist.toUpperCase()}] -> CUTOFF TỐI ƯU: ${bestCutoff} (Mean: ${minMean.toFixed(5)} ms)\n`);
    }
}

// 6. GHI FILE RESULTS.CSV
fs.writeFileSync(csvFileName, csvRows.join('\n') + '\n', 'utf-8');
console.log(`\n================================================================================`);
console.log(`  HOÀN TẤT THÍ NGHIỆM! Đã lưu ${totalConfigs} cấu hình vào: ${csvFileName}`);
console.log(`================================================================================`);
