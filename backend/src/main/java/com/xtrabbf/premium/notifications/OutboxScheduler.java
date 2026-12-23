package com.xtrabbf.premium.notifications;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class OutboxScheduler {

    private static final int BATCH = 50;

    private final OutboxDelivery delivery;

    @Scheduled(fixedDelayString = "${app.outbox-interval:10s}", initialDelayString = "${app.outbox-interval:10s}")
    void run() {
        for (int i = 0; i < BATCH && delivery.deliverNext(); i++) {
            // keep going until the queue is empty or the batch is done
        }
    }
}
