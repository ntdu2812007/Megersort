/**
 * Cài đặt thuật toán Mergesort (Sắp xếp trộn) theo đúng nội dung bài giảng.
 * Cải tiến: Sử dụng CUTOFF chuyển sang Insertion Sort cho mảng con độ dài nhỏ.
 * 
 * Tham khảo: Slide 229, 230, 238 - Bài giảng Cấu trúc dữ liệu và Giải thuật.
 */
public class Merge {

    public static final int DEFAULT_CUTOFF = 7;

    private Merge() { }

    // Hàm trộn hai nửa mảng con đã được sắp xếp (Slide 229)
    private static void merge(Comparable[] a, Comparable[] aux, int lo, int mid, int hi) {
        for (int k = lo; k <= hi; k++) {
            aux[k] = a[k];
        }

        int i = lo;
        int j = mid + 1;

        for (int k = lo; k <= hi; k++) {
            if      (i > mid)              a[k] = aux[j++];
            else if (j > hi)               a[k] = aux[i++];
            else if (less(aux[j], aux[i])) a[k] = aux[j++];
            else                           a[k] = aux[i++];
        }
    }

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

    // Điểm vào công khai với cutoff mặc định
    public static void sort(Comparable[] a) {
        sort(a, DEFAULT_CUTOFF);
    }

    // Insertion sort cho mảng con a[lo..hi]
    public static void insertionSort(Comparable[] a, int lo, int hi) {
        for (int i = lo + 1; i <= hi; i++) {
            for (int j = i; j > lo && less(a[j], a[j - 1]); j--) {
                exch(a, j, j - 1);
            }
        }
    }

    // So sánh v < w
    private static boolean less(Comparable v, Comparable w) {
        return v.compareTo(w) < 0;
    }

    // Đổi chỗ a[i] và a[j]
    private static void exch(Object[] a, int i, int j) {
        Object swap = a[i];
        a[i] = a[j];
        a[j] = swap;
    }

    // Kiểm tra mảng đã sắp xếp
    public static boolean isSorted(Comparable[] a) {
        for (int i = 1; i < a.length; i++) {
            if (less(a[i], a[i - 1])) return false;
        }
        return true;
    }

    // In mảng
    public static void show(Comparable[] a) {
        for (int i = 0; i < a.length; i++) {
            System.out.print(a[i] + " ");
        }
        System.out.println();
    }

    public static void main(String[] args) {
        
    }
}
