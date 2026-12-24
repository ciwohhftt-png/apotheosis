package id.apotheosis.app;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsServer;

import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.util.HashMap;
import java.util.Map;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;

/** Tes JVM untuk Gateway (aset + proxy + allowlist). Jalankan lewat tools/check-android.sh. */
public class GatewayTest {
    static int pass, fail;

    static void check(String name, boolean ok) {
        if (ok) pass++;
        else {
            fail++;
            System.out.println("GAGAL: " + name);
        }
    }

    static String text(Gateway.Result r) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = r.body.read(buf)) > 0) o.write(buf, 0, n);
        r.body.close();
        return new String(o.toByteArray(), StandardCharsets.UTF_8);
    }

    static void reply(HttpExchange ex, int code, String type, String body, String... hdr) throws IOException {
        byte[] b = body.getBytes(StandardCharsets.UTF_8);
        if (type != null) ex.getResponseHeaders().add("Content-Type", type);
        for (int i = 0; i + 1 < hdr.length; i += 2) ex.getResponseHeaders().add(hdr[i], hdr[i + 1]);
        ex.sendResponseHeaders(code, b.length == 0 ? -1 : b.length);
        if (b.length > 0) ex.getResponseBody().write(b);
        ex.close();
    }

    static Gateway gw;

    static Gateway.Result req(String method, String path, String q) {
        return gw.handle(method, "https", "apotheosis.local", -1, path, q, "UA-Test/1.0");
    }

    public static void main(String[] args) throws Exception {
        // ---- aset tiruan ----
        Path dir = Files.createTempDirectory("gw");
        Files.createDirectories(dir.resolve("licenses"));
        Files.write(dir.resolve("index.html"), "<html>hi</html>".getBytes(StandardCharsets.UTF_8));
        Files.write(dir.resolve("app.js"), "var a=1;".getBytes(StandardCharsets.UTF_8));
        Files.write(dir.resolve("style.css"), "body{}".getBytes(StandardCharsets.UTF_8));
        Files.write(dir.resolve("app.js.LEGAL.txt"), "legal".getBytes(StandardCharsets.UTF_8));
        Files.write(dir.resolve("licenses/x-LICENSE.txt"), "apache".getBytes(StandardCharsets.UTF_8));
        Gateway.Assets assets = p -> {
            Path f = dir.resolve(p);
            if (!Files.isRegularFile(f)) throw new FileNotFoundException(p);
            return Files.newInputStream(f);
        };

        // ---- upstream tiruan ----
        HttpServer srv = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        srv.createContext("/v5/market/kline", ex -> reply(ex, 200, "application/json;charset=UTF-8",
                "{\"q\":\"" + ex.getRequestURI().getRawQuery() + "\",\"ua\":\"" + ex.getRequestHeaders().getFirst("User-Agent")
                        + "\",\"accept\":\"" + ex.getRequestHeaders().getFirst("Accept") + "\",\"origin\":\""
                        + ex.getRequestHeaders().getFirst("Origin") + "\"}"));
        srv.createContext("/v5/redir", ex -> reply(ex, 302, null, "", "Location", "/v5/market/kline"));
        srv.createContext("/v5/limit", ex -> reply(ex, 429, "application/json", "{\"code\":429}", "Retry-After", "3"));
        srv.createContext("/v5/empty", ex -> reply(ex, 204, null, ""));
        srv.createContext("/v5/html", ex -> reply(ex, 503, "text/html; charset=iso-8859-1", "<b>down</b>"));
        srv.createContext("/api/v2/spot/market/tickers", ex -> reply(ex, 200, "application/json", "{\"bitget\":true}"));
        srv.start();
        int port = srv.getAddress().getPort();

        Map<String, Gateway.Upstream> ups = new HashMap<>();
        ups.put("bybit", new Gateway.Upstream("http://127.0.0.1:" + port, "/v5/"));
        ups.put("bitget", new Gateway.Upstream("http://127.0.0.1:" + port, "/api/v2/"));
        ups.put("dead", new Gateway.Upstream("http://127.0.0.1:1", "/v5/"));
        gw = new Gateway(assets, ups, 2000, 4000);

        // ---- aset ----
        Gateway.Result r = req("GET", "/", null);
        check("root -> index.html 200", r != null && r.status == 200 && r.mime.equals("text/html") && "utf-8".equals(r.charset) && text(r).equals("<html>hi</html>"));
        r = req("GET", "/app.js", null);
        check("app.js mime", r.status == 200 && r.mime.equals("text/javascript") && text(r).equals("var a=1;"));
        r = req("GET", "/style.css", null);
        check("style.css mime", r.status == 200 && r.mime.equals("text/css"));
        r = req("GET", "/app.js.LEGAL.txt", null);
        check("LEGAL.txt mime", r.status == 200 && r.mime.equals("text/plain"));
        r = req("GET", "/licenses/x-LICENSE.txt", null);
        check("licenses/ txt", r.status == 200 && text(r).equals("apache"));
        check("aset: Cache-Control no-cache", req("GET", "/app.js", null).headers.get("Cache-Control").equals("no-cache"));
        check("aset hilang 404", req("GET", "/nope.js", null).status == 404);
        check("direktori tanpa slash 404", req("GET", "/licenses", null).status == 404);
        check("direktori dengan slash 404", req("GET", "/licenses/", null).status == 404);
        check("traversal ../ 404", req("GET", "/../secret", null).status == 404);
        check("traversal tengah 404", req("GET", "/licenses/../index.html", null).status == 404);
        check("traversal %2e%2e 404", req("GET", "/%2e%2e/secret", null).status == 404);
        check("double slash 404", req("GET", "//app.js", null).status == 404);
        check("backslash 404", req("GET", "/..\\secret", null).status == 404);
        check("aset POST 405", req("POST", "/app.js", null).status == 405);
        check("/xyz bukan proxy -> 404", req("GET", "/xyz", null).status == 404);

        // ---- host / skema ----
        check("host asing 403", gw.handle("GET", "https", "evil.com", -1, "/app.js", null, null).status == 403);
        check("host mirip 403", gw.handle("GET", "https", "apotheosis.local.evil.com", -1, "/app.js", null, null).status == 403);
        check("http (bukan https) 403", gw.handle("GET", "http", "apotheosis.local", -1, "/app.js", null, null).status == 403);
        check("port aneh 403", gw.handle("GET", "https", "apotheosis.local", 8443, "/app.js", null, null).status == 403);
        check("port 443 ok", gw.handle("GET", "https", "apotheosis.local", 443, "/app.js", null, null).status == 200);
        check("host huruf besar ok", gw.handle("GET", "https", "Apotheosis.LOCAL", -1, "/app.js", null, null).status == 200);
        check("data: tidak dicegat", gw.handle("GET", "data", null, -1, null, null, null) == null);
        check("blob: tidak dicegat", gw.handle("GET", "blob", null, -1, null, null, null) == null);
        check("about: tidak dicegat", gw.handle("GET", "about", null, -1, null, null, null) == null);
        check("isOwn", Gateway.isOwn("https", "apotheosis.local") && !Gateway.isOwn("http", "apotheosis.local") && !Gateway.isOwn("https", "x.com"));

        // ---- proxy: jalur normal ----
        String q = "category=spot&symbol=BTCUSDT&interval=60&start=1700000000000";
        r = req("GET", "/x/bybit/v5/market/kline", q);
        String b = text(r);
        check("proxy 200 json", r.status == 200 && r.mime.equals("application/json") && "utf-8".equals(r.charset));
        check("proxy query diteruskan apa adanya", b.contains("\"q\":\"" + q + "\""));
        check("proxy UA diteruskan", b.contains("\"ua\":\"UA-Test/1.0\""));
        check("proxy Accept json", b.contains("\"accept\":\"application/json\""));
        check("proxy tanpa Origin", b.contains("\"origin\":\"null\""));
        check("proxy Cache-Control no-store", r.headers.get("Cache-Control").equals("no-store"));
        r = req("GET", "/x/bybit/v5/market/kline", null);
        check("proxy tanpa query", r.status == 200 && text(r).contains("\"q\":\"null\""));
        r = req("GET", "/x/bitget/api/v2/spot/market/tickers", null);
        check("proxy bitget", r.status == 200 && text(r).equals("{\"bitget\":true}"));
        r = gw.handle("GET", "https", "apotheosis.local", -1, "/x/bybit/v5/market/kline", "a=1", "bad\r\nX-Evil: 1");
        check("UA berisi CRLF dibuang, tidak crash", r.status == 200 && text(r).contains("\"ua\":\"Java"));

        // ---- proxy: status upstream ----
        r = req("GET", "/x/bybit/v5/redir", null);
        check("3xx -> 502 redirect_blocked", r.status == 502 && text(r).contains("redirect_blocked"));
        r = req("GET", "/x/bybit/v5/limit", null);
        check("429 diteruskan + Retry-After", r.status == 429 && !r.reason.isEmpty() && "3".equals(r.headers.get("Retry-After")) && text(r).contains("429"));
        r = req("GET", "/x/bybit/v5/empty", null);
        check("204 kosong", r.status == 204 && text(r).isEmpty());
        r = req("GET", "/x/bybit/v5/html", null);
        check("503 + charset upstream", r.status == 503 && r.mime.equals("text/html") && "iso-8859-1".equals(r.charset));
        r = req("GET", "/x/bybit/v5/tidak-ada", null);
        check("404 upstream diteruskan", r.status == 404);
        r = req("GET", "/x/dead/v5/market/kline", null);
        check("upstream mati -> 502 upstream", r.status == 502 && text(r).contains("\"error\":\"upstream\""));

        // ---- proxy: allowlist & validasi ----
        check("alias tak dikenal 403", req("GET", "/x/evil/v5/market/kline", null).status == 403);
        check("alias huruf besar 403", req("GET", "/x/BYBIT/v5/market/kline", null).status == 403);
        check("di luar prefix 403", req("GET", "/x/bybit/v2/public/x", null).status == 403);
        check("prefix bitget salah 403", req("GET", "/x/bitget/v5/market/kline", null).status == 403);
        check("traversal proxy .. 403", req("GET", "/x/bybit/v5/../v2/x", null).status == 403);
        check("traversal proxy %2e%2e 403", req("GET", "/x/bybit/v5/%2e%2e/x", null).status == 403);
        check("dot segment 403", req("GET", "/x/bybit/v5/./market", null).status == 403);
        check("double slash proxy 403", req("GET", "/x/bybit/v5//market", null).status == 403);
        check("alias tanpa path 404", req("GET", "/x/bybit", null).status == 404);
        check("/x/ kosong 404", req("GET", "/x/", null).status == 404);
        check("alias + slash saja 403", req("GET", "/x/bybit/", null).status == 403);
        check("proxy POST 405", req("POST", "/x/bybit/v5/market/kline", q).status == 405 && "GET".equals(req("PUT", "/x/bybit/v5/market/kline", q).headers.get("Allow")));
        check("proxy DELETE 405", req("DELETE", "/x/bybit/v5/market/kline", null).status == 405);
        check("query spasi 400", req("GET", "/x/bybit/v5/market/kline", "a=1 b=2").status == 400);
        check("query # 400", req("GET", "/x/bybit/v5/market/kline", "a=1#x").status == 400);
        check("query CRLF 400", req("GET", "/x/bybit/v5/market/kline", "a=1\r\nHost: x").status == 400);
        check("query terlalu panjang 400", req("GET", "/x/bybit/v5/market/kline", new String(new char[5000]).replace('\0', 'a')).status == 400);

        // ---- host cadangan + detail error (kasus HP: 502 SSLHandshakeException) ----
        HttpServer geo = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        geo.createContext("/v5/", ex -> reply(ex, 403, "text/html", "<h1>blocked</h1>"));
        geo.start();
        String okBase = "http://127.0.0.1:" + port;
        String dead1 = "http://127.0.0.1:1", dead2 = "http://127.0.0.1:2";
        Map<String, Gateway.Upstream> u2 = new HashMap<>();
        u2.put("fb", new Gateway.Upstream(dead1, "/v5/", okBase));
        u2.put("all", new Gateway.Upstream(dead1, "/v5/", dead2));
        u2.put("one", new Gateway.Upstream(dead1, "/v5/"));
        u2.put("geo", new Gateway.Upstream("http://127.0.0.1:" + geo.getAddress().getPort(), "/v5/", okBase));
        String jsonSafe = "^\\{\"error\":\"upstream\",\"detail\":\"[^\"\\\\]*\"\\}$";
        Gateway gw2 = new Gateway(assets, u2, 2000, 4000);
        r = gw2.handle("GET", "https", "apotheosis.local", -1, "/x/fb/v5/market/kline", q, "UA-Test/1.0");
        check("fallback: utama mati -> cadangan menjawab 200", r.status == 200 && text(r).contains("\"q\":\"" + q + "\""));
        check("fallback: basis cadangan diingat (good=1)", u2.get("fb").good == 1);
        r = gw2.handle("GET", "https", "apotheosis.local", -1, "/x/fb/v5/market/kline", q, null);
        check("fallback: permintaan berikutnya tetap 200", r.status == 200);
        r = gw2.handle("GET", "https", "apotheosis.local", -1, "/x/all/v5/market/kline", q, null);
        b = text(r);
        check("semua basis mati -> 502 upstream, JSON valid", r.status == 502 && b.matches(jsonSafe));
        check("detail memuat kedua host + penyebab", b.contains("127.0.0.1:1 ConnectException") && b.contains("127.0.0.1:2 ConnectException"));
        r = gw2.handle("GET", "https", "apotheosis.local", -1, "/x/one/v5/market/kline", null, null);
        b = text(r);
        check("satu basis mati -> detail ConnectException", r.status == 502 && b.matches(jsonSafe) && b.contains("ConnectException"));
        r = gw2.handle("GET", "https", "apotheosis.local", -1, "/x/geo/v5/market/kline", q, null);
        check("HTTP 403 dari utama = jawaban final (tanpa pindah host)", r.status == 403 && text(r).contains("blocked") && u2.get("geo").good == 0);
        check("describe: kelas + pesan + akar", Gateway.describe(new java.io.IOException("a\"b", new IllegalStateException("akar"))).equals("IOException: a\"b <- IllegalStateException: akar"));

        String ks = System.getProperty("test.ks");
        check("test.ks diberikan oleh check-android.sh", ks != null);
        if (ks != null) {
            KeyStore k = KeyStore.getInstance("PKCS12");
            try (InputStream in = Files.newInputStream(Path.of(ks))) {
                k.load(in, "changeit".toCharArray());
            }
            KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
            kmf.init(k, "changeit".toCharArray());
            SSLContext sc = SSLContext.getInstance("TLS");
            sc.init(kmf.getKeyManagers(), null, null);
            HttpsServer tls = HttpsServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            tls.setHttpsConfigurator(new HttpsConfigurator(sc));
            tls.createContext("/v5/", ex -> reply(ex, 200, "application/json", "{\"tls\":true}"));
            tls.start();
            String tlsBase = "https://127.0.0.1:" + tls.getAddress().getPort();
            Map<String, Gateway.Upstream> u3 = new HashMap<>();
            u3.put("tls", new Gateway.Upstream(tlsBase, "/v5/"));
            u3.put("tlsfb", new Gateway.Upstream(tlsBase, "/v5/", okBase));
            Gateway gw3 = new Gateway(assets, u3, 2000, 4000);
            r = gw3.handle("GET", "https", "apotheosis.local", -1, "/x/tls/v5/market/kline", q, null);
            b = text(r);
            check("TLS tidak tepercaya -> 502 SSLHandshakeException + akar, JSON valid",
                    r.status == 502 && b.matches(jsonSafe) && b.contains("SSLHandshakeException") && b.contains(" <- ") && b.length() < 400);
            r = gw3.handle("GET", "https", "apotheosis.local", -1, "/x/tlsfb/v5/market/kline", q, null);
            check("TLS gagal di utama -> cadangan menjawab", r.status == 200 && u3.get("tlsfb").good == 1);
            tls.stop(0);
        }
        geo.stop(0);

        // ---- allowlist produksi ----
        Map<String, Gateway.Upstream> prod = Gateway.defaultUpstreams();
        check("produksi: tepat 5 alias", prod.size() == 5);
        check("produksi: bybit", prod.get("bybit").base.equals("https://api.bybit.com") && prod.get("bybit").prefix.equals("/v5/"));
        check("produksi: bybit punya cadangan resmi api.bytick.com", prod.get("bybit").alts.length == 1 && prod.get("bybit").alts[0].equals("https://api.bytick.com"));
        check("produksi: bitget tanpa cadangan", prod.get("bitget").alts.length == 0);
        check("produksi: bitget", prod.get("bitget").base.equals("https://api.bitget.com") && prod.get("bitget").prefix.equals("/api/v2/"));
        check("produksi: binance spot", prod.get("binance").base.equals("https://api.binance.com") && prod.get("binance").prefix.equals("/api/v3/"));
        check("produksi: binance futures", prod.get("binancef").base.equals("https://fapi.binance.com") && prod.get("binancef").prefix.equals("/fapi/v1/"));
        check("produksi: okx", prod.get("okx").base.equals("https://www.okx.com") && prod.get("okx").prefix.equals("/api/v5/"));
        boolean allHttps = true;
        for (Gateway.Upstream u : prod.values()) {
            allHttps &= u.base.startsWith("https://");
            for (String a : u.alts) allHttps &= a.startsWith("https://");
        }
        check("produksi: semua https", allHttps);

        srv.stop(0);
        System.out.println("Gateway: " + pass + " cek lolos, " + fail + " gagal");
        if (fail > 0) System.exit(1);
    }
}
