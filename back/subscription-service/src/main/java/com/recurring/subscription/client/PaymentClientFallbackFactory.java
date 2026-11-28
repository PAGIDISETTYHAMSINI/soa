package com.recurring.subscription.client;

import com.recurring.subscription.dto.PaymentRequest;
import com.recurring.subscription.dto.PaymentResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Circuit breaker fallback factory for Payment Service Feign calls.
 */
@Component
public class PaymentClientFallbackFactory implements FallbackFactory<PaymentClient> {

    private static final Logger log = LoggerFactory.getLogger(PaymentClientFallbackFactory.class);

    @Override
    public PaymentClient create(Throwable cause) {
        return new PaymentClient() {
            @Override
            public PaymentResponse processPayment(PaymentRequest request) {
                log.error("Payment Service fallback triggered: {}", cause != null ? cause.getMessage() : "unknown error");
                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Payment Service is temporarily unavailable. Please try again shortly."
                );
            }
        };
    }
}
