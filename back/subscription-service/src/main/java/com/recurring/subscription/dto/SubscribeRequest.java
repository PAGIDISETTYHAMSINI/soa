package com.recurring.subscription.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class SubscribeRequest {
    @NotNull(message = "planId is required")
    @Positive(message = "planId must be a positive number")
    private Long planId;

    public SubscribeRequest() {
    }

    public SubscribeRequest(Long planId) {
        this.planId = planId;
    }

    public Long getPlanId() {
        return planId;
    }

    public void setPlanId(Long planId) {
        this.planId = planId;
    }
}
