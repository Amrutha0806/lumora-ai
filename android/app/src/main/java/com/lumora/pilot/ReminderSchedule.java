package com.lumora.pilot;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/** Pure, wall-clock scheduling policy. One reminder per local date, no overnight catch-up. */
final class ReminderSchedule {
    static final Duration MAX_LATENESS = Duration.ofHours(4);
    private ReminderSchedule() {}

    static LocalTime time(int hour, int minute) {
        return LocalTime.of(hour, minute);
    }

    static Instant next(Instant now, ZoneId zone, LocalTime time, LocalDate lastDelivered) {
        LocalDate date = now.atZone(zone).toLocalDate();
        for (int i = 0; i < 3; i++, date = date.plusDays(1)) {
            // atZone resolves a DST gap to the first corresponding valid local time and
            // a repeated hour to the earlier offset, instead of scheduling twice.
            ZonedDateTime candidate = date.atTime(time).atZone(zone);
            if (!date.equals(lastDelivered) && candidate.toInstant().isAfter(now)) {
                return candidate.toInstant();
            }
        }
        throw new IllegalStateException("No next reminder date");
    }

    static boolean due(Instant now, Instant planned, ZoneId zone, LocalDate lastDelivered) {
        LocalDate today = now.atZone(zone).toLocalDate();
        return !now.isBefore(planned)
                && Duration.between(planned, now).compareTo(MAX_LATENESS) <= 0
                && today.equals(planned.atZone(zone).toLocalDate())
                && !today.equals(lastDelivered);
    }
}
