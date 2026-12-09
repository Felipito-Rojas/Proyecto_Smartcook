package com.smartcookia.auth;

import com.smartcookia.service.DatabaseService;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Servicio de Gestión de Usuarios, Registro, Login, Despensa Persistente y Sesiones.
 * Integra respaldo en PostgreSQL (app_user, app_user_pantry) con caché concurrente en memoria.
 */
public class AuthService {

    private static AuthService instance;
    private final Map<String, User> usersByUsername = new ConcurrentHashMap<>();
    private final Map<String, String> activeSessions = new ConcurrentHashMap<>(); // token -> username
    private final DatabaseService dbService;

    private AuthService() {
        this.dbService = DatabaseService.getInstance();
        initDatabaseTables();
        // Inicializar usuario demo para pruebas rápidas como Administrador
        if (!isUserExists("chef_demo")) {
            register("chef_demo", "demo@smartcookia.com", "cook1234", "ADMIN");
        } else {
            // Asegurar que chef_demo siempre tenga rol ADMIN
            User demo = getUserFromStorageOrCache("chef_demo");
            if (demo != null) {
                demo.setRole("ADMIN");
            }
            try (Connection conn = dbService.getConnection(); Statement st = conn.createStatement()) {
                st.execute("UPDATE app_user SET role = 'ADMIN' WHERE username = 'chef_demo';");
            } catch (Exception ignored) {}
        }
    }

    public static synchronized AuthService getInstance() {
        if (instance == null) {
            instance = new AuthService();
        }
        return instance;
    }

    /**
     * Asegura la existencia de las tablas de usuarios y despensa en PostgreSQL,
     * incluyendo la columna role para control de acceso (RBAC).
     */
    private void initDatabaseTables() {
        try (Connection conn = dbService.getConnection(); Statement st = conn.createStatement()) {
            st.execute("CREATE TABLE IF NOT EXISTS app_user (" +
                    "id SERIAL PRIMARY KEY, " +
                    "username VARCHAR(50) UNIQUE NOT NULL, " +
                    "email VARCHAR(150) NOT NULL, " +
                    "password_hash VARCHAR(128) NOT NULL, " +
                    "password_salt VARCHAR(64) NOT NULL, " +
                    "role VARCHAR(20) DEFAULT 'USER', " +
                    "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP" +
                    ");");

            // Migración para bases de datos existentes: asegurar columna role
            st.execute("ALTER TABLE app_user ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'USER';");

            st.execute("CREATE TABLE IF NOT EXISTS app_user_pantry (" +
                    "user_id INT REFERENCES app_user(id) ON DELETE CASCADE, " +
                    "ingredient_name VARCHAR(150) NOT NULL, " +
                    "category VARCHAR(50) DEFAULT 'Despensa', " +
                    "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                    "PRIMARY KEY (user_id, ingredient_name)" +
                    ");");
        } catch (Exception e) {
            System.err.println("⚠️ Advertencia al verificar tablas en PostgreSQL: " + e.getMessage());
        }
    }

    /**
     * Registra un nuevo usuario aplicando Salt y Hash SHA-256 a la contraseña
     * y persistiendo el registro de forma segura en PostgreSQL con rol normal USER por defecto.
     */
    public synchronized boolean register(String username, String email, String plainPassword) {
        String role = "chef_demo".equalsIgnoreCase(username != null ? username.trim() : "") ? "ADMIN" : "USER";
        return register(username, email, plainPassword, role);
    }

    public synchronized boolean register(String username, String email, String plainPassword, String role) {
        if (username == null || plainPassword == null || username.trim().isEmpty() || plainPassword.length() < 4) {
            return false;
        }
        String normalizedUser = username.trim().toLowerCase();
        if (isUserExists(normalizedUser)) {
            return false; // Usuario ya existe
        }

        String assignedRole = (role != null && !role.trim().isEmpty()) ? role.trim().toUpperCase() : "USER";
        if ("chef_demo".equalsIgnoreCase(normalizedUser)) {
            assignedRole = "ADMIN";
        }

        String salt = PasswordHasher.generateSalt();
        String hash = PasswordHasher.hashPassword(plainPassword, salt);
        String cleanEmail = email != null ? email.trim() : "";

        Integer generatedId = null;
        try (Connection conn = dbService.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "INSERT INTO app_user (username, email, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?) RETURNING id;")) {
            ps.setString(1, normalizedUser);
            ps.setString(2, cleanEmail);
            ps.setString(3, hash);
            ps.setString(4, salt);
            ps.setString(5, assignedRole);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    generatedId = rs.getInt(1);
                }
            }
        } catch (Exception e) {
            System.err.println("❌ Error al registrar usuario en PostgreSQL: " + e.getMessage());
            // Si la base de datos falla temporalmente, permitimos funcionamiento en memoria
        }

        User newUser = new User(normalizedUser, cleanEmail, hash, salt, assignedRole);
        if (generatedId != null) {
            newUser.setId(generatedId);
        }
        usersByUsername.put(normalizedUser, newUser);
        return true;
    }

    /**
     * Valida credenciales hasheadas contra PostgreSQL / caché y retorna un token de sesión si son válidas.
     */
    public String login(String username, String plainPassword) {
        if (username == null || plainPassword == null) {
            return null;
        }
        String normalizedUser = username.trim().toLowerCase();
        User user = getUserFromStorageOrCache(normalizedUser);
        if (user == null) {
            return null;
        }

        boolean isValid = PasswordHasher.verifyPassword(plainPassword, user.getPasswordHash(), user.getPasswordSalt());
        if (isValid) {
            loadUserPantryFromDatabase(user);
            String token = UUID.randomUUID().toString().replace("-", "");
            activeSessions.put(token, normalizedUser);
            return token;
        }
        return null;
    }

    private User getUserFromStorageOrCache(String normalizedUser) {
        if (usersByUsername.containsKey(normalizedUser)) {
            User cached = usersByUsername.get(normalizedUser);
            if ("chef_demo".equalsIgnoreCase(normalizedUser) && !"ADMIN".equalsIgnoreCase(cached.getRole())) {
                cached.setRole("ADMIN");
            }
            return cached;
        }

        try (Connection conn = dbService.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT id, username, email, password_hash, password_salt, role, created_at FROM app_user WHERE username = ?;")) {
            ps.setString(1, normalizedUser);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    String dbRole = "USER";
                    try {
                        dbRole = rs.getString("role");
                        if (dbRole == null || dbRole.trim().isEmpty()) dbRole = "USER";
                    } catch (Exception ignored) {}

                    if ("chef_demo".equalsIgnoreCase(normalizedUser)) {
                        dbRole = "ADMIN";
                    }

                    User u = new User(rs.getString("username"), rs.getString("email"),
                            rs.getString("password_hash"), rs.getString("password_salt"), dbRole);
                    u.setId(rs.getInt("id"));
                    usersByUsername.put(normalizedUser, u);
                    return u;
                }
            }
        } catch (Exception e) {
            System.err.println("⚠️ Error al buscar usuario en PostgreSQL: " + e.getMessage());
        }
        return null;
    }

    /**
     * Carga los ingredientes de despensa guardados del usuario desde PostgreSQL.
     */
    public void loadUserPantryFromDatabase(User user) {
        if (user == null || user.getId() == null) return;
        List<String> ingredients = new ArrayList<>();
        try (Connection conn = dbService.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                     "SELECT ingredient_name FROM app_user_pantry WHERE user_id = ? ORDER BY created_at ASC;")) {
            ps.setInt(1, user.getId());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    ingredients.add(rs.getString("ingredient_name"));
                }
            }
            user.setSavedExistingIngredients(ingredients);
        } catch (Exception e) {
            System.err.println("⚠️ Error al cargar despensa de usuario desde PostgreSQL: " + e.getMessage());
        }
    }

    /**
     * Guarda y sincroniza la lista de ingredientes del usuario en PostgreSQL.
     */
    public synchronized boolean saveUserPantry(User user, List<String> ingredients) {
        if (user == null) return false;
        List<String> cleanList = ingredients != null ? ingredients : new ArrayList<>();
        user.setSavedExistingIngredients(cleanList);

        if (user.getId() == null) {
            User dbUser = getUserFromStorageOrCache(user.getUsername());
            if (dbUser != null && dbUser.getId() != null) {
                user.setId(dbUser.getId());
            }
        }

        if (user.getId() != null) {
            try (Connection conn = dbService.getConnection()) {
                conn.setAutoCommit(false);
                try (PreparedStatement deletePs = conn.prepareStatement("DELETE FROM app_user_pantry WHERE user_id = ?;");
                     PreparedStatement insertPs = conn.prepareStatement("INSERT INTO app_user_pantry (user_id, ingredient_name) VALUES (?, ?) ON CONFLICT DO NOTHING;")) {
                    deletePs.setInt(1, user.getId());
                    deletePs.executeUpdate();

                    for (String ing : cleanList) {
                        if (ing != null && !ing.trim().isBlank()) {
                            insertPs.setInt(1, user.getId());
                            insertPs.setString(2, ing.trim());
                            insertPs.addBatch();
                        }
                    }
                    insertPs.executeBatch();
                    conn.commit();
                    return true;
                } catch (Exception ex) {
                    conn.rollback();
                    throw ex;
                }
            } catch (Exception e) {
                System.err.println("❌ Error al persistir despensa en PostgreSQL: " + e.getMessage());
            }
        }
        return true;
    }

    /**
     * Obtiene el usuario autenticado a partir de su token de sesión.
     */
    public User getUserByToken(String token) {
        if (token == null) return null;
        String username = activeSessions.get(token);
        if (username == null) return null;
        return getUserFromStorageOrCache(username);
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
        String norm = username.trim().toLowerCase();
        if (usersByUsername.containsKey(norm)) return true;

        try (Connection conn = dbService.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM app_user WHERE username = ?;")) {
            ps.setString(1, norm);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (Exception ignored) {}
        return false;
    }
}
