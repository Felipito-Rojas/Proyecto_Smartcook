package com.smartcookia;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class HttpVerification {

    public static void main(String[] args) throws Exception {
        System.out.println(">>> EJECUTANDO VERIFICACIÓN HTTP COMPLETA <<<");

        // 1. Verificar index.html
        checkGet("http://localhost:8080/", 200, "SmartcookIA - Tu Asistente de Cocina");
        checkGet("http://localhost:8080/despensa.html", 200, "Mi Despensa e Ingredientes");
        checkGet("http://localhost:8080/css/styles.css", 200, "--color-primary: #E05A47");
        checkGet("http://localhost:8080/js/app.js", 200, "AppModule");
        checkGet("http://localhost:8080/js/despensa.js", 200, "DespensaModule");
        checkGet("http://localhost:8080/js/auth.js", 200, "AuthModule");

        // 2. Verificar API stats
        checkGet("http://localhost:8080/api/stats", 200, "\"serverStatus\":\"Activo y Listo\"");

        // 3. Verificar API ingredients
        checkGet("http://localhost:8080/api/ingredients", 200, "Huevos");

        // 4. Verificar API recipes
        checkGet("http://localhost:8080/api/recipes", 200, "Tortilla de Patatas Clásica");

        // 5. Verificar POST /api/optimize
        String optimizePayload = "{\"existingIngredients\":[\"Huevos\",\"Papa / Patata\",\"Cebolla\",\"Aceite de Oliva\",\"Sal\"],\"potentialIngredients\":[\"Pechuga de Pollo\"],\"categoryFilter\":\"TODAS\",\"matchMode\":\"ALL\"}";
        checkPost("http://localhost:8080/api/optimize", optimizePayload, 200, "Tortilla de Patatas");

        // 6. Verificar POST /api/recipes/import
        String importPayload = "[{\"id\":\"rec_custom_test\",\"title\":\"Ensalada de Aguacate y Tomate\",\"description\":\"Ensalada rápida\",\"sourcePlatform\":\"Mi Scrapy Spider\",\"imageUrl\":\"https://test.com/img.jpg\",\"prepTimeMinutes\":5,\"cookTimeMinutes\":0,\"difficulty\":\"Fácil\",\"servings\":2,\"rating\":5.0,\"ingredients\":[\"Tomate\",\"Aguacate / Palta\",\"Sal\",\"Aceite de Oliva\"],\"instructions\":[\"Cortar\",\"Mezclar\"],\"tags\":[\"fresca\"]}]";
        checkPost("http://localhost:8080/api/recipes/import", importPayload, 200, "Se importaron e indexaron 1 recetas");

        // 7. Verificar que la receta importada ahora aparece
        checkGet("http://localhost:8080/api/recipes", 200, "Ensalada de Aguacate y Tomate");

        System.out.println("\n===============================================================");
        System.out.println("  TODOS LOS ENDPOINTS Y ARCHIVOS ESTÁTICOS FUNCIONAN AL 100%   ");
        System.out.println("===============================================================");
    }

    private static void checkGet(String urlStr, int expectedStatus, String expectedContent) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("GET");
        int status = conn.getResponseCode();
        if (status != expectedStatus) {
            throw new RuntimeException("Fallo en GET " + urlStr + " (Status: " + status + " != " + expectedStatus + ")");
        }
        String body = readStream(conn);
        if (expectedContent != null && !body.contains(expectedContent)) {
            throw new RuntimeException("GET " + urlStr + " no contiene '" + expectedContent + "'");
        }
        System.out.println("  [OK GET] " + urlStr + " (Status " + status + ")");
    }

    private static void checkPost(String urlStr, String jsonBody, int expectedStatus, String expectedContent) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        conn.setDoOutput(true);
        try (OutputStream os = conn.getOutputStream()) {
            os.write(jsonBody.getBytes(StandardCharsets.UTF_8));
        }
        int status = conn.getResponseCode();
        if (status != expectedStatus) {
            throw new RuntimeException("Fallo en POST " + urlStr + " (Status: " + status + " != " + expectedStatus + ")");
        }
        String body = readStream(conn);
        if (expectedContent != null && !body.contains(expectedContent)) {
            throw new RuntimeException("POST " + urlStr + " no contiene '" + expectedContent + "'. Body recibido: " + body);
        }
        System.out.println("  [OK POST] " + urlStr + " (Status " + status + ")");
    }

    private static String readStream(HttpURLConnection conn) throws Exception {
        try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line).append("\n");
            }
            return sb.toString();
        }
    }
}
