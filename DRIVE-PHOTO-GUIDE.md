# SBRT Photo & Website Update Mini-Jobs (Google Drive Guide)

All conference albums, event photographs, and Capsid Council portraits are connected directly to **`SBRT Website Media`** under `phageforlifeai@gmail.com`.

## Folder Directory (Already Linked & Shared)

| Website Section | Folder Name | Direct Link |
|---|---|---|
| **Root Media Vault** | `SBRT Website Media` | [Open Folder](https://drive.google.com/drive/folders/1iGfUK7V7UUrP9iQFhXSHerf1tT9rkA6R) |
| **Capsid Council Portraits** | `01_Capsid_Council_Portraits` | [Open Folder](https://drive.google.com/drive/folders/1fbnFbAsiceglDjOUFAcnipWa4-2xZGt1) |
| **8th ICBRAR · Nagpur (Upcoming)** | `02_ICBRAR_8th_Nagpur_Upcoming` | [Open Folder](https://drive.google.com/drive/folders/1nDw_S867ePHp5zYSQodjWp9OCSP0Ieu6) |
| **7th ICBRAR · Hisar (2026)** | `03_ICBRAR_7th_Hisar_2026` | [Open Folder](https://drive.google.com/drive/folders/15G2kFKteylmosgB_ZUMiMcc2STzl9Uq2) |
| **6th ICBRAR · Varanasi (2025)** | `04_ICBRAR_6th_Varanasi_2025` | [Open Folder](https://drive.google.com/drive/folders/1Fm2Ok5WAw-ybjvoIVdmYEWzlORiai4HI) |
| **5th ICBRAR · Mumbai (2024)** | `05_ICBRAR_5th_Mumbai_2024` | [Open Folder](https://drive.google.com/drive/folders/1C8SsUWvJl7-t1oI4dLpmuY3hfiR8Pkkx) |
| **4th ICBRAR · Chennai (2023)** | `06_ICBRAR_4th_Chennai_2023` | [Open Folder](https://drive.google.com/drive/folders/1Jj752-09RUkgNoEoqak3TnOvALdYiEOL) |
| **1st–3rd ICBRAR Archives** | `07_ICBRAR_1st_to_3rd_Archives` | [Open Folder](https://drive.google.com/drive/folders/1K-qxVitWJLuEMStc-AuYVMEez_edSz92) |
| **Workshops, Awards & Events** | `08_Major_Events_Workshops_Awards` | [Open Folder](https://drive.google.com/drive/folders/1XpkW-jB6hImhpXjQVC1OJGht036equJn) |

Previously linked historical albums (kept active):
- **ICBRAR 2025 Archive**: https://drive.google.com/drive/folders/1k5RZMZ4O2byna1vwzQuFpcBBZy74o5gk
- **ICBRAR 2023 Archive**: https://drive.google.com/drive/folders/1460JpLG37kZrbIfILMqDt1LzKnjF1XEb

---

## 30-Second Mini Jobs

1. **Add conference or workshop photographs**: Open the matching `02_ICBRAR...` to `08_Major_Events...` folder above and drag-and-drop JPG/PNG/WebP photos in. Every edition card on **`icbrar.html`** and **`gallery.html`** has an interactive **Live Drive Folder Grid** toggle so visitors see newly uploaded photos immediately without editing code.
2. **Add or replace a Capsid Council portrait**: Drop a square headshot into `01_Capsid_Council_Portraits`, right-click -> **Copy link**, and paste that Drive link into the `Photo` column of the Council Google Sheet (the site converts `/file/d/.../view` links into fast thumbnails automatically).
3. **Optional live native gallery grid**: Deploy [`scripts/sbrt-drive-media-webapp.gs`](scripts/sbrt-drive-media-webapp.gs) in Apps Script and set `window.SBRT_DRIVE_MEDIA_APP = "<your-exec-url>"` to populate native HTML cards dynamically alongside the Drive folder grid.
