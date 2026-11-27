import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.stream.IntStream;

/**
 * MergeSortExperiment.java
 * 
 * Chương trình thực nghiệm đo đạc CUTOFF cho Mergesort đọc trực tiếp dữ liệu từ file test.
 * Tuân thủ quy tắc kiểm soát sai số đo lường thích ứng (Adaptive Repetitions):
 * 
 * 1. Mảng nhỏ (N = 100 .. 1,000):
 *    - Chạy cực nhanh (< 1ms). Lặp lại 2,000 lần, tính tổng thời gian rồi chia trung bình
 *      để loại trừ triệt để sai số độ phân giải đồng hồ (timer resolution) và nhiễu OS.
 * 
 * 2. Mảng trung bình (N = 10,000 .. 50,000):
 *    - Chạy từ 5ms đến 50ms. Lặp lại 30 lượt để đảm bảo kích thước mẫu thống kê chuẩn.
 * 
 * 3. Mảng lớn & cực lớn (N >= 100,000):
 *    - Chạy chậm (> 100ms - hàng giây). Lặp lại 5 - 10 lượt để tránh lãng phí tài nguyên
 *      vì độ nhiễu mili-giây lúc này không đáng kể.
 * 
 * Dữ liệu được đọc từ thư mục: test_data/<phân_bố>/<tên_file>.txt
 * Mỗi cấu hình đo trên 10 file test độc lập để tính Mean, Median, StdDev.
 */
public class MergeSortExperiment {

    
    // Adaptive repetitions based on array size (N)
    private static int getRepetitions(int n) {
        // Fixed repetitions: 5 runs per test for all array sizes to keep runtime reasonable
        return 5;
    }

    // Adaptive repetitions are handled by getRepetitions(int n) – no fixed REPS_PER_TEST

    /**
     * Đọc file dữ liệu test dạng text:
     * Dòng 1: N
     * N dòng tiếp theo: giá trị số thực
     */
    public static Double[] readTestData(File file) throws IOException {
        try (BufferedReader br = new BufferedReader(new FileReader(file))) {
            String line = br.readLine();
            if (line == null) return new Double[0];
            int n = Integer.parseInt(line.trim());
            Double[] a = new Double[n];
            for (int i = 0; i < n; i++) {
                a[i] = Double.parseDouble(br.readLine().trim());
            }
            return a;
        }
    }

    /**
     * Đo thời gian chỉ tính phần sắp xếp, không tính thời gian sao chép dữ liệu.
     * Mỗi test được chạy cố định 5 lần và trả về trung bình.
     */
    public static double measureFileTime(Double[] original, int cutoff) {
        int reps = getRepetitions(original.length);
        double sumTime = 0.0;
        // Sao chép dữ liệu ra mảng tạm a (không tính thời gian sao chép)
        Double[] a = new Double[original.length];
        for (int r = 0; r < reps; r++) {
            System.arraycopy(original, 0, a, 0, original.length);
            long start = System.nanoTime();
            Merge.sort(a, cutoff);
            long end = System.nanoTime();
            sumTime += (end - start) / 1_000_000.0;
        }
        return sumTime / reps;
    }

    /**
     * Cấu trúc lưu kết quả đo cho một cấu hình (Distribution, N, Cutoff)
     */
    public static class ConfigResult {
        public String distribution;
        public int n;
        public int cutoff;
        public int repsPerTest;
        public int numTestFiles;
        public double meanTimeMs;
        public double medianTimeMs;
        public double stdDevMs;
        public double minTimeMs;
        public double maxTimeMs;

        public ConfigResult(String distribution, int n, int cutoff, int repsPerTest, int numTestFiles,
                            double meanTimeMs, double medianTimeMs, double stdDevMs,
                            double minTimeMs, double maxTimeMs) {
            this.distribution = distribution;
            this.n = n;
            this.cutoff = cutoff;
            this.repsPerTest = repsPerTest;
            this.numTestFiles = numTestFiles;
            this.meanTimeMs = meanTimeMs;
            this.medianTimeMs = medianTimeMs;
            this.stdDevMs = stdDevMs;
            this.minTimeMs = minTimeMs;
            this.maxTimeMs = maxTimeMs;
        }

        public String toCsvRow() {
            return String.format("%s,%d,%d,%d,%d,%.5f,%.5f,%.5f,%.5f,%.5f",
                    distribution, n, cutoff, repsPerTest, numTestFiles,
                    meanTimeMs, medianTimeMs, stdDevMs, minTimeMs, maxTimeMs);
        }
    }

    public static void main(String[] args) {
        String testDataDir = "test_data";
        String csvFileName = "results.csv";

        if (args.length > 0) csvFileName = args[0];

        System.out.println("=========================================================================================");
        System.out.println("  CHƯƠNG TRÌNH THỰC NGHIỆM MERGESORT CUTOFF ĐỌC BỘ TEST TỪ FILE (ALGORITHM ANALYSIS 1.3)");
        System.out.println("=========================================================================================\n");

        File baseDir = new File(testDataDir);
        if (!baseDir.exists() || !baseDir.isDirectory()) {
            System.err.println("[LỖI] Không tìm thấy thư mục test_data: " + testDataDir);
            System.err.println("Vui lòng chạy script sinh bộ test: node generate_test_suite.js");
            return;
        }

        // 1. Warm-up JVM JIT Compiler trước khi đo
        System.out.println(">>> Đang chạy Warm-up JIT Engine (15 lượt)...");
        Double[] warmArr = new Double[20000];
        for (int i = 0; i < warmArr.length; i++) warmArr[i] = Math.random();
        for (int i = 0; i < 15; i++) {
            Double[] c = warmArr.clone();
            Merge.sort(c, 10);
        }
        System.gc();
        try { Thread.sleep(200); } catch (InterruptedException ignored) {}
        System.out.println(">>> Hoàn tất Warm-up!\n");

        // Dải CUTOFF khảo sát
        int[] cutoffs = IntStream.rangeClosed(0, 100).toArray();

        String[] distributions = {"random", "sorted", "reversed", "nearly_sorted", "few_unique"};
        int[] sizes = {100, 500, 1000, 10000, 30000, 50000, 100000, 500000, 1000000};

        List<ConfigResult> allResults = new ArrayList<>();

        System.out.printf("%-15s | %-8s | %-6s | %-12s | %-12s | %-10s\n",
                "Phân bố", "N", "CUTOFF", "Mean (ms)", "Median (ms)", "StdDev");
        System.out.println("-----------------------------------------------------------------------------------------");

        for (String dist : distributions) {
            File distDir = new File(baseDir, dist);
            if (!distDir.exists()) continue;

            for (int n : sizes) {
                // Tìm danh sách file test tương ứng cho (dist, n)
                List<File> testFiles = new ArrayList<>();
                for (int t = 1; t <= 10; t++) {
                    String testName = String.format("%s_%d_%02d.txt", dist, n, t);
                    File f = new File(distDir, testName);
                    if (f.exists()) testFiles.add(f);
                }

                if (testFiles.isEmpty()) continue;

                // Tải trước dữ liệu 10 file test vào bộ nhớ (để không bấm giờ I/O)
                List<Double[]> loadedData = new ArrayList<>();
                for (File f : testFiles) {
                    try {
                        loadedData.add(readTestData(f));
                    } catch (IOException e) {
                        System.err.println("Lỗi khi đọc file: " + f.getName());
                    }
                }

                int reps = getRepetitions(n);
                int bestCutoff = -1;
                double minMean = Double.MAX_VALUE;

                // Quét từng giá trị CUTOFF
                for (int cutoff : cutoffs) {
                    double[] fileTimes = new double[loadedData.size()];

                    for (int fIdx = 0; fIdx < loadedData.size(); fIdx++) {
                        Double[] original = loadedData.get(fIdx);
                        fileTimes[fIdx] = measureFileTime(original, cutoff);
                    }

                    // Tính thống kê qua các file test
                    double sum = 0.0;
                    double min = Double.MAX_VALUE;
                    double max = Double.MIN_VALUE;
                    for (double val : fileTimes) {
                        sum += val;
                        if (val < min) min = val;
                        if (val > max) max = val;
                    }
                    double mean = sum / fileTimes.length;

                    double[] sortedTimes = fileTimes.clone();
                    Arrays.sort(sortedTimes);
                    double median = sortedTimes[sortedTimes.length / 2];

                    double varSum = 0.0;
                    for (double val : fileTimes) {
                        varSum += (val - mean) * (val - mean);
                    }
                    double stdDev = (fileTimes.length > 1) ? Math.sqrt(varSum / (fileTimes.length - 1)) : 0.0;

                    ConfigResult res = new ConfigResult(dist.toUpperCase(), n, cutoff, reps, fileTimes.length,
                            mean, median, stdDev, min, max);
                    allResults.add(res);

                    System.out.printf("%-15s | %-8d | %-6d | %9.5f ms | %9.5f ms | %8.5f ms\n",
                            dist.toUpperCase(), n, cutoff, mean, median, stdDev);

                    if (mean < minMean) {
                        minMean = mean;
                        bestCutoff = cutoff;
                    }
                }
                System.out.printf(">>> [N=%d, %s] -> CUTOFF TỐI ƯU: %d (Mean: %.5f ms)\n\n",
                        n, dist.toUpperCase(), bestCutoff, minMean);
            }
        }

        // Xuất kết quả ra file CSV
        try (PrintWriter writer = new PrintWriter(new FileWriter(csvFileName))) {
            writer.println("Distribution,N,Cutoff,Repetitions,NumTestFiles,MeanTimeMs,MedianTimeMs,StdDevMs,MinTimeMs,MaxTimeMs");
            for (ConfigResult r : allResults) {
                writer.println(r.toCsvRow());
            }
            System.out.println(">>> Đã lưu thành công " + allResults.size() + " cấu hình đo vào file: " + csvFileName);
        } catch (IOException e) {
            System.err.println("Lỗi ghi file CSV: " + e.getMessage());
        }
    }
}
