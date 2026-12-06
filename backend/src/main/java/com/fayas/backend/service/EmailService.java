package com.fayas.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSender;

    @Value("${spring.mail.username:}")
    private String from;

    public EmailService(ObjectProvider<JavaMailSender> mailSender) {
        this.mailSender = mailSender;
    }

    public void sendCode(String to, String purpose, String code) {

        JavaMailSender sender = mailSender.getIfAvailable();

        // Dev fallback: no mail credentials configured, print the code instead.
        // Remove this logging before a real deploy.
        if (from.isBlank() || sender == null) {
            log.warn("MAIL NOT CONFIGURED. Code for {} ({}): {}", to, purpose, code);
            return;
        }

        String subject = "RESET_PASSWORD".equals(purpose)
                ? "Your NEXORA password reset code"
                : "Verify your NEXORA email";

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(
                "Your code is: " + code
                + "\n\nIt expires in 10 minutes."
                + "\nIf you didn't request this, you can ignore this email.");

        try {
            sender.send(message);
        } catch (Exception e) {
            log.error("Failed to send email to {}", to, e);
        }
    }
}