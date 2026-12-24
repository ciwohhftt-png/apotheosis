# CI Rilis — Apotheosis

APK rilis ditandatangani **keystore rilis pribadi** pemilik proyek. Keystore dan
password-nya **tidak pernah** masuk repo. CI mengambilnya dari GitHub Secrets.

> ⚠️ **Hilang keystore/password = tidak bisa update aplikasi lagi selamanya.**
> Android hanya menerima update yang ditandatangani kunci yang sama. Simpan
> backup keystore + password di tempat pribadi yang aman (mis. folder pribadi
> Google Drive), jangan dibagikan ke siapa pun.

Catatan transisi: APK lama (≤0.7.0) ditandatangani kunci debug. APK rilis
pertama (0.7.1) tanda tangannya berubah, jadi pengguna lama harus **uninstall
sekali** lalu pasang APK rilis — data lokal (watchlist, gambar, alert, layout)
ikut hilang. Update sesudahnya normal menimpa seperti biasa.

## Langkah Gehe (sekali saja)

### 1. Buat 4 GitHub Secrets

Repo `ciwohhftt-png/apotheosis` → **Settings** → **Secrets and variables** →
**Actions** → **New repository secret**, buat empat ini:

| Nama secret | Isi |
|---|---|
| `APO_KEYSTORE_BASE64` | isi file keystore rilis yang di-encode base64 satu baris |
| `APO_KEYSTORE_PASSWORD` | password keystore |
| `APO_KEY_ALIAS` | `apotheosis` |
| `APO_KEY_PASSWORD` | password kunci (sama dengan password keystore) |

Nilai base64 + password diberikan Ra lewat jalur pribadi (folder backup),
**jangan** ditempel ke chat publik/repo/file mana pun.

### 2. Tambah workflow rilis

Buat file `.github/workflows/release.yml` di repo (GitHub → Add file →
Create new file), isi persis seperti blok di bawah, commit ke `main`.

```yaml
name: Build APK Rilis
on: [workflow_dispatch]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - uses: gradle/actions/setup-gradle@v4
        with: { gradle-version: '8.9' }
      - name: Decode keystore rilis dari secret
        env:
          APO_KEYSTORE_BASE64: ${{ secrets.APO_KEYSTORE_BASE64 }}
        run: |
          echo "$APO_KEYSTORE_BASE64" | base64 -d > "$RUNNER_TEMP/apotheosis-release.keystore"
          chmod 600 "$RUNNER_TEMP/apotheosis-release.keystore"
      - name: Build APK rilis
        env:
          APO_KEYSTORE_PATH: ${{ runner.temp }}/apotheosis-release.keystore
          APO_KEYSTORE_PASSWORD: ${{ secrets.APO_KEYSTORE_PASSWORD }}
          APO_KEY_ALIAS: ${{ secrets.APO_KEY_ALIAS }}
          APO_KEY_PASSWORD: ${{ secrets.APO_KEY_PASSWORD }}
        run: gradle assembleRelease --no-daemon
      - name: Hapus keystore dari runner
        if: always()
        run: rm -f "$RUNNER_TEMP/apotheosis-release.keystore"
      - uses: actions/upload-artifact@v4
        with: { name: apotheosis-release-apk, path: app/build/outputs/apk/release/app-release.apk }
```

### 3. Jalankan

Tab **Actions** → **Build APK Rilis** → **Run workflow**. Selesai → artifact
**apotheosis-release-apk** berisi `app-release.apk` siap dibagikan.

## Build rilis lokal (opsional)

Buat `keystore.properties` di root proyek (sudah di-.gitignore, jangan commit):

```properties
storeFile=/path/ke/apotheosis-release.keystore
storePassword=...
keyAlias=apotheosis
keyPassword=...
```

Lalu `gradle assembleRelease`. Tanpa kredensial, build rilis sengaja gagal —
tidak akan diam-diam jatuh ke kunci debug.

Minify/shrink sengaja mati (aplikasi WebView + JS, belum dites penuh dengan R8).
