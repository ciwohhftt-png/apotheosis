package id.apotheosis.app;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.DownloadListener;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Satu Activity + satu WebView. Halaman dimuat dari origin palsu https://apotheosis.local/ yang dilayani
 * shouldInterceptRequest lewat {@link Gateway}: aset dari assets/www, /x/&lt;alias&gt;/... jadi proxy native
 * ke Bybit/Bitget (host lain diblok). WebSocket jalan langsung dari JS ke exchange.
 */
public class MainActivity extends Activity {
    private static final String START_URL = "https://" + Gateway.HOST + "/";
    private static final int BG_DARK = 0xFF000000;
    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_WRITE_DOWNLOAD = 1002;
    /** Batas data unduhan lewat bridge (base64 ~48 MB data mentah); backup/screenshot jauh di bawah ini. */
    private static final int MAX_DOWNLOAD_B64 = 67_108_864;

    private FrameLayout root;
    private WebView web;
    private Gateway gateway;
    private ValueCallback<Uri[]> fileCallback;
    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;
    private byte[] pendingDownload;
    private String pendingName;
    private String pendingMime;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        gateway = new Gateway(new Gateway.Assets() {
            @Override
            public java.io.InputStream open(String path) throws IOException {
                return getAssets().open("www/" + path);
            }
        }, Gateway.defaultUpstreams());
        root = new FrameLayout(this);
        root.setBackgroundColor(BG_DARK);
        setContentView(root);
        // Tanpa BuildConfig: build debug = debuggable, jadi chrome://inspect hanya aktif di APK debug.
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        createWebView();
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void createWebView() {
        WebView w = new WebView(this);
        w.setBackgroundColor(BG_DARK);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setVerticalScrollBarEnabled(false);
        w.setHorizontalScrollBarEnabled(false);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSafeBrowsingEnabled(true); // perlindungan phishing/malware WebView tetap aktif
        s.setGeolocationEnabled(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        // Wajib untuk mode Laptop (viewport lebar 1280 dari <meta viewport>); mode Phone tetap width=device-width.
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        w.addJavascriptInterface(new Bridge(), "ApoAndroid");
        w.setWebViewClient(new Client());
        // WebChromeClient: file-chooser restore, fullscreen, izin web, dan dialog JS bawaan
        // (prompt nama layout) -- tanpa ini ketiganya diam/tidak jalan di WebView.
        w.setWebChromeClient(new Chrome());
        w.setDownloadListener(new Downloader());
        root.addView(w, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        web = w;
        w.loadUrl(START_URL);
    }

    private void rebuildWebView() {
        hideCustomView(false);
        cancelFileChooser();
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        createWebView();
    }

    private void cancelFileChooser() {
        if (fileCallback != null) {
            ValueCallback<Uri[]> cb = fileCallback;
            fileCallback = null;
            cb.onReceiveValue(null);
        }
    }

    /* --------------------------- siklus hidup --------------------------- */

    @Override
    protected void onStart() {
        super.onStart();
        if (web != null) {
            web.resumeTimers();
            web.onResume();
        }
    }

    @Override
    protected void onStop() {
        if (web != null) {
            web.onPause();
            web.pauseTimers();
        }
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        hideCustomView(false);
        cancelFileChooser();
        pendingDownload = null;
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Back: tutup sheet/halaman di web dulu (window.__apoBack() == true), lalu riwayat WebView, terakhir keluar. */
    private boolean backBusy = false;

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (customView != null) { // fullscreen (video): Back keluar fullscreen dulu
            hideCustomView(true);
            return;
        }
        if (backBusy) return; // Back dobel cepat: jangan tutup sheet lalu finish dari callback kedua
        if (web == null) {
            super.onBackPressed();
            return;
        }
        backBusy = true;
        web.evaluateJavascript(
                "(function(){try{return typeof window.__apoBack==='function'&&window.__apoBack()===true}catch(e){return false}})()",
                new android.webkit.ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        backBusy = false;
                        if ("true".equals(value)) return;
                        if (web != null && web.canGoBack()) web.goBack();
                        else finish();
                    }
                });
    }

    /* --------------------------- bar sistem --------------------------- */

    /** lightBars = true -> bar terang (tema terang) -> ikon bar gelap. */
    @SuppressWarnings("deprecation")
    private void applyBars(int argb, boolean lightBars) {
        Window win = getWindow();
        win.setStatusBarColor(argb);
        win.setNavigationBarColor(argb);
        root.setBackgroundColor(argb);
        if (web != null) web.setBackgroundColor(argb);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = win.getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(lightBars ? mask : 0, mask);
            }
        } else {
            View d = win.getDecorView();
            int mask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            int f = d.getSystemUiVisibility();
            d.setSystemUiVisibility(lightBars ? (f | mask) : (f & ~mask));
        }
    }

    @SuppressWarnings("deprecation")
    private void applyRecording(boolean on) {
        Window win = getWindow();
        if (on) win.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else win.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams lp = win.getAttributes();
        lp.preferredDisplayModeId = 0;
        if (on) {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode now = d.getMode();
            float best = now.getRefreshRate();
            for (Display.Mode m : d.getSupportedModes()) {
                if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight()
                        && m.getRefreshRate() > best) {
                    best = m.getRefreshRate();
                    lp.preferredDisplayModeId = m.getModeId();
                }
            }
        }
        win.setAttributes(lp);
    }

    private void launchExternal(Uri u) {
        String sc = u.getScheme();
        if (sc == null || !(sc.equalsIgnoreCase("https") || sc.equalsIgnoreCase("http"))) return;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (ActivityNotFoundException ignored) {
            // tidak ada browser: abaikan
        }
    }

    private static String header(Map<String, String> h, String name) {
        if (h == null) return null;
        for (Map.Entry<String, String> e : h.entrySet()) {
            if (name.equalsIgnoreCase(e.getKey())) return e.getValue();
        }
        return null;
    }

    /* ------------------- hasil activity / izin ------------------- */

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE_CHOOSER) {
            ValueCallback<Uri[]> cb = fileCallback;
            fileCallback = null;
            // parseResult: null bila batal; menangani pilihan tunggal maupun banyak (ClipData).
            if (cb != null) cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == REQ_WRITE_DOWNLOAD) {
            byte[] data = pendingDownload;
            String name = pendingName;
            String mime = pendingMime;
            pendingDownload = null;
            pendingName = null;
            pendingMime = null;
            if (data != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                writeLegacyDownload(data, name, mime);
            } else if (data != null) {
                toast("Izin penyimpanan ditolak, file tidak disimpan.");
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show();
            }
        });
    }

    /* --------------------------- fullscreen --------------------------- */

    private void showCustomView(View view, WebChromeClient.CustomViewCallback callback) {
        if (customView != null) {
            callback.onCustomViewHidden();
            return;
        }
        customView = view;
        customCallback = callback;
        if (web != null) web.setVisibility(View.GONE);
        root.addView(view, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setSystemBarsHidden(true);
    }

    private void hideCustomView(boolean notify) {
        if (customView == null) return;
        root.removeView(customView);
        customView = null;
        if (web != null) web.setVisibility(View.VISIBLE);
        setSystemBarsHidden(false);
        WebChromeClient.CustomViewCallback cb = customCallback;
        customCallback = null;
        if (notify && cb != null) cb.onCustomViewHidden();
    }

    @SuppressWarnings("deprecation")
    private void setSystemBarsHidden(boolean hide) {
        Window win = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = win.getInsetsController();
            if (c == null) return;
            if (hide) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            } else {
                c.show(WindowInsets.Type.systemBars());
            }
        } else {
            View d = win.getDecorView();
            int mask = View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
            int f = d.getSystemUiVisibility();
            d.setSystemUiVisibility(hide ? (f | mask) : (f & ~mask));
        }
    }

    /* --------------------------- unduhan --------------------------- */

    /**
     * Klik {@code <a download>} blob:/data: (backup JSON, screenshot, video cadangan) ditangkap di
     * halaman: DownloadManager tidak bisa mengambil blob:, dan DownloadListener tidak selalu
     * terpanggil untuk blob. Data dikirim base64 ke Bridge.saveDownload dengan nama file aslinya.
     * Diinjeksi dari Android (onPageFinished) supaya web tidak perlu diubah.
     */
    private static final String DOWNLOAD_HOOK_JS =
            "(function(){if(window.__apoDlHook)return;window.__apoDlHook=1;"
            + "document.addEventListener('click',function(e){try{"
            + "var t=e.target;var a=t&&t.closest?t.closest('a[download]'):null;if(!a)return;"
            + "var href=a.href||'';if(href.indexOf('blob:')!==0&&href.indexOf('data:')!==0)return;"
            + "e.preventDefault();var name=a.getAttribute('download')||'';"
            + "fetch(href).then(function(r){return r.blob()}).then(function(b){"
            + "if(b.size>50331648){window.ApoAndroid.saveDownload('',name,b.type||'');return;}"
            + "var fr=new FileReader();"
            + "fr.onload=function(){var s=String(fr.result||'');var i=s.indexOf(',');"
            + "window.ApoAndroid.saveDownload(i>=0?s.substring(i+1):'',name,b.type||'');};"
            + "fr.onerror=function(){window.ApoAndroid.saveDownload('',name,b.type||'');};"
            + "fr.readAsDataURL(b);})"
            + ".catch(function(){window.ApoAndroid.saveDownload('',name,'');});"
            + "}catch(err){}},true);})()";

    private static String extForMime(String mime) {
        if (mime == null) return null;
        String m = mime.toLowerCase(Locale.ROOT);
        int semi = m.indexOf(';');
        if (semi >= 0) m = m.substring(0, semi).trim();
        if (m.equals("application/json")) return "json";
        if (m.equals("image/png")) return "png";
        if (m.equals("image/jpeg")) return "jpg";
        if (m.equals("video/mp4")) return "mp4";
        if (m.equals("text/plain")) return "txt";
        return null;
    }

    private static String mimeForExt(String ext) {
        if (ext == null) return null;
        String e = ext.toLowerCase(Locale.ROOT);
        if (e.equals("json")) return "application/json";
        if (e.equals("png")) return "image/png";
        if (e.equals("jpg") || e.equals("jpeg")) return "image/jpeg";
        if (e.equals("mp4")) return "video/mp4";
        if (e.equals("txt")) return "text/plain";
        return null;
    }

    /** Hanya jenis file yang memang dihasilkan app; selain itu ditolak (bukan disimpan diam-diam). */
    private static String normalizeMime(String mime, String name) {
        if (mime != null) {
            String m = mime.toLowerCase(Locale.ROOT);
            int semi = m.indexOf(';');
            if (semi >= 0) m = m.substring(0, semi).trim();
            if (extForMime(m) != null) return m;
            if (!m.isEmpty() && !m.equals("application/octet-stream")) return null;
        }
        if (name != null) {
            int dot = name.lastIndexOf('.');
            if (dot >= 0) return mimeForExt(name.substring(dot + 1));
        }
        return null;
    }

    /** Nama file polos yang aman: tanpa folder, tanpa karakter aneh, ekstensi sesuai jenisnya. */
    private static String safeName(String raw, String mime) {
        String ext = extForMime(mime);
        String name = raw == null ? "" : raw.trim();
        int slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        if (slash >= 0) name = name.substring(slash + 1);
        name = name.replaceAll("[^A-Za-z0-9._-]", "_");
        while (name.startsWith(".")) name = name.substring(1);
        int dot = name.lastIndexOf('.');
        String curExt = dot > 0 ? name.substring(dot + 1) : null;
        if (mimeForExt(curExt) == null) {
            String base = dot > 0 ? name.substring(0, dot) : name;
            if (base.isEmpty()) base = "apotheosis";
            name = base + "." + (ext == null ? "txt" : ext);
            dot = name.lastIndexOf('.');
        }
        if (name.length() > 120) {
            String keep = name.substring(dot);
            name = name.substring(0, 120 - keep.length()) + keep;
        }
        return name;
    }

    /** Simpan byte unduhan ke Downloads/Apotheosis. Boleh dipanggil dari thread mana pun. */
    private void saveDownloadBytes(final byte[] data, String rawName, String rawMime) {
        final String mime = normalizeMime(rawMime, rawName);
        if (mime == null) {
            toast("Jenis file ini tidak didukung untuk diunduh.");
            return;
        }
        final String name = safeName(rawName, mime);
        if (Build.VERSION.SDK_INT >= 29) {
            writeMediaStoreDownload(data, name, mime);
        } else if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                == PackageManager.PERMISSION_GRANTED) {
            writeLegacyDownload(data, name, mime);
        } else {
            // Android 8-9: folder Downloads publik butuh izin runtime (manifest maxSdk 28).
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingDownload = data;
                    pendingName = name;
                    pendingMime = mime;
                    requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE},
                            REQ_WRITE_DOWNLOAD);
                }
            });
        }
    }

    /** Android 10+: MediaStore Downloads, tanpa izin penyimpanan. */
    private void writeMediaStoreDownload(final byte[] data, final String name, final String mime) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, "Download/Apotheosis");
                v.put(MediaStore.Downloads.IS_PENDING, 1);
                Uri uri = null;
                try {
                    uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) throw new IOException("insert");
                    try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                        if (out == null) throw new IOException("stream");
                        out.write(data);
                    }
                    v.clear();
                    v.put(MediaStore.Downloads.IS_PENDING, 0);
                    getContentResolver().update(uri, v, null, null);
                    toast("Tersimpan di Downloads/Apotheosis/" + name);
                } catch (IOException | RuntimeException e) {
                    if (uri != null) getContentResolver().delete(uri, null, null);
                    toast("Gagal menyimpan " + name + " ke Downloads.");
                }
            }
        }).start();
    }

    /** Android 8-9 (izin sudah diberikan): file langsung di Downloads/Apotheosis publik. */
    @SuppressWarnings("deprecation")
    private void writeLegacyDownload(final byte[] data, final String name, final String mime) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File dir = new File(
                            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                            "Apotheosis");
                    if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("mkdir");
                    File f = new File(dir, name);
                    int dot = name.lastIndexOf('.');
                    String base = dot > 0 ? name.substring(0, dot) : name;
                    String ext = dot > 0 ? name.substring(dot) : "";
                    for (int i = 1; f.exists(); i++) f = new File(dir, base + " (" + i + ")" + ext);
                    try (FileOutputStream out = new FileOutputStream(f)) {
                        out.write(data);
                    }
                    MediaScannerConnection.scanFile(MainActivity.this,
                            new String[] {f.getAbsolutePath()}, new String[] {mime}, null);
                    toast("Tersimpan di Downloads/Apotheosis/" + f.getName());
                } catch (IOException | RuntimeException e) {
                    toast("Gagal menyimpan " + name + " ke Downloads.");
                }
            }
        }).start();
    }

    /** Fallback bila DownloadListener terpanggil untuk blob: milik origin kita sendiri. */
    private void fetchBlobToBridge(String url, String name, String mime) {
        if (web == null) return;
        String js = "(function(){var name=" + JSONObject.quote(name == null ? "" : name)
                + ",mime=" + JSONObject.quote(mime == null ? "" : mime) + ";"
                + "fetch(" + JSONObject.quote(url) + ").then(function(r){return r.blob()}).then(function(b){"
                + "if(b.size>50331648){window.ApoAndroid.saveDownload('',name,b.type||mime);return;}"
                + "var fr=new FileReader();"
                + "fr.onload=function(){var s=String(fr.result||'');var i=s.indexOf(',');"
                + "window.ApoAndroid.saveDownload(i>=0?s.substring(i+1):'',name,b.type||mime);};"
                + "fr.onerror=function(){window.ApoAndroid.saveDownload('',name,mime);};"
                + "fr.readAsDataURL(b);})"
                + ".catch(function(){window.ApoAndroid.saveDownload('',name,mime);});})()";
        web.evaluateJavascript(js, null);
    }

    private void saveDataUrl(final String url, final String mimeType) {
        int comma = url.indexOf(',');
        if (comma < 0 || url.length() > MAX_DOWNLOAD_B64 + 1024) {
            toast("Unduhan gagal atau terlalu besar (maks 48 MB).");
            return;
        }
        final String head = url.substring(5, comma).toLowerCase(Locale.ROOT);
        final String payload = url.substring(comma + 1);
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    byte[] data;
                    if (head.endsWith(";base64")) {
                        data = Base64.decode(payload, Base64.DEFAULT);
                    } else {
                        data = Uri.decode(payload).getBytes(StandardCharsets.UTF_8);
                    }
                    String mime = mimeType;
                    int semi = head.indexOf(';');
                    String headMime = semi >= 0 ? head.substring(0, semi) : head;
                    if (!headMime.isEmpty()) mime = headMime;
                    saveDownloadBytes(data, null, mime);
                } catch (IllegalArgumentException e) {
                    toast("Unduhan gagal dibaca.");
                }
            }
        }).start();
    }

    private final class Downloader implements DownloadListener {
        @Override
        public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                    String mimeType, long contentLength) {
            if (url == null) return;
            String lower = url.toLowerCase(Locale.ROOT);
            if (lower.startsWith("blob:")) {
                if (url.startsWith("blob:https://" + Gateway.HOST + "/")) {
                    fetchBlobToBridge(url, URLUtil.guessFileName(url, contentDisposition, mimeType), mimeType);
                } else {
                    toast("Unduhan dari sumber ini tidak didukung.");
                }
                return;
            }
            if (lower.startsWith("data:")) {
                saveDataUrl(url, mimeType);
                return;
            }
            Uri u = Uri.parse(url);
            if (!"https".equalsIgnoreCase(u.getScheme()) || Gateway.isOwn(u.getScheme(), u.getHost())) {
                // Origin lokal dilayani Gateway (bukan server sungguhan) dan http diblok cleartext.
                toast("Unduhan dari alamat ini tidak didukung.");
                return;
            }
            String name = safeName(URLUtil.guessFileName(url, contentDisposition, mimeType), mimeType);
            String mime = normalizeMime(mimeType, name);
            if (mime == null) {
                toast("Jenis file ini tidak didukung untuk diunduh.");
                return;
            }
            try {
                DownloadManager.Request req = new DownloadManager.Request(u);
                req.setMimeType(mime);
                req.setTitle(name);
                req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "Apotheosis/" + name);
                if (userAgent != null && userAgent.length() <= 300
                        && userAgent.indexOf('\r') < 0 && userAgent.indexOf('\n') < 0) {
                    req.addRequestHeader("User-Agent", userAgent);
                }
                DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (dm == null) throw new IllegalStateException("download manager");
                dm.enqueue(req);
                toast("Mengunduh " + name + " ke Downloads/Apotheosis");
            } catch (RuntimeException e) {
                toast("Gagal memulai unduhan " + name + ".");
            }
        }
    }

    /* --------------------------- WebChromeClient --------------------------- */

    private final class Chrome extends WebChromeClient {
        /** Pilih file restore (<input type=file>): pemilih file sistem, hasil dikembalikan ke halaman. */
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                         FileChooserParams params) {
            cancelFileChooser(); // callback lama wajib dijawab null, kalau tidak input file macet
            fileCallback = callback;
            Intent intent;
            try {
                intent = params.createIntent();
            } catch (RuntimeException e) {
                intent = new Intent(Intent.ACTION_GET_CONTENT)
                        .setType("*/*")
                        .addCategory(Intent.CATEGORY_OPENABLE);
            }
            try {
                startActivityForResult(Intent.createChooser(intent, "Pilih file"), REQ_FILE_CHOOSER);
            } catch (ActivityNotFoundException e) {
                cancelFileChooser();
                toast("Tidak ada aplikasi pemilih file di perangkat ini.");
            }
            return true;
        }

        @Override
        public void onShowCustomView(View view, CustomViewCallback callback) {
            showCustomView(view, callback);
        }

        @Override
        public void onHideCustomView() {
            hideCustomView(true);
        }

        /** App tidak memakai kamera/mikrofon/DRM: tolak eksplisit supaya JS tidak menggantung. */
        @Override
        public void onPermissionRequest(PermissionRequest request) {
            request.deny();
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin,
                                                       GeolocationPermissions.Callback callback) {
            callback.invoke(origin, false, false);
        }
        // onJsAlert/onJsConfirm/onJsPrompt sengaja tidak di-override: dialog bawaan WebView
        // (mis. prompt nama layout) tampil apa adanya.
    }

    /* --------------------------- WebView --------------------------- */

    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            try {
                Uri u = req.getUrl();
                Gateway.Result g = gateway.handle(req.getMethod(), u.getScheme(), u.getHost(), u.getPort(),
                        u.getEncodedPath(), u.getEncodedQuery(), header(req.getRequestHeaders(), "User-Agent"));
                if (g == null) return null;
                return new WebResourceResponse(g.mime, g.charset, g.status, g.reason, g.headers, g.body);
            } catch (Exception e) {
                return new WebResourceResponse("application/json", "utf-8", 500, "Internal Error",
                        new HashMap<String, String>(),
                        new ByteArrayInputStream("{\"error\":\"internal\"}".getBytes(StandardCharsets.UTF_8)));
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            Uri u = Uri.parse(url);
            if (Gateway.isOwn(u.getScheme(), u.getHost())) {
                view.evaluateJavascript(DOWNLOAD_HOOK_JS, null);
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (Gateway.isOwn(u.getScheme(), u.getHost())) return false;
            launchExternal(u);
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Proses render mati (memori habis / crash): bangun WebView baru, jangan biarkan app ikut mati.
            root.post(new Runnable() {
                @Override
                public void run() {
                    rebuildWebView();
                }
            });
            return true;
        }
    }

    /** window.ApoAndroid (hanya untuk halaman kita sendiri; navigasi ke host lain dibuka di browser luar). */
    public final class Bridge {
        /** argb: warna bar (int ARGB bertanda dari JS); lightBars: true di tema terang (ikon bar jadi gelap). */
        @JavascriptInterface
        public void setBars(final int argb, final boolean lightBars) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applyBars(argb, lightBars);
                }
            });
        }

        /** true = kunci landscape, false = ikuti sensor/pengaturan sistem. */
        @JavascriptInterface
        public void setLandscape(final boolean land) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    setRequestedOrientation(land
                            ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                            : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                }
            });
        }

        /** PNG base64 -> cache, lalu sheet bagikan Android (simpan ke galeri / kirim). false = gagal. */
        @JavascriptInterface
        public boolean saveImage(String base64, String name) {
            // Android 10+: MediaStore tanpa izin penyimpanan; versi lama -> false (web memakai shareImage)
            if (Build.VERSION.SDK_INT < 29 || base64 == null || base64.length() > 48_000_000 || !ShotProvider.valid(name)) return false;
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Apotheosis");
            v.put(MediaStore.Images.Media.IS_PENDING, 1);
            Uri uri = null;
            try {
                uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return false;
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    if (out == null) throw new IOException("stream");
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                v.clear();
                v.put(MediaStore.Images.Media.IS_PENDING, 0);
                getContentResolver().update(uri, v, null, null);
                return true;
            } catch (IOException | RuntimeException e) {
                if (uri != null) getContentResolver().delete(uri, null, null);
                return false;
            }
        }

        @JavascriptInterface
        public boolean shareImage(String base64, String name, String text) {
            if (base64 == null || base64.length() > 48_000_000 || !ShotProvider.valid(name)) return false;
            try {
                File dir = ShotProvider.dir(MainActivity.this);
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) if (!f.delete()) f.deleteOnExit();
                try (FileOutputStream out = new FileOutputStream(new File(dir, name))) {
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                Uri uri = ShotProvider.uri(name);
                Intent send = new Intent(Intent.ACTION_SEND)
                        .setType("image/png")
                        .putExtra(Intent.EXTRA_STREAM, uri)
                        .putExtra(Intent.EXTRA_TEXT, text)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(ClipData.newRawUri(name, uri));
                Intent chooser = Intent.createChooser(send, name).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        startActivity(chooser);
                    }
                });
                return true;
            } catch (IOException | IllegalArgumentException e) {
                return false;
            }
        }

        /* Video dikirim bertahap: beginVideo, appendVideo berulang, endVideo. Android 10+ (MediaStore tanpa izin). */
        private Uri videoUri;
        private OutputStream videoOut;

        @JavascriptInterface
        public synchronized boolean beginVideo(String name) {
            endVideo(false);
            if (Build.VERSION.SDK_INT < 29 || name == null || name.length() > 120
                    || !name.matches("[A-Za-z0-9_-][A-Za-z0-9_.-]*\\.mp4")) return false;
            ContentValues v = new ContentValues();
            v.put(MediaStore.Video.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            v.put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/Apotheosis");
            v.put(MediaStore.Video.Media.IS_PENDING, 1);
            try {
                videoUri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
                if (videoUri == null) return false;
                videoOut = getContentResolver().openOutputStream(videoUri);
                if (videoOut != null) return true;
            } catch (IOException | RuntimeException e) {
                // jatuh ke pembersihan di bawah
            }
            endVideo(false);
            return false;
        }

        @JavascriptInterface
        public synchronized boolean appendVideo(String base64) {
            if (videoOut == null || base64 == null) return false;
            try {
                videoOut.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (IOException | IllegalArgumentException e) {
                return false;
            }
        }

        /** keep=false membuang file setengah jadi. */
        @JavascriptInterface
        public synchronized boolean endVideo(boolean keep) {
            if (videoUri == null) return false;
            boolean ok = keep && videoOut != null;
            try {
                if (videoOut != null) videoOut.close();
                if (ok) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Video.Media.IS_PENDING, 0);
                    ok = getContentResolver().update(videoUri, v, null, null) > 0;
                }
            } catch (IOException | RuntimeException e) {
                ok = false;
            }
            if (!ok) getContentResolver().delete(videoUri, null, null);
            videoUri = null;
            videoOut = null;
            return ok;
        }

        /** Selama merekam: layar tetap menyala dan refresh rate tertinggi (rekaman 120 fps jadi secepat aslinya). */
        @JavascriptInterface
        public void setRecording(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applyRecording(on);
                }
            });
        }

        /**
         * Unduhan blob:/data: dari halaman (backup JSON, screenshot/video cadangan) -> Downloads/Apotheosis.
         * Dipanggil hook unduhan yang diinjeksi Android dan fallback DownloadListener.
         * base64 kosong = gagal/terlalu besar di sisi JS. false = ditolak.
         */
        @JavascriptInterface
        public boolean saveDownload(final String base64, final String name, final String mime) {
            if (base64 == null || base64.isEmpty() || base64.length() > MAX_DOWNLOAD_B64) {
                toast("Unduhan gagal atau terlalu besar (maks 48 MB).");
                return false;
            }
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        saveDownloadBytes(Base64.decode(base64, Base64.DEFAULT), name, mime);
                    } catch (IllegalArgumentException e) {
                        toast("Unduhan gagal dibaca.");
                    }
                }
            }).start();
            return true;
        }

        @JavascriptInterface
        public void openExternal(String url) {
            if (url == null || url.length() > 2048) return;
            final Uri u = Uri.parse(url);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    launchExternal(u);
                }
            });
        }
    }
}
