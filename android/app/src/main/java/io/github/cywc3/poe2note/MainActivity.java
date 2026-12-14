package io.github.cywc3.poe2note;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import org.json.JSONObject;

import java.io.File;
import java.io.InputStream;

/**
 * POE2 빌드 노트 안드로이드 앱: 사이트(https://cywc3.github.io/poe2-build-note/)를 그대로 띄움.
 * 화면·기능은 전부 웹에 있어서 웹을 고치면 앱도 바로 바뀜.
 * 앱이 하는 일은 바깥 링크 열기와 새 버전 설치뿐.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://cywc3.github.io/poe2-build-note/";
    static final String SITE = "https://cywc3.github.io/poe2-build-note";
    static final String RELEASES = "https://github.com/cywc3/poe2-build-note/releases/download/";

    WebView web;
    SwipeRefreshLayout swipe;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        swipe = new SwipeRefreshLayout(this);
        swipe.addView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        swipe.setColorSchemeColors(0xFFD4A752);
        swipe.setOnChildScrollUpCallback((parent, child) -> web.getScrollY() > 0);
        swipe.setOnRefreshListener(() -> web.reload());
        setContentView(swipe);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setUserAgentString(s.getUserAgentString() + " Poe2NoteApp/" + versionName());
        web.addJavascriptInterface(new Bridge(), "Poe2App");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return openOutside(req.getUrl().toString());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                swipe.setRefreshing(false);
            }
        });
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    /** 이 사이트가 아니면 크롬 등 바깥 앱으로 열기 (mobalytics, poe.ninja 링크) */
    boolean openOutside(String url) {
        if (url.startsWith(SITE)) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception e) {
            // 열 수 있는 앱이 없으면 그냥 무시
        }
        return true;
    }

    void updState(String st, String v) {
        String js = "window.poe2Upd && window.poe2Upd(" + JSONObject.quote(st) + "," + JSONObject.quote(v == null ? "" : v) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    /** APK 를 받아 캐시에 두고 설치 화면 띄우기 (GitHub 는 다른 주소로 넘겨주므로 따라감) */
    void downloadAndInstall(String url) {
        File dir = new File(getCacheDir(), "upd");
        dir.mkdirs();
        File out = new File(dir, "poe2note.apk");
        try {
            java.net.HttpURLConnection c = null;
            String u = url;
            for (int i = 0; i < 6; i++) {
                c = (java.net.HttpURLConnection) new java.net.URL(u).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect();
                    if (loc == null || !loc.startsWith("https://")) throw new Exception("이상한 주소로 넘어감");
                    u = loc;
                    continue;
                }
                if (code != 200) throw new Exception("HTTP " + code);
                break;
            }
            long len = c.getContentLengthLong(), got = 0;
            int lastPct = -1;
            try (InputStream in = c.getInputStream(); java.io.FileOutputStream fo = new java.io.FileOutputStream(out)) {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) {
                    fo.write(buf, 0, n);
                    got += n;
                    int pct = len > 0 ? (int) (got * 100 / len) : -1;
                    if (pct != lastPct && pct % 5 == 0) { lastPct = pct; updState("p", String.valueOf(pct)); }
                }
            }
            c.disconnect();
            if (got < 100000) throw new Exception("파일이 너무 작음");
            updState("ok", "");
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".files", out);
            Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            runOnUiThread(() -> {
                try { startActivity(i); } catch (Exception e) { updState("err", "설치 화면을 열 수 없어요"); }
            });
        } catch (Exception e) {
            updState("err", String.valueOf(e.getMessage()));
        }
    }

    String versionName() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "?";
        }
    }

    /** 웹(index.html)에서 window.Poe2App 으로 부르는 기능 */
    class Bridge {
        /** 앱 버전 번호 (Releases 의 app-v1.0.N 의 N 과 같음) */
        @JavascriptInterface
        public int versionCode() {
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                return Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : pi.versionCode;
            } catch (Exception e) {
                return 0;
            }
        }

        /**
         * 새 버전 받아 설치: 이 저장소 Releases 의 APK 만 받음.
         * 돌려주는 값: "perm"(설치 허용 화면을 열었음 — 켜고 다시 누르기), "start"(받는 중), "bad"(주소가 이상함)
         * 받는 동안·끝나면 웹의 window.poe2Upd(상태, 값) 을 부름: ("p", 0~100) / ("ok") / ("err", 이유)
         */
        @JavascriptInterface
        public String installUpdate(String url) {
            if (url == null || !url.startsWith(RELEASES) || !url.endsWith(".apk")) return "bad";
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                runOnUiThread(() -> {
                    try {
                        startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                    } catch (Exception ignored) { }
                });
                return "perm";
            }
            new Thread(() -> downloadAndInstall(url)).start();
            return "start";
        }

        @JavascriptInterface
        public void openExternal(String url) {
            if (url != null && url.startsWith("https://")) runOnUiThread(() -> openOutside(url));
        }

        @JavascriptInterface
        public String version() {
            return versionName() + " (Android " + Build.VERSION.RELEASE + ")";
        }
    }
}
