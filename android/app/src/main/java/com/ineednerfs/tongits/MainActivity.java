package com.ineednerfs.tongits;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import java.util.Properties;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Shows the game full screen, from the files in the app or from a downloaded update. */
public class MainActivity extends Activity {
    // Never change this address: saved chips, statistics and runs belong to it.
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";

    private WebView web;
    private GameStore store;
    private volatile File folder; // null: use the files inside the app
    private volatile String running = "0";
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        store = new GameStore(new File(getFilesDir(), "game"), getString(R.string.update_base), getString(R.string.game_version), getResources().getInteger(R.integer.shell), ownKey());
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(13, 15, 34));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "TongitsApp");
        web.setWebViewClient(new Client());
        setContentView(web);
        fullScreen();
        launch();
    }

    private void launch() { folder = store.pick(); web.clearCache(true); web.loadUrl(HOME); }

    /** The key this app was signed with. Updates must carry a signature made with the same key. */
    @SuppressWarnings("deprecation")
    private PublicKey ownKey() {
        try {
            PackageInfo p;
            Signature[] all;
            if (Build.VERSION.SDK_INT >= 28) {
                p = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                all = p.signingInfo.getApkContentsSigners();
            } else {
                p = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNATURES);
                all = p.signatures;
            }
            return CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(all[0].toByteArray())).getPublicKey();
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    private InputStream open(String path) throws IOException {
        File dir = folder;
        if (dir == null) return getAssets().open("game/" + path);
        File f = new File(dir, path);
        if (!f.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator)) throw new IOException("outside the game");
        return new FileInputStream(f);
    }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
            String t = type(p);
            try { return new WebResourceResponse(t, t.startsWith("text/") ? "utf-8" : null, open(p)); }
            catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0])); }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            browse(r.getUrl());
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    }

    private void browse(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { } }

    /** Calls UPD.name(...) in the game. */
    private void tell(String name, Object... args) {
        StringBuilder b = new StringBuilder("window.UPD_CALL&&UPD_CALL('").append(name).append('\'');
        for (Object a : args) b.append(',').append(a instanceof String ? org.json.JSONObject.quote((String) a) : String.valueOf(a));
        String js = b.append(')').toString();
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    /** What the game can ask the app to do. */
    private final class Bridge {
        @JavascriptInterface public void started(String version) { running = version; store.started(); }

        @JavascriptInterface public void check() {
            worker.execute(() -> {
                try {
                    Properties p = store.check(running);
                    if (p == null) tell("none"); else tell("found", p.getProperty("version").trim(), p.getProperty("notes", ""), p.getProperty("mb", ""), store.needsApp(p));
                } catch (Exception e) { tell("offline"); }
            });
        }

        @JavascriptInterface public void download() {
            worker.execute(() -> {
                int[] last = {-1};
                try { store.install(n -> { if (n != last[0]) { last[0] = n; tell("progress", n); } }); tell("ready"); }
                catch (Exception e) { tell("failed"); }
            });
        }

        @JavascriptInterface public void restart() { runOnUiThread(() -> { if (web != null) recreate(); }); }

        @JavascriptInterface public void openDownload() { runOnUiThread(() -> browse(Uri.parse(getString(R.string.update_base) + "Tongits.apk"))); }
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) fullScreen(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.APPBACK?APPBACK():'exit'", r -> { if (r == null || r.contains("exit") || "null".equals(r)) moveTaskToBack(true); });
    }

    @Override protected void onPause() { web.onPause(); super.onPause(); }

    @Override protected void onResume() { super.onResume(); web.onResume(); fullScreen(); }

    @Override protected void onDestroy() { worker.shutdownNow(); if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
