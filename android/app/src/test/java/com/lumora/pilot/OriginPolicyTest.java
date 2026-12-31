package com.lumora.pilot;

import org.junit.Test;
import static org.junit.Assert.*;

public class OriginPolicyTest {
    @Test public void onlyExactHttpsPilotOriginIsTrusted() {
        assertTrue(OriginPolicy.isTrusted(OriginPolicy.HOME));
        assertTrue(OriginPolicy.isTrusted("https://PROJECT-TICRR.vercel.app:443/today"));
        for (String url : new String[]{
                "http://project-ticrr.vercel.app/", "https://project-ticrr.vercel.app.evil.test/",
                "https://evil.test/project-ticrr.vercel.app", "https://project-ticrr.vercel.app@evil.test/",
                "https://evil.test@project-ticrr.vercel.app/", "https://project-ticrr.vercel.app:444/",
                "https://project-ticrr.vercel.app./", "https://project-ticrr.vercel.app%2Eevil.test/",
                "https://project-ticrr.vercel.app\\@evil.test/", "javascript:alert(1)",
                "intent://project-ticrr.vercel.app", "file:///data/private", "content://provider/a",
                "data:text/html,a", "https://lumora-bloom.vercel.app/", "", null
        }) assertFalse(String.valueOf(url), OriginPolicy.isTrusted(url));
    }

    @Test public void externalLinksNeedAnExplicitTopLevelGestureAndHttps() {
        String source = "https://example.org/article";
        assertEquals(OriginPolicy.Navigation.EXTERNAL_BROWSER, OriginPolicy.navigation(source, true, true));
        assertEquals(OriginPolicy.Navigation.BLOCK, OriginPolicy.navigation(source, false, true));
        assertEquals(OriginPolicy.Navigation.BLOCK, OriginPolicy.navigation(source, true, false));
        assertEquals(OriginPolicy.Navigation.BLOCK, OriginPolicy.navigation("http://example.org/", true, true));
        assertEquals(OriginPolicy.Navigation.BLOCK, OriginPolicy.navigation("intent://example.org/", true, true));
        assertEquals(OriginPolicy.Navigation.INTERNAL, OriginPolicy.navigation(OriginPolicy.HOME, true, false));
    }

    @Test public void historyNeverTreatsHostLookalikesAsAuthPages() {
        assertTrue(OriginPolicy.isLogin(OriginPolicy.HOME + "login?foo=bar"));
        assertTrue(OriginPolicy.isAuthPage(OriginPolicy.HOME + "auth/callback?code=synthetic"));
        assertTrue(OriginPolicy.isAuthPage(OriginPolicy.HOME + "reset-password"));
        assertFalse(OriginPolicy.isAuthPage(OriginPolicy.HOME + "garden"));
        assertFalse(OriginPolicy.isAuthPage("https://evil.test/login"));
        assertEquals("", OriginPolicy.path("https://evil.test/today"));
    }
}
