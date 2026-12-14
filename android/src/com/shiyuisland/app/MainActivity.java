package com.shiyuisland.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.ViewGroup;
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

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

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
        webView.loadUrl(BASE_URL + "index.html");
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
                byte[] body = ("{\"ok\":true,\"version\":\"0.25.0\",\"offline\":true,\"shell\":\"android\"}")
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
