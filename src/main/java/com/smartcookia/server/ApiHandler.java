package com.smartcookia.server;

import com.smartcookia.auth.AuthService;
import com.smartcookia.auth.User;
import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.OptimizationResult;
import com.smartcookia.model.Recipe;
import com.smartcookia.service.IngredientCatalog;
import com.smartcookia.service.RecipeService;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Manejador Central de la API REST de SmartcookIA.
 * Provee endpoints limpios para autenticación, gestión de despensa, optimización y carga de recetas JSON.
 */
public class ApiHandler implements HttpHandler {

    private final AuthService authService = AuthService.getInstance();
    private final RecipeService recipeService = RecipeService.getInstance();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        // Cabeceras CORS
        exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type, Authorization");

        if ("OPTIONS".equalsIgnoreCase(method)) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        try {
            if (path.startsWith("/api/auth/")) {
                handleAuth(exchange, path, method);
            } else if (path.equals("/api/ingredients")) {
                handleIngredients(exchange, method);
            } else if (path.equals("/api/categories")) {
                handleCategories(exchange, method);
            } else if (path.equals("/api/optimize")) {
                handleOptimize(exchange, method);
            } else if (path.startsWith("/api/recipes")) {
                handleRecipes(exchange, path, method);
            } else if (path.equals("/api/stats")) {
                handleStats(exchange);
            } else {
                sendError(exchange, 404, "Ruta no encontrada: " + path);
            }
        } catch (Exception e) {
            e.printStackTrace();
            sendError(exchange, 500, "Error en el servidor: " + e.getMessage());
        }
    }

    // =========================================================================
    // ENDPOINTS DE AUTENTICACIÓN
    // =========================================================================

    private void handleAuth(HttpExchange exchange, String path, String method) throws IOException {
        if (path.equals("/api/auth/register") && "POST".equalsIgnoreCase(method)) {
            String body = readBody(exchange);
            Map<String, Object> req = JsonUtil.parseJsonObject(body);
            String username = (String) req.get("username");
            String email = (String) req.get("email");
            String password = (String) req.get("password");

            if (username == null || password == null || username.trim().isEmpty() || password.trim().isEmpty()) {
                sendError(exchange, 400, "Nombre de usuario y contraseña son requeridos");
                return;
            }

            boolean ok = authService.register(username, email, password);
            if (!ok) {
                sendError(exchange, 409, "El usuario ya existe o los datos son inválidos");
                return;
            }

            String token = authService.login(username, password);
            User user = authService.getUserByToken(token);

            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("token", token);
            resp.put("username", user.getUsername());
            resp.put("email", user.getEmail());
            resp.put("message", "¡Bienvenido a tu cocina en SmartcookIA!");
            sendJson(exchange, 201, JsonUtil.toJson(resp));

        } else if (path.equals("/api/auth/login") && "POST".equalsIgnoreCase(method)) {
            String body = readBody(exchange);
            Map<String, Object> req = JsonUtil.parseJsonObject(body);
            String username = (String) req.get("username");
            String password = (String) req.get("password");

            String token = authService.login(username, password);
            if (token == null) {
                sendError(exchange, 401, "Credenciales incorrectas o usuario no registrado");
                return;
            }

            User user = authService.getUserByToken(token);
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("token", token);
            resp.put("username", user.getUsername());
            resp.put("email", user.getEmail());
            resp.put("savedExistingIngredients", user.getSavedExistingIngredients());
            resp.put("savedPotentialIngredients", user.getSavedPotentialIngredients());
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/auth/me") && "GET".equalsIgnoreCase(method)) {
            String token = extractToken(exchange);
            User user = authService.getUserByToken(token);
            if (user == null) {
                sendError(exchange, 401, "No autenticado");
                return;
            }
            Map<String, Object> resp = new HashMap<>();
            resp.put("username", user.getUsername());
            resp.put("email", user.getEmail());
            resp.put("savedExistingIngredients", user.getSavedExistingIngredients());
            resp.put("savedPotentialIngredients", user.getSavedPotentialIngredients());
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/auth/save-inventory") && "POST".equalsIgnoreCase(method)) {
            String token = extractToken(exchange);
            User user = authService.getUserByToken(token);
            if (user == null) {
                sendError(exchange, 401, "No autenticado");
                return;
            }
            String body = readBody(exchange);
            Map<String, Object> req = JsonUtil.parseJsonObject(body);
            @SuppressWarnings("unchecked")
            List<String> existing = (List<String>) req.get("existingIngredients");
            @SuppressWarnings("unchecked")
            List<String> potential = (List<String>) req.get("potentialIngredients");

            if (existing != null) user.setSavedExistingIngredients(existing);
            if (potential != null) user.setSavedPotentialIngredients(potential);

            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("message", "Despensa guardada correctamente");
            sendJson(exchange, 200, JsonUtil.toJson(resp));
        } else {
            sendError(exchange, 405, "Método no permitido");
        }
    }

    // =========================================================================
    // ENDPOINTS DE CATÁLOGO Y DESPENSA
    // =========================================================================

    private void handleIngredients(HttpExchange exchange, String method) throws IOException {
        if (!"GET".equalsIgnoreCase(method)) {
            sendError(exchange, 405, "Método no permitido");
            return;
        }
        List<Ingredient> list = IngredientCatalog.getAllIngredients();
        sendJson(exchange, 200, JsonUtil.toJson(list));
    }

    private void handleCategories(HttpExchange exchange, String method) throws IOException {
        if (!"GET".equalsIgnoreCase(method)) {
            sendError(exchange, 405, "Método no permitido");
            return;
        }
        List<Category> list = Arrays.asList(Category.values());
        sendJson(exchange, 200, JsonUtil.toJson(list));
    }

    // =========================================================================
    // ENDPOINTS DE RECETAS E IMPORTACIÓN (LISTO PARA SCRAPY / BASE DE DATOS)
    // =========================================================================

    private void handleRecipes(HttpExchange exchange, String path, String method) throws IOException {
        String query = exchange.getRequestURI().getQuery();
        String catalogParam = null;
        if (query != null) {
            for (String param : query.split("&")) {
                String[] kv = param.split("=", 2);
                if (kv.length == 2 && "catalog".equalsIgnoreCase(kv[0])) {
                    catalogParam = kv[1];
                }
            }
        }

        if ((path.equals("/api/recipes") || path.equals("/api/recipes/spanish") || path.equals("/api/recipes/international")) && "GET".equalsIgnoreCase(method)) {
            String catalog = catalogParam;
            if (path.equals("/api/recipes/spanish")) catalog = "es";
            else if (path.equals("/api/recipes/international")) catalog = "international";

            List<Recipe> recipes;
            if ("es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog)) {
                recipes = recipeService.getSpanishRecipes();
            } else if ("international".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog)) {
                recipes = recipeService.getInternationalRecipes();
            } else {
                recipes = recipeService.getAllRecipes();
            }
            sendJson(exchange, 200, JsonUtil.toJson(recipes));

        } else if (path.equals("/api/recipes/browse") && "GET".equalsIgnoreCase(method)) {
            // Endpoint paginado para navegar recetas con offset y limit
            int offset = 0;
            int limit = 40;
            if (query != null) {
                for (String param : query.split("&")) {
                    String[] kv = param.split("=", 2);
                    if (kv.length == 2) {
                        if ("offset".equals(kv[0])) {
                            try { offset = Integer.parseInt(kv[1]); } catch (NumberFormatException e) {}
                        } else if ("limit".equals(kv[0])) {
                            try { limit = Math.min(Integer.parseInt(kv[1]), 100); } catch (NumberFormatException e) {}
                        }
                    }
                }
            }

            List<Recipe> baseList;
            if ("es".equalsIgnoreCase(catalogParam) || "spanish".equalsIgnoreCase(catalogParam)) {
                baseList = recipeService.getSpanishRecipes();
            } else if ("international".equalsIgnoreCase(catalogParam) || "seriouseats".equalsIgnoreCase(catalogParam)) {
                baseList = recipeService.getInternationalRecipes();
            } else {
                baseList = recipeService.getAllRecipes();
            }

            int total = baseList.size();
            int end = Math.min(offset + limit, total);
            List<Recipe> page = (offset < total) ? baseList.subList(offset, end) : new ArrayList<>();

            Map<String, Object> resp = new HashMap<>();
            resp.put("recipes", page);
            resp.put("total", total);
            resp.put("offset", offset);
            resp.put("limit", limit);
            resp.put("hasMore", end < total);
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/recipes/import") && "POST".equalsIgnoreCase(method)) {
            // Importación directa desde payload JSON generado por Scrapy u otro conector
            String body = readBody(exchange);
            if (body == null || body.trim().isEmpty()) {
                sendError(exchange, 400, "Payload JSON requerido para importación de recetas");
                return;
            }

            int count = recipeService.importRecipesFromJson(body);
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("importedCount", count);
            resp.put("totalRecipes", recipeService.getAllRecipes().size());
            resp.put("message", "Se importaron e indexaron " + count + " recetas correctamente");
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/recipes/sources") && "GET".equalsIgnoreCase(method)) {
            // Endpoint para obtener las fuentes/dominios según catálogo (es, international, all)
            Map<String, Integer> sourceStats = recipeService.getRepository().getSourceStats(catalogParam != null ? catalogParam : "all");
            List<Map<String, Object>> sourceList = new ArrayList<>();
            for (Map.Entry<String, Integer> entry : sourceStats.entrySet()) {
                Map<String, Object> item = new HashMap<>();
                item.put("domain", entry.getKey());
                item.put("count", entry.getValue());
                sourceList.add(item);
            }
            // Sort by count descending
            sourceList.sort((a, b) -> ((Integer) b.get("count")).compareTo((Integer) a.get("count")));

            int totalInCatalog;
            if ("es".equalsIgnoreCase(catalogParam) || "spanish".equalsIgnoreCase(catalogParam)) {
                totalInCatalog = recipeService.getSpanishRecipes().size();
            } else if ("international".equalsIgnoreCase(catalogParam) || "seriouseats".equalsIgnoreCase(catalogParam)) {
                totalInCatalog = recipeService.getInternationalRecipes().size();
            } else {
                totalInCatalog = recipeService.getAllRecipes().size();
            }

            Map<String, Object> resp = new HashMap<>();
            resp.put("sources", sourceList);
            resp.put("totalSources", sourceList.size());
            resp.put("totalRecipes", totalInCatalog);
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/recipes/reload") && "POST".equalsIgnoreCase(method)) {
            boolean ok = recipeService.reloadRecipes();
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", ok);
            resp.put("totalRecipes", recipeService.getAllRecipes().size());
            resp.put("message", ok ? "Recetario recargado desde archivo de datos" : "No se pudo recargar el recetario");
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else {
            sendError(exchange, 405, "Método no permitido para " + path);
        }
    }

    // =========================================================================
    // ENDPOINT DE OPTIMIZACIÓN DE RECETAS SEGÚN DESPENSA
    // =========================================================================

    private void handleOptimize(HttpExchange exchange, String method) throws IOException {
        if (!"POST".equalsIgnoreCase(method)) {
            sendError(exchange, 405, "Método no permitido");
            return;
        }

        String body = readBody(exchange);
        Map<String, Object> req = JsonUtil.parseJsonObject(body);

        @SuppressWarnings("unchecked")
        List<String> existing = (List<String>) req.getOrDefault("existingIngredients", new ArrayList<String>());
        @SuppressWarnings("unchecked")
        List<String> potential = (List<String>) req.getOrDefault("potentialIngredients", new ArrayList<String>());
        
        String category = (String) req.getOrDefault("categoryFilter", "TODAS");
        String matchMode = (String) req.getOrDefault("matchMode", "ALL");
        int maxTime = req.containsKey("maxTotalMinutes") ? ((Number) req.get("maxTotalMinutes")).intValue() : 0;
        String difficulty = (String) req.getOrDefault("difficulty", "TODAS");
        String sortBy = (String) req.getOrDefault("sortBy", "BEST_MATCH");

        List<OptimizationResult> results = recipeService.optimize(
                existing, potential, category, matchMode, maxTime, difficulty, sortBy
        );

        Map<String, Object> resp = new HashMap<>();
        resp.put("totalResults", results.size());
        resp.put("existingIngredientsCount", existing.size());
        resp.put("potentialIngredientsCount", potential.size());
        resp.put("categoryApplied", category);
        resp.put("results", results);

        sendJson(exchange, 200, JsonUtil.toJson(resp));
    }

    private void handleStats(HttpExchange exchange) throws IOException {
        Map<String, Object> stats = new HashMap<>();
        stats.put("recipesCount", recipeService.getAllRecipes().size());
        stats.put("ingredientsCatalogSize", IngredientCatalog.getAllIngredients().size());
        stats.put("serverStatus", "Activo y Listo");
        stats.put("engineVersion", "SmartcookIA 2.0");
        stats.put("message", "Recetario cargado y listo para cocinar");
        sendJson(exchange, 200, JsonUtil.toJson(stats));
    }

    // =========================================================================
    // UTILIDADES HTTP
    // =========================================================================

    private String readBody(HttpExchange exchange) throws IOException {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(exchange.getRequestBody(), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            return sb.toString();
        }
    }

    private void sendJson(HttpExchange exchange, int statusCode, String jsonResponse) throws IOException {
        byte[] bytes = jsonResponse.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private void sendError(HttpExchange exchange, int statusCode, String message) throws IOException {
        Map<String, Object> error = new HashMap<>();
        error.put("success", false);
        error.put("error", message);
        sendJson(exchange, statusCode, JsonUtil.toJson(error));
    }

    private String extractToken(HttpExchange exchange) {
        String authHeader = exchange.getRequestHeaders().getFirst("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            return authHeader.substring(7).trim();
        }
        return null;
    }
}
