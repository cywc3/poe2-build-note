package io.github.cywc3.poe2note;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * 시세 추적을 앱을 꺼도 계속 돌리는 서비스 (사용자 요청).
 * 상단에 '시세 추적 중' 알림을 띄워 둔 채(포그라운드 서비스) 주기마다 숨은 브라우저로 카카오 거래소를 열고
 * collect/trade.js 를 그대로 실행해 추적 중인 조건의 최저가를 다시 찾는다. 싸지면 휴대폰 알림.
 * 설정(추적 목록·주기·시세)은 웹이 Poe2App.followSet 으로 넘겨 주고(SharedPreferences "follow"),
 * 결과는 "state" 에 두었다가 앱을 열면 웹이 Poe2App.followGet 으로 받아 합친다.
 * 로그인·사람 확인은 여기서 하지 않음 — 풀렸으면 한 번 알리고 사용자가 앱에서 직접 로그인.
 */
public class FollowService extends Service {
    static final String PREF = "follow";
    static final String HOME = MainActivity.HOME;
    static final int NID = 4242;
    static volatile boolean running = false;

    final Handler ui = new Handler(Looper.getMainLooper());
    WebView wv;
    String job;
    boolean busy;
    long lastAt, nextAt;
    String lastMsg = "";
    JSONObject cfg, st;
    final List<String> notes = new ArrayList<>();
    Runnable tickR = this::tick, timeoutR;
    PowerManager.WakeLock wake;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREF, MODE_PRIVATE); }

    static void start(Context c) {
        Intent i = new Intent(c, FollowService.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    static void stop(Context c) {
        c.stopService(new Intent(c, FollowService.class));
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
        lastAt = prefs(this).getLong("lastAt", 0);
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null) {
            nm.createNotificationChannel(new NotificationChannel("follow_bg", "시세 추적 (계속 실행)", NotificationManager.IMPORTANCE_MIN));
            nm.createNotificationChannel(new NotificationChannel("price", "시세 추적", NotificationManager.IMPORTANCE_DEFAULT));
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification n = ongoing("시세 추적 준비 중");
        if (Build.VERSION.SDK_INT >= 34) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(NID, n);
        // 알람으로 깨어난 경우: 주기가 지났으면 바로 확인 (휴대폰이 잠들면 Handler 시계가 멈춰서 알람으로 깨움)
        if (intent != null && "tick".equals(intent.getAction())) {
            updateOngoing();
            if (System.currentTimeMillis() >= nextAt - 60000) { ui.removeCallbacks(tickR); tick(); }
            return START_STICKY;
        }
        ui.removeCallbacks(tickR);
        // 앱을 열 때마다 다시 불리므로, 주기가 안 지났으면 남은 시간만큼 기다림
        long iv = intervalMs(), wait = Math.max(5000, lastAt + iv - System.currentTimeMillis());
        if (lastAt == 0) wait = 15000;
        nextAt = System.currentTimeMillis() + wait;
        ui.postDelayed(tickR, wait);
        setAlarm(nextAt);
        updateOngoing();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        ui.removeCallbacksAndMessages(null);
        try { AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE); if (am != null) am.cancel(alarmPi()); } catch (Exception e) { }
        if (wv != null) { wv.destroy(); wv = null; }
        releaseWake();
        super.onDestroy();
    }

    long intervalMs() {
        int m = prefs(this).getInt("int", 60);
        return Math.max(15, m) * 60000L;
    }

    JSONObject loadCfg() {
        try { return new JSONObject(prefs(this).getString("cfg", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    static JSONObject loadState(Context c) {
        try { return new JSONObject(prefs(c).getString("state", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    PendingIntent openApp() {
        Intent it = new Intent(Intent.ACTION_VIEW, Uri.parse("poe2note://open?v=trade"), this, MainActivity.class);
        return PendingIntent.getActivity(this, 1, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    Notification ongoing(String text) { return ongoing(text, null); }

    /** 상단 고정 알림: 한 줄 요약 + 펼치면 추적 중인 장비마다 가장 최근 최저가 (사용자 요청) */
    Notification ongoing(String text, String big) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "follow_bg") : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.stat_notify_sync_noanim).setContentTitle("시세 추적 중").setContentText(text)
                .setOngoing(true).setContentIntent(openApp());
        if (big != null) b.setStyle(new Notification.BigTextStyle().bigText(big));
        return b.build();
    }

    /** 장비마다 '이름: 2.5디브 ▼0.3' 줄 (서비스가 본 값, 없으면 웹이 넘긴 값) + 보유 디브 */
    String priceLines(JSONObject c) {
        StringBuilder sb = new StringBuilder();
        JSONArray items = c.optJSONArray("items"); JSONObject s = loadState(this);
        double have = c.optDouble("myDiv", -1);
        for (int i = 0; items != null && i < items.length(); i++) {
            JSONObject f = items.optJSONObject(i); if (f == null) continue;
            JSONObject x = s.optJSONObject(f.optString("id"));
            boolean svc = x != null && x.optLong("at") >= f.optLong("at");
            double m = svc ? x.optDouble("min", -1) : f.optDouble("min", -1);
            double pv = svc ? x.optDouble("prev", -1) : f.optDouble("prev", -1);
            if (sb.length() > 0) sb.append("\n");
            sb.append(f.optString("name")).append(": ");
            if (m < 0) sb.append(svc && x.optString("err").length() > 0 ? "확인 못 함" : (f.optLong("at") > 0 || svc ? "매물 없음" : "아직 확인 안 함"));
            else {
                sb.append(fmt(m)).append("디브");
                if (pv >= 0 && Math.abs(m - pv) >= 0.01) sb.append(m < pv ? " ▼" : " ▲").append(fmt(Math.abs(m - pv)));
                if (have >= 0) sb.append(have >= m ? " (살 수 있음)" : " (" + fmt(m - have) + " 모자람)");
            }
        }
        if (have >= 0) sb.append(sb.length() > 0 ? "\n" : "").append("보유 ").append(fmt(have)).append("디브");
        return sb.toString();
    }

    static String hm(long t) { return new SimpleDateFormat("HH:mm", Locale.KOREA).format(new Date(t)); }

    void updateOngoing() {
        int n = loadCfg().optJSONArray("items") == null ? 0 : loadCfg().optJSONArray("items").length();
        String t = n + "개 · " + (busy ? "확인 중…" : (lastAt > 0 ? "마지막 " + hm(lastAt) + " · " : "") + "다음 " + hm(nextAt)) + (lastMsg.isEmpty() ? "" : " · " + lastMsg);
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        String lines = priceLines(loadCfg());
        if (nm != null) nm.notify(NID, ongoing(t, lines.isEmpty() ? t : lines + "\n" + t));
    }

    void schedule() {
        ui.removeCallbacks(tickR);
        nextAt = System.currentTimeMillis() + intervalMs();
        ui.postDelayed(tickR, intervalMs());
        setAlarm(nextAt);
        updateOngoing();
    }

    /* Handler.postDelayed 는 휴대폰이 깊이 잠들면(Doze) 시계가 멈춰 제때 안 돎(사용자: 22:59 예정이 23:28까지 안 됨)
       → AlarmManager 로 그 시각에 서비스를 깨움. setAndAllowWhileIdle 은 잠든 상태에서도 울림(몇 분 늦을 수 있음) */
    PendingIntent alarmPi() {
        Intent i = new Intent(this, FollowService.class).setAction("tick");
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return Build.VERSION.SDK_INT >= 26 ? PendingIntent.getForegroundService(this, 7, i, fl) : PendingIntent.getService(this, 7, i, fl);
    }
    void setAlarm(long at) {
        try {
            AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = alarmPi();
            am.cancel(pi);
            if (Build.VERSION.SDK_INT >= 31 && am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (Exception e) { /* 알람 실패해도 Handler 예약은 남아 있음 */ }
    }

    void tick() {
        if (busy) return;
        cfg = loadCfg();
        JSONArray items = cfg.optJSONArray("items");
        if (items == null || items.length() == 0 || !prefs(this).getBoolean("bg", false)) { stopSelf(); return; }
        busy = true; notes.clear(); updateOngoing();
        acquireWake();
        new Thread(() -> {
            String src = fetch(HOME + "collect/trade.js?" + System.currentTimeMillis());
            ui.post(() -> run(src));
        }).start();
    }

    void acquireWake() {
        try {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "poe2note:follow");
            wake.acquire(6 * 60000L);
        } catch (Exception ignored) { }
    }

    void releaseWake() { try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) { } wake = null; }

    static String fetch(String u) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
            c.setConnectTimeout(20000); c.setReadTimeout(30000);
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int r;
                while ((r = in.read(b)) > 0) bo.write(b, 0, r);
                return bo.toString("UTF-8");
            }
        } catch (Exception e) { return null; }
    }

    void run(String src) {
        if (src == null) { end("trade.js 를 못 받음(인터넷?)"); return; }
        try {
            JSONArray items = cfg.optJSONArray("items"), jobs = new JSONArray();
            for (int i = 0; i < items.length(); i++) {
                JSONObject f = items.getJSONObject(i);
                jobs.put(new JSONObject().put("key", f.getString("id")).put("steps", new JSONArray().put(f.get("q"))));
            }
            long rateAt = prefs(this).getLong("rateAt", 0);
            JSONObject args = new JSONObject().put("league", cfg.optString("league", "")).put("jobs", jobs).put("rules", new JSONArray())
                    .put("per", 3).put("budget", 0).put("rate", System.currentTimeMillis() - rateAt > 30 * 60000L);
            // 공개 창고 화폐도 같이 셈(웹에서 한 번 불러온 적이 있으면 acct 가 옴)
            if (cfg.optString("acct", "").length() > 0) args.put("wallet", new JSONObject().put("account", cfg.optString("acct")));
            final String script = "const ARGS=" + args + ";\n" + src;
            st = loadState(this);
            job = "bg" + System.currentTimeMillis();
            if (wv == null) {
                wv = new WebView(this);
                WebSettings s = wv.getSettings();
                s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true);
                CookieManager.getInstance().setAcceptCookie(true);
                wv.addJavascriptInterface(new Bot(), "PoeBot");
            }
            final String jid = job;
            wv.setWebViewClient(new WebViewClient() {
                @Override
                public void onPageFinished(WebView view, String url) {
                    if (!jid.equals(job) || url == null || url.startsWith("about:")) return;
                    ui.postDelayed(() -> inject(jid, script), 1500);
                }
            });
            timeoutR = () -> end("시간 초과");
            ui.postDelayed(timeoutR, 5 * 60000L);
            wv.loadUrl(cfg.optString("url", "https://poe.kakaogames.com/api/trade2/data/leagues"));
        } catch (Exception e) { end("오류: " + e.getMessage()); }
    }

    void inject(String jid, String script) {
        if (!jid.equals(job) || wv == null) return;
        String id = JSONObject.quote(jid);
        wv.evaluateJavascript("(async()=>{const __JOB=" + id + ";if(window.__bgRun===__JOB)return;window.__bgRun=__JOB;try{"
                + "for(let i=0;i<40&&/just a moment|잠시만|attention required/i.test(document.title);i++) await new Promise(r=>setTimeout(r,500));"
                + "const r=await (async()=>{" + script + "\n})();"
                + "PoeBot.done(" + id + ",true,typeof r==='string'?r:JSON.stringify(r));"
                + "}catch(e){PoeBot.done(" + id + ",false,String(e&&e.message||e));}})()", null);
    }

    class Bot {
        @JavascriptInterface
        public void progress(String id, String payload) { ui.post(() -> onProgress(id, payload)); }

        @JavascriptInterface
        public void done(String id, boolean ok, String payload) {
            ui.post(() -> { if (id.equals(job)) end(ok ? null : (payload != null && payload.contains("LOGIN") ? "LOGIN" : payload)); });
        }
    }

    double toDiv(JSONObject p) {
        if (p == null) return -1;
        double a = p.optDouble("amount", -1); String c = p.optString("cur");
        SharedPreferences sp = prefs(this);
        double rate = Double.longBitsToDouble(sp.getLong("rate", Double.doubleToLongBits(cfg.optDouble("rate", 0))));
        double crate = Double.longBitsToDouble(sp.getLong("crate", Double.doubleToLongBits(cfg.optDouble("crate", 0))));
        if ("divine".equals(c)) return a;
        if ("exalted".equals(c) && rate > 0) return a / rate;
        if ("chaos".equals(c) && crate > 0) return a / crate;
        return -1;
    }

    void onProgress(String id, String payload) {
        if (!id.equals(job)) return;
        try {
            JSONObject p = new JSONObject(payload);
            SharedPreferences.Editor ed = prefs(this).edit();
            if (p.has("rate")) ed.putLong("rate", Double.doubleToLongBits(p.getDouble("rate"))).putLong("rateAt", System.currentTimeMillis());
            if (p.has("crate")) ed.putLong("crate", Double.doubleToLongBits(p.getDouble("crate")));
            ed.apply();
            if (p.has("wallet")) {
                JSONObject w = p.getJSONObject("wallet");
                double rate = Double.longBitsToDouble(prefs(this).getLong("rate", Double.doubleToLongBits(cfg.optDouble("rate", 0))));
                double crate = Double.longBitsToDouble(prefs(this).getLong("crate", Double.doubleToLongBits(cfg.optDouble("crate", 0))));
                double d = w.optDouble("divine", 0) + (rate > 0 ? w.optDouble("exalted", 0) / rate : 0) + (crate > 0 ? w.optDouble("chaos", 0) / crate : 0);
                d = Math.round(d * 10) / 10.0;
                prefs(this).edit().putString("wallet", w.toString()).apply();
                cfg.put("myDiv", d);
                prefs(this).edit().putString("cfg", cfg.toString()).apply();
                return;
            }
            if (!p.has("key")) return;
            String key = p.getString("key");
            JSONObject f = null; JSONArray items = cfg.optJSONArray("items");
            for (int i = 0; items != null && i < items.length(); i++) if (key.equals(items.getJSONObject(i).optString("id"))) f = items.getJSONObject(i);
            if (f == null) return;
            long now = System.currentTimeMillis();
            JSONObject s = st.optJSONObject(key);
            // 이전 최저가: 서비스가 더 최근에 본 값, 아니면 웹이 넘겨 준 값
            double old = s != null && s.optLong("at") >= f.optLong("at") ? s.optDouble("min", -1) : f.optDouble("min", -1);
            JSONArray hist = s != null && s.optJSONArray("hist") != null ? s.getJSONArray("hist") : (f.optJSONArray("hist") != null ? f.getJSONArray("hist") : new JSONArray());
            double best = s != null && s.has("best") ? s.optDouble("best", -1) : f.optDouble("best", -1);
            JSONObject ns = new JSONObject().put("at", now).put("cnt", p.optInt("total"));
            if (!p.isNull("err") && p.optString("err").length() > 0) {
                ns.put("err", p.optString("err")).put("min", old).put("hist", hist).put("best", best);
            } else {
                double d = -1; String raw = ""; String seller = "";
                JSONArray its = p.optJSONArray("items");
                for (int i = 0; its != null && i < its.length(); i++) {
                    JSONObject o = its.getJSONObject(i); double v = toDiv(o.optJSONObject("price"));
                    if (v >= 0 && (d < 0 || v < d)) { d = v; JSONObject pr = o.optJSONObject("price"); raw = pr.optString("amount") + " " + pr.optString("cur"); seller = o.optString("seller"); }
                }
                if (d >= 0) d = Math.round(d * 100) / 100.0;
                ns.put("min", d).put("prev", old).put("raw", raw).put("seller", seller);
                if (d >= 0) {
                    best = best < 0 ? d : Math.min(best, d);
                    hist.put(new JSONArray().put(now).put(d));
                    while (hist.length() > 30) hist.remove(0);
                    double tg = f.isNull("target") ? -1 : f.optDouble("target", -1);
                    String name = f.optString("name");
                    if (old >= 0 && d < old * 0.99) notes.add(name + ": " + fmt(old) + " → " + fmt(d) + " 디브" + (tg >= 0 && d <= tg ? " (알림 가격 이하)" : ""));
                    else if (tg >= 0 && d <= tg && !(old >= 0 && old <= tg)) notes.add(name + ": " + fmt(d) + " 디브 — 알림 가격 " + fmt(tg) + " 이하");
                }
                ns.put("best", best).put("hist", hist);
            }
            st.put(key, ns);
            prefs(this).edit().putString("state", st.toString()).putLong("stateAt", now).apply();
        } catch (Exception ignored) { }
    }

    static String fmt(double d) { return d >= 10 ? String.valueOf(Math.round(d)) : d >= 1 ? String.valueOf(Math.round(d * 10) / 10.0) : String.valueOf(Math.round(d * 100) / 100.0); }

    void end(String err) {
        if (timeoutR != null) ui.removeCallbacks(timeoutR);
        job = null; busy = false;
        if (wv != null) wv.loadUrl("about:blank");
        lastAt = System.currentTimeMillis();
        SharedPreferences sp = prefs(this);
        SharedPreferences.Editor ed = sp.edit().putLong("lastAt", lastAt);
        if ("LOGIN".equals(err)) {
            lastMsg = "거래소가 막음";
            if (!sp.getBoolean("loginWarned", false)) { push("시세 추적: 카카오 거래소가 요청을 막았어요", "사람 확인이 필요할 수 있어요. 앱을 열고 '카카오 거래소 로그인' 창에서 확인을 마쳐 주세요."); ed.putBoolean("loginWarned", true); }
        } else if (err != null) {
            lastMsg = "확인 못 함";
        } else {
            lastMsg = ""; ed.putBoolean("loginWarned", false);
        }
        ed.putString("lastErr", err == null ? "" : err).apply();
        if (!notes.isEmpty()) push(notes.size() > 1 ? "목표 장비 " + notes.size() + "개가 싸졌어요" : "목표 장비가 싸졌어요", String.join("\n", notes) + "\n\n지금 최저가\n" + priceLines(cfg));
        releaseWake();
        // 앱이 열려 있으면 바로 화면에 반영
        MainActivity a = MainActivity.inst;
        if (a != null && a.web != null) a.web.evaluateJavascript("window.poe2FollowBg && window.poe2FollowBg()", null);
        schedule();
    }

    void push(String title, String text) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null) return;
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "price") : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.stat_notify_more).setContentTitle(title).setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(openApp());
        nm.notify((int) (System.currentTimeMillis() % 100000), b.build());
    }
}
