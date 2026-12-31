package com.lumora.pilot;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Explicit app-local alarm plus protected system broadcasts. Never accesses WebView or network. */
public final class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (NativeReminders.ALARM.equals(action)) {
            NativeReminders.received(context);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            NativeReminders.scheduleNext(context);
        }
    }
}
