package com.recurring.subscription.repository;

import com.recurring.subscription.entity.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {
    boolean existsByNameIgnoreCase(String name);
    List<SubscriptionPlan> findAllByOrderByPriceAsc();
}
