package com.lumora.pilot;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;

/** Paint the inset regions with a continuation of the web viewport's horizontal edge colors. */
final class ChromeBackdrop extends Drawable {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int[] top, bottom;

    ChromeBackdrop(int[] top, int[] bottom) { this.top = top; this.bottom = bottom; }

    @Override public void draw(Canvas canvas) {
        Rect r = getBounds();
        if (r.isEmpty()) return;
        float middle = r.exactCenterY();
        paint.setShader(new LinearGradient(r.left, 0, r.right, 0, top, null, Shader.TileMode.CLAMP));
        canvas.drawRect(r.left, r.top, r.right, middle, paint);
        paint.setShader(new LinearGradient(r.left, 0, r.right, 0, bottom, null, Shader.TileMode.CLAMP));
        canvas.drawRect(r.left, middle, r.right, r.bottom, paint);
        paint.setShader(null);
    }

    @Override public void setAlpha(int alpha) { paint.setAlpha(alpha); invalidateSelf(); }
    @Override public void setColorFilter(ColorFilter filter) { paint.setColorFilter(filter); invalidateSelf(); }
    @Override public int getOpacity() { return PixelFormat.OPAQUE; }
}
