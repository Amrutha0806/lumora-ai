package com.lumora.pilot;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

/** Owner opt-in; only a local time and generic notification, no web/account/reading data. */
final class NativeReminders {
    static final String OPEN_SETTINGS = "com.lumora.pilot.OPEN_NATIVE_REMINDER_SETTINGS";
    static final String ALARM = "com.lumora.pilot.DAILY_BLOOM_ALARM";
    static final String CHANNEL = "daily_bloom";
    private static final int ALARM_CODE = 41;
    private static final int DAILY_ID = 410;
    private static final int TEST_ID = 411;
    private static final int OPEN_CODE = 42;
    private static final String STORE = "native_bloom_reminders";

    private NativeReminders() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(STORE, Context.MODE_PRIVATE);
    }

    static boolean enabled(Context c) { return prefs(c).getBoolean("enabled", false); }

    static LocalTime time(Context c) {
        int hour = prefs(c).getInt("hour", 7);
        int minute = prefs(c).getInt("minute", 30);
        return ReminderSchedule.time(hour, minute);
    }

    static long plannedAt(Context c) { return prefs(c).getLong("planned_at", 0L); }

    private static LocalDate last(Context c) {
        String value = prefs(c).getString("last_day", "");
        try { return LocalDate.parse(value); }
        catch (RuntimeException ignored) { return null; }
    }

    private static NotificationManager manager(Context c) {
        return c.getSystemService(NotificationManager.class);
    }

    static void channel(Context c) {
        NotificationManager m = manager(c);
        if (m == null) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL,
                c.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription(c.getString(R.string.reminder_channel_description));
        channel.setShowBadge(false);
        m.createNotificationChannel(channel);
    }

    static boolean permissionGranted(Context c) {
        return Build.VERSION.SDK_INT < 33 ||
                c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean canNotify(Context c) {
        NotificationManager m = manager(c);
        if (!permissionGranted(c) || m == null || !m.areNotificationsEnabled()) return false;
        NotificationChannel n = m.getNotificationChannel(CHANNEL);
        return n == null || n.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static PendingIntent pending(Context c, int flags) {
        return PendingIntent.getBroadcast(c, ALARM_CODE,
                new Intent(c, ReminderReceiver.class).setAction(ALARM),
                flags | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void cancelAlarm(Context c) {
        PendingIntent old = pending(c, PendingIntent.FLAG_NO_CREATE);
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        if (old != null) {
            if (alarms != null) alarms.cancel(old);
            old.cancel();
        }
        prefs(c).edit().remove("planned_at").apply();
    }

    static synchronized boolean save(Context c, LocalTime time) {
        if (!canNotify(c)) return false;
        if (!prefs(c).edit().putBoolean("enabled", true)
                .putInt("hour", time.getHour()).putInt("minute", time.getMinute()).commit()) return false;
        return scheduleNext(c);
    }

    static synchronized void disable(Context c) {
        // Persist opt-out before canceling: a previously queued receiver cannot post.
        prefs(c).edit().putBoolean("enabled", false).remove("planned_at").commit();
        cancelAlarm(c);
        NotificationManager m = manager(c);
        if (m != null) { m.cancel(DAILY_ID); m.cancel(TEST_ID); }
    }

    /** Rebuild alarms on boot, time/timezone changes, app upgrade and after a delivered alarm. */
    static synchronized boolean scheduleNext(Context c) {
        cancelAlarm(c);
        if (!enabled(c) || !canNotify(c)) return false;
        Instant next = ReminderSchedule.next(Instant.now(), ZoneId.systemDefault(), time(c), last(c));
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        if (alarms == null) return false;
        PendingIntent alarm = pending(c, PendingIntent.FLAG_UPDATE_CURRENT);
        if (!prefs(c).edit().putLong("planned_at", next.toEpochMilli()).commit()) {
            alarm.cancel();
            return false;
        }
        try {
            // Best-effort, inexact once-daily alarm. No exact-alarm or battery exemption.
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.toEpochMilli(), alarm);
            return true;
        } catch (RuntimeException unavailable) {
            cancelAlarm(c);
            return false;
        }
    }

    /** Repair missing schedules on foreground resume, without replacing an existing pending alarm. */
    static synchronized void ensure(Context c) {
        if (!enabled(c) || !canNotify(c)) {
            cancelAlarm(c);
            return;
        }
        long planned = plannedAt(c);
        Instant now = Instant.now();
        if (planned == 0 || pending(c, PendingIntent.FLAG_NO_CREATE) == null
                || (planned < now.toEpochMilli() && !ReminderSchedule.due(
                        now, Instant.ofEpochMilli(planned), ZoneId.systemDefault(), last(c)))) {
            scheduleNext(c);
        }
    }

    static synchronized void received(Context c) {
        if (!enabled(c) || !canNotify(c)) { cancelAlarm(c); return; }
        long millis = plannedAt(c);
        Instant now = Instant.now();
        ZoneId zone = ZoneId.systemDefault();
        if (millis != 0 && ReminderSchedule.due(now, Instant.ofEpochMilli(millis), zone, last(c))) {
            // Persist the date first; duplicate broadcasts/process restarts cannot post twice.
            if (prefs(c).edit().putString("last_day", now.atZone(zone).toLocalDate().toString()).commit()) {
                post(c, false);
            }
        }
        scheduleNext(c);
    }

    static boolean test(Context c) { return post(c, true); }

    private static boolean post(Context c, boolean test) {
        channel(c);
        if (!canNotify(c)) return false;
        NotificationManager m = manager(c);
        if (m == null) return false;
        Intent launch = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_LAUNCHER)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open = PendingIntent.getActivity(c, OPEN_CODE, launch,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_bloom_notification)
                .setContentTitle(c.getString(test ? R.string.reminder_test_title : R.string.reminder_title))
                .setContentText(c.getString(test ? R.string.reminder_test_body : R.string.reminder_body))
                .setStyle(new Notification.BigTextStyle().bigText(c.getString(
                        test ? R.string.reminder_test_body : R.string.reminder_body)))
                .setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(true)
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setColor(0xff854c86).build();
        // Repeat the runtime check immediately before posting (permission may be revoked).
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) return false;
        try {
            m.notify(test ? TEST_ID : DAILY_ID, notification);
            return true;
        } catch (SecurityException revoked) {
            return false;
        }
    }
}
