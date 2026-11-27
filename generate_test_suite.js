/**
 * generate_test_suite.js
 * 
 * Script tự động sinh toàn bộ bộ dữ liệu thử nghiệm chuẩn khoa học:
 * 
 * 1. Ba phân tầng quy mô:
 *    - Mảng nhỏ: N = 100, 500, 1,000 (Kiểm tra chi phí khởi tạo & overhead đệ quy)
 *    - Mảng trung bình: N = 10,000; 30,000; 50,000 (Đánh giá hiệu năng chung)
 *    - Mảng lớn & cực lớn: N = 100,000; 500,000; 1,000,000; 10,000,000 (Đánh giá thuật toán & Cache miss)
 * 
 * 2. Năm kịch bản phân bố dữ liệu:
 *    - RANDOM: Số thực ngẫu nhiên đồng đều trong [0, 1)
 *    - SORTED: Dãy số tăng dần hoàn toàn (Best case)
 *    - REVERSED: Dãy số giảm dần hoàn toàn (Worst case)
 *    - NEARLY_SORTED: Mảng tăng dần bị hoán đổi ngẫu nhiên 2% - 5% số phần tử
 *    - FEW_UNIQUE: Mảng chứa nhiều phần tử trùng lặp (chỉ 5 - 10 giá trị duy nhất)
 * 
 * 3. Mỗi trường hợp (phân bố - kích cỡ) sinh đúng 10 FILE TEST ĐỘC LẬP (có seed khác nhau).
 *    Định dạng file text: Dòng đầu ghi N, các dòng sau mỗi dòng 1 giá trị.
 */

const fs = require('fs');
const path = require('path');

// Linear congruential generator (LCG) để đảm bảo reproducibility
function createRNG(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function() {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

const baseDir = path.join(__dirname, 'test_data');
if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
}

// Danh sách các kích thước N
const sizes = [
    100, 500, 1000,          // Mảng nhỏ
    10000, 30000, 50000,     // Mảng trung bình
    100000, 500000, 1000000  // Mảng lớn
];

// Số lượng test cho mỗi cấu hình
const NUM_TESTS = 10;

const distributions = ['random', 'sorted', 'reversed', 'nearly_sorted', 'few_unique'];

console.log('================================================================================');
console.log('  BẮT ĐẦU SINH BỘ DỮ LIỆU THỬ NGHIỆM ĐA TẦNG (TEST SUITE)');
console.log('  Quy chuẩn: 5 phân bố x 9 kích cỡ x 10 test = 450 files');
console.log('================================================================================\n');

let totalFilesCreated = 0;
let totalBytesWritten = 0;
const tStart = Date.now();

for (const dist of distributions) {
    const distDir = path.join(baseDir, dist);
    if (!fs.existsSync(distDir)) {
        fs.mkdirSync(distDir, { recursive: true });
    }

    console.log(`>>> Đang sinh phân bố: [${dist.toUpperCase()}]...`);

    for (const n of sizes) {
        for (let t = 1; t <= NUM_TESTS; t++) {
            const rng = createRNG(n * 1000 + t * 37 + dist.charCodeAt(0));
            const testNumStr = String(t).padStart(2, '0');
            const fileName = `${dist}_${n}_${testNumStr}.txt`;
            const filePath = path.join(distDir, fileName);

            // Sinh dữ liệu theo kịch bản
            const chunks = [n.toString()];

            if (dist === 'random') {
                for (let i = 0; i < n; i++) {
                    chunks.push(rng().toFixed(6));
                }
            } else if (dist === 'sorted') {
                const baseOffset = (t - 1) * 1.5;
                for (let i = 0; i < n; i++) {
                    chunks.push((baseOffset + i * 1.0).toFixed(2));
                }
            } else if (dist === 'reversed') {
                const baseOffset = (t - 1) * 1.5;
                for (let i = 0; i < n; i++) {
                    chunks.push((baseOffset + (n - i) * 1.0).toFixed(2));
                }
            } else if (dist === 'nearly_sorted') {
                const arr = new Float64Array(n);
                for (let i = 0; i < n; i++) arr[i] = i * 1.0;
                // Hoán đổi 3% số phần tử
                const numSwaps = Math.max(1, Math.floor(n * 0.03));
                for (let s = 0; s < numSwaps; s++) {
                    const idx1 = Math.floor(rng() * n);
                    const idx2 = Math.floor(rng() * n);
                    const tmp = arr[idx1];
                    arr[idx1] = arr[idx2];
                    arr[idx2] = tmp;
                }
                for (let i = 0; i < n; i++) {
                    chunks.push(arr[i].toFixed(2));
                }
            } else if (dist === 'few_unique') {
                // Chỉ có 10 giá trị duy nhất (1.0 đến 10.0)
                for (let i = 0; i < n; i++) {
                    const val = Math.floor(rng() * 10) + 1;
                    chunks.push(val.toFixed(1));
                }
            }

            const content = chunks.join('\n') + '\n';
            fs.writeFileSync(filePath, content, 'utf-8');
            totalFilesCreated++;
            totalBytesWritten += content.length;
        }
        console.log(`   + Hoàn tất 10 test cho N = ${n.toLocaleString()}`);
    }
    console.log();
}

// Sinh thêm phân bố cực lớn N = 10,000,000 (10M) cho trường hợp RANDOM
console.log('>>> Đang sinh bộ test quy mô cực lớn N = 10,000,000 (RANDOM)...');
const nLarge = 10000000;
const distDirRandom = path.join(baseDir, 'random');

for (let t = 1; t <= 3; t++) {
    const rng = createRNG(nLarge + t * 999);
    const testNumStr = String(t).padStart(2, '0');
    const fileName = `random_${nLarge}_${testNumStr}.txt`;
    const filePath = path.join(distDirRandom, fileName);

    const ws = fs.createWriteStream(filePath, { encoding: 'utf-8' });
    ws.write(nLarge + '\n');

    const BATCH_SIZE = 50000;
    for (let i = 0; i < nLarge; i += BATCH_SIZE) {
        let chunk = '';
        const limit = Math.min(i + BATCH_SIZE, nLarge);
        for (let j = i; j < limit; j++) {
            chunk += rng().toFixed(6) + '\n';
        }
        ws.write(chunk);
    }
    ws.end();
    totalFilesCreated++;
    console.log(`   + Đã tạo file cực lớn: ${fileName}`);
}

const elapsedSec = ((Date.now() - tStart) / 1000).toFixed(1);
console.log('\n================================================================================');
console.log(`  HOÀN TẤT SINH BỘ TEST THÍ NGHIỆM!`);
console.log(`  Tổng số files đã tạo: ${totalFilesCreated} files`);
console.log(`  Tổng dung lượng dữ liệu: ${(totalBytesWritten / (1024 * 1024)).toFixed(1)} MB`);
console.log(`  Thời gian thực hiện: ${elapsedSec} giây`);
console.log(`  Vị trí lưu trữ: ${baseDir}`);
console.log('================================================================================');
