package com.smartcookia.auth;

import java.util.ArrayList;
import java.util.List;

/**
 * Entidad de Usuario con credenciales hasheadas y despensas personalizadas.
 */
public class User {
    private String username;
    private String email;
    private String passwordHash;
    private String passwordSalt;
    private long createdAt;
    private List<String> savedExistingIngredients;
    private List<String> savedPotentialIngredients;

    public User() {
        this.savedExistingIngredients = new ArrayList<>();
        this.savedPotentialIngredients = new ArrayList<>();
        this.createdAt = System.currentTimeMillis();
    }

    public User(String username, String email, String passwordHash, String passwordSalt) {
        this();
        this.username = username;
        this.email = email;
        this.passwordHash = passwordHash;
        this.passwordSalt = passwordSalt;
    }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getPasswordSalt() { return passwordSalt; }
    public void setPasswordSalt(String passwordSalt) { this.passwordSalt = passwordSalt; }

    public long getCreatedAt() { return createdAt; }
    public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }

    public List<String> getSavedExistingIngredients() { return savedExistingIngredients; }
    public void setSavedExistingIngredients(List<String> savedExistingIngredients) { this.savedExistingIngredients = savedExistingIngredients; }

    public List<String> getSavedPotentialIngredients() { return savedPotentialIngredients; }
    public void setSavedPotentialIngredients(List<String> savedPotentialIngredients) { this.savedPotentialIngredients = savedPotentialIngredients; }
}
