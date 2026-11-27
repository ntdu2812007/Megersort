import java.io.*;
import java.util.*;

public class GenerateCutoffRanking {
    public static void main(String[] args) throws IOException {
        // Expect results.csv in working directory
        File csv = new File("results.csv");
        if (!csv.exists()) {
            System.err.println("[ERROR] results.csv not found.");
            return;
        }
        // Map: distribution -> N -> list of Record
        Map<String, Map<Integer, List<Record>>> data = new HashMap<>();
        try (BufferedReader br = new BufferedReader(new FileReader(csv))) {
            String line = br.readLine(); // header
            if (line == null) return;
            while ((line = br.readLine()) != null) {
                // Expected columns: distribution,N,cutoff,mean,median,stddev,min,max
                String[] parts = line.split(",");
                if (parts.length < 5) continue;
                String dist = parts[0];
                int n = Integer.parseInt(parts[1]);
                int cutoff = Integer.parseInt(parts[2]);
                double mean = Double.parseDouble(parts[3]);
                Record r = new Record(cutoff, mean);
                data.computeIfAbsent(dist, k -> new HashMap<>())
                    .computeIfAbsent(n, k -> new ArrayList<>())
                    .add(r);
            }
        }
        // For each distribution, generate ranking CSV
        for (String dist : data.keySet()) {
            Map<Integer, List<Record>> perN = data.get(dist);
            // Determine all N values sorted
            List<Integer> nList = new ArrayList<>(perN.keySet());
            Collections.sort(nList);
            // Prepare rows: rank 1..100
            int maxRank = 100;
            List<String[]> rows = new ArrayList<>();
            for (int rank = 0; rank < maxRank; rank++) {
                String[] row = new String[nList.size() + 1]; // first column rank label
                row[0] = String.valueOf(rank + 1);
                rows.add(row);
            }
            for (int col = 0; col < nList.size(); col++) {
                int n = nList.get(col);
                List<Record> list = perN.get(n);
                // sort by mean ascending
                list.sort(Comparator.comparingDouble(r -> r.mean));
                for (int rank = 0; rank < maxRank; rank++) {
                    String val = "";
                    if (rank < list.size()) {
                        val = String.valueOf(list.get(rank).cutoff);
                    }
                    rows.get(rank)[col + 1] = val;
                }
            }
            // Write CSV
            String fileName = "ranking_" + dist + ".csv";
            try (PrintWriter pw = new PrintWriter(new FileWriter(fileName))) {
                // header row
                StringBuilder header = new StringBuilder("Rank");
                for (int n : nList) {
                    header.append(",").append(n);
                }
                pw.println(header.toString());
                // data rows
                for (String[] row : rows) {
                    pw.println(String.join(",", row));
                }
            }
        }
    }
    private static class Record {
        int cutoff;
        double mean;
        Record(int cutoff, double mean) {
            this.cutoff = cutoff;
            this.mean = mean;
        }
    }
}
