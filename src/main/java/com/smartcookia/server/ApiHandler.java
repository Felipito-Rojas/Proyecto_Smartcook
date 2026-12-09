package com.smartcookia.server;

import com.smartcookia.auth.AuthService;
import com.smartcookia.auth.User;
import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.OptimizationResult;
import com.smartcookia.model.Recipe;
import com.smartcookia.service.DatabaseService;
import com.smartcookia.service.GrokAiService;
import com.smartcookia.service.IngredientCatalog;
import com.smartcookia.service.RecipeService;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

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
            } else if (path.startsWith("/api/db")) {
                handleDatabase(exchange, path, method);
            } else if (path.startsWith("/api/ai")) {
                handleAi(exchange, path, method);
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
            resp.put("role", user.getRole());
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
            resp.put("role", user.getRole());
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
            resp.put("role", user.getRole());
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

            if (existing != null) {
                user.setSavedExistingIngredients(existing);
                authService.saveUserPantry(user, existing);
            }
            if (potential != null) user.setSavedPotentialIngredients(potential);

            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("message", "Despensa guardada y sincronizada correctamente en base de datos");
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
        int limit = 2500;
        String query = exchange.getRequestURI().getQuery();
        if (query != null) {
            for (String param : query.split("&")) {
                String[] kv = param.split("=", 2);
                if (kv.length == 2 && kv[0].equalsIgnoreCase("limit")) {
                    try { limit = Integer.parseInt(kv[1]); } catch (Exception ignored) {}
                }
            }
        }
        List<Ingredient> list = DatabaseService.getInstance().getPantryIngredients("es", limit);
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
        String sourcesParam = null;
        Integer maxTimeParam = null;
        Integer maxStepsParam = null;
        String searchParam = null;
        int offset = 0;
        int limit = 120;

        if (query != null) {
            for (String param : query.split("&")) {
                String[] kv = param.split("=", 2);
                if (kv.length == 2) {
                    String k = kv[0].toLowerCase();
                    String v = java.net.URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
                    switch (k) {
                        case "catalog": catalogParam = v; break;
                        case "sources":
                        case "source": sourcesParam = v; break;
                        case "maxtime":
                        case "time":
                            try { maxTimeParam = Integer.parseInt(v); } catch (NumberFormatException ignored) {}
                            break;
                        case "maxsteps":
                        case "steps":
                            try { maxStepsParam = Integer.parseInt(v); } catch (NumberFormatException ignored) {}
                            break;
                        case "q":
                        case "search": searchParam = v; break;
                        case "offset":
                            try { offset = Integer.parseInt(v); } catch (NumberFormatException ignored) {}
                            break;
                        case "limit":
                            try { limit = Math.min(Integer.parseInt(v), 5000); } catch (NumberFormatException ignored) {}
                            break;
                    }
                }
            }
        }

        // Endpoint detalle de receta por ID: /api/recipes/{id}
        if (path.matches("^/api/recipes/\\d+$") && "GET".equalsIgnoreCase(method)) {
            String idStr = path.substring("/api/recipes/".length());
            Optional<Recipe> r = recipeService.getRecipeById(idStr);
            if (r.isPresent()) {
                sendJson(exchange, 200, JsonUtil.toJson(r.get()));
            } else {
                sendError(exchange, 404, "Receta no encontrada con ID: " + idStr);
            }
            return;
        }

        // Endpoint de sorteo aleatorio de recetas: /api/recipes/random?catalog=es&limit=1
        if (path.equals("/api/recipes/random") && "GET".equalsIgnoreCase(method)) {
            String catalog = catalogParam != null ? catalogParam : "es";
            List<Recipe> randomList = recipeService.getRandomRecipes(catalog, limit > 0 ? Math.min(limit, 30) : 1);
            sendJson(exchange, 200, JsonUtil.toJson(randomList));
            return;
        }

        if ((path.equals("/api/recipes") || path.equals("/api/recipes/spanish") || path.equals("/api/recipes/international")) && "GET".equalsIgnoreCase(method)) {
            String catalog = catalogParam;
            if (path.equals("/api/recipes/spanish")) catalog = "es";
            else if (path.equals("/api/recipes/international")) catalog = "international";

            List<String> sourcesList = null;
            if (sourcesParam != null && !sourcesParam.trim().isEmpty()) {
                sourcesList = Arrays.asList(sourcesParam.split(","));
            }

            // Si hay filtros o paginación específicos, consultar con findFiltered en PostgreSQL
            List<Recipe> recipes = recipeService.findFiltered(catalog, sourcesList, maxTimeParam, maxStepsParam, searchParam, limit, offset);
            sendJson(exchange, 200, JsonUtil.toJson(recipes));

        } else if (path.equals("/api/recipes/pantry-match") && ("POST".equalsIgnoreCase(method) || "GET".equalsIgnoreCase(method))) {
            List<String> ingredients = new ArrayList<>();
            String matchFilter = "ALL";
            String catalog = catalogParam != null ? catalogParam : "es";
            String difficulty = null;

            if ("POST".equalsIgnoreCase(method)) {
                String body = readBody(exchange);
                if (body != null && !body.trim().isEmpty()) {
                    Map<String, Object> req = JsonUtil.parseJsonObject(body);
                    if (req.containsKey("ingredients")) {
                        @SuppressWarnings("unchecked")
                        List<String> list = (List<String>) req.get("ingredients");
                        if (list != null) ingredients.addAll(list);
                    }
                    if (req.containsKey("matchFilter")) matchFilter = (String) req.get("matchFilter");
                    if (req.containsKey("matchMode")) matchFilter = (String) req.get("matchMode");
                    if (req.containsKey("catalog")) catalog = (String) req.get("catalog");
                    if (req.containsKey("difficulty")) difficulty = (String) req.get("difficulty");
                    if (req.containsKey("maxTime")) {
                        try { maxTimeParam = ((Number) req.get("maxTime")).intValue(); } catch (Exception ignored) {}
                    }
                    if (req.containsKey("limit")) {
                        try { limit = ((Number) req.get("limit")).intValue(); } catch (Exception ignored) {}
                    }
                    if (req.containsKey("offset")) {
                        try { offset = ((Number) req.get("offset")).intValue(); } catch (Exception ignored) {}
                    }
                }
            } else {
                if (query != null) {
                    for (String param : query.split("&")) {
                        String[] kv = param.split("=", 2);
                        if (kv.length == 2) {
                            String k = kv[0].toLowerCase();
                            String v = java.net.URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
                            if (k.equals("ingredients") || k.equals("pantry")) {
                                ingredients.addAll(Arrays.asList(v.split(",")));
                            } else if (k.equals("matchfilter") || k.equals("filter") || k.equals("mode")) {
                                matchFilter = v;
                            } else if (k.equals("difficulty")) {
                                difficulty = v;
                            }
                        }
                    }
                }
            }

            Map<String, Object> pantryResult = recipeService.searchByPantry(ingredients, catalog, matchFilter, maxTimeParam, difficulty, limit, offset);
            sendJson(exchange, 200, JsonUtil.toJson(pantryResult));
            return;

        } else if (path.equals("/api/recipes/browse") && "GET".equalsIgnoreCase(method)) {
            List<String> sourcesList = null;
            if (sourcesParam != null && !sourcesParam.trim().isEmpty()) {
                sourcesList = Arrays.asList(sourcesParam.split(","));
            }

            List<Recipe> recipes = recipeService.findFiltered(catalogParam, sourcesList, maxTimeParam, maxStepsParam, searchParam, limit, offset);
            int total = recipeService.countFiltered(catalogParam, sourcesList, maxTimeParam, maxStepsParam, searchParam);

            Map<String, Object> resp = new HashMap<>();
            resp.put("recipes", recipes);
            resp.put("total", total);
            resp.put("offset", offset);
            resp.put("limit", limit);
            resp.put("hasMore", (offset + recipes.size()) < total);
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/recipes/import") && "POST".equalsIgnoreCase(method)) {
            String body = readBody(exchange);
            if (body == null || body.trim().isEmpty()) {
                sendError(exchange, 400, "Payload JSON requerido para importación");
                return;
            }
            int count = recipeService.importRecipesFromJson(body);
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("importedCount", count);
            resp.put("message", "Operación procesada");
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/recipes/sources") && "GET".equalsIgnoreCase(method)) {
            // Fuentes (libros de receta) calculadas directamente con COUNT(*) en PostgreSQL
            Map<String, Integer> sourceStats = recipeService.getRepository().getSourceStats(catalogParam != null ? catalogParam : "all");
            List<Map<String, Object>> sourceList = new ArrayList<>();
            for (Map.Entry<String, Integer> entry : sourceStats.entrySet()) {
                Map<String, Object> item = new HashMap<>();
                item.put("domain", entry.getKey());
                item.put("count", entry.getValue());
                sourceList.add(item);
            }

            int totalInCatalog = recipeService.countFiltered(catalogParam, null, null, null, null);

            Map<String, Object> resp = new HashMap<>();
            resp.put("sources", sourceList);
            resp.put("totalSources", sourceList.size());
            resp.put("totalRecipes", totalInCatalog);
            sendJson(exchange, 200, JsonUtil.toJson(resp));

        } else if (path.equals("/api/recipes/reload") && "POST".equalsIgnoreCase(method)) {
            boolean ok = recipeService.reloadRecipes();
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", ok);
            resp.put("message", ok ? "Recetario recargado desde PostgreSQL" : "Error al recargar");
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
        exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        exchange.getResponseHeaders().set("X-Frame-Options", "SAMEORIGIN");
        exchange.getResponseHeaders().set("Referrer-Policy", "strict-origin-when-cross-origin");
        exchange.getResponseHeaders().set("X-XSS-Protection", "1; mode=block");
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

    // =========================================================================
    // ENDPOINTS DE BASE DE DATOS POSTGRESQL (DOCKER / LOCAL)
    // =========================================================================

    private boolean requireAdmin(HttpExchange exchange) throws IOException {
        String token = extractToken(exchange);
        User user = authService.getUserByToken(token);
        if (user == null) {
            sendError(exchange, 401, "No autenticado: se requiere sesión activa de Administrador");
            return false;
        }
        if (!user.isAdmin()) {
            sendError(exchange, 403, "Acceso denegado: esta operación requiere rol Administrador (ADMIN)");
            return false;
        }
        return true;
    }

    private void handleDatabase(HttpExchange exchange, String path, String method) throws IOException {
        DatabaseService db = DatabaseService.getInstance();
        if ((path.equals("/api/db/status") || path.equals("/api/db")) && "GET".equalsIgnoreCase(method)) {
            sendJson(exchange, 200, JsonUtil.toJson(db.getStatus()));
        } else if (path.equals("/api/db/recipes") && "GET".equalsIgnoreCase(method)) {
            if (!requireAdmin(exchange)) return;
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("recipes", db.getRecipes("all", null, null, null, null, 10, 0));
            sendJson(exchange, 200, JsonUtil.toJson(resp));
        } else if (path.equals("/api/db/schema") && "GET".equalsIgnoreCase(method)) {
            if (!requireAdmin(exchange)) return;
            sendJson(exchange, 200, JsonUtil.toJson(db.getRelationalSchema()));
        } else if (path.equals("/api/db/table-data") && "GET".equalsIgnoreCase(method)) {
            if (!requireAdmin(exchange)) return;
            String query = exchange.getRequestURI().getQuery();
            String table = "recipe";
            int page = 1;
            int limit = 25;
            String search = null;

            if (query != null) {
                for (String param : query.split("&")) {
                    String[] kv = param.split("=", 2);
                    if (kv.length == 2) {
                        String key = kv[0].toLowerCase();
                        String val = URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
                        if (key.equals("table")) {
                            table = val;
                        } else if (key.equals("page")) {
                            try { page = Integer.parseInt(val); } catch (Exception ignored) {}
                        } else if (key.equals("limit")) {
                            try { limit = Integer.parseInt(val); } catch (Exception ignored) {}
                        } else if (key.equals("search")) {
                            search = val;
                        }
                    }
                }
            }

            Map<String, Object> data = db.getTableData(table, page, limit, search);
            sendJson(exchange, 200, JsonUtil.toJson(data));
        } else {
            sendError(exchange, 404, "Endpoint de base de datos no encontrado: " + path);
        }
    }

    // =========================================================================
    // ENDPOINTS DE ASISTENTE IA (GROK / XAI)
    // =========================================================================

    private void handleAi(HttpExchange exchange, String path, String method) throws IOException {
        GrokAiService grok = GrokAiService.getInstance();

        if (path.equals("/api/ai/status") && "GET".equalsIgnoreCase(method)) {
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("hasApiKey", grok.hasApiKey());
            sendJson(exchange, 200, JsonUtil.toJson(resp));
            return;
        }

        if (path.equals("/api/ai/config") && "POST".equalsIgnoreCase(method)) {
            String body = readBody(exchange);
            Map<String, Object> req = JsonUtil.parseJsonObject(body);
            String apiKey = (String) req.get("apiKey");
            if (apiKey != null && !apiKey.trim().isEmpty()) {
                grok.setApiKey(apiKey.trim());
                Map<String, Object> resp = new HashMap<>();
                resp.put("success", true);
                resp.put("message", "Clave API de Grok guardada correctamente");
                sendJson(exchange, 200, JsonUtil.toJson(resp));
            } else {
                sendError(exchange, 400, "API key no proporcionada");
            }
            return;
        }

        if (path.equals("/api/ai/chat") && "POST".equalsIgnoreCase(method)) {
            String body = readBody(exchange);
            Map<String, Object> req = JsonUtil.parseJsonObject(body);
            String message = (String) req.get("message");
            String apiKey = (String) req.get("apiKey");

            if (message == null || message.trim().isEmpty()) {
                sendError(exchange, 400, "El mensaje no puede estar vacío");
                return;
            }

            Map<String, Object> result = grok.ask(message.trim(), null, apiKey);
            sendJson(exchange, 200, JsonUtil.toJson(result));
            return;
        }

        sendError(exchange, 404, "Endpoint de IA no encontrado: " + path);
    }
}
