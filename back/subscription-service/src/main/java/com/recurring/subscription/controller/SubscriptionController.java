package com.recurring.subscription.controller;

import com.recurring.subscription.dto.SubscribeRequest;
import com.recurring.subscription.dto.SubscriptionResponse;
import com.recurring.subscription.dto.SubscriptionStatusResponse;
import com.recurring.subscription.security.UserPrincipal;
import com.recurring.subscription.service.SubscriptionService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    @Autowired
    private SubscriptionService subscriptionService;

    @PostMapping
    public ResponseEntity<SubscriptionResponse> subscribe(@AuthenticationPrincipal UserPrincipal principal,
                                                          @Valid @RequestBody SubscribeRequest request) {
        SubscriptionResponse response = subscriptionService.subscribe(principal.getUserId(), request.getPlanId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/me")
    public ResponseEntity<List<SubscriptionResponse>> getMySubscriptions(@AuthenticationPrincipal UserPrincipal principal) {
        List<SubscriptionResponse> responses = subscriptionService.getUserSubscriptions(principal.getUserId());
        return ResponseEntity.ok(responses);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<SubscriptionResponse>> getAllSubscriptions() {
        return ResponseEntity.ok(subscriptionService.getAllSubscriptions());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SubscriptionResponse> getSubscriptionById(@AuthenticationPrincipal UserPrincipal principal,
                                                                    @PathVariable Long id) {
        SubscriptionResponse response = subscriptionService.getSubscriptionById(
                principal.getUserId(),
                principal.isAdmin(),
                id
        );
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/renew")
    public ResponseEntity<SubscriptionResponse> renewSubscription(@AuthenticationPrincipal UserPrincipal principal,
                                                                  @PathVariable Long id) {
        SubscriptionResponse response = subscriptionService.renewSubscription(principal.getUserId(), id);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<SubscriptionResponse> cancelSubscription(@AuthenticationPrincipal UserPrincipal principal,
                                                                   @PathVariable Long id) {
        SubscriptionResponse response = subscriptionService.cancelSubscription(principal.getUserId(), id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<SubscriptionStatusResponse> getSubscriptionStatus(@AuthenticationPrincipal UserPrincipal principal,
                                                                            @PathVariable Long id) {
        SubscriptionStatusResponse status = subscriptionService.getSubscriptionStatus(
                principal.getUserId(),
                principal.isAdmin(),
                id
        );
        return ResponseEntity.ok(status);
    }
}
