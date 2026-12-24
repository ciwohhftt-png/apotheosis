package id.apotheosis.app;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Logika murni (tanpa kelas Android) untuk origin palsu https://apotheosis.local/ yang dilayani WebView:
 *  - path biasa     -> aset assets/www
 *  - /x/&lt;alias&gt;/... -> proxy GET ke host allowlist (Bybit, Bitget): tanpa redirect, tanpa CORS
 *  - host lain      -> diblok (403)
 * Dipisah dari MainActivity supaya bisa dites di JVM (tools/gateway-test).
 */
final class Gateway {
    static final String HOST = "apotheosis.local";

    private static final Pattern PATH_OK = Pattern.compile("^/[A-Za-z0-9_./-]*$");
    private static final Pattern MIME_OK = Pattern.compile("^[a-z0-9][a-z0-9.+-]*/[a-z0-9][a-z0-9.+-]*$");
    private static final Pattern CHARSET_OK = Pattern.compile("^[A-Za-z0-9._-]{1,40}$");
    private static final int MAX_QUERY = 4096;
    private static final int MAX_DETAIL = 320;

    interface Assets {
        /** path relatif terhadap assets/www, mis. "index.html". */
        InputStream open(String path) throws IOException;
    }

    static final class Upstream {
        final String base;   // basis utama, mis. https://api.bybit.com
        final String prefix; // satu-satunya awalan path yang boleh, mis. /v5/
        final String[] alts; // basis cadangan RESMI exchange yang sama; dipakai hanya kalau sambungan/handshake gagal
        volatile int good;   // indeks basis yang terakhir menjawab (0 = utama)

        Upstream(String base, String prefix, String... alts) {
            this.base = base;
            this.prefix = prefix;
            this.alts = alts;
        }

        int count() {
            return 1 + alts.length;
        }

        String baseAt(int i) {
            return i == 0 ? base : alts[i - 1];
        }
    }

    static final class Result {
        final int status;
        final String reason;
        final String mime;
        final String charset; // null = biner
        final Map<String, String> headers;
        final InputStream body;

        Result(int status, String reason, String mime, String charset, Map<String, String> headers, InputStream body) {
            this.status = status;
            this.reason = reason;
            this.mime = mime;
            this.charset = charset;
            this.headers = headers;
            this.body = body;
        }
    }

    private final Assets assets;
    private final Map<String, Upstream> upstreams;
    private final int connectMs;
    private final int readMs;

    Gateway(Assets assets, Map<String, Upstream> upstreams) {
        this(assets, upstreams, 10000, 20000);
    }

    Gateway(Assets assets, Map<String, Upstream> upstreams, int connectMs, int readMs) {
        this.assets = assets;
        this.upstreams = upstreams;
        this.connectMs = connectMs;
        this.readMs = readMs;
    }

    /** Allowlist produksi: hanya host milik Bybit/Bitget/Binance, hanya satu awalan path masing-masing alias. */
    static Map<String, Upstream> defaultUpstreams() {
        Map<String, Upstream> m = new HashMap<>();
        // api.bytick.com = domain global kedua yang tercantum di dokumen resmi Bybit (Integration Guidance)
        m.put("bybit", new Upstream("https://api.bybit.com", "/v5/", "https://api.bytick.com"));
        m.put("bitget", new Upstream("https://api.bitget.com", "/api/v2/"));
        // Binance publik tanpa API key: spot dan USD-M futures host-nya beda, jadi dua alias.
        m.put("binance", new Upstream("https://api.binance.com", "/api/v3/"));
        m.put("binancef", new Upstream("https://fapi.binance.com", "/fapi/v1/"));
        m.put("okx", new Upstream("https://www.okx.com", "/api/v5/"));
        return m;
    }

    /** Host HTTPS yang dipanggil langsung oleh chart (/chart.html). Dimuat WebView biasa (tetap tunduk CORS). */
    private static final Set<String> CHART_HOSTS = new HashSet<>(Arrays.asList(
            "pravex.app", "api.binance.com", "api-gcp.binance.com", "fapi.binance.com", "dapi.binance.com",
            "www.binance.com", "api.bybit.com", "www.bybit.com", "www.okx.com", "api.kraken.com",
            "api.exchange.coinbase.com", "api.hyperliquid.xyz"));

    static boolean isOwn(String scheme, String host) {
        return "https".equalsIgnoreCase(scheme) && HOST.equalsIgnoreCase(host);
    }

    /**
     * @return Result, atau null kalau bukan urusan kita (data:, blob:, about: ... biar WebView yang urus).
     */
    Result handle(String method, String scheme, String host, int port, String encodedPath, String encodedQuery, String userAgent) {
        if (scheme == null) return null;
        String sc = scheme.toLowerCase(Locale.ROOT);
        if (!sc.equals("http") && !sc.equals("https")) return null;
        if (sc.equals("https") && host != null && (port == -1 || port == 443)
                && CHART_HOSTS.contains(host.toLowerCase(Locale.ROOT))) return null;
        if (!isOwn(sc, host) || (port != -1 && port != 443)) return error(403, "Forbidden", "blocked", null);
        String m = method == null ? "GET" : method.toUpperCase(Locale.ROOT);
        String path = (encodedPath == null || encodedPath.isEmpty()) ? "/" : encodedPath;
        if (path.startsWith("/x/")) return proxy(m, path, encodedQuery, userAgent);
        return asset(m, path);
    }

    /* ------------------------------ aset ------------------------------ */

    private Result asset(String method, String path) {
        if (!method.equals("GET")) return notAllowed();
        if (!PATH_OK.matcher(path).matches() || path.contains("//") || hasDotSegment(path)) {
            return error(404, "Not Found", "not_found", null);
        }
        String rel = path.substring(1);
        if (rel.isEmpty()) rel = "index.html";
        else if (rel.endsWith("/")) return error(404, "Not Found", "not_found", null);
        try {
            InputStream in = assets.open(rel);
            String[] t = mimeOf(rel);
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            return new Result(200, "OK", t[0], t[1], h, in);
        } catch (IOException | RuntimeException e) {
            return error(404, "Not Found", "not_found", null);
        }
    }

    private static String[] mimeOf(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        int dot = n.lastIndexOf('.');
        String ext = dot < 0 ? "" : n.substring(dot + 1);
        switch (ext) {
            case "html":
            case "htm":
                return new String[] {"text/html", "utf-8"};
            case "js":
            case "mjs":
                return new String[] {"text/javascript", "utf-8"};
            case "css":
                return new String[] {"text/css", "utf-8"};
            case "json":
            case "map":
                return new String[] {"application/json", "utf-8"};
            case "txt":
                return new String[] {"text/plain", "utf-8"};
            case "svg":
                return new String[] {"image/svg+xml", "utf-8"};
            case "png":
                return new String[] {"image/png", null};
            case "jpg":
            case "jpeg":
                return new String[] {"image/jpeg", null};
            case "webp":
                return new String[] {"image/webp", null};
            case "ico":
                return new String[] {"image/x-icon", null};
            case "woff2":
                return new String[] {"font/woff2", null};
            case "wasm":
                return new String[] {"application/wasm", null};
            case "webmanifest":
                return new String[] {"application/manifest+json", "utf-8"};
            case "woff":
                return new String[] {"font/woff", null};
            default:
                return new String[] {"application/octet-stream", null};
        }
    }

    /* ------------------------------ proxy ------------------------------ */

    private Result proxy(String method, String path, String query, String userAgent) {
        String after = path.substring(3); // "bybit/v5/market/kline"
        int slash = after.indexOf('/');
        if (slash <= 0) return error(404, "Not Found", "not_found", null);
        Upstream up = upstreams.get(after.substring(0, slash));
        if (up == null) return error(403, "Forbidden", "blocked", null);
        if (!method.equals("GET")) return notAllowed();
        String rest = after.substring(slash); // "/v5/market/kline"
        if (!PATH_OK.matcher(rest).matches() || rest.length() < 2 || rest.contains("//") || hasDotSegment(rest)
                || !rest.startsWith(up.prefix)) {
            return error(403, "Forbidden", "blocked", null);
        }
        if (query != null && !queryOk(query)) return error(400, "Bad Request", "bad_query", null);

        // Basis yang terakhir berhasil dicoba dulu. Basis cadangan hanya dipakai kalau sambungan gagal sebelum ada
        // respons HTTP (DNS, TLS/handshake, timeout). Respons HTTP apa pun (200/403/429/5xx) = jawaban final.
        int n = up.count();
        int start = up.good;
        StringBuilder fails = new StringBuilder();
        for (int k = 0; k < n; k++) {
            int idx = (start + k) % n;
            String base = up.baseAt(idx);
            HttpURLConnection c = null;
            int code;
            try {
                String full = base + rest + ((query == null || query.isEmpty()) ? "" : "?" + query);
                c = (HttpURLConnection) new URL(full).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setUseCaches(false);
                c.setConnectTimeout(connectMs);
                c.setReadTimeout(readMs);
                c.setRequestMethod("GET");
                c.setRequestProperty("Accept", "application/json");
                String ua = cleanHeader(userAgent);
                if (ua != null) c.setRequestProperty("User-Agent", ua);
                code = c.getResponseCode();
            } catch (Exception e) {
                if (c != null) c.disconnect();
                if (fails.length() > 0) fails.append("; ");
                fails.append(authority(base)).append(' ').append(describe(e));
                continue;
            }
            up.good = idx;
            try {
                return respond(c, code);
            } catch (Exception e) {
                c.disconnect();
                return error(502, "Bad Gateway", "upstream", clip(safe(authority(base) + " " + describe(e)), MAX_DETAIL));
            }
        }
        return error(502, "Bad Gateway", "upstream", clip(safe(fails.toString()), MAX_DETAIL));
    }

    private static Result respond(HttpURLConnection c, int code) throws IOException {
        if (code >= 300 && code < 400) {
            c.disconnect();
            return error(502, "Bad Gateway", "redirect_blocked", null);
        }
        if (!((code >= 200 && code < 300) || (code >= 400 && code < 600))) {
            c.disconnect();
            return error(502, "Bad Gateway", "bad_status", null);
        }
        InputStream in = code < 300 ? c.getInputStream() : c.getErrorStream();
        if (in == null) in = new ByteArrayInputStream(new byte[0]);
        String[] ct = splitContentType(c.getContentType());
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        String ra = cleanHeader(c.getHeaderField("Retry-After"));
        if (ra != null) h.put("Retry-After", ra);
        String reason = c.getResponseMessage();
        if (reason == null || reason.trim().isEmpty()) reason = code < 400 ? "OK" : "Error";
        return new Result(code, reason, ct[0], ct[1], h, in);
    }

    /* ------------------------------ util ------------------------------ */

    private static String authority(String base) {
        int i = base.indexOf("//");
        return i < 0 ? base : base.substring(i + 2);
    }

    /** "SSLHandshakeException: pesan <- AkarMasalah: pesan" (ringkas; penyebab asli ikut tampil di layar error). */
    static String describe(Throwable t) {
        StringBuilder sb = new StringBuilder(t.getClass().getSimpleName());
        String m = t.getMessage();
        if (m != null && !m.trim().isEmpty()) sb.append(": ").append(clip(m.trim(), 70));
        Throwable root = t;
        for (int i = 0; i < 8 && root.getCause() != null && root.getCause() != root; i++) root = root.getCause();
        if (root != t) {
            sb.append(" <- ").append(root.getClass().getSimpleName());
            String rm = root.getMessage();
            if (rm != null && !rm.trim().isEmpty()) sb.append(": ").append(clip(rm.trim(), 70));
        }
        return sb.toString();
    }

    /** ASCII tampak saja, tanpa " dan \\ (aman ditaruh di dalam string JSON). */
    private static String safe(String s) {
        StringBuilder o = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '"') o.append('\'');
            else if (ch == '\\') o.append('/');
            else if (ch < 0x20 || ch > 0x7e) o.append('?');
            else o.append(ch);
        }
        return o.toString();
    }

    private static String clip(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max - 1) + "~";
    }

    private static boolean hasDotSegment(String p) {
        for (String seg : p.split("/", -1)) {
            if (seg.equals("..") || seg.equals(".")) return true;
        }
        return false;
    }

    private static boolean queryOk(String q) {
        if (q.length() > MAX_QUERY) return false;
        for (int i = 0; i < q.length(); i++) {
            char ch = q.charAt(i);
            if (ch < 0x21 || ch > 0x7e || ch == '#') return false;
        }
        return true;
    }

    private static String cleanHeader(String v) {
        if (v == null) return null;
        String t = v.trim();
        if (t.isEmpty() || t.length() > 300) return null;
        if (t.indexOf('\r') >= 0 || t.indexOf('\n') >= 0 || t.indexOf('\0') >= 0) return null;
        return t;
    }

    private static String[] splitContentType(String ct) {
        String mime = "application/json";
        String cs = "utf-8";
        if (ct != null) {
            String[] parts = ct.split(";");
            String m = parts[0].trim().toLowerCase(Locale.ROOT);
            mime = MIME_OK.matcher(m).matches() ? m : "application/octet-stream";
            for (int i = 1; i < parts.length; i++) {
                String p = parts[i].trim();
                if (p.toLowerCase(Locale.ROOT).startsWith("charset=")) {
                    String v = p.substring(8).trim().replace("\"", "");
                    if (CHARSET_OK.matcher(v).matches()) cs = v.toLowerCase(Locale.ROOT);
                }
            }
        }
        return new String[] {mime, cs};
    }

    private static Result error(int status, String reason, String code, String detail) {
        String json = "{\"error\":\"" + code + "\"" + (detail == null ? "" : ",\"detail\":\"" + detail + "\"") + "}";
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        return new Result(status, reason, "application/json", "utf-8", h,
                new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8)));
    }

    private static Result notAllowed() {
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        h.put("Allow", "GET");
        return new Result(405, "Method Not Allowed", "application/json", "utf-8", h,
                new ByteArrayInputStream("{\"error\":\"method\"}".getBytes(StandardCharsets.UTF_8)));
    }
}
