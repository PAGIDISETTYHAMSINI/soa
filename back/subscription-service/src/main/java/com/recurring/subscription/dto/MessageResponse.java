package com.recurring.subscription.dto;

import java.time.Instant;

public class MessageResponse {
    private String message;
    private Long id;
    private Instant timestamp;

    public MessageResponse() {
        this.timestamp = Instant.now();
    }

    public MessageResponse(String message, Long id) {
        this.message = message;
        this.id = id;
        this.timestamp = Instant.now();
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Instant timestamp) {
        this.timestamp = timestamp;
    }
}
