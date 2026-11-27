"""
plot_charts.py

Script Python đọc dữ liệu từ results.csv và vẽ đồ thị biểu diễn:
- Trục hoành X: Giá trị CUTOFF (1 -> 64).
- Trục tung Y: Thời gian thực thi trung bình (ms).
- Xuất các file ảnh PNG:
  1. chart_small_arrays.png: Khảo sát mảng nhỏ (N = 100, 500, 1,000)
  2. chart_cutoff_vs_n.png: Khảo sát các quy mô N
  3. chart_cutoff_vs_distribution.png: So sánh 5 kịch bản phân bố dữ liệu

Yêu cầu thư viện:
    pip install matplotlib pandas
Chạy script:
    python plot_charts.py
"""

import os
import sys

try:
    import pandas as pd
    import matplotlib.pyplot as plt
except ImportError:
    print("[THÔNG BÁO] Chưa cài đặt pandas hoặc matplotlib.")
    print("Vui lòng cài đặt bằng lệnh: pip install pandas matplotlib")
    sys.exit(1)

def plot_cutoff_charts(csv_file="results.csv"):
    if not os.path.exists(csv_file):
        print(f"[LỖI] Không tìm thấy file dữ liệu: {csv_file}")
        return

    # Đọc dữ liệu từ results.csv
    df = pd.read_csv(csv_file)
    df['Distribution'] = df['Distribution'].str.strip().str.upper()

    plt.style.use('seaborn-v0_8-whitegrid' if 'seaborn-v0_8-whitegrid' in plt.style.available else 'default')
    plt.rcParams['font.sans-serif'] = ['DejaVu Sans', 'Arial', 'Segoe UI']
    plt.rcParams['axes.edgecolor'] = '#cbd5e1'
    plt.rcParams['axes.linewidth'] = 1.0

    # =========================================================================
    # ĐỒ THỊ 1: Mảng nhỏ (N = 100, 500, 1,000)
    # =========================================================================
    df_random = df[df['Distribution'] == 'RANDOM']
    small_ns = [100, 500, 1000]
    
    plt.figure(figsize=(10, 6), dpi=300)
    colors_small = ['#8b5cf6', '#f59e0b', '#06b6d4']
    markers_small = ['o', 's', '^']

    for i, n in enumerate(small_ns):
        subset = df_random[df_random['N'] == n].sort_values(by='Cutoff')
        if not subset.empty:
            plt.plot(
                subset['Cutoff'],
                subset['MeanTimeMs'],
                label=f'N = {n:,} (2,000 reps/test)',
                color=colors_small[i],
                marker=markers_small[i],
                linewidth=2,
                markersize=5
            )

    plt.title('Hiệu năng Mergesort với CUTOFF trên Mảng Nhỏ (N = 100 .. 1,000, RANDOM)', fontsize=12, fontweight='bold', pad=15)
    plt.xlabel('Giá trị CUTOFF', fontsize=11, labelpad=10)
    plt.ylabel('Thời gian thực thi trung bình (ms)', fontsize=11, labelpad=10)
    plt.xticks(sorted(df['Cutoff'].unique()))
    plt.grid(True, linestyle='--', alpha=0.6)
    plt.legend(title='Kích thước N', fontsize=10)
    plt.tight_layout()
    plt.savefig('chart_small_arrays.png')
    print(">>> Đã lưu đồ thị: chart_small_arrays.png")
    plt.close()

    # =========================================================================
    # ĐỒ THỊ 2: CUTOFF vs Thời gian cho các quy mô N trung bình & lớn
    # =========================================================================
    med_large_ns = [10000, 50000, 100000, 500000, 1000000]
    plt.figure(figsize=(10, 6), dpi=300)
    colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#7c3aed']
    markers = ['o', 's', '^', 'D', 'v']

    for i, n in enumerate(med_large_ns):
        subset = df_random[df_random['N'] == n].sort_values(by='Cutoff')
        if not subset.empty:
            plt.plot(
                subset['Cutoff'], 
                subset['MeanTimeMs'], 
                label=f'N = {n:,}',
                color=colors[i % len(colors)],
                marker=markers[i % len(markers)],
                linewidth=2,
                markersize=5
            )

    plt.yscale('log')
    plt.title('Ảnh hưởng của CUTOFF lên Thời gian chạy Mergesort theo các quy mô N (Thang đo Log)', fontsize=12, fontweight='bold', pad=15)
    plt.xlabel('Giá trị CUTOFF', fontsize=11, labelpad=10)
    plt.ylabel('Thời gian thực thi trung bình (ms, Log scale)', fontsize=11, labelpad=10)
    plt.xticks(sorted(df['Cutoff'].unique()))
    plt.grid(True, linestyle='--', alpha=0.6)
    plt.legend(title='Kích thước mảng N', fontsize=10)
    plt.tight_layout()
    plt.savefig('chart_cutoff_vs_n.png')
    print(">>> Đã lưu đồ thị: chart_cutoff_vs_n.png")
    plt.close()

    # =========================================================================
    # ĐỒ THỊ 3: CUTOFF vs Thời gian cho 5 Phân bố dữ liệu khác nhau (N = 100,000)
    # =========================================================================
    target_n = 100000
    df_n = df[df['N'] == target_n]

    if not df_n.empty:
        plt.figure(figsize=(10, 6), dpi=300)
        dist_labels = {
            'RANDOM': ('Ngẫu nhiên (RANDOM)', '#2563eb', 'o'),
            'SORTED': ('Đã tăng dần (SORTED)', '#10b981', 's'),
            'REVERSED': ('Giảm dần (REVERSED)', '#ef4444', '^'),
            'NEARLY_SORTED': ('Gần như sắp xếp (NEARLY_SORTED)', '#8b5cf6', 'd'),
            'FEW_UNIQUE': ('Nhiều khóa trùng (FEW_UNIQUE)', '#f59e0b', 'v')
        }

        for dist_key, (dist_name, color, marker) in dist_labels.items():
            subset = df_n[df_n['Distribution'] == dist_key].sort_values(by='Cutoff')
            if not subset.empty:
                plt.plot(
                    subset['Cutoff'],
                    subset['MeanTimeMs'],
                    label=dist_name,
                    color=color,
                    marker=marker,
                    linewidth=2,
                    markersize=5
                )

        plt.title(f'So sánh CUTOFF trên 5 Phân bố Dữ liệu (N = {target_n:,})', fontsize=12, fontweight='bold', pad=15)
        plt.xlabel('Giá trị CUTOFF', fontsize=11, labelpad=10)
        plt.ylabel('Thời gian thực thi trung bình (ms)', fontsize=11, labelpad=10)
        plt.xticks(sorted(df['Cutoff'].unique()))
        plt.grid(True, linestyle='--', alpha=0.6)
        plt.legend(title='Phân bố dữ liệu', fontsize=10)
        plt.tight_layout()
        plt.savefig('chart_cutoff_vs_distribution.png')
        print(">>> Đã lưu đồ thị: chart_cutoff_vs_distribution.png")
        plt.close()

if __name__ == '__main__':
    plot_cutoff_charts()
