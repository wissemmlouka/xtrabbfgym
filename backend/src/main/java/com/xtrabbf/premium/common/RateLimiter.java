package com.xtrabbf.premium.common;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Fixed-window counter kept in memory. Enough for one API instance; with several instances, move the counters
 * to the reverse proxy or to a shared store.
 */
public class RateLimiter {

    private final int limit;
    private final Cache<String, AtomicInteger> hits;

    public RateLimiter(int limit, Duration window) {
        this.limit = limit;
        this.hits = Caffeine.newBuilder().expireAfterWrite(window).maximumSize(50_000).build();
    }

    /** Counts one attempt and tells whether it is still allowed. */
    public boolean tryAcquire(String key) {
        return hits.get(key, k -> new AtomicInteger()).incrementAndGet() <= limit;
    }

    public boolean isExhausted(String key) {
        AtomicInteger n = hits.getIfPresent(key);
        return n != null && n.get() >= limit;
    }

    public void reset(String key) {
        hits.invalidate(key);
    }
}
