package com.recurring.subscription;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.recurring.subscription.client.PaymentClient;
import com.recurring.subscription.controller.PlanController;
import com.recurring.subscription.controller.SubscriptionController;
import com.recurring.subscription.dto.CreatePlanRequest;
import com.recurring.subscription.dto.PlanResponse;
import com.recurring.subscription.dto.SubscribeRequest;
import com.recurring.subscription.dto.SubscriptionResponse;
import com.recurring.subscription.exception.GlobalExceptionHandler;
import com.recurring.subscription.repository.SubscriptionPlanRepository;
import com.recurring.subscription.repository.SubscriptionRepository;
import com.recurring.subscription.security.JwtAuthenticationFilter;
import com.recurring.subscription.security.JwtUtil;
import com.recurring.subscription.security.SecurityConfig;
import com.recurring.subscription.service.SubscriptionService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {PlanController.class, SubscriptionController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtUtil.class, GlobalExceptionHandler.class})
class SubscriptionControllerSecurityAndValidationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${jwt.secret:404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970}")
    private String secret;

    @MockBean
    private SubscriptionService subscriptionService;

    @MockBean
    private SubscriptionPlanRepository planRepository;

    @MockBean
    private SubscriptionRepository subscriptionRepository;

    @MockBean
    private PaymentClient paymentClient;

    private String mintToken(Long userId, String username, String role) {
        return Jwts.builder()
                .setClaims(Map.of("userId", userId, "username", username, "role", role))
                .setSubject(username)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 3600_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)), SignatureAlgorithm.HS256)
                .compact();
    }

    @Test
    void publicPlansEndpointWorksWithoutAuthAndCreateRequiresAdmin() throws Exception {
        when(subscriptionService.getAllPlans())
                .thenReturn(List.of(new PlanResponse(1L, "Pro", new BigDecimal("499.00"), 30, "Pro tier")));

        mockMvc.perform(get("/api/plans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Pro"));

        String userToken = mintToken(10L, "bob", "ROLE_USER");
        CreatePlanRequest req = new CreatePlanRequest("Starter", new BigDecimal("199.00"), 30, "Basic");

        mockMvc.perform(post("/api/plans")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void createPlanValidatesNegativeValuesForAdmin() throws Exception {
        String adminToken = mintToken(1L, "admin", "ROLE_ADMIN");
        CreatePlanRequest invalid = new CreatePlanRequest("X", new BigDecimal("-5.00"), 0, "Bad");

        mockMvc.perform(post("/api/plans")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.name").exists())
                .andExpect(jsonPath("$.validationErrors.price").exists())
                .andExpect(jsonPath("$.validationErrors.durationDays").exists());
    }

    @Test
    void subscribeValidatesNullPlanIdAndEnforcesOwnershipOnGetById() throws Exception {
        String userToken = mintToken(10L, "bob", "ROLE_USER");

        mockMvc.perform(post("/api/subscriptions")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SubscribeRequest(null))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.planId").exists());

        when(subscriptionService.getSubscriptionById(eq(10L), eq(false), eq(99L)))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to subscription"));

        mockMvc.perform(get("/api/subscriptions/99")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied to subscription"));

        SubscriptionResponse owned = new SubscriptionResponse(
                5L, 10L, 1L, "Pro", "ACTIVE", LocalDateTime.now(), LocalDateTime.now().plusDays(30)
        );
        when(subscriptionService.getSubscriptionById(eq(10L), eq(false), eq(5L))).thenReturn(owned);

        mockMvc.perform(get("/api/subscriptions/5")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(5));
    }
}
