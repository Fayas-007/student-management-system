package com.fayas.backend.service;

import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Sends the "due soon" reminders every morning. It also runs once, shortly after
 * the start, in case the server was off in the morning. Running it twice is safe.
 */
@Component
public class DueSoonJob {

    private static final Logger log = LoggerFactory.getLogger(DueSoonJob.class);

    private final NotificationService notifications;

    public DueSoonJob(NotificationService notifications) {
        this.notifications = notifications;
    }

    @Scheduled(cron = "${app.due-soon.cron}", zone = "${app.time-zone}")
    @Scheduled(initialDelayString = "${app.due-soon.start-delay-minutes}",
            timeUnit = TimeUnit.MINUTES)
    public void run() {
        log.info("Due soon reminders sent: {}", notifications.sendDueSoon());
    }
}
