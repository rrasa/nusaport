# NUSAPORT — Maritime Intelligence

[Buka dashboard](https://nusaport-rrasa.vercel.app/) · [Notebook Kaggle](https://www.kaggle.com/code/rasyasamrid/nusaport-indonesia-port-calls-and-vessel-simulation) · [Notebook lokal](nusaport.ipynb)

Bagaimana pola kunjungan kapal di 20 pelabuhan Indonesia? Peta ini memisahkan data aktivitas historis dari simulasi pergerakan kapal, muatan dan keterlambatan. Tanjung Priok dan Surabaya mencatat 1.437 dari 3.544 kunjungan dalam sampel Desember 2025.

![Tampilan peta dan statistik NUSAPORT](dashboard.png)

## Menjalankan dashboard

Buka index.html di browser. Aplikasi berjalan offline. Pilih rentang waktu di kanan atas untuk mengganti statistik dan kepadatan. Geser peta, gunakan tombol zoom, atau pilih penanda dan baris daftar. Pada mode jaringan, titik emas membuka muatan per koridor.

## Asal data

- [IMF PortWatch](https://portwatch.imf.org/) melalui [HDX, CSV Indonesia](https://data.humdata.org/dataset/2c0f31be-3561-41c8-acce-b868ef40c868/resource/a7e64ed3-14b0-4ba9-9d6a-b593ba0ab14b/download/indonesia-daily-port-activity-data-and-shipment-estimates.csv). Sampel tetap 20 pelabuhan, 620 observasi pelabuhan-hari Desember 2025, 3.544 kunjungan. Bukan total nasional. Kepadatan memakai volume kunjungan sebagai pendekatan aktivitas. Koordinat perkiraan. Periode 7 dan 14 hari berakhir 31 Desember. Hanya grafik ringkasan dan statistik kunjungan yang mengikuti filter. DBSCAN tetap menggunakan satu bulan.
- [Natural Earth](https://www.naturalearthdata.com/) melalui [world-atlas](https://cdn.jsdelivr.net/npm/world-atlas@2/land-10m.json), geometri daratan 1:10 juta. Font Manrope berlisensi OFL.
- Simulasi 72 kapal dan 24 koridor. Nama, rute, waktu animasi, deviasi dan muatan fiktif. Ketebalan jalur menunjukkan muatan gabungan dua arah. Tidak menggunakan transaksi BPS, data MarineCadastre atau posisi AIS individual. Jangan gunakan untuk navigasi maupun operasi pelabuhan.

## Model dan reproduksi

Gunakan Python 3.13 dengan numpy, scipy, scikit-learn dan xgboost. Unduh CSV di atas sebagai ports.csv dan peta sebagai land-10m.json. Jalankan dari folder ini.

~~~sh
python -m pip install numpy scipy scikit-learn xgboost
python build.py ports.csv
python coast.py land-10m.json
~~~

build.py menyimpan data dan hasil model di data.js. coast.py menulis land.js. Pembaruan sumber atau versi pustaka dapat mengubah hasil.

- DBSCAN membandingkan log1p rerata dan simpangan baku jumlah kunjungan harian (eps 0,32 dan min_samples 3). Hasil satu kelompok dan tujuh titik di luar kelompok pada sampel ini. Tidak ada klaim bahwa titik tersebut bermasalah.
- XGBoost mempelajari rumus sintetis untuk keterlambatan pada sisa 120 mil laut. Fitur mencakup kecepatan aktual dan rencana, deviasi, serta aktivitas tujuan. Uji 1.000 skenario terpisah setelah pelatihan 5.000 skenario dari generator sama, seed 29. MAE sekitar 0,43 jam hanya menggambarkan simulasi. Perlu pasangan ETA terjadwal dan kedatangan aktual serta uji temporal untuk validasi lapangan.
- Isolation Forest mendeteksi kombinasi tidak lazim antara deviasi lintasan dan selisih kecepatan dengan contamination 0,025. Deviasi adalah input skenario, tidak diukur dari posisi animasi. Status anomali diutamakan jika prediksi keterlambatan juga ≥ 2 jam. Belum ada label insiden aktual.
