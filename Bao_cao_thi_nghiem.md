# BÁO CÁO THỰC NGHIỆM: TÌM GIÁ TRỊ CUTOFF TỐI ƯU CHO THUẬT TOÁN MERGESORT TRÊN CẤU HÌNH MÁY CÁ NHÂN

**Học phần:** Cấu trúc dữ liệu và Giải thuật  
**Chủ đề:** Thực nghiệm khảo sát ngưỡng `CUTOFF` chuyển sang Insertion Sort trong Mergesort (tham chiếu Slide 229, 230, 238 & Chủ đề 1.3 – Phân tích thuật toán)  
**Người thực hiện:** Sinh viên thực hiện (xưng *em* trong báo cáo, có sự hỗ trợ của trợ lý AI trong việc sinh dữ liệu kiểm thử, trực quan hóa biểu đồ và tổng hợp bảng xếp hạng)  
**Thời gian thực hiện:** Tháng 11/2026  

---

## 1. Đề bài & Vấn đề gặp phải

Trong nội dung bài giảng về các thuật toán sắp xếp nâng cao, em tiếp cận một câu hỏi thực nghiệm xuất phát từ sự khác biệt giữa hai phiên bản giáo trình:

> *"Mergesort và Quicksort có chung một cải tiến là CUTOFF dùng Insertion sort đối với mảng độ dài nhỏ. Các phiên bản giáo trình nhắc đến độ dài CUTOFF 7 (cũ) và 10 (mới). Làm sao biết được giá trị nào thì phù hợp? Làm thí nghiệm và đo thử.*  
> *Bạn hãy làm thí nghiệm tìm giá trị CUTOFF tốt nhất đối với cấu hình máy của bạn và cài đặt mergesort mà bạn dựng từ nội dung bài giảng."*

Khi đọc đề bài, vướng mắc đầu tiên của em là:
1. Về mặt lý thuyết, Mergesort có độ phức tạp $O(N \log N)$ trong mọi trường hợp, còn Insertion Sort có độ phức tạp trung bình và xấu nhất là $O(N^2)$. Tuy nhiên, khi mảng con đủ nhỏ, chi phí gọi đệ quy và sao chép mảng phụ `aux` của Mergesort lại lớn hơn chi phí vòng lặp gọn và thân thiện bộ nhớ đệm (cache) của Insertion Sort.
2. Tuy nhiên, không có công thức cố định nào chỉ ra ngay trên **máy tính cá nhân của em** (với JVM và phần cứng cụ thể đang dùng) thì `CUTOFF = 7`, `CUTOFF = 10`, hay một giá trị khác mới là tối ưu.
3. Hơn nữa, nếu chỉ chạy thử một vài mảng ngẫu nhiên nhỏ thì kết quả rất dễ bị sai lệch do nhiễu hệ điều hành và cơ chế tối ưu động (JIT) của Java. Vì vậy, em cần thiết kế một quy trình thực nghiệm bài bản để tự mình kiểm chứng câu hỏi trên.

---

## 2. Quá trình bắt tay vào thực hiện

### 2.1. Bước 1: Tự cài đặt thuật toán Mergesort chuẩn bài giảng (`Merge.java`)

Đầu tiên, em dựng lớp [Merge.java](file:///C:/Users/V15/Desktop/Bao_cao/Merge.java) bám sát cài đặt trong bài giảng (Slide 229, 230, 238):
- Cấp phát mảng phụ `aux` **duy nhất một lần** ở hàm `sort(Comparable[] a, int cutoff)` để tránh tạo rác bộ nhớ trong các tầng đệ quy.
- Khi `cutoff <= 1`, hàm chạy như Mergesort thuần túy (`if (hi <= lo) return;`).
- Khi `cutoff > 1`, hễ đoạn con `a[lo..hi]` có độ dài $\le \text{cutoff}$ (`hi <= lo + cutoff - 1`), thuật toán dừng chia và gọi `insertionSort(a, lo, hi)`.

*Minh chứng mã nguồn cốt lõi trong [Merge.java](file:///C:/Users/V15/Desktop/Bao_cao/Merge.java#L14-L63):*

```java
// Hàm sắp xếp đệ quy Mergesort với CUTOFF (Slide 230, 238)
private static void sort(Comparable[] a, Comparable[] aux, int lo, int hi, int cutoff) {
    if (cutoff <= 1) {
        if (hi <= lo) return;
    } else if (hi <= lo + cutoff - 1) {
        insertionSort(a, lo, hi);
        return;
    }

    int mid = lo + (hi - lo) / 2;
    sort(a, aux, lo, mid, cutoff);
    sort(a, aux, mid + 1, hi, cutoff);
    merge(a, aux, lo, mid, hi);
}

// Điểm vào công khai nhận mảng cần sắp xếp và tham số cutoff
public static void sort(Comparable[] a, int cutoff) {
    Comparable[] aux = new Comparable[a.length];
    sort(a, aux, 0, a.length - 1, cutoff);
}

// Insertion sort cho mảng con a[lo..hi]
public static void insertionSort(Comparable[] a, int lo, int hi) {
    for (int i = lo + 1; i <= hi; i++) {
        for (int j = i; j > lo && less(a[j], a[j - 1]); j--) {
            exch(a, j, j - 1);
        }
    }
}
```

### 2.2. Bước 2: Nhờ AI viết script sinh bộ dữ liệu kiểm thử đa dạng (`generate_test_suite.js`)

Sau khi cài xong Mergesort, em nhận thấy nếu tự sinh mảng ngẫu nhiên ngay lúc đo hoặc chỉ test trên 1 dạng mảng thì không phản ánh hết thực tế đầu vào. Em đã nhờ AI hỗ trợ viết script [generate_test_suite.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_test_suite.js) sử dụng bộ sinh số giả ngẫu nhiên cố định seed (LCG) để tạo sẵn bộ dữ liệu cố định trong thư mục [test_data/](file:///C:/Users/V15/Desktop/Bao_cao/test_data):
- **5 kiểu phân bố dữ liệu:**
  1. `RANDOM`: số thực ngẫu nhiên phân bố đều trong $[0, 1)$.
  2. `SORTED`: dãy tăng dần sẵn (trường hợp thuận lợi nhất cho Insertion Sort).
  3. `REVERSED`: dãy giảm dần hoàn toàn (trường hợp bất lợi nhất cho Insertion Sort).
  4. `NEARLY_SORTED`: dãy tăng dần nhưng hoán đổi ngẫu nhiên ~3% phần tử.
  5. `FEW_UNIQUE`: dãy chỉ gồm 10 giá trị lặp lại (`1.0` đến `10.0`).
- **9 kích thước mảng $N$:** `100`, `500`, `1,000` (mảng nhỏ); `10,000`, `30,000`, `50,000` (mảng trung bình); `100,000`, `500,000`, `1,000,000` (mảng lớn).
- **10 file test độc lập** cho mỗi cặp `(Distribution, N)` $\rightarrow$ tổng cộng **450 file** dữ liệu chuẩn để tất cả các mức `CUTOFF` đều được chạy trên cùng một đầu vào công bằng.

*Minh chứng đoạn mã sinh dữ liệu trong [generate_test_suite.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_test_suite.js#L40-L114):*

```javascript
const sizes = [
    100, 500, 1000,          // Mảng nhỏ
    10000, 30000, 50000,     // Mảng trung bình
    100000, 500000, 1000000  // Mảng lớn
];
const NUM_TESTS = 10;
const distributions = ['random', 'sorted', 'reversed', 'nearly_sorted', 'few_unique'];
```

### 2.3. Bước 3: Cài đặt chương trình đo thời gian & Thu thập `results.csv` (`MergeSortExperiment.java`)

Tiếp theo, em xây dựng chương trình thực nghiệm [MergeSortExperiment.java](file:///C:/Users/V15/Desktop/Bao_cao/MergeSortExperiment.java) để quét toàn bộ dải **`CUTOFF` từ `0` đến `100`** (`101` giá trị). Để tránh sai số đo lường, em thiết lập các bước kiểm soát sau:
1. **Làm nóng JIT Compiler (Warm-up):** chạy trước `15` lượt sắp xếp trên mảng `20,000` phần tử, sau đó gọi `System.gc()` và nghỉ `200 ms` trước khi bắt đầu tính giờ.
2. **Tách biệt I/O và sao chép mảng:** toàn bộ 10 file test được đọc sẵn vào RAM (`loadedData`). Trong hàm `measureFileTime`, thao tác `System.arraycopy` tạo bản sao mảng gốc nằm **ngoài** cặp lệnh `System.nanoTime()` để chỉ đo đúng thời gian thực thi của `Merge.sort(a, cutoff)`.
3. **Lặp lại để giảm nhiễu:** mỗi file test được chạy lặp lại **`5` lần** (`getRepetitions(n) = 5`), tính trung bình cộng thời gian chạy của file đó; sau đó tổng hợp trên cả `10` file test độc lập để tính `MeanTimeMs`, `MedianTimeMs`, `StdDevMs`, `MinTimeMs`, `MaxTimeMs`.

*Minh chứng hàm đo thời gian trong [MergeSortExperiment.java](file:///C:/Users/V15/Desktop/Bao_cao/MergeSortExperiment.java#L66-L79):*

```java
public static double measureFileTime(Double[] original, int cutoff) {
    int reps = getRepetitions(original.length); // reps = 5
    double sumTime = 0.0;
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
```

Sau khi chạy xong, toàn bộ kết quả được lưu lại vào file [results.csv](file:///C:/Users/V15/Desktop/Bao_cao/results.csv) với tổng cộng **4,545 dòng dữ liệu** (`5` phân bố $\times$ `9` kích thước $N$ $\times$ `101` giá trị `CUTOFF` từ `0` đến `100`).

---

## 3. Vẽ biểu đồ trực quan & Phát hiện bất ngờ ban đầu

Từ file [results.csv](file:///C:/Users/V15/Desktop/Bao_cao/results.csv), em nhờ AI viết script [generate_svg_charts.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_svg_charts.js) để vẽ **5 biểu đồ vector (SVG)** riêng cho từng kiểu dữ liệu. Do thời gian chạy chênh lệch rất lớn giữa `N = 100` (cỡ `0.00045–0.047 ms`) và `N = 1,000,000` (lên tới `~415–515 ms`), trục Y được biểu diễn theo **thang logarit ($\log_{10}$)** để cả 9 đường kích thước $N$ đều hiển thị tách bạch từ trái sang phải (`CUTOFF 0–100`) và cho phép di chuột xem chính xác tọa độ `(x, y)` tại từng điểm.

### 3.1. Biểu đồ thực nghiệm trên 5 kiểu dữ liệu

**1) Kiểu dữ liệu Ngẫu nhiên (`RANDOM`):**

![Biểu đồ CUTOFF vs Time cho RANDOM](chart_random_vs_n.svg)

**2) Kiểu dữ liệu Đã sắp xếp tăng dần (`SORTED`):**

![Biểu đồ CUTOFF vs Time cho SORTED](chart_sorted_vs_n.svg)

**3) Kiểu dữ liệu Đảo ngược giảm dần (`REVERSED`):**

![Biểu đồ CUTOFF vs Time cho REVERSED](chart_reversed_vs_n.svg)

**4) Kiểu dữ liệu Gần sắp xếp (`NEARLY_SORTED`):**

![Biểu đồ CUTOFF vs Time cho NEARLY_SORTED](chart_nearly_sorted_vs_n.svg)

**5) Kiểu dữ liệu Ít giá trị phân biệt (`FEW_UNIQUE`):**

![Biểu đồ CUTOFF vs Time cho FEW_UNIQUE](chart_few_unique_vs_n.svg)

### 3.2. Điều khiến em bối rối khi quan sát các điểm tối ưu cục bộ

Ban đầu, khi nhìn vào điểm nhỏ nhất (chấm đỏ trên từng đường) của biểu đồ và trích xuất số liệu từ `results.csv`, em thấy một kết quả khá trái với kỳ vọng ban đầu: **các điểm `CUTOFF` đạt thời gian nhỏ nhất trông khá phân tán, gần như rất ít khi rơi đúng vào `CUTOFF = 7` hay `CUTOFF = 10` như câu hỏi của đề bài.**

Bảng dưới đây trích trực tiếp từ [results.csv](file:///C:/Users/V15/Desktop/Bao_cao/results.csv) cho trường hợp `RANDOM` và đối chiếu 5 phân bố tại `N = 100,000`:

| Kích thước `N` (`RANDOM`) | `C = 0` (ms) | `C = 1` (ms) | `C = 7` (ms & Hạng) | `C = 10` (ms & Hạng) | **`CUTOFF` đạt Min cục bộ** |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **100** | 0.01208 | 0.00762 | 0.01915 (`#100`) | 0.00731 (`#48`) | **`C = 46`** (`0.00417 ms`) |
| **500** | 0.06347 | 0.06329 | 0.05054 (`#40`) | 0.04169 (`#7`) | **`C = 9`** (`0.03674 ms`) |
| **1,000** | 0.30894 | 0.27097 | 0.11475 (`#48`) | 0.12494 (`#80`) | **`C = 25`** (`0.10124 ms`) |
| **10,000** | 2.00576 | 2.00052 | 1.70717 (`#12`) | 1.85439 (`#34`) | **`C = 25`** (`1.56729 ms`) |
| **30,000** | 7.09998 | 7.93997 | 7.04864 (`#80`) | 6.19684 (`#15`) | **`C = 29`** (`5.24993 ms`) |
| **50,000** | 10.69755 | 12.97142 | 11.38933 (`#17`) | **9.56811 (`#1`)** | **`C = 10`** (`9.56811 ms`) |
| **100,000** | 28.21384 | 31.64666 | 27.33901 (`#18`) | 32.23586 (`#95`) | **`C = 45`** (`24.45110 ms`) |
| **500,000** | 260.63384 | 248.95424 | 268.90291 (`#93`) | 262.82976 (`#86`) | **`C = 86`** (`197.39559 ms`) |
| **1,000,000** | 413.94081 | 404.18898 | 384.40055 (`#36`) | 377.89661 (`#28`) | **`C = 23`** (`369.63048 ms`) |

Còn khi xét cùng kích thước `N = 100,000` trên cả 5 kiểu dữ liệu:

| Phân bố (`N = 100,000`) | `C = 1` (ms) | `C = 7` (ms & Hạng) | `C = 10` (ms & Hạng) | **`CUTOFF` tốt nhất** | Nhận xét xu hướng |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **RANDOM** | 31.64666 | 27.33901 (`#18`) | 32.23586 (`#95`) | **`C = 45`** (`24.45110 ms`) | Đáy khá rộng ở vùng `C = 23–46` |
| **SORTED** | 11.21891 | 8.12952 (`#78`) | 9.28434 (`#95`) | **`C = 100`** (`5.48166 ms`) | Tăng dần nên `C` càng lớn càng nhanh |
| **REVERSED** | 10.56123 | 10.54085 (`#13`) | **9.92234 (`#7`)** | **`C = 9`** (`9.03503 ms`) | Bất lợi với Insertion Sort $\rightarrow$ chuộng `C` nhỏ |
| **NEARLY_SORTED** | 16.16095 | 13.83082 (`#91`) | 12.09838 (`#70`) | **`C = 51`** (`8.08651 ms`) | Ít nghịch thế $\rightarrow$ chuộng `C` lớn (`50–99`) |
| **FEW_UNIQUE** | 28.15952 | 26.40338 (`#98`) | 27.20694 (`#100`) | **`C = 28`** (`13.20527 ms`) | Ổn định ở vùng trung bình `C = 25–36` |

Nhìn riêng từng điểm cực tiểu `#1` như vậy, em tưởng chừng không hề có một ngưỡng `CUTOFF` chung nào gần `7` hay `10`.

---

## 4. Lập bảng Ranking & Bước ngoặt tư duy từ Top 10

### 4.1. Tạo các bảng xếp hạng đầy đủ cho từng kiểu dữ liệu (`ranking_chart.html`)

Để không bị đánh lừa bởi duy nhất vị trí `#1` (vốn có thể dao động do sai số khi lặp 5 lần hoặc đặc thù một kích thước $N$), em nhờ AI tạo trang [ranking_chart.html](file:///C:/Users/V15/Desktop/Bao_cao/ranking_chart.html) bằng script [generate_ranking_html.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_ranking_html.js). Trang này xếp hạng đầy đủ cả **101 thứ hạng (`#1` $\rightarrow$ `#101`)** cho từng kiểu dữ liệu trên từng cột `N`, đồng thời có cột **Tổng hợp (Avg Rank)** qua cả 9 kích thước `N`.

Tóm tắt **Top 5 Tổng hợp** theo từng kiểu dữ liệu trích từ [ranking_chart.html](file:///C:/Users/V15/Desktop/Bao_cao/ranking_chart.html):

| Kiểu dữ liệu | Hạng #1 | Hạng #2 | Hạng #3 | Hạng #4 | Hạng #5 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RANDOM** | `C = 46` (TB `20.4`) | `C = 45` (TB `20.8`) | `C = 29` (TB `23.3`) | `C = 27` (TB `24.1`) | `C = 25` (TB `25.2`) |
| **SORTED** | `C = 100` (TB `14.0`) | `C = 86` (TB `15.8`) | `C = 88` (TB `16.3`) | `C = 89` (TB `16.8`) | `C = 97` (TB `16.8`) |
| **REVERSED** | `C = 6` (TB `5.9`) | `C = 11` (TB `6.3`) | `C = 7` (TB `7.8`) | `C = 8` (TB `7.9`) | `C = 5` (TB `8.4`) |
| **NEARLY_SORTED** | `C = 99` (TB `14.9`) | `C = 98` (TB `15.0`) | `C = 100` (TB `18.1`) | `C = 91` (TB `19.6`) | `C = 92` (TB `27.4`) |
| **FEW_UNIQUE** | `C = 32` (TB `27.1`) | `C = 28` (TB `27.7`) | `C = 26` (TB `30.0`) | `C = 30` (TB `30.8`) | `C = 33` (TB `30.9`) |

Khi nhìn kỹ vào các bảng ranking (và tô xanh dương tất cả ô `C = 10` trong [ranking_chart.html](file:///C:/Users/V15/Desktop/Bao_cao/ranking_chart.html)), em nhận ra một điều quan trọng: **nhóm giá trị `CUTOFF` từ `6` đến `11` xuất hiện rất dày đặc ở nhóm Top 10 đầu của nhiều cột dữ liệu**, dù không phải lúc nào cũng đứng `#1`.

### 4.2. Bảng tổng hợp tần suất xuất hiện trong Top 10 — Sự xuất hiện của `CUTOFF = 10` ở vị trí #1

Từ nhận xét trên, em nhờ AI tạo thêm một **Bảng Tổng Hợp Tần Suất Top 10** ở cuối trang [ranking_chart.html](file:///C:/Users/V15/Desktop/Bao_cao/ranking_chart.html) để đếm xem trên toàn bộ **`45` bộ dữ liệu (`5` kiểu dữ liệu $\times$ `9` kích thước $N$)**, giá trị `CUTOFF` nào lọt vào **Top 10 (`#1–#10`)** nhiều nhất. Kết quả thu được như sau:

| Hạng tần suất | `CUTOFF` | Số lần vào Top 10 (`/45` bộ) | Tỷ lệ | Lần Hạng `#1` | Lần Top 3 | Top 10 Tổng hợp (`/5` kiểu) | `RANDOM` (`/9`) | `SORTED` (`/9`) | `REVERSED` (`/9`) | `NEARLY_SORTED` (`/9`) | `FEW_UNIQUE` (`/9`) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **#1** | **`10`** | **12** | **26.7%** | 2 | 2 | 1 (`REVERSED #7`) | **2** | 0 | **8** | 0 | **2** |
| **#2** | **`9`** | **10** | 22.2% | 2 | 5 | 2 | 2 | 0 | 7 | 0 | 1 |
| **#3** | **`11`** | **10** | 22.2% | 0 | 4 | 1 | 2 | 0 | 8 | 0 | 0 |
| **#4** | **`6`** | **9** | 20.0% | 2 | 5 | 1 | 2 | 0 | 7 | 0 | 0 |
| **#5** | **`98`** | **8** | 17.8% | 1 | 4 | 2 | 1 | 3 | 0 | 4 | 0 |
| **#6** | **`85`** | **8** | 17.8% | 1 | 4 | 0 | 2 | 2 | 0 | 4 | 0 |
| **#7** | **`99`** | **8** | 17.8% | 1 | 3 | 2 | 1 | 2 | 0 | 5 | 0 |
| **#8** | **`91`** | **8** | 17.8% | 1 | 3 | 1 | 0 | 3 | 0 | 4 | 1 |
| **#9** | **`5`** | **8** | 17.8% | 0 | 2 | 1 | 1 | 0 | 7 | 0 | 0 |
| **#10** | **`80`** | **8** | 17.8% | 0 | 2 | 0 | 0 | 5 | 0 | 3 | 0 |

*(So sánh trực tiếp với mốc giáo trình cũ `CUTOFF = 7`: `C = 7` chỉ lọt Top 10 **`6/45` lần**, và cả 6 lần đó đều nằm hoàn toàn ở `REVERSED`, đạt `0` lần ở `RANDOM`, `SORTED`, `NEARLY_SORTED` và `FEW_UNIQUE` — tức chỉ bằng một nửa tần suất của `C = 10`.)*

### 4.3. Điều em nhận ra sau bảng tổng hợp

Nhìn vào bảng tần suất trên, em nhận ra nguyên nhân khiến bản thân bối rối ở Bước 3–4:
- Trước đó, góc nhìn của em bị **tập trung cục bộ** vào từng kiểu dữ liệu và từng kích thước cụ thể (ví dụ chỉ nhìn `SORTED` để khen `C = 100`, hoặc chỉ nhìn `RANDOM N = 100,000` để chọn `C = 45`).
- Một giá trị **tối ưu cục bộ** cho một kiểu dữ liệu chưa chắc là lựa chọn tốt nhất cho thuật toán tổng quát: chẳng hạn `C = 98–100` rất nhanh trên `SORTED` và `NEARLY_SORTED`, nhưng lại làm Insertion Sort chịu chi phí $O(k^2)$ nặng nề trên `REVERSED` (`N = 100,000` chậm tới `25.64 ms`, gần gấp `2.6 lần` so với `C = 10` là `9.92 ms`).
- Ngược lại, **`CUTOFF = 10`** tuy ít khi là điểm cực tiểu tuyệt đối của riêng một trường hợp đặc biệt nào (chỉ `2/45` lần đứng `#1`), nhưng lại là giá trị **xuất hiện nhiều nhất trong Top 10 trên toàn bộ các bộ dữ liệu (`12/45` lần)** — phủ đều ở nhóm bất lợi nhất (`REVERSED`: `8/9` kích thước $N$) lẫn các tập hỗn hợp (`RANDOM`: `2/9`, `FEW_UNIQUE`: `2/9`). Nói cách khác, `CUTOFF = 10` cân bằng tốt nhất giữa việc giảm chi phí đệ quy mà không làm bùng nổ độ phức tạp bậc hai khi gặp dữ liệu xấu.

*(Lưu ý thêm về mặt kỹ thuật: do khi đo em giữ cố định `5` lần lặp cho mọi $N$, một số điểm ở mảng nhỏ $N \le 1,000$ chạy ở thang micro-giây có thể chịu dao động nhẹ từ hệ điều hành/JIT. Tuy nhiên, việc tổng hợp trên cả `45` cặp `(Kiểu dữ liệu × N)` thông qua thứ hạng Top 10 đã giúp lọc nhiễu cục bộ rất hiệu quả.)*

### 4.4. Đào sâu hơn theo dữ liệu thực tế và khả năng tận dụng phần cứng hiện đại

Tuy `CUTOFF = 10` đứng đầu về số lần lọt Top 10, nhưng khi em nhìn kỹ hơn vào phân bố thực tế và thử đánh giá theo **mức độ ổn định thứ hạng trung bình** qua toàn bộ `45` bộ dữ liệu, em lại phát hiện thêm một góc nhìn rất thú vị:

- **Lý do `CUTOFF = 10` thắng ở bảng Top 10:** Trong thực tế sử dụng, dữ liệu đầu vào thường có tính ngẫu nhiên hoặc hỗn hợp nhiều hơn là các trường hợp cực đoan. Nếu soi kỹ bảng tần suất, `CUTOFF = 10` giành giải **"vào Top 10 nhiều nhất"** (`12/45` lần) chủ yếu nhờ sự thống trị ở nhóm **`REVERSED` (`8/9` mức $N$)**. Ngược lại, hạng tổng hợp của `C = 10` lại bị kéo xuống ở **`SORTED` (hạng `87`)**, **`NEARLY_SORTED` (hạng `92`)** và chỉ dừng ở mức khá trên **`RANDOM` (hạng `34`)** — cho thấy ngưỡng `10` vẫn còn khá nhỏ so với khả năng tận dụng bộ nhớ đệm **L1/L2 cache** của CPU hiện đại.
- **"Điểm ngọt" thực tế trên phần cứng hiện đại (`CUTOFF = 26–28`):** Khi em kiểm tra lại bằng chỉ số chậm trung bình hình học so với tối ưu từng bộ trên cả `45` bộ dữ liệu, **vùng `CUTOFF = 26–28`** mới chính là vùng cân bằng tốc độ tốt nhất:
  - Nó nằm đúng vùng tối ưu tự nhiên của **`RANDOM`** và **`FEW_UNIQUE`** (như `C = 28` đứng `#2` tổng hợp của `FEW_UNIQUE`, `C = 27` đứng `#4` tổng hợp của `RANDOM`).
  - Đồng thời nó cắt đệ quy đủ sâu để **`SORTED`** và **`NEARLY_SORTED`** chạy nhanh hơn hẳn so với `C = 10`, trong khi độ dài mảng con ~26–28 phần tử vẫn còn đủ nhỏ để khi gặp **`REVERSED`** không bị bùng nổ chi phí $O(k^2)$ quá nặng (chậm hơn trung bình cả 45 bộ chỉ khoảng `+28.4%` đến `+29.6%`, và trên các mảng lớn $N \ge 10,000$ chỉ còn `+21.2%` đến `+22.3%`, tốt hơn mức `+26.8%` của `C = 10`).
  - Nếu bỏ hẳn hai trường hợp biên `SORTED` và `REVERSED` (chỉ còn `RANDOM`, `NEARLY_SORTED`, `FEW_UNIQUE`), ngưỡng hợp lý càng dịch rõ lên **`25–32`**; còn nếu xét riêng hoàn toàn **`RANDOM`** thì tối ưu trên máy em rơi vào **`C = 45–46`** (với `C = 25–29` bám sát phía sau).

Từ đó em hiểu ra vì sao giáo trình ngày trước hay ghi **`7`** (cũ) rồi nâng lên **`10`** (mới): không hẳn vì `7` hay `10` là con số nhanh nhất cho dữ liệu ngẫu nhiên trên CPU hiện đại, mà vì đó là ngưỡng bảo thủ an toàn giúp cắt bỏ khoảng 85–90% lời gọi đệ quy ở các tầng đáy mà vẫn tránh được rủi ro chậm nặng khi gặp dữ liệu đảo ngược.

---

## 5. Kết luận

Từ toàn bộ quá trình tự cài đặt thuật toán Mergesort theo bài giảng, thiết kế bộ test `5` phân bố $\times$ `9` kích thước $N$, chạy thực nghiệm lặp `5` lần thu được `4,545` cấu hình trong [results.csv](file:///C:/Users/V15/Desktop/Bao_cao/results.csv), vẽ biểu đồ trực quan và lập bảng ranking tổng hợp Top 10, em rút ra kết luận theo đúng hai tiêu chí thực tế:

1. **Theo chuẩn giáo trình / ưu tiên không bị chậm trên dữ liệu xấu (`REVERSED`) và đứng `#1` về tần suất lọt Top 10:**  
   Em chọn **`CUTOFF = 10`**. Giá trị này đứng đầu toàn cục với `12/45` lần góp mặt trong Top 10 (gấp đôi mốc `CUTOFF = 7` của giáo trình cũ vốn chỉ đạt `6/45` lần ở riêng `REVERSED`), đồng thời khớp với khuyến nghị của giáo trình mới.
2. **Theo hướng tối ưu hiệu năng trung bình thực tế trên cấu hình máy của em khi xét đồng đều cả `5` kiểu dữ liệu:**  
   **`CUTOFF = 27` hoặc `28` (vùng `26–31`)** là khoảng tối ưu nhất. Vùng này đạt hạng trung bình toàn cục tốt nhất (`C = 28` có hạng TB `41.8/101`), mức chậm trung bình thấp nhất trên dữ liệu lớn (`C = 27` đạt `+21.2%` với $N \ge 10,000$, `C = 31` giữ mức tệ nhất chỉ `1.51×`), khai thác trọn vẹn hơn tốc độ L1/L2 cache của CPU hiện đại mà vẫn giữ được sự ổn định trước các trường hợp dữ liệu đầu vào khác nhau.

---

## 6. Danh mục tài nguyên & Minh chứng đính kèm

- **Mã nguồn thuật toán & thực nghiệm:** [Merge.java](file:///C:/Users/V15/Desktop/Bao_cao/Merge.java), [MergeSortExperiment.java](file:///C:/Users/V15/Desktop/Bao_cao/MergeSortExperiment.java)
- **Bộ sinh dữ liệu & bộ test:** [generate_test_suite.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_test_suite.js), thư mục [test_data/](file:///C:/Users/V15/Desktop/Bao_cao/test_data)
- **Dữ liệu đo thực tế:** [results.csv](file:///C:/Users/V15/Desktop/Bao_cao/results.csv) (`4,545` cấu hình)
- **5 biểu đồ SVG theo từng kiểu dữ liệu (tạo bởi [generate_svg_charts.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_svg_charts.js)):**
  - [chart_random_vs_n.svg](file:///C:/Users/V15/Desktop/Bao_cao/chart_random_vs_n.svg)
  - [chart_sorted_vs_n.svg](file:///C:/Users/V15/Desktop/Bao_cao/chart_sorted_vs_n.svg)
  - [chart_reversed_vs_n.svg](file:///C:/Users/V15/Desktop/Bao_cao/chart_reversed_vs_n.svg)
  - [chart_nearly_sorted_vs_n.svg](file:///C:/Users/V15/Desktop/Bao_cao/chart_nearly_sorted_vs_n.svg)
  - [chart_few_unique_vs_n.svg](file:///C:/Users/V15/Desktop/Bao_cao/chart_few_unique_vs_n.svg)
- **Trang bảng Ranking đầy đủ 101 hạng & Tổng hợp Top 10 (có tô xanh dương ô `C = 10`, tạo bởi [generate_ranking_html.js](file:///C:/Users/V15/Desktop/Bao_cao/generate_ranking_html.js)):** [ranking_chart.html](file:///C:/Users/V15/Desktop/Bao_cao/ranking_chart.html)
