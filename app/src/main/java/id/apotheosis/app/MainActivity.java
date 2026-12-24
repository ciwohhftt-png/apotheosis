package id.apotheosis.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Satu Activity + satu WebView. Halaman dimuat dari origin palsu https://apotheosis.local/ yang dilayani
 * shouldInterceptRequest lewat {@link Gateway}: aset dari assets/www, /x/&lt;alias&gt;/... jadi proxy native
 * ke Bybit/Bitget (host lain diblok). WebSocket jalan langsung dari JS ke exchange.
 */
public class MainActivity extends Activity {
    private static final String START_URL = "https://" + Gateway.HOST + "/";
    private static final int BG_DARK = 0xFF000000;

    private FrameLayout root;
    private WebView web;
    private Gateway gateway;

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
        root.addView(w, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        web = w;
        w.loadUrl(START_URL);
    }

    private void rebuildWebView() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        createWebView();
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
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Back: tutup sheet/halaman di web dulu (window.__apoBack() == true), lalu riwayat WebView, terakhir keluar. */
    @Override
    @SuppressWarnings("deprecation")
    private boolean backBusy = false;

    public void onBackPressed() {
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
