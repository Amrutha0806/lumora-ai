package com.lumora.pilot;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import org.junit.Test;
import static org.junit.Assert.*;

public class ReminderScheduleTest {
    private final ZoneId india = ZoneId.of("Asia/Kolkata");
    private final LocalTime morning = LocalTime.of(7, 30);

    @Test public void localTimeAndTomorrowWhenAlreadyPassed() {
        assertEquals(Instant.parse("2027-01-01T02:00:00Z"), ReminderSchedule.next(
                Instant.parse("2027-01-01T01:00:00Z"), india, morning, null));
        assertEquals(Instant.parse("2027-01-02T02:00:00Z"), ReminderSchedule.next(
                Instant.parse("2027-01-01T02:00:00Z"), india, morning, null));
    }

    @Test public void changingTimeAfterDeliveryDoesNotScheduleTwiceToday() {
        assertEquals(Instant.parse("2027-01-02T14:30:00Z"), ReminderSchedule.next(
                Instant.parse("2027-01-01T05:00:00Z"), india, LocalTime.of(20, 0),
                LocalDate.of(2027, 1, 1)));
    }

    @Test public void onlyDueSameLocalDayAndWithinGrace() {
        Instant planned = Instant.parse("2027-01-01T02:00:00Z");
        assertFalse(ReminderSchedule.due(planned.minusSeconds(1), planned, india, null));
        assertTrue(ReminderSchedule.due(planned.plusSeconds(1200), planned, india, null));
        assertFalse(ReminderSchedule.due(planned.plusSeconds(1200), planned, india,
                LocalDate.of(2027, 1, 1)));
        assertFalse(ReminderSchedule.due(planned.plusSeconds(14401), planned, india, null));
        Instant midnight = Instant.parse("2027-01-01T18:29:00Z");
        assertFalse(ReminderSchedule.due(midnight.plusSeconds(120), midnight, india, null));
    }

    @Test public void daylightSavingGapAndOverlapUseOneValidOccurrence() {
        ZoneId berlin = ZoneId.of("Europe/Berlin");
        LocalTime twoThirty = LocalTime.of(2, 30);
        assertEquals(Instant.parse("2027-03-28T01:30:00Z"), ReminderSchedule.next(
                Instant.parse("2027-03-28T00:00:00Z"), berlin, twoThirty, null));
        assertEquals(Instant.parse("2027-10-31T00:30:00Z"), ReminderSchedule.next(
                Instant.parse("2027-10-31T00:00:00Z"), berlin, twoThirty, null));
        assertEquals(Instant.parse("2027-11-01T01:30:00Z"), ReminderSchedule.next(
                Instant.parse("2027-10-31T01:00:00Z"), berlin, twoThirty, null));
    }

    @Test public void timezoneChangeUsesNewDeviceLocalTime() {
        Instant now = Instant.parse("2027-01-01T01:00:00Z");
        assertEquals(Instant.parse("2027-01-01T07:30:00Z"),
                ReminderSchedule.next(now, ZoneId.of("UTC"), morning, null));
        assertEquals(Instant.parse("2027-01-01T02:00:00Z"),
                ReminderSchedule.next(now, india, morning, null));
    }
}
