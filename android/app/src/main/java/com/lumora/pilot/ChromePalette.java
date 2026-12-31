package com.lumora.pilot;

/**
 * Native chrome colors derived from the existing --grad-bloom OKLCH stops in styles.css.
 * Match the top/bottom edges of the 135-degree gradient at the current content aspect ratio.
 * No arbitrary color strings, account details, or webpage commands cross the WebView boundary.
 */
enum ChromePalette {
    SAKURA("sakura", false, 0xff49354a, new double[][]{{.94,.05,30},{.90,.07,340},{.92,.05,290}}),
    OCEAN("ocean", false, 0xff24485e, new double[][]{{.92,.05,220},{.90,.07,180},{.92,.05,240}}),
    COSMIC("cosmic", true, 0xfff0eafc, new double[][]{{.28,.07,280},{.32,.10,300},{.25,.08,250}}),
    NATURE("nature", false, 0xff364731, new double[][]{{.93,.05,120},{.92,.05,80},{.90,.06,150}});

    final String key;
    final boolean lightIcons;
    final int ink;
    private final double[][] stops;

    ChromePalette(String key, boolean lightIcons, int ink, double[][] stops) {
        this.key = key;
        this.lightIcons = lightIcons;
        this.ink = ink;
        this.stops = stops;
    }

    static ChromePalette fromKey(String key) {
        for (ChromePalette value : values()) if (value.key.equals(key)) return value;
        return null;
    }

    // evaluateJavascript returns JSON, and only these four literal strings are accepted.
    static ChromePalette fromWebValue(String value) {
        for (ChromePalette p : values()) if (("\"" + p.key + "\"").equals(value)) return p;
        return null;
    }

    private static double[] lab(double[] lch) {
        double angle = Math.toRadians(lch[2]);
        return new double[]{lch[0], lch[1] * Math.cos(angle), lch[1] * Math.sin(angle)};
    }

    private static int channel(double v) {
        double clipped = Math.min(1, Math.max(0, v));
        return (int)Math.round(255 * (clipped <= .0031308
                ? 12.92 * clipped : 1.055 * Math.pow(clipped, 1.0 / 2.4) - .055));
    }

    int color(double progress) {
        double x = Math.max(0, Math.min(1, progress)) * 2;
        int i = Math.min(1, (int)x);
        double f = x - i;
        double[] p = lab(stops[i]), q = lab(stops[i + 1]);
        double L = p[0] + (q[0]-p[0])*f, a = p[1] + (q[1]-p[1])*f, b = p[2] + (q[2]-p[2])*f;
        double l = Math.pow(L + .3963377774*a + .2158037573*b, 3);
        double m = Math.pow(L - .1055613458*a - .0638541728*b, 3);
        double s = Math.pow(L - .0894841775*a - 1.2914855480*b, 3);
        int r = channel(4.0767416621*l - 3.3077115913*m + .2309699292*s);
        int g = channel(-1.2684380046*l + 2.6097574011*m - .3413193965*s);
        int blue = channel(-.0041960863*l - .7034186147*m + 1.7076147010*s);
        return 0xff000000 | (r << 16) | (g << 8) | blue;
    }

    int[] edge(int width, int height, boolean bottom) {
        double w = Math.max(1, width), h = Math.max(1, height);
        int[] colors = new int[5];
        for (int i = 0; i < colors.length; i++) {
            double p = ((bottom ? h : 0) + w * i / (colors.length - 1)) / (w + h);
            colors[i] = color(p);
        }
        return colors;
    }
}
