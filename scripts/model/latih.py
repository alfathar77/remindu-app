"""Latih XGBoost: prediksi jam dari tugas terbit sampai unggahan berhasil pertama.
Jalankan: python scripts/model/latih.py dataset.xlsx"""
import json, sys
import numpy as np, pandas as pd, xgboost as xgb

x = pd.read_excel(sys.argv[1], sheet_name=None)
d = x["Penugasan"].merge(x["Tugas"], on="id_tugas", validate="m:1")
u = x["Pengumpulan"]
pertama = u[u.hasil == "Berhasil"].groupby("id_penugasan").waktu_unggah.min()
d["unggah"] = d.id_penugasan.map(pertama)
d["jam"] = (d.unggah - d.waktu_terbit).dt.total_seconds() / 3600
d["tersedia"] = (d.tenggat - d.waktu_terbit).dt.total_seconds() / 3600
jenis = pd.get_dummies(d.jenis, prefix="jenis", dtype=int)
X = pd.concat([d[["tersedia", "estimasi_jam", "tugas_lain"]], jenis], axis=1)

def periode(awal, akhir):
    return (d.waktu_terbit >= awal) & (d.waktu_terbit < akhir)

# Target hanya dipakai bila sudah diketahui pada batas periodenya.
latih = periode("2025-01-01", "2026-09-01") & (d.unggah < "2026-09-01")
uji = periode("2026-09-01", "2026-12-01") & (d.unggah < "2026-12-01")
demo = periode("2026-12-01", "2027-01-01")
assert latih.sum() and uji.sum() and not (latih & uji).any()

m = xgb.XGBRegressor(n_estimators=200, max_depth=3, learning_rate=0.05, random_state=42)
m.fit(X[latih], d.jam[latih])

def ukur(y, p):
    e = p - y
    return dict(mae=float(np.abs(e).mean()), rmse=float(np.sqrt((e**2).mean())),
                mape=float((np.abs(e[y > 0]) / y[y > 0]).mean() * 100),
                r2=float(1 - (e**2).sum() / ((y - y.mean())**2).sum()))

p = pd.Series(m.predict(X), index=d.index)
baris = [dict(id=r.id_penugasan, tugas=r.id_tugas, set="uji" if uji[i] else "demo",
              prediksi=round(float(p[i]), 2),
              aktual=None if pd.isna(r.jam) else round(float(r.jam), 2))
         for i, r in d.iterrows() if uji[i] or demo[i]]
hasil = dict(n=dict(latih=int(latih.sum()), uji=int(uji.sum()), demo=int(demo.sum())),
             model=ukur(d.jam[uji], p[uji]),
             median=ukur(d.jam[uji], pd.Series(d.jam[latih].median(), index=d.index[uji])),
             baris=baris)
json.dump(hasil, open("src/data/prediksi.json", "w"), separators=(",", ":"))
print({k: hasil[k] for k in ("n", "model", "median")})
