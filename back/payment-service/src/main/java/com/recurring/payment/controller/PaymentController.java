package com.recurring.payment.controller;

import com.recurring.payment.dto.PaymentRequest;
import com.recurring.payment.dto.PaymentResponse;
import com.recurring.payment.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final Map<String, PaymentResponse> paymentStore = new ConcurrentHashMap<>();

    @PostMapping("/process")
    public ResponseEntity<PaymentResponse> processPayment(@AuthenticationPrincipal UserPrincipal principal,
                                                          @Valid @RequestBody PaymentRequest request) {
        if (principal != null && !principal.isAdmin() && !Objects.equals(principal.getUserId(), request.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot process payment for another user");
        }
        String transactionId = "TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        PaymentResponse response = new PaymentResponse("SUCCESS", transactionId);
        paymentStore.put(transactionId, response);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{transactionId}")
    public ResponseEntity<PaymentResponse> getPaymentByTransactionId(@PathVariable String transactionId) {
        PaymentResponse payment = paymentStore.get(transactionId);
        if (payment == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment transaction not found");
        }
        return ResponseEntity.ok(payment);
    }
}
