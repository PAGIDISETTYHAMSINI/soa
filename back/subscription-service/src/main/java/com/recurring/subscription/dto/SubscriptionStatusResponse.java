package com.recurring.subscription.dto;

import java.time.LocalDateTime;

public class SubscriptionStatusResponse {
    private Long id;
    private String status;
    private LocalDateTime expiryDate;

    public SubscriptionStatusResponse() {
    }

    public SubscriptionStatusResponse(Long id, String status, LocalDateTime expiryDate) {
        this.id = id;
        this.status = status;
        this.expiryDate = expiryDate;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getExpiryDate() {
        return expiryDate;
    }

    public void setExpiryDate(LocalDateTime expiryDate) {
        this.expiryDate = expiryDate;
    }
}
