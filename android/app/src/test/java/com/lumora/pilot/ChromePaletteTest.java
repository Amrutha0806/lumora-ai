package com.lumora.pilot;

import org.junit.Test;
import static org.junit.Assert.*;

public class ChromePaletteTest {
    @Test public void onlyFourCanonicalJsonValuesAccepted() {
        for (ChromePalette p : ChromePalette.values()) {
            assertEquals(p, ChromePalette.fromWebValue("\"" + p.key + "\""));
            assertEquals(p, ChromePalette.fromKey(p.key));
        }
        for (String invalid : new String[]{null, "null", "\"#f00\"", "\"cosmic-extra\"", "cosmic", "{}"}) {
            assertNull(ChromePalette.fromWebValue(invalid));
        }
    }

    @Test public void gradientCornersContinueCorrectEdges() {
        for (ChromePalette p : ChromePalette.values()) {
            int[] top = p.edge(400, 800, false), bottom = p.edge(400, 800, true);
            assertEquals(p.color(0), top[0]);
            assertEquals(p.color(1), bottom[4]);
            assertEquals(p.color(1.0/3), top[4]);
            assertEquals(p.color(2.0/3), bottom[0]);
            assertNotEquals(top[0], bottom[4]);
            for (int c : top) assertEquals(255, c >>> 24);
        }
    }

    @Test public void cosmicUsesLightIconsOtherPalettesUseDark() {
        assertTrue(ChromePalette.COSMIC.lightIcons);
        assertFalse(ChromePalette.SAKURA.lightIcons);
        assertFalse(ChromePalette.OCEAN.lightIcons);
        assertFalse(ChromePalette.NATURE.lightIcons);
    }
}
