package com.lumora.pilot;

import android.annotation.SuppressLint;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.graphics.Typeface;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebBackForwardList;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/**
 * A small Android shell for the existing HTTPS Lumora private pilot.
 * The actual learning UI and account checks remain on the existing server.
 */
public final class MainActivity extends ComponentActivity {
    private static final int CREAM = 0xfffdf4ee;
    private static final int INK = 0xff49354a;
    private static final int ACCENT = 0xff854c86;
    private final Handler main = new Handler(Looper.getMainLooper());
    private LinearLayout root;
    private FrameLayout content;
    private ChromePalette chrome = ChromePalette.SAKURA;
    private boolean resumed;
    private boolean paletteProbePending;
    private final Runnable paletteProbe = new Runnable() {
        @Override public void run() {
            if (!resumed) return;
            syncPalette();
            String path = web == null ? "" : OriginPolicy.path(web.getUrl());
            main.postDelayed(this, "/me".equals(path) || "/onboarding".equals(path) ? 600 : 2400);
        }
    };
    private LinearLayout overlay;
    private TextView heading;
    private TextView detail;
    private ProgressBar spinner;
    private Button retry;
    private Button recover;
    private Button nativeReminders;
    private WebView web;
    private boolean loading;
    private boolean failed;
    private int generation;
    private Runnable loadDeadline;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                handleBack();
            }
        });
        // A launcher intent carries no trusted navigation data. Never read data/extras as a URL.
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        ChromePalette savedPalette = ChromePalette.fromKey(getSharedPreferences("native_chrome", MODE_PRIVATE)
                .getString("palette", "sakura"));
        if (savedPalette != null) chrome = savedPalette;
        root.setBackgroundColor(chrome.color(.5));
        setContentView(root);
        configureInsets(root);

        content = new FrameLayout(this);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        nativeReminders = new Button(this);
        nativeReminders.setText(R.string.reminder_open);
        nativeReminders.setAllCaps(false);
        nativeReminders.setTextColor(ACCENT);
        nativeReminders.setBackgroundColor(CREAM);
        nativeReminders.setVisibility(View.GONE);
        nativeReminders.setOnClickListener(v -> openReminderSettings());
        root.addView(nativeReminders, new LinearLayout.LayoutParams(-1, dp(48)));
        recover = new Button(this);
        recover.setText(R.string.recover_browser);
        recover.setAllCaps(false);
        recover.setTextColor(ACCENT);
        recover.setBackgroundColor(CREAM);
        recover.setVisibility(View.GONE);
        recover.setOnClickListener(v -> {
            Toast.makeText(this, R.string.recover_explanation, Toast.LENGTH_LONG).show();
            openBrowser(OriginPolicy.HOME + "login");
        });
        root.addView(recover, new LinearLayout.LayoutParams(-1, dp(48)));

        overlay = new LinearLayout(this);
        overlay.setOrientation(LinearLayout.VERTICAL);
        overlay.setGravity(Gravity.CENTER);
        overlay.setPadding(dp(28), dp(20), dp(28), dp(20));
        overlay.setBackgroundColor(CREAM);
        ImageView mascot = new ImageView(this);
        mascot.setImageResource(R.mipmap.ic_launcher);
        mascot.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        overlay.addView(mascot, new LinearLayout.LayoutParams(dp(96), dp(96)));
        heading = new TextView(this);
        heading.setGravity(Gravity.CENTER);
        heading.setTextColor(INK);
        heading.setTextSize(21);
        heading.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        addCentered(heading, dp(12));
        spinner = new ProgressBar(this);
        overlay.addView(spinner, new LinearLayout.LayoutParams(dp(28), dp(28)));
        detail = new TextView(this);
        detail.setTextColor(INK);
        detail.setGravity(Gravity.CENTER);
        detail.setTextSize(15);
        addCentered(detail, dp(12));
        retry = new Button(this);
        retry.setText(R.string.retry);
        retry.setAllCaps(false);
        retry.setOnClickListener(v -> startHome());
        addCentered(retry, dp(16));
        content.addView(overlay, new FrameLayout.LayoutParams(-1, -1));
        content.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or_,ob) -> {
            if (r-l != or_-ol || b-t != ob-ot) applyChrome();
        });
        applyChrome();
        startHome();
        if (state == null) handleLauncherAction(getIntent());
    }

    private void openReminderSettings() {
        startActivity(new Intent(this, ReminderSettingsActivity.class));
    }

    private void handleLauncherAction(Intent intent) {
        // Even an externally supplied action can only open this local settings UI.
        // Never consume an external URL, account data, or an instruction to enable alerts.
        if (intent != null && NativeReminders.OPEN_SETTINGS.equals(intent.getAction())) {
            openReminderSettings();
        }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleLauncherAction(intent);
    }

    private void updateNativeReminders(String url) {
        nativeReminders.setVisibility(!loading && !failed && "/me".equals(OriginPolicy.path(url))
                ? View.VISIBLE : View.GONE);
    }

    private void syncPalette() {
        WebView view = web;
        if (!resumed || loading || failed || paletteProbePending || view == null
                || !OriginPolicy.isTrusted(view.getUrl())) return;
        int page = generation;
        paletteProbePending = true;
        // Read only an allowlisted, non-sensitive theme name from the trusted top-level origin.
        // No JS interface, no local storage/DOM text/account access, and no external URL.
        try {
            view.evaluateJavascript("(() => location.origin === 'https://project-ticrr.vercel.app' "
                + "? document.documentElement.getAttribute('data-palette') : null)()", value -> {
            paletteProbePending = false;
            if (!resumed || view != web || page != generation || failed
                    || !OriginPolicy.isTrusted(view.getUrl())) return;
            ChromePalette next = ChromePalette.fromWebValue(value);
            if (next != null && next != chrome) {
                chrome = next;
                getSharedPreferences("native_chrome", MODE_PRIVATE).edit()
                        .putString("palette", chrome.key).apply();
                applyChrome();
            }
            });
        } catch (RuntimeException unavailable) {
            paletteProbePending = false;
        }
    }

    @SuppressWarnings("deprecation")
    private void applyChrome() {
        if (root == null || content == null) return;
        int width = Math.max(1, content.getWidth() > 0 ? content.getWidth() : root.getWidth());
        int height = Math.max(1, content.getHeight() > 0 ? content.getHeight() : root.getHeight());
        int[] top = chrome.edge(width, height, false);
        int[] bottom = chrome.edge(width, height, true);
        int left = root.getPaddingLeft(), upper = root.getPaddingTop();
        int right = root.getPaddingRight(), lower = root.getPaddingBottom();
        root.setBackground(new ChromeBackdrop(top, bottom));
        root.setPadding(left, upper, right, lower);
        overlay.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{chrome.color(0), chrome.color(.5), chrome.color(1)}));
        heading.setTextColor(chrome.ink);
        detail.setTextColor(chrome.ink);
        for (Button button : new Button[]{nativeReminders, recover}) {
            button.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, bottom));
            button.setTextColor(chrome.ink);
        }
        if (web != null) web.setBackgroundColor(chrome.color(.5));
        if (Build.VERSION.SDK_INT >= 30) {
            if (Build.VERSION.SDK_INT < 35) {
                getWindow().setStatusBarColor(Color.TRANSPARENT);
                getWindow().setNavigationBarColor(Color.TRANSPARENT);
            }
            getWindow().setNavigationBarContrastEnforced(false);
            getWindow().setStatusBarContrastEnforced(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(chrome.lightIcons ? 0 : mask, mask);
            }
        } else {
            getWindow().setStatusBarColor(top[2]);
            getWindow().setNavigationBarColor(bottom[2]);
            View decor = getWindow().getDecorView();
            int mask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            decor.setSystemUiVisibility((decor.getSystemUiVisibility() & ~mask)
                    | (chrome.lightIcons ? 0 : mask));
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void addCentered(View view, int margin) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = margin;
        overlay.addView(view, lp);
    }

    @SuppressWarnings("deprecation")
    private void configureInsets(View root) {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsAppearance(
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets system = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout());
                Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                int bottom = Math.max(system.bottom, keyboard.bottom);
                if (view.getPaddingLeft() != system.left || view.getPaddingTop() != system.top
                        || view.getPaddingRight() != system.right || view.getPaddingBottom() != bottom) {
                    view.setPadding(system.left, system.top, system.right, bottom);
                }
                // Native root already accounts for bars, cutouts and keyboard; do not
                // apply those same insets a second time inside the embedded content.
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        } else {
            // API 26 supports the light-navigation flag; the XML theme attribute
            // is API 27+. Keep both system bars readable on the older path.
            View decor = getWindow().getDecorView();
            decor.setSystemUiVisibility(decor.getSystemUiVisibility()
                    | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                    | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        // On API 26–29 the default decor plus adjustResize handles the system bars and IME.
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createWebView() {
        WebView view = new WebView(this);
        view.setBackgroundColor(chrome.color(.5));
        WebSettings settings = view.getSettings();
        // The developer-owned React UI needs JS and DOM storage. No addJavascriptInterface,
        // file/content URLs, credential bridge, or arbitrary external origin inside this WebView.
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setGeolocationEnabled(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " LumoraAndroidPilot/1");
        WebView.setWebContentsDebuggingEnabled(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, false);
        view.setWebViewClient(new PilotClient());
        view.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                request.deny();
            }
            @Override public void onGeolocationPermissionsShowPrompt(
                    String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, false, false);
            }
        });
        // External files are not downloaded to the device by the embedded app.
        view.setDownloadListener((url, userAgent, disposition, mimeType, length) ->
                Toast.makeText(this, R.string.link_blocked, Toast.LENGTH_SHORT).show());
        return view;
    }

    private final class PilotClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            OriginPolicy.Navigation action =
                    OriginPolicy.navigation(url, request.isForMainFrame(), request.hasGesture());
            if (action == OriginPolicy.Navigation.INTERNAL) return false;
            if (action == OriginPolicy.Navigation.EXTERNAL_BROWSER) openBrowser(url);
            else if (request.isForMainFrame()) {
                Toast.makeText(MainActivity.this, R.string.link_blocked, Toast.LENGTH_SHORT).show();
            }
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(
                WebView view, WebResourceRequest request) {
            // Defense in depth for main-frame loads that do not call shouldOverrideUrlLoading
            // (for example, some form submissions). Subresources still need HTTPS API/font access.
            if (request.isForMainFrame() && !OriginPolicy.isTrusted(request.getUrl().toString())) {
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                        Collections.emptyMap(),
                        new ByteArrayInputStream("Blocked navigation".getBytes(StandardCharsets.UTF_8)));
            }
            return null;
        }

        @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            if (view != web) return;
            if (!OriginPolicy.isTrusted(url)) {
                view.stopLoading();
                showFailure(R.string.secure_error);
                return;
            }
            startLoading();
        }

        @Override public void onPageCommitVisible(WebView view, String url) {
            finishPage(view, url);
        }

        @Override public void onPageFinished(WebView view, String url) {
            finishPage(view, url);
            if (view == web && OriginPolicy.isLogin(url)) view.clearHistory();
        }

        @Override public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
            if (view == web) {
                if (OriginPolicy.isLogin(url)) view.clearHistory();
                updateNativeReminders(url);
            }
        }

        @Override public void onReceivedError(WebView view, WebResourceRequest request,
                WebResourceError error) {
            if (view == web && request.isForMainFrame()) showFailure(R.string.retry_description);
        }

        @Override public void onReceivedHttpError(WebView view, WebResourceRequest request,
                WebResourceResponse response) {
            if (view == web && request.isForMainFrame() && response.getStatusCode() >= 500) {
                showFailure(R.string.retry_description);
            }
        }

        @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
            handler.cancel(); // Never continue on an invalid TLS certificate.
            if (view == web && loading && OriginPolicy.isTrusted(error.getUrl())) {
                showFailure(R.string.secure_error);
            }
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == web) {
                discardWebView();
                showFailure(R.string.renderer_error);
            }
            return true;
        }
    }

    private void startHome() {
        failed = false;
        startLoading();
        try {
            if (web == null) {
                web = createWebView();
                content.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
            }
            web.stopLoading();
            web.loadUrl(OriginPolicy.HOME);
        } catch (RuntimeException unavailableWebView) {
            discardWebView();
            showFailure(R.string.renderer_error);
        }
    }

    private void cancelLoadDeadline() {
        if (loadDeadline != null) {
            main.removeCallbacks(loadDeadline);
            loadDeadline = null;
        }
    }

    private void startLoading() {
        cancelLoadDeadline();
        loading = true;
        failed = false;
        int request = ++generation;
        overlay.setVisibility(View.VISIBLE);
        heading.setText(R.string.loading);
        detail.setVisibility(View.GONE);
        retry.setVisibility(View.GONE);
        spinner.setVisibility(View.VISIBLE);
        recover.setVisibility(View.GONE);
        nativeReminders.setVisibility(View.GONE);
        // No automatic retry. A stuck full-page load gets a user-controlled recovery action.
        loadDeadline = () -> {
            loadDeadline = null;
            if (loading && generation == request && !isFinishing()) {
                if (web != null) web.stopLoading();
                showFailure(R.string.retry_description);
            }
        };
        main.postDelayed(loadDeadline, 30_000);
    }

    private void finishPage(WebView view, String url) {
        if (view != web || failed || !OriginPolicy.isTrusted(url)) return;
        cancelLoadDeadline();
        loading = false;
        generation++;
        overlay.setVisibility(View.GONE);
        recover.setVisibility(OriginPolicy.isLogin(url) ? View.VISIBLE : View.GONE);
        updateNativeReminders(url);
        syncPalette();
    }

    private void showFailure(int message) {
        cancelLoadDeadline();
        loading = false;
        failed = true;
        generation++;
        overlay.setVisibility(View.VISIBLE);
        heading.setText(R.string.unavailable);
        spinner.setVisibility(View.GONE);
        detail.setText(message);
        detail.setVisibility(View.VISIBLE);
        retry.setVisibility(View.VISIBLE);
        recover.setVisibility(View.GONE);
        nativeReminders.setVisibility(View.GONE);
    }

    private void openBrowser(String url) {
        // Only the fixed login page for recovery, or a validated external HTTPS news link.
        if (!OriginPolicy.isExternalHttps(url) && !(OriginPolicy.HOME + "login").equals(url)) return;
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show();
        }
    }

    private void handleBack() {
        if (web == null || failed || OriginPolicy.isLogin(web.getUrl())) {
            finish();
            return;
        }
        WebBackForwardList history = web.copyBackForwardList();
        int previous = history.getCurrentIndex() - 1;
        if (previous >= 0) {
            String url = history.getItemAtIndex(previous).getUrl();
            if (OriginPolicy.isTrusted(url) && !OriginPolicy.isAuthPage(url)) {
                web.goBack();
                return;
            }
        }
        if (OriginPolicy.isAuthPage(web.getUrl()) || "/today".equals(OriginPolicy.path(web.getUrl()))
                || "/".equals(OriginPolicy.path(web.getUrl()))) finish();
        else web.loadUrl(OriginPolicy.HOME + "today");
    }

    @Override protected void onPause() {
        resumed = false;
        main.removeCallbacks(paletteProbe);
        if (web != null) {
            web.onPause();
            CookieManager.getInstance().flush();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        main.removeCallbacks(paletteProbe);
        main.post(paletteProbe);
        if (web != null) { web.onResume(); updateNativeReminders(web.getUrl()); }
        NativeReminders.ensure(this);
    }

    private void discardWebView() {
        WebView old = web;
        web = null;
        paletteProbePending = false;
        if (old != null) {
            content.removeView(old);
            old.destroy();
        }
    }

    @Override protected void onDestroy() {
        cancelLoadDeadline();
        main.removeCallbacksAndMessages(null);
        discardWebView();
        super.onDestroy();
    }
}
