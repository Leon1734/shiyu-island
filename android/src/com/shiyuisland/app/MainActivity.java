package com.shiyuisland.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String BASE_URL = "https://" + APP_HOST + "/";
    private static final int FILE_CHOOSER_REQ = 1001;
    private static final String PREFS_NAME = "shiyu_shell_prefs";
    private static final String KEY_SAFE_AREA = "safe_area_enabled";
    private static final String KEY_TTS_RATE = "tts_rate_id";

    private final Object ttsLock = new Object();
    private SharedPreferences shellPrefs;
    private volatile boolean safeAreaEnabled = true;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        shellPrefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        safeAreaEnabled = shellPrefs.getBoolean(KEY_SAFE_AREA, true);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFFF0F2E9);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        // Apply system bar and display cutout insets for Android 15 edge-to-edge when enabled.
        webView.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                if (!safeAreaEnabled) {
                    v.setPadding(0, 0, 0, 0);
                    return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? WindowInsets.CONSUMED : insets;
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    Insets sys = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    v.setPadding(sys.left, sys.top, sys.right, sys.bottom);
                    return WindowInsets.CONSUMED;
                }
                v.setPadding(
                        insets.getSystemWindowInsetLeft(),
                        insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(),
                        insets.getSystemWindowInsetBottom());
                return insets.consumeSystemWindowInsets();
            }
        });

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new AndroidBridge(), "ShiyuAndroid");
        webView.setWebViewClient(new OfflineWebViewClient());
        webView.setWebChromeClient(new FileChooserChromeClient());

        setContentView(webView);
        initTts();
        webView.loadUrl(BASE_URL + "index.html");
    }

    private void initTts() {
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) {
                    return;
                }
                synchronized (ttsLock) {
                    if (tts == null) return;
                    Locale[] candidates = new Locale[]{Locale.SIMPLIFIED_CHINESE, Locale.CHINA, Locale.CHINESE};
                    for (Locale loc : candidates) {
                        int res = tts.setLanguage(loc);
                        if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
                            ttsReady = true;
                            break;
                        }
                    }
                    if (!ttsReady) return;
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override
                        public void onStart(String utteranceId) {
                            dispatchTtsEvent("start", utteranceId);
                        }

                        @Override
                        public void onDone(String utteranceId) {
                            dispatchTtsEvent("done", utteranceId);
                        }

                        @Override
                        public void onError(String utteranceId) {
                            dispatchTtsEvent("error", utteranceId);
                        }

                        @Override
                        public void onError(String utteranceId, int errorCode) {
                            dispatchTtsEvent("error", utteranceId);
                        }
                    });
                }
            }
        });
    }

    private void stopTtsInternal() {
        synchronized (ttsLock) {
            if (tts != null) {
                try {
                    tts.stop();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private void dispatchTtsEvent(final String event, final String utteranceId) {
        final String safeEvent = event == null ? "" : event.replaceAll("[^a-zA-Z0-9_-]", "");
        final String safeId = utteranceId == null ? "" : utteranceId.replaceAll("[^a-zA-Z0-9_-]", "");
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView == null) return;
                webView.evaluateJavascript(
                        "window.__shiyuAndroidTtsEvent&&window.__shiyuAndroidTtsEvent('"
                                + safeEvent + "','" + safeId + "');",
                        null);
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER_REQ || filePathCallback == null) {
            return;
        }
        Uri[] results = null;
        if (resultCode == RESULT_OK && data != null) {
            Uri uri = data.getData();
            if (uri != null) {
                results = new Uri[]{uri};
            }
        }
        filePathCallback.onReceiveValue(results);
        filePathCallback = null;
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onPause() {
        stopTtsInternal();
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        synchronized (ttsLock) {
            if (tts != null) {
                try {
                    tts.stop();
                    tts.shutdown();
                } catch (Exception ignored) {
                }
                tts = null;
            }
            ttsReady = false;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private final class OfflineWebViewClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !APP_HOST.equalsIgnoreCase(uri.getHost())) {
                return null;
            }

            String rawPath = uri.getPath();
            if ("/__shiyu/status".equals(rawPath)) {
                byte[] body = ("{\"ok\":true,\"version\":\"0.27.0\",\"offline\":true,\"shell\":\"android\",\"safeArea\":" + safeAreaEnabled + "}")
                        .getBytes(StandardCharsets.UTF_8);
                return new WebResourceResponse("application/json", "utf-8", new ByteArrayInputStream(body));
            }

            String rel = normalizeAssetPath(rawPath);
            if (rel == null) {
                return notFoundResponse();
            }

            AssetManager assets = getAssets();
            try {
                InputStream stream = assets.open("www/" + rel);
                String mime = mimeFor(rel);
                String encoding = isBinaryMime(mime) ? null : "utf-8";
                return new WebResourceResponse(mime, encoding, stream);
            } catch (IOException ignored) {
                return notFoundResponse();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && APP_HOST.equalsIgnoreCase(uri.getHost())) {
                return false;
            }
            // Block outbound navigation to keep the app offline-only.
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            String bridgeJs = "(function(){"
                    + "if(window.__shiyuAndroidHooked)return;"
                    + "window.__shiyuAndroidHooked=true;"
                    + "window.print=function(){if(window.ShiyuAndroid){window.ShiyuAndroid.printPage(document.title||'诗屿');}};"
                    + "document.addEventListener('click',function(e){"
                    + "var a=e.target&&e.target.closest?e.target.closest('a[download]'):null;"
                    + "if(!a||!a.href||a.href.indexOf('blob:')!==0||!window.ShiyuAndroid)return;"
                    + "e.preventDefault();"
                    + "var name=a.getAttribute('download')||'shiyu-export.txt';"
                    + "fetch(a.href).then(function(r){return r.text().then(function(t){return{t:t,m:r.headers.get('content-type')||'text/plain'};});})"
                    + ".then(function(d){window.ShiyuAndroid.saveText(name,d.m,d.t);});"
                    + "},true);"
                    + "var origClick=HTMLAnchorElement.prototype.click;"
                    + "HTMLAnchorElement.prototype.click=function(){"
                    + "if(this.download&&this.href&&this.href.indexOf('blob:')===0&&window.ShiyuAndroid){"
                    + "var name=this.download||'shiyu-export.txt';"
                    + "fetch(this.href).then(function(r){return r.text().then(function(t){return{t:t,m:r.headers.get('content-type')||'text/plain'};});})"
                    + ".then(function(d){window.ShiyuAndroid.saveText(name,d.m,d.t);});"
                    + "return;}"
                    + "return origClick.apply(this,arguments);"
                    + "};"
                    + "})();";
            view.evaluateJavascript(bridgeJs, null);
        }
    }

    private final class FileChooserChromeClient extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(null);
            }
            filePathCallback = callback;
            Intent intent = params.createIntent();
            try {
                startActivityForResult(intent, FILE_CHOOSER_REQ);
                return true;
            } catch (Exception e) {
                filePathCallback = null;
                return false;
            }
        }
    }

    private final class AndroidBridge {
        @JavascriptInterface
        public boolean isSafeAreaEnabled() {
            return safeAreaEnabled;
        }

        @JavascriptInterface
        public void setSafeAreaEnabled(final boolean enabled) {
            safeAreaEnabled = enabled;
            if (shellPrefs != null) {
                shellPrefs.edit().putBoolean(KEY_SAFE_AREA, enabled).apply();
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    if (!enabled) {
                        webView.setPadding(0, 0, 0, 0);
                    }
                    webView.requestApplyInsets();
                }
            });
        }

        @JavascriptInterface
        public String getSpeechRateId() {
            if (shellPrefs == null) return "";
            String saved = shellPrefs.getString(KEY_TTS_RATE, "");
            if ("gentle".equals(saved) || "slow".equals(saved) || "normal".equals(saved) || "brisk".equals(saved)) {
                return saved;
            }
            return "";
        }

        @JavascriptInterface
        public void setSpeechRateId(final String rateId) {
            if (shellPrefs == null) return;
            if ("gentle".equals(rateId) || "slow".equals(rateId) || "normal".equals(rateId) || "brisk".equals(rateId)) {
                shellPrefs.edit().putString(KEY_TTS_RATE, rateId).apply();
            }
        }

        @JavascriptInterface
        public boolean isTtsReady() {
            synchronized (ttsLock) {
                return tts != null && ttsReady;
            }
        }

        @JavascriptInterface
        public boolean speak(final String text, final float rate, final String utteranceId) {
            if (text == null || text.trim().isEmpty()) return false;
            final String safeId = utteranceId == null ? "shiyu-tts" : utteranceId.replaceAll("[^a-zA-Z0-9_-]", "");
            final float clamped = Math.max(0.5f, Math.min(1.5f, rate));
            synchronized (ttsLock) {
                if (tts == null || !ttsReady) return false;
                try {
                    tts.setSpeechRate(clamped);
                    return tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, safeId) == TextToSpeech.SUCCESS;
                } catch (Exception ignored) {
                    return false;
                }
            }
        }

        @JavascriptInterface
        public void stopSpeak() {
            stopTtsInternal();
        }

        @JavascriptInterface
        public void printPage(final String jobTitle) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (pm == null) {
                        Toast.makeText(MainActivity.this, "当前设备不支持打印服务", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    String safeTitle = (jobTitle == null || jobTitle.trim().isEmpty()) ? "诗屿" : jobTitle.trim();
                    pm.print(safeTitle, webView.createPrintDocumentAdapter(safeTitle), new PrintAttributes.Builder().build());
                }
            });
        }

        @JavascriptInterface
        public void saveText(final String filename, final String mimeType, final String content) {
            final String safeName = sanitizeFilename(filename);
            final String safeMime = cleanMime(mimeType);
            final byte[] data = (content == null ? "" : content).getBytes(StandardCharsets.UTF_8);
            try {
                String savedPath = writeDownloadFile(safeName, safeMime, data);
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this, "已保存：" + savedPath, Toast.LENGTH_LONG).show();
                    }
                });
            } catch (final Exception e) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this, "保存失败：" + e.getMessage(), Toast.LENGTH_SHORT).show();
                    }
                });
            }
        }
    }

    private String writeDownloadFile(String filename, String mime, byte[] data) throws IOException {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver resolver = getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ShiyuIsland");
            Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri != null) {
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out != null) {
                        out.write(data);
                        return "Download/ShiyuIsland/" + filename;
                    }
                }
            }
        }
        File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) dir = getFilesDir();
        if (!dir.exists()) dir.mkdirs();
        File target = new File(dir, filename);
        try (FileOutputStream fos = new FileOutputStream(target)) {
            fos.write(data);
        }
        return target.getName();
    }

    private static String normalizeAssetPath(String rawPath) {
        if (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath)) {
            return "index.html";
        }
        String trimmed = rawPath.startsWith("/") ? rawPath.substring(1) : rawPath;
        if (trimmed.isEmpty()) return "index.html";
        if (trimmed.contains("..") || trimmed.contains("\\")) return null;
        return trimmed;
    }

    private static String sanitizeFilename(String raw) {
        String base = raw == null ? "shiyu-export.txt" : raw.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return base.isEmpty() ? "shiyu-export.txt" : base;
    }

    private static String cleanMime(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "text/plain";
        int semi = raw.indexOf(';');
        return (semi > 0 ? raw.substring(0, semi) : raw).trim();
    }

    private static String mimeFor(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    private static boolean isBinaryMime(String mime) {
        return "image/png".equals(mime) || "application/octet-stream".equals(mime);
    }

    private static WebResourceResponse notFoundResponse() {
        byte[] body = "Not Found".getBytes(StandardCharsets.UTF_8);
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(body));
    }
}
