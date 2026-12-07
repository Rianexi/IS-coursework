package ru.itmo.paleo.config;

import static org.junit.jupiter.api.Assertions.*;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class LoginAttemptLimiterTest {
    private static class TestClock extends Clock {
        long millis;
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return Instant.ofEpochMilli(millis); }
        @Override public long millis() { return millis; }
    }

    @Test void limitsPairAndResumesWithoutExtendingTheWindow() {
        var clock = new TestClock();
        var limiter = new LoginAttemptLimiter(clock);
        for (int i=0; i<8; i++) assertEquals(0, limiter.retryAfter("client", "admin"));
        assertEquals(60, limiter.retryAfter("client", "ADMIN"));
        clock.millis = 59_000;
        assertEquals(1, limiter.retryAfter("client", "admin"));
        clock.millis = 60_001;
        assertEquals(0, limiter.retryAfter("client", "admin"));
    }

    @Test void boundsAttemptsAcrossAddressesAndUsernames() {
        var clock = new TestClock();
        var limiter = new LoginAttemptLimiter(clock);
        for (int i=0; i<20; i++) assertEquals(0, limiter.retryAfter("ip-"+i, "admin"));
        assertEquals(300, limiter.retryAfter("another-ip", "admin"));
        for (int i=0; i<40; i++) assertEquals(0, limiter.retryAfter("shared-ip", "user-"+i));
        assertEquals(60, limiter.retryAfter("shared-ip", "other-user"));
    }

    @Test void concurrentRequestsCannotBypassTheLimit() throws Exception {
        var limiter = new LoginAttemptLimiter(new TestClock());
        var accepted = new AtomicInteger();
        try (var pool = Executors.newFixedThreadPool(12)) {
            var tasks = new java.util.ArrayList<java.util.concurrent.Future<?>>();
            for (int i=0;i<80;i++) tasks.add(pool.submit(() -> {
                if (limiter.retryAfter("same-ip", "same-user") == 0) accepted.incrementAndGet();
            }));
            for (var task : tasks) task.get();
        }
        assertEquals(8, accepted.get());
    }
}
