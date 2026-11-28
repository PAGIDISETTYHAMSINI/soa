package com.recurring.subscription.repository;

import com.recurring.subscription.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findByUserId(Long userId);

    List<Subscription> findByUserIdAndStatus(Long userId, String status);

    @Query("SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END FROM Subscription s WHERE s.plan.id = :planId")
    boolean existsByPlanId(@Param("planId") Long planId);

    @Query("SELECT s FROM Subscription s JOIN FETCH s.plan WHERE s.userId = :userId ORDER BY s.startDate DESC")
    List<Subscription> findByUserIdWithPlan(@Param("userId") Long userId);

    @Query("SELECT s FROM Subscription s JOIN FETCH s.plan WHERE s.id = :id")
    Optional<Subscription> findByIdWithPlan(@Param("id") Long id);

    @Query("SELECT s FROM Subscription s JOIN FETCH s.plan ORDER BY s.startDate DESC")
    List<Subscription> findAllWithPlan();
}
