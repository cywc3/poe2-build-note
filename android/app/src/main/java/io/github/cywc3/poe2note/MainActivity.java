package io.github.cywc3.poe2note;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;
import android.graphics.Color;
import android.view.Gravity;
import android.webkit.CookieManager;
import android.provider.Settings;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.os.Message;

import androidx.core.content.FileProvider;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import org.json.JSONObject;

import java.io.File;
import java.io.InputStream;
import java.util.ArrayDeque;

/**
 * POE2 빌드 노트 안드로이드 앱: 사이트(https://cywc3.github.io/poe2-build-note/)를 그대로 띄움.
 * 화면·기능은 전부 웹에 있어서 웹을 고치면 앱도 바로 바뀜.
 * 앱이 하는 일: 바깥 링크 열기, 새 버전 설치, 그리고 데이터 수집 —
 * 안 보이는 브라우저 창(bot)으로 mobalytics·poe.ninja·카카오 거래소 페이지를 실제로 열고, 웹이 넘겨준 수집 스크립트(collect/*.js)를 그 페이지 안에서 실행해 결과를 웹에 돌려줌.
 * 카카오 거래소는 로그인과 사람 확인이 필요해서, 사용자가 직접 하는 로그인 창(openLogin)을 띄움. 쿠키는 모든 창이 같이 씀.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://cywc3.github.io/poe2-build-note/";
    static final String SITE = "https://cywc3.github.io/poe2-build-note";
    static final String RELEASES = "https://github.com/cywc3/poe2-build-note/releases/download/";

    WebView web, bot, login;
    static volatile MainActivity inst;
    LinearLayout loginBox;
    SwipeRefreshLayout swipe;
    // 웹이 알려 줌: 창이 열려 있거나 안쪽 목록이 스크롤 중이면 당겨서 새로고침 끔
    volatile boolean pullOk = true;
    final Handler ui = new Handler(Looper.getMainLooper());
    final ArrayDeque<Job> jobs = new ArrayDeque<>();
    Job cur;
    // 카카오 거래소 페이지는 검색이 끝나도 닫지 않고 남겨 둠 → 다음 검색 때 다시 안 불러옴 (10분 넘으면 새로 엶)
    static final String KEEP = "https://poe.kakaogames.com/";
    static final long KEEP_MS = 10 * 60 * 1000;
    String keptUrl; long keptAt;

    /** 수집 작업 하나: 주소를 열고, 페이지가 뜨면 스크립트를 실행 */
    static class Job {
        String id, url, script;
        int timeout;
        boolean done;
        Runnable timer;
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        inst = this;
        if (FollowService.prefs(this).getBoolean("bg", false)) try { FollowService.start(this); } catch (Exception ignored) { }
        web = new WebView(this);
        swipe = new SwipeRefreshLayout(this);
        swipe.addView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        swipe.setColorSchemeColors(0xFFD4A752);
        swipe.setOnChildScrollUpCallback((parent, child) -> web.getScrollY() > 0 || !pullOk);
        swipe.setOnRefreshListener(() -> web.reload());
        FrameLayout root = new FrameLayout(this);
        root.addView(swipe, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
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
        String v = linkView(getIntent());
        if (v != null) web.loadUrl(HOME + "#" + v);
        else if (saved != null) web.restoreState(saved);
        else web.loadUrl(HOME);
    }

    /** 다른 앱(짬 나면)에서 poe2note://open?v=guide|me|meta|trade 로 열면 그 탭으로 */
    @Override
    protected void onDestroy() {
        if (inst == this) inst = null;
        super.onDestroy();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String v = linkView(intent);
        if (v != null && web != null) web.evaluateJavascript("location.hash='#" + v + "'", null);
    }

    /** poe2note://open?v=... 의 탭 이름. 아니면 null */
    static String linkView(Intent in) {
        if (in == null || !Intent.ACTION_VIEW.equals(in.getAction())) return null;
        Uri d = in.getData();
        if (d == null || !"poe2note".equals(d.getScheme())) return null;
        String v = d.getQueryParameter("v");
        in.setAction(Intent.ACTION_MAIN); // 화면을 돌리거나 다시 만들 때 또 처리하지 않게
        return v != null && v.matches("guide|me|meta|trade") ? v : "guide";
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (loginBox != null) { loginBack(); return; }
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

    /** 안 보이는 브라우저 창 (화면 뒤 1px, 투명). 수집할 때만 만듦 */
    void ensureBot() {
        if (bot != null) return;
        bot = new WebView(this);
        bot.setAlpha(0f);
        WebSettings s = bot.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(bot, true);
        bot.addJavascriptInterface(new BotBridge(), "PoeBot");
        bot.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                Job j = cur;
                if (j == null || j.done || url == null || url.startsWith("about:")) return;
                if (url.startsWith(KEEP)) { keptUrl = j.url; keptAt = System.currentTimeMillis(); }
                // 페이지가 바뀔 때마다(확인 페이지를 지나 실제 페이지가 뜨면) 다시 실행. 먼저 끝난 쪽만 받음
                ui.postDelayed(() -> inject(j), 1500);
            }
        });
        ((FrameLayout) swipe.getParent()).addView(bot, 0, new FrameLayout.LayoutParams(1, 1));
    }

    void inject(Job j) {
        if (j != cur || j.done) return;
        String id = JSONObject.quote(j.id);
        String js = "(async()=>{const __JOB=" + id + ";try{"
                + "for(let i=0;i<40&&/just a moment|잠시만|attention required/i.test(document.title);i++) await new Promise(r=>setTimeout(r,500));"
                + "const r=await (async()=>{" + j.script + "\n})();"
                + "PoeBot.done(" + id + ",true,typeof r==='string'?r:JSON.stringify(r));"
                + "}catch(e){PoeBot.done(" + id + ",false,String(e&&e.message||e));}})()";
        bot.evaluateJavascript(js, null);
    }

    void nextJob() {
        if (cur != null || jobs.isEmpty()) return;
        Job j = jobs.poll();
        cur = j;
        ensureBot();
        j.timer = () -> finish(j.id, false, "시간 초과 (" + (j.timeout / 1000) + "초)");
        ui.postDelayed(j.timer, j.timeout);
        // 같은 거래소 주소가 이미 떠 있으면 다시 불러오지 않고 바로 실행
        if (keptUrl != null && keptUrl.equals(j.url) && System.currentTimeMillis() - keptAt < KEEP_MS) { ui.post(() -> inject(j)); return; }
        keptUrl = null;
        bot.loadUrl(j.url);
    }

    void finish(String id, boolean ok, String payload) {
        Job j = cur;
        if (j == null || j.done || !j.id.equals(id)) return;
        j.done = true;
        ui.removeCallbacks(j.timer);
        cur = null;
        String js = "window.poe2Scraped && window.poe2Scraped(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(payload == null ? "" : payload) + ")";
        web.evaluateJavascript(js, null);
        // 거래소 페이지는 성공했을 때만 남겨 둠 (로그인 필요·오류면 다음에 새로 엶)
        if (ok && keptUrl != null && keptUrl.equals(j.url)) keptAt = System.currentTimeMillis();
        else { keptUrl = null; bot.loadUrl("about:blank"); }
        nextJob();
    }

    /** 숨은 브라우저 페이지 안의 스크립트가 결과를 돌려줄 때 */
    class BotBridge {
        @JavascriptInterface
        public void done(String id, boolean ok, String payload) {
            ui.post(() -> finish(id, ok, payload));
        }

        /** 중간 결과 (거래소 검색은 칸마다 바로바로 보여줌) */
        @JavascriptInterface
        public void progress(String id, String payload) {
            ui.post(() -> {
                Job j = cur;
                if (j == null || j.done || !j.id.equals(id)) return;
                ui.removeCallbacks(j.timer);
                ui.postDelayed(j.timer, j.timeout); // 진행 중이면 시간 제한을 다시 셈
                web.evaluateJavascript("window.poe2Progress && window.poe2Progress(" + JSONObject.quote(id) + "," + JSONObject.quote(payload == null ? "" : payload) + ")", null);
            });
        }
    }

    /** 사용자가 직접 로그인·사람 확인을 하는 창 (카카오 거래소). 위에 안내와 '완료' 버튼 */
    void openLogin(String url) { openLogin(url, false); }

    /** 로그인 창. steps=true 면 poe.ninja 계정 연결 순서(① 카카오 로그인 → ② 거래소 English → ③ poe.ninja 연결) 버튼을 보여줌.
     *  로그인·사람 확인·승인은 전부 사용자가 직접 함. 모든 단계가 같은 창(같은 쿠키)에서 이어짐. */
    void openLogin(String url, boolean steps) {
        if (loginBox != null) { login.loadUrl(url); return; }
        loginBox = new LinearLayout(this);
        loginBox.setOrientation(LinearLayout.VERTICAL);
        loginBox.setBackgroundColor(Color.parseColor("#100D0B"));
        int pad = (int) (12 * getResources().getDisplayMetrics().density);
        LinearLayout bar = new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(pad, pad, pad, steps ? pad / 2 : pad);
        TextView tv = new TextView(this);
        tv.setText(steps ? "poe.ninja 계정 연결 · 아래 순서대로 직접 해 주세요. 다 되면 '완료'"
                : url.startsWith("https://poe.ninja/")
                ? "poe.ninja · pathofexile.com 계정으로 직접 로그인해 주세요. 다 되면 '완료'"
                : "카카오 거래소 · 로그인·사람 확인은 직접 해 주세요. 다 되면 '완료'");
        tv.setTextColor(Color.parseColor("#ECE2D0"));
        tv.setTextSize(14);
        bar.addView(tv, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        Button back = new Button(this);
        back.setText("◀");
        back.setOnClickListener(v -> loginBack());
        bar.addView(back);
        Button done = new Button(this);
        done.setText("완료");
        done.setOnClickListener(v -> closeLogin());
        bar.addView(done);
        loginBox.addView(bar);
        if (steps) {
            TextView hint = new TextView(this);
            hint.setTextColor(Color.parseColor("#E3B95F"));
            hint.setTextSize(13);
            hint.setPadding(pad, 0, pad, pad / 2);
            LinearLayout row = new LinearLayout(this);
            row.setPadding(pad / 2, 0, pad / 2, pad / 2);
            String[][] S = {
                {"① 카카오 로그인", "https://poe.kakaogames.com/", "카카오 계정으로 패스 오브 엑자일 2에 로그인하세요. 로그인되면 ②를 누르세요."},
                {"② 거래소 English", "https://poe.kakaogames.com/trade2", "거래소 화면에서 언어 'English'를 누르세요 (사람 확인이 나오면 직접 통과). 영어 화면이 되면 ③을 누르세요."},
                {"③ poe.ninja 연결", "https://poe.ninja/account", "poe.ninja에서 계정 연결(Connect / Login with Path of Exile)을 누르고, 나오는 승인 화면에서 직접 승인하세요. 끝나면 '완료'."}};
            for (String[] st : S) {
                Button b = new Button(this);
                b.setText(st[0]);
                b.setAllCaps(false);
                b.setTextSize(12);
                b.setOnClickListener(v -> { closeChildren(); hint.setText(st[2]); login.loadUrl(st[1]); });
                row.addView(b, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
            }
            loginBox.addView(row);
            hint.setText(S[0][2]);
            loginBox.addView(hint);
        }
        loginFrame = new FrameLayout(this);
        login = makeLoginView();
        loginFrame.addView(login, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        loginBox.addView(loginFrame, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));
        ((FrameLayout) swipe.getParent()).addView(loginBox, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        login.loadUrl(url);
    }

    FrameLayout loginFrame;
    final ArrayDeque<WebView> loginKids = new ArrayDeque<>();

    /** 로그인 창용 WebView: 쿠키 공유, 카카오톡 앱 연결 주소 처리, 새 창(팝업)은 위에 겹쳐 띄움 (계정 연결 승인 창이 팝업일 때) */
    WebView makeLoginView() {
        WebView w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                String u = req.getUrl().toString();
                if (u.startsWith("http://") || u.startsWith("https://")) return false;
                // 카카오톡으로 로그인 등 앱 연결 주소
                try {
                    Intent it = u.startsWith("intent:") ? Intent.parseUri(u, Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, Uri.parse(u));
                    try { startActivity(it); }
                    catch (Exception e) {
                        String fb = it.getStringExtra("browser_fallback_url");
                        if (fb != null) view.loadUrl(fb);
                    }
                } catch (Exception ignored) { }
                return true;
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                if (loginFrame == null) return false;
                WebView kid = makeLoginView();
                kid.setBackgroundColor(Color.WHITE);
                loginFrame.addView(kid, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                loginKids.push(kid);
                ((WebView.WebViewTransport) resultMsg.obj).setWebView(kid);
                resultMsg.sendToTarget();
                return true;
            }
            @Override
            public void onCloseWindow(WebView window) {
                if (loginKids.remove(window)) { loginFrame.removeView(window); window.destroy(); }
            }
        });
        return w;
    }

    void closeChildren() {
        while (!loginKids.isEmpty()) { WebView k = loginKids.pop(); if (loginFrame != null) loginFrame.removeView(k); k.destroy(); }
    }

    /** 뒤로: 팝업이 있으면 그 안에서 뒤로/닫기, 아니면 로그인 창 안에서 뒤로, 더 없으면 창 닫기 */
    void loginBack() {
        WebView top = loginKids.peek();
        if (top != null) {
            if (top.canGoBack()) top.goBack();
            else { loginKids.pop(); loginFrame.removeView(top); top.destroy(); }
            return;
        }
        if (login.canGoBack()) login.goBack(); else closeLogin();
    }

    void closeLogin() {
        if (loginBox == null) return;
        CookieManager.getInstance().flush();
        keptUrl = null; // 로그인했으면 거래소 페이지를 새로 열어야 쿠키가 반영됨
        closeChildren();
        ((FrameLayout) loginBox.getParent()).removeView(loginBox);
        login.destroy();
        loginFrame = null;
        login = null;
        loginBox = null;
        web.evaluateJavascript("window.poe2LoginDone && window.poe2LoginDone()", null);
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
        @JavascriptInterface
        public void setPull(boolean ok) { pullOk = ok; }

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

        /**
         * 데이터 수집: url 을 안 보이는 브라우저 창에서 열고, 페이지 안에서 script(async 함수 본문)를 실행.
         * 끝나면 웹의 window.poe2Scraped(id, 성공여부, 결과문자열) 을 부름. 여러 개를 부르면 차례로 실행.
         * mobalytics·poe.ninja 주소만 받음.
         */
        @JavascriptInterface
        public void scrape(String id, String url, String script, int timeoutMs) {
            if (url == null || !(url.startsWith("https://mobalytics.gg/") || url.startsWith("https://poe.ninja/") || url.startsWith("https://poe.kakaogames.com/"))) {
                ui.post(() -> web.evaluateJavascript("window.poe2Scraped && window.poe2Scraped(" + JSONObject.quote(id) + ",false,'허용되지 않은 주소')", null));
                return;
            }
            Job j = new Job();
            j.id = id; j.url = url; j.script = script; j.timeout = Math.max(10000, Math.min(timeoutMs, 300000));
            ui.post(() -> { jobs.add(j); nextJob(); });
        }

        /** 로그인 창 열기 (사용자가 직접 로그인·사람 확인) — 카카오 거래소, poe.ninja(캐릭터 새로고침용) */
        @JavascriptInterface
        public void openLogin(String url) {
            if (canLogin(url)) ui.post(() -> MainActivity.this.openLogin(url));
        }

        /** poe.ninja 계정 연결 순서 창 (카카오 로그인 → 거래소 English → poe.ninja 연결) */
        @JavascriptInterface
        public void openNinjaConnect() {
            ui.post(() -> MainActivity.this.openLogin("https://poe.kakaogames.com/", true));
        }

        @JavascriptInterface
        public boolean canLogin(String url) {
            return url != null && (url.startsWith("https://poe.kakaogames.com/") || url.startsWith("https://poe.ninja/"));
        }

        @JavascriptInterface
        public void openExternal(String url) {
            if (url != null && url.startsWith("https://")) runOnUiThread(() -> openOutside(url));
        }

        /** 알림 권한 (안드로이드 13+): 없으면 묻고 false. 시세 추적을 켤 때 부름 */
        @JavascriptInterface
        public boolean notifyPerm() {
            if (Build.VERSION.SDK_INT < 33) return true;
            if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED) return true;
            runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77));
            return false;
        }

        /** 휴대폰 알림 띄우기 (시세 추적: 목표 장비가 싸졌을 때). 누르면 앱의 거래소 탭 */
        @JavascriptInterface
        public void notify(String title, String text) {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm == null) return;
                if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("price", "시세 추적", NotificationManager.IMPORTANCE_DEFAULT));
                Intent it = new Intent(Intent.ACTION_VIEW, Uri.parse("poe2note://open?v=trade"), MainActivity.this, MainActivity.class);
                PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(MainActivity.this, "price") : new Notification.Builder(MainActivity.this);
                b.setSmallIcon(android.R.drawable.stat_notify_more).setContentTitle(title).setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(pi);
                nm.notify((int) (System.currentTimeMillis() % 100000), b.build());
            } catch (Exception ignored) { }
        }

        /** 시세 추적 설정(목록·주기·시세)을 백그라운드 서비스용으로 저장 */
        @JavascriptInterface
        public void followSet(String json) {
            try {
                org.json.JSONObject o = new org.json.JSONObject(json);
                FollowService.prefs(MainActivity.this).edit().putString("cfg", json).putInt("int", o.optInt("int", 60)).apply();
            } catch (Exception ignored) { }
        }

        /** 백그라운드 확인 켜기/끄기 (켜면 '시세 추적 중' 알림이 계속 떠 있음) */
        @JavascriptInterface
        public void followBg(boolean on) {
            FollowService.prefs(MainActivity.this).edit().putBoolean("bg", on).apply();
            runOnUiThread(() -> { if (on) FollowService.start(MainActivity.this); else FollowService.stop(MainActivity.this); });
        }

        @JavascriptInterface
        public boolean followBgOn() { return FollowService.prefs(MainActivity.this).getBoolean("bg", false); }

        /** 서비스가 찾은 결과 {state:{id:{min,prev,best,hist,at,cnt,raw,err}}, lastAt, lastErr} */
        @JavascriptInterface
        public String followGet() {
            try {
                android.content.SharedPreferences p = FollowService.prefs(MainActivity.this);
                return new org.json.JSONObject().put("state", FollowService.loadState(MainActivity.this)).put("lastAt", p.getLong("lastAt", 0))
                        .put("lastErr", p.getString("lastErr", "")).put("running", FollowService.running)
                        .put("wallet", new org.json.JSONObject(p.getString("wallet", "{}"))).toString();
            } catch (Exception e) { return "{}"; }
        }

        /** 배터리 최적화에서 빠졌는지 (빠져야 화면이 꺼져도 잘 돔) */
        @JavascriptInterface
        public boolean batteryFree() {
            android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
            return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
        }

        /** 배터리 최적화 제외 요청 창 */
        @JavascriptInterface
        public void askBattery() {
            runOnUiThread(() -> {
                try {
                    Intent it = new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()));
                    startActivity(it);
                } catch (Exception e) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public String version() {
            return versionName() + " (Android " + Build.VERSION.RELEASE + ")";
        }
    }
}
