package com.smartcookia.auth;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Servicio de Gestión de Usuarios, Registro, Login y Sesiones.
 */
public class AuthService {

    private static AuthService instance;
    private final Map<String, User> usersByUsername = new ConcurrentHashMap<>();
    private final Map<String, String> activeSessions = new ConcurrentHashMap<>(); // token -> username

    private AuthService() {
        // Inicializar usuario demo para pruebas rápidas
        register("chef_demo", "demo@smartcookia.com", "cook1234");
    }

    public static synchronized AuthService getInstance() {
        if (instance == null) {
            instance = new AuthService();
        }
        return instance;
    }

    /**
     * Registra un nuevo usuario aplicando Salt y Hash SHA-256 a la contraseña.
     */
    public synchronized boolean register(String username, String email, String plainPassword) {
        if (username == null || plainPassword == null || username.trim().isEmpty() || plainPassword.length() < 4) {
            return false;
        }
        String normalizedUser = username.trim().toLowerCase();
        if (usersByUsername.containsKey(normalizedUser)) {
            return false; // Usuario ya existe
        }

        String salt = PasswordHasher.generateSalt();
        String hash = PasswordHasher.hashPassword(plainPassword, salt);

        User newUser = new User(normalizedUser, email != null ? email.trim() : "", hash, salt);
        usersByUsername.put(normalizedUser, newUser);
        return true;
    }

    /**
     * Valida credenciales hasheadas y retorna un token de sesión si son válidas.
     */
    public String login(String username, String plainPassword) {
        if (username == null || plainPassword == null) {
            return null;
        }
        String normalizedUser = username.trim().toLowerCase();
        User user = usersByUsername.get(normalizedUser);
        if (user == null) {
            return null;
        }

        boolean isValid = PasswordHasher.verifyPassword(plainPassword, user.getPasswordHash(), user.getPasswordSalt());
        if (isValid) {
            String token = UUID.randomUUID().toString().replace("-", "");
            activeSessions.put(token, normalizedUser);
            return token;
        }
        return null;
    }

    /**
     * Obtiene el usuario autenticado a partir de su token de sesión.
     */
    public User getUserByToken(String token) {
        if (token == null) return null;
        String username = activeSessions.get(token);
        if (username == null) return null;
        return usersByUsername.get(username);
    }

    /**
     * Cierra la sesión de un usuario.
     */
    public void logout(String token) {
        if (token != null) {
            activeSessions.remove(token);
        }
    }

    public boolean isUserExists(String username) {
        if (username == null) return false;
        return usersByUsername.containsKey(username.trim().toLowerCase());
    }
}
