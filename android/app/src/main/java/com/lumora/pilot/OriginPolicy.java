package com.lumora.pilot;

import java.net.URI;
import java.net.URISyntaxException;

/** Native navigation decisions, independent of the web UI and Android APIs. */
final class OriginPolicy {
    static final String HOST = "project-ticrr.vercel.app";
    static final String HOME = "https://" + HOST + "/";

    private OriginPolicy() {}

    private static URI httpsUri(String value) {
        if (value == null || value.trim().isEmpty()) return null;
        try {
            URI uri = new URI(value);
            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || uri.getHost() == null
                    || uri.getRawUserInfo() != null
                    || (uri.getPort() != -1 && uri.getPort() != 443)) {
                return null;
            }
            return uri;
        } catch (URISyntaxException e) {
            return null;
        }
    }

    static boolean isTrusted(String value) {
        URI uri = httpsUri(value);
        return uri != null && HOST.equalsIgnoreCase(uri.getHost());
    }

    static boolean isExternalHttps(String value) {
        URI uri = httpsUri(value);
        return uri != null && !HOST.equalsIgnoreCase(uri.getHost());
    }

    static String path(String value) {
        if (!isTrusted(value)) return "";
        String path = httpsUri(value).getPath();
        return path == null || path.isEmpty() ? "/" : path;
    }

    static boolean isLogin(String value) {
        return "/login".equals(path(value));
    }

    static boolean isAuthPage(String value) {
        String path = path(value);
        return "/login".equals(path) || "/auth/callback".equals(path)
                || "/reset-password".equals(path);
    }

    enum Navigation { INTERNAL, EXTERNAL_BROWSER, BLOCK }

    static Navigation navigation(String url, boolean mainFrame, boolean userGesture) {
        if (isTrusted(url)) return Navigation.INTERNAL;
        if (mainFrame && userGesture && isExternalHttps(url)) {
            return Navigation.EXTERNAL_BROWSER;
        }
        return Navigation.BLOCK;
    }
}
