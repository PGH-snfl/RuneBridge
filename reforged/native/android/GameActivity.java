package game.runebridge.offline;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebSettings;
import android.webkit.WebViewClient;

public final class GameActivity extends Activity {
    private WebView game;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        game.setBackgroundColor(0xff07192a);
        game.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings prefs = game.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setBlockNetworkLoads(true);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String next) {
                return true;
            }
        });
        setContentView(game);
        game.loadUrl("file:///android_asset/RuneBridge.html");
    }

    @Override protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }

    @Override protected void onDestroy() {
        setContentView(new android.view.View(this));
        game.destroy();
        super.onDestroy();
    }
}
