package com.landregistry.service;

import com.landregistry.dao.AuthDAO;
import com.landregistry.model.AdminUser;
import com.landregistry.util.PasswordUtil;
import com.landregistry.util.SessionManager;

import java.sql.SQLException;
import java.util.Map;

public class AuthService {
    private final AuthDAO authDAO = new AuthDAO();

    public Map<String, Object> login(String username, String password) throws SQLException {
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            throw new IllegalArgumentException("Username and password are required.");
        }
        AdminUser user = authDAO.findByUsername(username.trim());
        if (user == null || !PasswordUtil.verifyPassword(password, user.getSalt(), user.getPasswordHash())) {
            throw new SecurityException("Invalid username or password.");
        }
        String token = SessionManager.createSession(user);
        return Map.of(
            "token", token,
            "user", user
        );
    }

    public void logout(String token) {
        SessionManager.invalidate(token);
    }
}
