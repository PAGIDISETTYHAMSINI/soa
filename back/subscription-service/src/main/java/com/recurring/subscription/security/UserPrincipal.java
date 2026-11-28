package com.recurring.subscription.security;

public class UserPrincipal {
    private final Long userId;
    private final String username;
    private final String role;

    public UserPrincipal(Long userId, String username) {
        this(userId, username, "ROLE_USER");
    }

    public UserPrincipal(Long userId, String username, String role) {
        this.userId = userId;
        this.username = username;
        this.role = role != null ? role : "ROLE_USER";
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public boolean isAdmin() {
        return "ROLE_ADMIN".equals(role);
    }
}
