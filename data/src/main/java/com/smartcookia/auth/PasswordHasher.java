package com.smartcookia.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Módulo de Criptografía y Hashing Seguro.
 * Implementa SHA-256 con Salt aleatorio para protección contra ataques de diccionario y rainbow tables.
 */
public class PasswordHasher {

    private static final SecureRandom RANDOM = new SecureRandom();

    /**
     * Genera un Salt criptográficamente seguro.
     */
    public static String generateSalt() {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return Base64.getEncoder().encodeToString(salt);
    }

    /**
     * Calcula el Hash SHA-256 de una contraseña combinada con su Salt.
     *
     * @param password Contraseña en texto plano.
     * @param salt Salt aleatorio único por usuario.
     * @return Hash en formato hexadecimal de 64 caracteres.
     */
    public static String hashPassword(String password, String salt) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            String inputWithSalt = salt + ":" + password;
            byte[] hashBytes = digest.digest(inputWithSalt.getBytes(StandardCharsets.UTF_8));
            return bytesToHex(hashBytes);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("Error en algoritmo de hash SHA-256", e);
        }
    }

    /**
     * Valida si una contraseña coincide con el hash y salt almacenados.
     */
    public static boolean verifyPassword(String password, String storedHash, String storedSalt) {
        if (password == null || storedHash == null || storedSalt == null) {
            return false;
        }
        String calculatedHash = hashPassword(password, storedSalt);
        // Comparación en tiempo constante para mitigar timing attacks
        return MessageDigest.isEqual(
                calculatedHash.getBytes(StandardCharsets.UTF_8),
                storedHash.getBytes(StandardCharsets.UTF_8)
        );
    }

    /**
     * Convierte arreglo de bytes a cadena hexadecimal.
     */
    private static String bytesToHex(byte[] bytes) {
        StringBuilder hexString = new StringBuilder();
        for (byte b : bytes) {
            String hex = Integer.toHexString(0xff & b);
            if (hex.length() == 1) {
                hexString.append('0');
            }
            hexString.append(hex);
        }
        return hexString.toString();
    }
}
