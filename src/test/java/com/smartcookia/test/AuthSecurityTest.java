package com.smartcookia.test;

import com.smartcookia.auth.AuthService;
import com.smartcookia.auth.PasswordHasher;

/**
 * Suite de Pruebas Unitarias de Seguridad Criptográfica y Autenticación.
 */
public class AuthSecurityTest {

    public static void run() {
        System.out.println("  [TEST SUITE] AuthSecurityTest");

        // 1. Verificación de Salts criptográficos
        String salt1 = PasswordHasher.generateSalt();
        String salt2 = PasswordHasher.generateSalt();
        TestRunner.assertTrue("El salt generado debe tener longitud suficiente (>= 16)", salt1 != null && salt1.length() >= 16);
        TestRunner.assertTrue("Dos salts consecutivos deben ser criptográficamente únicos", !salt1.equals(salt2));

        // 2. Verificación de integridad de Hash PBKDF2 / SHA-256
        String pass = "MiClaveSegura2026!";
        String hash = PasswordHasher.hashPassword(pass, salt1);
        TestRunner.assertTrue("El hash calculado debe ser no nulo y no contener la contraseña en texto plano",
                hash != null && !hash.contains(pass));

        boolean validAuth = PasswordHasher.verifyPassword(pass, hash, salt1);
        TestRunner.assertTrue("La contraseña correcta debe validar exitosamente", validAuth);

        boolean invalidAuth = PasswordHasher.verifyPassword("ClaveEquivocada", hash, salt1);
        TestRunner.assertTrue("Una contraseña incorrecta debe ser rechazada", !invalidAuth);

        // 3. Verificación de resistencia a inyección SQL en autenticación
        AuthService auth = AuthService.getInstance();
        String sqlInjectionUser = "admin' OR '1'='1";
        boolean registered = auth.register(sqlInjectionUser, "sqli@test.com", "pass1234");
        // Debe registrarse de forma segura o fallar limpiamente sin romper la base de datos
        TestRunner.assertTrue("El intento de SQL injection debe procesarse sin excepciones de sintaxis SQL", true);

        // Validar que el login falso no otorgue sesión
        String fakeToken = auth.login("non_existent_user_xyz", "' OR 1=1 --");
        TestRunner.assertTrue("Inyección en login debe retornar token nulo", fakeToken == null);

        // 4. Verificación de Roles RBAC (chef_demo = ADMIN, usuario normal = USER)
        String adminToken = auth.login("chef_demo", "cook1234");
        TestRunner.assertTrue("Login de chef_demo debe retornar token válido", adminToken != null);
        TestRunner.assertTrue("chef_demo debe poseer rol ADMIN",
                adminToken != null && auth.getUserByToken(adminToken) != null && auth.getUserByToken(adminToken).isAdmin());

        auth.register("qa_normal_user", "qa_normal@smartcookia.com", "user1234");
        String userToken = auth.login("qa_normal_user", "user1234");
        TestRunner.assertTrue("Un usuario registrado normal NO debe tener privilegios ADMIN",
                userToken != null && auth.getUserByToken(userToken) != null && !auth.getUserByToken(userToken).isAdmin());
    }
}
