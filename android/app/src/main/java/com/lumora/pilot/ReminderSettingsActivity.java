package com.lumora.pilot;

import android.Manifest;
import android.app.TimePickerDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.format.DateFormat;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.ComponentActivity;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;

/** Native settings intentionally separate from the web account and its PWA reminders. */
public final class ReminderSettingsActivity extends ComponentActivity {
    private static final int REQUEST_NOTIFICATIONS = 51;
    private static final int ENABLE = 1;
    private static final int TEST = 2;
    private static final int INK = 0xff49354a;
    private static final int ACCENT = 0xff854c86;
    private static final int CREAM = 0xfffdf4ee;
    private LocalTime draftTime;
    private int pendingAction;
    private TextView state;
    private TextView feedback;
    private Button choose;
    private Button disable;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        NativeReminders.channel(this);
        draftTime = saved == null ? NativeReminders.time(this)
                : LocalTime.of(saved.getInt("hour"), saved.getInt("minute"));
        if (saved != null) pendingAction = saved.getInt("pending_action");

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(CREAM);
        scroll.setFillViewport(true);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setPadding(dp(22), dp(18), dp(22), dp(24));
        scroll.addView(layout, new ScrollView.LayoutParams(-1, -2));
        setContentView(scroll);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            scroll.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
            scroll.requestApplyInsets();
        }

        addButton(layout, R.string.reminder_back, v -> finish());
        TextView title = addText(layout, R.string.reminder_settings_title, 25, true);
        if (Build.VERSION.SDK_INT >= 28) title.setAccessibilityHeading(true);
        addText(layout, R.string.reminder_settings_intro, 15, false);
        state = addText(layout, R.string.reminder_off, 16, true);
        choose = addButton(layout, R.string.reminder_choose_time, v -> pickTime());
        addButton(layout, R.string.reminder_enable, v -> requestOrPerform(ENABLE));
        disable = addButton(layout, R.string.reminder_disable, v -> {
            NativeReminders.disable(this);
            draftTime = NativeReminders.time(this);
            render();
            feedback.setText(R.string.reminder_disabled_feedback);
        });
        addButton(layout, R.string.reminder_test, v -> requestOrPerform(TEST));
        addButton(layout, R.string.reminder_system_settings, v -> openSystemSettings());
        feedback = addText(layout, R.string.reminder_feedback_blank, 14, false);
        feedback.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        addText(layout, R.string.reminder_privacy, 14, false);
        addText(layout, R.string.reminder_limits, 14, false);
        render();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private TextView addText(LinearLayout parent, int string, int size, boolean bold) {
        TextView text = new TextView(this);
        text.setText(string);
        text.setTextSize(size);
        text.setTextColor(INK);
        if (bold) text.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(9);
        lp.bottomMargin = dp(9);
        parent.addView(text, lp);
        return text;
    }

    private Button addButton(LinearLayout parent, int string, View.OnClickListener click) {
        Button button = new Button(this);
        button.setText(string);
        button.setTextColor(ACCENT);
        button.setAllCaps(false);
        button.setMinHeight(dp(48));
        button.setOnClickListener(click);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(3);
        parent.addView(button, lp);
        return button;
    }

    private void pickTime() {
        new TimePickerDialog(this, (view, hour, minute) -> {
            draftTime = LocalTime.of(hour, minute);
            render();
            feedback.setText(R.string.reminder_time_unsaved);
        }, draftTime.getHour(), draftTime.getMinute(), DateFormat.is24HourFormat(this)).show();
    }

    private String formatted(LocalTime time) {
        return time.format(DateTimeFormatter.ofPattern(DateFormat.is24HourFormat(this) ? "HH:mm" : "h:mm a"));
    }

    private void render() {
        if (state == null) return;
        choose.setText(getString(R.string.reminder_time_label, formatted(draftTime)));
        boolean on = NativeReminders.enabled(this);
        disable.setEnabled(on);
        if (!on) {
            state.setText(R.string.reminder_off);
        } else if (!NativeReminders.canNotify(this)) {
            state.setText(R.string.reminder_permission_paused);
        } else if (NativeReminders.plannedAt(this) == 0) {
            state.setText(R.string.reminder_not_scheduled);
        } else {
            String when = Instant.ofEpochMilli(NativeReminders.plannedAt(this))
                    .atZone(ZoneId.systemDefault())
                    .format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT));
            state.setText(getString(R.string.reminder_next, when));
        }
    }

    private void requestOrPerform(int action) {
        if (Build.VERSION.SDK_INT >= 33 && !NativeReminders.permissionGranted(this)) {
            pendingAction = action;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
            return;
        }
        if (!NativeReminders.canNotify(this)) {
            feedback.setText(R.string.reminder_permission_blocked);
            render();
            return;
        }
        perform(action);
    }

    private void perform(int action) {
        if (action == ENABLE) {
            feedback.setText(NativeReminders.save(this, draftTime)
                    ? R.string.reminder_saved : R.string.reminder_save_failed);
        } else if (action == TEST) {
            feedback.setText(NativeReminders.test(this)
                    ? R.string.reminder_test_sent : R.string.reminder_permission_blocked);
        }
        render();
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request != REQUEST_NOTIFICATIONS) return;
        int action = pendingAction;
        pendingAction = 0;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED
                && NativeReminders.canNotify(this)) {
            perform(action);
        } else {
            feedback.setText(R.string.reminder_permission_blocked);
            render();
        }
    }

    private void openSystemSettings() {
        try {
            startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        } catch (ActivityNotFoundException e) {
            feedback.setText(R.string.reminder_permission_blocked);
        }
    }

    @Override protected void onResume() {
        super.onResume();
        NativeReminders.ensure(this);
        render();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("hour", draftTime.getHour());
        out.putInt("minute", draftTime.getMinute());
        out.putInt("pending_action", pendingAction);
    }
}
