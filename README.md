# Thực Nghiệm Xác Định Giá Trị CUTOFF Tối Ưu Cho Thuật Toán Mergesort

Repository lưu trữ mã nguồn, bộ dữ liệu kiểm thử, kết quả đo, biểu đồ, bảng xếp hạng và báo cáo thực nghiệm khảo sát ngưỡng `CUTOFF` chuyển sang Insertion Sort trong thuật toán Mergesort.

## Đường dẫn nhanh các tài nguyên chính

- **Báo cáo thực nghiệm:** [Bao_cao_thi_nghiem.md](./Bao_cao_thi_nghiem.md)
- **Mã nguồn Mergesort:** [Merge.java](./Merge.java)
- **Chương trình chạy thực nghiệm & đo thời gian:** [MergeSortExperiment.java](./MergeSortExperiment.java)
- **Bộ dữ liệu kiểm thử (Test Suite):** [test_data/](./test_data/) *(sinh bởi [generate_test_suite.js](./generate_test_suite.js))*
- **Kết quả đo thực nghiệm (`4,545` cấu hình):** [results.csv](./results.csv)

## Trực quan hóa & Bảng xếp hạng

- **Bảng xếp hạng (Ranking) đầy đủ 101 thứ hạng & Tổng hợp Top 10:** [ranking_chart.html](./ranking_chart.html) *(tạo bởi [generate_ranking_html.js](./generate_ranking_html.js))*
- **Biểu đồ SVG theo từng kiểu dữ liệu** *(tạo bởi [generate_svg_charts.js](./generate_svg_charts.js))*:
  - [chart_random_vs_n.svg](./chart_random_vs_n.svg) — `RANDOM`
  - [chart_sorted_vs_n.svg](./chart_sorted_vs_n.svg) — `SORTED`
  - [chart_reversed_vs_n.svg](./chart_reversed_vs_n.svg) — `REVERSED`
  - [chart_nearly_sorted_vs_n.svg](./chart_nearly_sorted_vs_n.svg) — `NEARLY_SORTED`
  - [chart_few_unique_vs_n.svg](./chart_few_unique_vs_n.svg) — `FEW_UNIQUE`
