package com.recurring.subscription.service;

import com.recurring.subscription.client.PaymentClient;
import com.recurring.subscription.dto.*;
import com.recurring.subscription.entity.Subscription;
import com.recurring.subscription.entity.SubscriptionPlan;
import com.recurring.subscription.repository.SubscriptionPlanRepository;
import com.recurring.subscription.repository.SubscriptionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SubscriptionService {

    @Autowired
    private SubscriptionPlanRepository planRepository;

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private PaymentClient paymentClient;

    @Transactional
    public PlanResponse createPlan(CreatePlanRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()
                || request.getPrice() == null || request.getDurationDays() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Plan name, price, and durationDays are required");
        }
        String trimmedName = request.getName().trim();
        if (planRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A subscription plan with this name already exists");
        }
        SubscriptionPlan plan = new SubscriptionPlan(
                trimmedName,
                request.getPrice(),
                request.getDurationDays(),
                request.getDescription() != null ? request.getDescription().trim() : null
        );
        return mapPlanToResponse(planRepository.save(plan));
    }

    @Transactional
    public PlanResponse updatePlan(Long id, UpdatePlanRequest request) {
        SubscriptionPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription plan not found"));
        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            String trimmedName = request.getName().trim();
            if (!trimmedName.equalsIgnoreCase(plan.getName()) && planRepository.existsByNameIgnoreCase(trimmedName)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A subscription plan with this name already exists");
            }
            plan.setName(trimmedName);
        }
        if (request.getPrice() != null) {
            plan.setPrice(request.getPrice());
        }
        if (request.getDurationDays() != null) {
            plan.setDurationDays(request.getDurationDays());
        }
        if (request.getDescription() != null) {
            plan.setDescription(request.getDescription().trim());
        }
        return mapPlanToResponse(planRepository.save(plan));
    }

    @Transactional
    public void deletePlan(Long id) {
        SubscriptionPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription plan not found"));
        if (subscriptionRepository.existsByPlanId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete plan because subscriptions exist for this plan");
        }
        planRepository.delete(plan);
    }

    @Transactional(readOnly = true)
    public List<PlanResponse> getAllPlans() {
        return planRepository.findAllByOrderByPriceAsc().stream()
                .map(this::mapPlanToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PlanResponse getPlanById(Long id) {
        SubscriptionPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription plan not found"));
        return mapPlanToResponse(plan);
    }

    @Transactional
    public SubscriptionResponse subscribe(Long userId, Long planId) {
        SubscriptionPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription plan not found"));

        PaymentRequest paymentRequest = new PaymentRequest(null, userId, plan.getPrice());
        PaymentResponse paymentResponse = invokePayment(paymentRequest);

        if (paymentResponse == null || !"SUCCESS".equalsIgnoreCase(paymentResponse.getStatus())) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED, "Payment failed. Subscription not activated.");
        }

        LocalDateTime startDate = LocalDateTime.now();
        LocalDateTime expiryDate = startDate.plusDays(plan.getDurationDays());

        Subscription subscription = new Subscription(
                userId,
                plan,
                "ACTIVE",
                startDate,
                expiryDate
        );
        Subscription saved = subscriptionRepository.save(subscription);

        return mapToResponse(saved);
    }

    @Transactional
    public List<SubscriptionResponse> getUserSubscriptions(Long userId) {
        List<Subscription> subs = subscriptionRepository.findByUserIdWithPlan(userId);
        return subs.stream().map(sub -> {
            checkAndApplyExpiry(sub);
            return mapToResponse(sub);
        }).collect(Collectors.toList());
    }

    @Transactional
    public List<SubscriptionResponse> getAllSubscriptions() {
        List<Subscription> subs = subscriptionRepository.findAllWithPlan();
        return subs.stream().map(sub -> {
            checkAndApplyExpiry(sub);
            return mapToResponse(sub);
        }).collect(Collectors.toList());
    }

    @Transactional
    public SubscriptionResponse getSubscriptionById(Long requesterId, boolean isAdmin, Long id) {
        Subscription sub = subscriptionRepository.findByIdWithPlan(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription not found"));
        enforceOwnershipOrAdmin(sub, requesterId, isAdmin);
        checkAndApplyExpiry(sub);
        return mapToResponse(sub);
    }

    @Transactional
    public SubscriptionResponse renewSubscription(Long userId, Long id) {
        Subscription sub = subscriptionRepository.findByIdWithPlan(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription not found"));

        if (!sub.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to subscription");
        }

        if ("CANCELLED".equalsIgnoreCase(sub.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cancelled subscriptions cannot be renewed");
        }

        SubscriptionPlan plan = sub.getPlan();
        PaymentRequest paymentRequest = new PaymentRequest(sub.getId(), userId, plan.getPrice());
        PaymentResponse paymentResponse = invokePayment(paymentRequest);

        if (paymentResponse == null || !"SUCCESS".equalsIgnoreCase(paymentResponse.getStatus())) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED, "Renewal payment failed.");
        }

        LocalDateTime baseDate = sub.getExpiryDate().isAfter(LocalDateTime.now()) ? sub.getExpiryDate() : LocalDateTime.now();
        sub.setExpiryDate(baseDate.plusDays(plan.getDurationDays()));
        sub.setStatus("ACTIVE");

        Subscription updated = subscriptionRepository.save(sub);
        return mapToResponse(updated);
    }

    @Transactional
    public SubscriptionResponse cancelSubscription(Long userId, Long id) {
        Subscription sub = subscriptionRepository.findByIdWithPlan(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription not found"));

        if (!sub.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to subscription");
        }

        if ("CANCELLED".equalsIgnoreCase(sub.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Subscription is already cancelled");
        }

        sub.setStatus("CANCELLED");
        Subscription updated = subscriptionRepository.save(sub);
        return mapToResponse(updated);
    }

    @Transactional
    public SubscriptionStatusResponse getSubscriptionStatus(Long requesterId, boolean isAdmin, Long id) {
        Subscription sub = subscriptionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscription not found"));
        enforceOwnershipOrAdmin(sub, requesterId, isAdmin);
        checkAndApplyExpiry(sub);
        return new SubscriptionStatusResponse(sub.getId(), sub.getStatus(), sub.getExpiryDate());
    }

    private PaymentResponse invokePayment(PaymentRequest paymentRequest) {
        try {
            return paymentClient.processPayment(paymentRequest);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Payment Service call failed: " + e.getMessage());
        }
    }

    private void enforceOwnershipOrAdmin(Subscription sub, Long requesterId, boolean isAdmin) {
        if (!isAdmin && !sub.getUserId().equals(requesterId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to subscription");
        }
    }

    private void checkAndApplyExpiry(Subscription sub) {
        if ("ACTIVE".equalsIgnoreCase(sub.getStatus()) && LocalDateTime.now().isAfter(sub.getExpiryDate())) {
            sub.setStatus("EXPIRED");
            subscriptionRepository.save(sub);
        }
    }

    private PlanResponse mapPlanToResponse(SubscriptionPlan plan) {
        return new PlanResponse(
                plan.getId(),
                plan.getName(),
                plan.getPrice(),
                plan.getDurationDays(),
                plan.getDescription()
        );
    }

    private SubscriptionResponse mapToResponse(Subscription sub) {
        SubscriptionPlan plan = sub.getPlan();
        return new SubscriptionResponse(
                sub.getId(),
                sub.getUserId(),
                plan != null ? plan.getId() : null,
                plan != null ? plan.getName() : "Unknown Plan",
                sub.getStatus(),
                sub.getStartDate(),
                sub.getExpiryDate()
        );
    }
}
