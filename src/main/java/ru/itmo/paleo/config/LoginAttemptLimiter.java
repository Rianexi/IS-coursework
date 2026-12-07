package ru.itmo.paleo.config;

import java.time.Clock;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Fixed windows with bounded storage; forwarded client addresses are not trusted here. */
final class LoginAttemptLimiter {
    private record Rule(String key, int limit, long duration) {}
    private record Window(int count, long end) {}
    private final Map<String, Window> windows = new HashMap<>();
    private final Clock clock;
    private long nextCleanup;

    LoginAttemptLimiter(Clock clock) { this.clock = clock; }

    synchronized int retryAfter(String address, String login) {
        long now = clock.millis();
        if (now >= nextCleanup) {
            windows.entrySet().removeIf(entry -> entry.getValue().end() <= now);
            nextCleanup = now + 30_000;
        }
        String normalized = login.strip().toLowerCase(Locale.ROOT);
        var rules = List.of(new Rule("ip:" + address, 40, 60_000),
            new Rule("pair:" + address + ":" + normalized, 8, 60_000),
            new Rule("account:" + normalized, 20, 300_000));
        int retry = 0;
        for (var rule : rules) {
            var window = windows.get(rule.key());
            if (window != null && window.end() > now && window.count() >= rule.limit()) {
                retry = Math.max(retry, (int) Math.ceil((window.end() - now) / 1000.0));
            }
        }
        if (retry > 0) return retry;
        long additions = rules.stream().filter(rule -> !windows.containsKey(rule.key())).count();
        if (windows.size() + additions > 20_000) return 30;
        for (var rule : rules) {
            var window = windows.get(rule.key());
            windows.put(rule.key(), window == null || window.end() <= now
                ? new Window(1, now + rule.duration()) : new Window(window.count() + 1, window.end()));
        }
        return 0;
    }
}
