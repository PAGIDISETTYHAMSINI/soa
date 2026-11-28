package com.recurring.payment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.recurring.payment.controller.PaymentController;
import com.recurring.payment.dto.PaymentRequest;
import com.recurring.payment.exception.GlobalExceptionHandler;
import com.recurring.payment.security.JwtAuthenticationFilter;
import com.recurring.payment.security.JwtUtil;
import com.recurring.payment.security.SecurityConfig;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = PaymentController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtUtil.class, GlobalExceptionHandler.class})
class PaymentControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${jwt.secret:404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970}")
    private String secret;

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
    void unauthenticatedPaymentIsRejectedWith401() throws Exception {
        PaymentRequest req = new PaymentRequest(1L, 10L, new BigDecimal("99.00"));

        mockMvc.perform(post("/api/payments/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void paymentValidationAndCrossUserProtectionWork() throws Exception {
        String token = mintToken(10L, "alice", "ROLE_USER");

        PaymentRequest invalid = new PaymentRequest(1L, 10L, new BigDecimal("0.00"));
        mockMvc.perform(post("/api/payments/process")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.amount").exists());

        PaymentRequest wrongUser = new PaymentRequest(1L, 99L, new BigDecimal("199.00"));
        mockMvc.perform(post("/api/payments/process")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongUser)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        PaymentRequest valid = new PaymentRequest(1L, 10L, new BigDecimal("199.00"));
        mockMvc.perform(post("/api/payments/process")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(valid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.transactionId").exists());

        mockMvc.perform(get("/api/payments/TXN-NOTFOUND")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}
