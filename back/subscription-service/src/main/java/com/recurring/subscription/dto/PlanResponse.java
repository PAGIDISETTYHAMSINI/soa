package com.recurring.subscription.dto;

import java.math.BigDecimal;

public class PlanResponse {
    private Long id;
    private String name;
    private BigDecimal price;
    private Integer durationDays;
    private String description;

    public PlanResponse() {
    }

    public PlanResponse(Long id, String name, BigDecimal price, Integer durationDays, String description) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.durationDays = durationDays;
        this.description = description;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Integer getDurationDays() {
        return durationDays;
    }

    public void setDurationDays(Integer durationDays) {
        this.durationDays = durationDays;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
