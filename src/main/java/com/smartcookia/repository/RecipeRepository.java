package com.smartcookia.repository;

import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.Recipe;
import com.smartcookia.server.JsonUtil;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Repositorio Central de Recetas de SmartcookIA.
 * 
 * Gestiona el almacenamiento en memoria, persistencia en archivo JSON (alimentado por Scrapy u otras fuentes)
 * y provee los puntos de extensión para conectar bases de datos relacionales o NoSQL en el futuro.
 */
public class RecipeRepository {

    private static final String DEFAULT_JSON_PATH = "data/recetas_completas.json";
    private static final String FALLBACK_JSON_PATH = "data/recipes.json";
    private static final String LEGACY_FALLBACK = "recipes.json";

    private final List<Recipe> memoryStore = new CopyOnWriteArrayList<>();
    private String activeJsonPath = DEFAULT_JSON_PATH;

    public RecipeRepository() {
        initData();
    }

    /**
     * Inicializa el almacén cargando desde el archivo JSON si existe.
     */
    private void initData() {
        boolean loaded = loadFromJsonFile(DEFAULT_JSON_PATH);
        if (!loaded) {
            loaded = loadFromJsonFile(FALLBACK_JSON_PATH);
        }
        if (!loaded) {
            loaded = loadFromJsonFile(LEGACY_FALLBACK);
        }
        if (!loaded || memoryStore.isEmpty()) {
            seedFallbackRecipes();
        }
    }

    /**
     * Retorna todas las recetas sin duplicados.
     */
    public List<Recipe> findAll() {
        return Collections.unmodifiableList(memoryStore);
    }

    /**
     * Busca una receta por identificador único.
     */
    public Optional<Recipe> findById(String id) {
        if (id == null) return Optional.empty();
        return memoryStore.stream()
                .filter(r -> r.getId() != null && r.getId().equalsIgnoreCase(id.trim()))
                .findFirst();
    }

    /**
     * Agrega una receta evitando duplicados por ID o por título idéntico.
     * Retorna true si fue agregada, false si ya existía.
     */
    public synchronized boolean addOrUpdate(Recipe recipe) {
        if (recipe == null || recipe.getTitle() == null || recipe.getTitle().trim().isEmpty()) {
            return false;
        }

        // Limpiar y deduplicar ingredientes internos
        deduplicateRecipeIngredients(recipe);

        // Generar ID si no posee
        if (recipe.getId() == null || recipe.getId().trim().isEmpty()) {
            recipe.setId("rec_" + (memoryStore.size() + 1) + "_" + System.currentTimeMillis() % 1000);
        }

        // Verificar existencia por ID o por título normalizado
        String normTitle = recipe.getTitle().trim().toLowerCase();
        for (int i = 0; i < memoryStore.size(); i++) {
            Recipe existing = memoryStore.get(i);
            if (existing.getId().equalsIgnoreCase(recipe.getId()) ||
                existing.getTitle().trim().toLowerCase().equals(normTitle)) {
                // Reemplazar la existente (actualizar)
                memoryStore.set(i, recipe);
                return true;
            }
        }

        memoryStore.add(0, recipe);
        return true;
    }

    /**
     * Importa una lista de recetas desde una cadena JSON (e.g. export de Scrapy).
     * Devuelve el total de recetas importadas / actualizadas exitosamente.
     */
    public synchronized int importFromJson(String jsonContent) {
        if (jsonContent == null || jsonContent.trim().isEmpty()) {
            return 0;
        }

        List<Recipe> parsedList = parseRecipesList(jsonContent);
        int count = 0;
        for (Recipe r : parsedList) {
            if (addOrUpdate(r)) {
                count++;
            }
        }

        // Guardar cambios en el archivo JSON activo
        saveToJsonFile(activeJsonPath);
        return count;
    }

    /**
     * Carga recetas desde un archivo JSON en disco.
     */
    public synchronized boolean loadFromJsonFile(String filePath) {
        File file = new File(filePath);
        if (!file.exists() || file.length() == 0) {
            return false;
        }

        try {
            String content = new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8);
            List<Recipe> parsed = parseRecipesList(content);
            if (parsed.isEmpty()) {
                return false;
            }

            memoryStore.clear();
            for (Recipe r : parsed) {
                deduplicateRecipeIngredients(r);
                memoryStore.add(r);
            }
            this.activeJsonPath = filePath;
            System.out.println("✅ Recetario cargado exitosamente desde JSON: " + filePath + " (" + memoryStore.size() + " recetas)");
            return true;
        } catch (Exception e) {
            System.err.println("⚠️ Advertencia al leer JSON de recetas (" + filePath + "): " + e.getMessage());
            return false;
        }
    }

    /**
     * Guarda el estado actual de recetas en disco en formato JSON.
     */
    public synchronized boolean saveToJsonFile(String filePath) {
        try {
            Path path = Paths.get(filePath);
            if (path.getParent() != null) {
                Files.createDirectories(path.getParent());
            }
            String json = JsonUtil.toJson(memoryStore);
            Files.write(path, json.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException e) {
            System.err.println("⚠️ Error al persistir recetas en " + filePath + ": " + e.getMessage());
            return false;
        }
    }

    /**
     * Recarga el recetario desde el archivo JSON activo.
     */
    public boolean reload() {
        return loadFromJsonFile(activeJsonPath);
    }

    /**
     * =========================================================================
     * EXTENSIÓN FUTURA: CONEXIÓN A BASE DE DATOS
     * =========================================================================
     * Punto de anclaje para conectar bases de datos (SQLite, PostgreSQL, MySQL)
     * mediante JDBC o un conector ORM cuando el usuario configure su servidor de datos.
     */
    public void configureDatabaseConnection(String dbUrl, String username, String password) {
        // En futuras versiones: inicializar DataSource / Connection Pool
        System.out.println("🔌 Configuración de Base de Datos lista para conectar: " + dbUrl);
    }

    /**
     * Elimina ingredientes duplicados dentro de la misma receta.
     */
    private void deduplicateRecipeIngredients(Recipe recipe) {
        if (recipe == null || recipe.getIngredients() == null) return;
        List<String> unique = new ArrayList<>();
        Set<String> seenNorm = new HashSet<>();

        for (String ing : recipe.getIngredients()) {
            if (ing == null || ing.trim().isEmpty()) continue;
            String norm = Ingredient.normalize(ing);
            if (!seenNorm.contains(norm)) {
                seenNorm.add(norm);
                unique.add(ing.trim());
            }
        }
        recipe.setIngredients(unique);
    }

    /**
     * Parser nativo tolerante a JSON para listas de recetas.
     */
    private List<Recipe> parseRecipesList(String json) {
        List<Recipe> list = new ArrayList<>();
        if (json == null || json.trim().isEmpty()) return list;

        String clean = json.trim();
        if (!clean.startsWith("[") || !clean.endsWith("]")) {
            // Podría ser un solo objeto JSON
            if (clean.startsWith("{") && clean.endsWith("}")) {
                Recipe r = parseSingleRecipe(clean);
                if (r != null) list.add(r);
            }
            return list;
        }

        // Extraer objetos individuales { ... }
        int depth = 0;
        int startIdx = -1;
        boolean inString = false;
        boolean escape = false;

        for (int i = 0; i < clean.length(); i++) {
            char c = clean.charAt(i);

            if (escape) {
                escape = false;
                continue;
            }
            if (c == '\\') {
                escape = true;
                continue;
            }
            if (c == '"') {
                inString = !inString;
                continue;
            }
            if (!inString) {
                if (c == '{') {
                    if (depth == 0) startIdx = i;
                    depth++;
                } else if (c == '}') {
                    depth--;
                    if (depth == 0 && startIdx != -1) {
                        String objJson = clean.substring(startIdx, i + 1);
                        Recipe r = parseSingleRecipe(objJson);
                        if (r != null) list.add(r);
                        startIdx = -1;
                    }
                }
            }
        }

        return list;
    }

    /**
     * Parsea una receta individual desde JSON, con soporte dual para:
     * - Formato interno (title, ingredients, instructions, imageUrl, sourceUrl, etc.)
     * - Formato scrapeado por Scrapy (titulo, ingredientes, pasos, imagen, url, tiempo_de_preparacion)
     */
    private Recipe parseSingleRecipe(String objJson) {
        try {
            // Parsear con extractor tolerante que soporte listas anidadas
            Map<String, Object> map = parseJsonObjectDeep(objJson);
            if (map.isEmpty()) return null;

            // =============================================
            // DETECCIÓN DUAL: Scrapy vs Formato Interno
            // =============================================
            boolean isScrapedFormat = map.containsKey("titulo") || map.containsKey("pasos");

            String id;
            String title;
            String description;
            String sourceUrl;
            String sourcePlatform;
            String imageUrl;
            int prepTime;
            int cookTime;
            String difficulty;
            int servings;
            double rating;
            List<String> ingredients;
            List<String> instructions;
            List<String> tags;

            if (isScrapedFormat) {
                // ---- FORMATO SCRAPEADO (Scrapy) ----
                title = getString(map, "titulo", "Receta sin título");
                sourceUrl = getString(map, "url", "");
                imageUrl = getString(map, "imagen", "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800");
                description = ""; // No disponible en el scraping

                // Parsear tiempo inteligente
                String tiempoStr = getString(map, "tiempo_de_preparacion", "");
                prepTime = parseTimeString(tiempoStr);
                cookTime = 0; // El scraping no distingue prep/cook

                // Ingredientes y pasos
                ingredients = getStringList(map, "ingredientes");
                instructions = getStringList(map, "pasos");

                // Filtrar pasos vacíos
                instructions.removeIf(s -> s == null || s.trim().isEmpty());

                // Calcular dificultad por cantidad de pasos
                int stepCount = instructions.size();
                if (stepCount <= 4) {
                    difficulty = "Fácil";
                } else if (stepCount <= 7) {
                    difficulty = "Media";
                } else {
                    difficulty = "Difícil";
                }

                // Extraer plataforma del dominio del URL
                sourcePlatform = extractDomain(sourceUrl);

                // Valores por defecto
                servings = 4;
                rating = 0; // sin valoración en el scraping
                tags = new ArrayList<>();

                // Generar ID desde el título
                id = "sc_" + title.toLowerCase().replaceAll("[^a-záéíóúüñ0-9]", "_").replaceAll("_+", "_");
                if (id.length() > 50) id = id.substring(0, 50);

            } else {
                // ---- FORMATO INTERNO (recipes.json original) ----
                id = getString(map, "id", "rec_" + (memoryStore.size() + 1));
                title = getString(map, "title", "Receta sin título");
                description = getString(map, "description", "");
                sourceUrl = getString(map, "sourceUrl", "https://smartcookia.local");
                sourcePlatform = getString(map, "sourcePlatform", "Recetas Caseras");
                imageUrl = getString(map, "imageUrl", "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800");

                prepTime = getInt(map, "prepTimeMinutes", 10);
                cookTime = getInt(map, "cookTimeMinutes", 15);
                difficulty = getString(map, "difficulty", "Fácil");
                servings = getInt(map, "servings", 2);
                rating = getDouble(map, "rating", 4.8);

                ingredients = getStringList(map, "ingredients");
                instructions = getStringList(map, "instructions");
                tags = getStringList(map, "tags");
            }

            // Categoría (ambos formatos)
            Category category = Category.RAPIDA;
            Object catObj = map.get("category");
            if (catObj instanceof String) {
                category = Category.fromString((String) catObj);
            } else if (catObj instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> catMap = (Map<String, Object>) catObj;
                String catName = (String) catMap.get("name");
                category = Category.fromString(catName);
            }

            return new Recipe(id, title, description, sourceUrl, sourcePlatform, imageUrl,
                    prepTime, cookTime, difficulty, category, servings, rating,
                    ingredients, instructions, tags);
        } catch (Exception e) {
            System.err.println("⚠️ Error al deserializar receta JSON: " + e.getMessage());
            return null;
        }
    }

    // =========================================================================
    // UTILIDADES DE PARSEO
    // =========================================================================

    /**
     * Parsea un string de tiempo de preparación a minutos enteros.
     * Soporta formatos: "50 minutos", "25 min", "2 horas 50 minutos",
     * "1 hora", "20 min + 3 hrs de cocción", "10 minutos + reposo", etc.
     */
    static int parseTimeString(String timeStr) {
        if (timeStr == null || timeStr.trim().isEmpty()) return 0;
        String lower = timeStr.toLowerCase().trim();
        int totalMinutes = 0;

        // Buscar horas
        Pattern hoursPattern = Pattern.compile("(\\d+)\\s*(?:hora|hrs|hr|h)");
        Matcher hm = hoursPattern.matcher(lower);
        while (hm.find()) {
            totalMinutes += Integer.parseInt(hm.group(1)) * 60;
        }

        // Buscar minutos
        Pattern minutesPattern = Pattern.compile("(\\d+)\\s*(?:minuto|min|m(?:in)?(?:utos)?)");
        Matcher mm = minutesPattern.matcher(lower);
        while (mm.find()) {
            totalMinutes += Integer.parseInt(mm.group(1));
        }

        // Si no se encontró nada, buscar un número suelto
        if (totalMinutes == 0) {
            Pattern numPattern = Pattern.compile("(\\d+)");
            Matcher nm = numPattern.matcher(lower);
            if (nm.find()) {
                totalMinutes = Integer.parseInt(nm.group(1));
            }
        }

        return totalMinutes;
    }

    /**
     * Extrae el nombre de dominio legible de una URL.
     */
    static String extractDomain(String url) {
        if (url == null || url.isEmpty()) return "Cocina Casera";
        try {
            String clean = url.replace("https://", "").replace("http://", "").replace("www.", "");
            int slashIdx = clean.indexOf('/');
            if (slashIdx > 0) clean = clean.substring(0, slashIdx);
            // Capitalizar primera parte
            int dotIdx = clean.indexOf('.');
            if (dotIdx > 0) {
                String name = clean.substring(0, dotIdx);
                return name.substring(0, 1).toUpperCase() + name.substring(1);
            }
            return clean;
        } catch (Exception e) {
            return "Cocina Casera";
        }
    }

    /**
     * Parser JSON robusto que maneja listas con contenido complejo (paréntesis, comillas escapadas, etc.)
     */
    private Map<String, Object> parseJsonObjectDeep(String json) {
        Map<String, Object> map = new java.util.LinkedHashMap<>();
        if (json == null || json.trim().isEmpty()) return map;

        String clean = json.trim();
        if (clean.startsWith("{")) clean = clean.substring(1);
        if (clean.endsWith("}")) clean = clean.substring(0, clean.length() - 1);

        int i = 0;
        int len = clean.length();

        while (i < len) {
            // Buscar la clave
            i = skipWhitespace(clean, i, len);
            if (i >= len) break;

            // Leer clave entre comillas
            if (clean.charAt(i) != '"') { i++; continue; }
            int keyStart = i + 1;
            int keyEnd = findClosingQuote(clean, keyStart);
            if (keyEnd < 0) break;
            String key = clean.substring(keyStart, keyEnd);
            i = keyEnd + 1;

            // Buscar ':'
            i = skipWhitespace(clean, i, len);
            if (i >= len || clean.charAt(i) != ':') { i++; continue; }
            i++; // saltar ':'
            i = skipWhitespace(clean, i, len);
            if (i >= len) break;

            // Leer valor
            char valChar = clean.charAt(i);
            if (valChar == '"') {
                // String value
                int valStart = i + 1;
                int valEnd = findClosingQuote(clean, valStart);
                if (valEnd < 0) break;
                String val = unescapeJson(clean.substring(valStart, valEnd));
                map.put(key, val);
                i = valEnd + 1;
            } else if (valChar == '[') {
                // Array value — extraer todo el array respetando profundidad
                int arrEnd = findClosingBracket(clean, i, '[', ']');
                if (arrEnd < 0) break;
                String arrContent = clean.substring(i, arrEnd + 1);
                map.put(key, parseStringListDeep(arrContent));
                i = arrEnd + 1;
            } else if (valChar == '{') {
                // Object value
                int objEnd = findClosingBracket(clean, i, '{', '}');
                if (objEnd < 0) break;
                String objContent = clean.substring(i, objEnd + 1);
                map.put(key, parseJsonObjectDeep(objContent));
                i = objEnd + 1;
            } else if (valChar == 't' || valChar == 'f') {
                // Boolean
                if (clean.startsWith("true", i)) {
                    map.put(key, true);
                    i += 4;
                } else if (clean.startsWith("false", i)) {
                    map.put(key, false);
                    i += 5;
                }
            } else if (valChar == 'n') {
                // Null
                if (clean.startsWith("null", i)) {
                    map.put(key, null);
                    i += 4;
                }
            } else if (valChar == '-' || Character.isDigit(valChar)) {
                // Number
                int numEnd = i + 1;
                boolean hasDecimal = false;
                while (numEnd < len) {
                    char nc = clean.charAt(numEnd);
                    if (nc == '.') { hasDecimal = true; numEnd++; }
                    else if (Character.isDigit(nc)) { numEnd++; }
                    else break;
                }
                String numStr = clean.substring(i, numEnd);
                try {
                    if (hasDecimal) {
                        map.put(key, Double.parseDouble(numStr));
                    } else {
                        map.put(key, Integer.parseInt(numStr));
                    }
                } catch (NumberFormatException e) {
                    map.put(key, numStr);
                }
                i = numEnd;
            } else {
                i++;
            }
        }

        return map;
    }

    private List<String> parseStringListDeep(String arrJson) {
        List<String> list = new ArrayList<>();
        if (arrJson == null) return list;
        String clean = arrJson.trim();
        if (!clean.startsWith("[")) return list;

        int i = 1; // después de '['
        int len = clean.length() - 1; // antes de ']'

        while (i < len) {
            i = skipWhitespace(clean, i, len);
            if (i >= len) break;

            if (clean.charAt(i) == '"') {
                int valStart = i + 1;
                int valEnd = findClosingQuote(clean, valStart);
                if (valEnd < 0) break;
                list.add(unescapeJson(clean.substring(valStart, valEnd)));
                i = valEnd + 1;
                // Buscar la coma
                i = skipWhitespace(clean, i, len);
                if (i < len && clean.charAt(i) == ',') i++;
            } else {
                i++;
            }
        }

        return list;
    }

    private int skipWhitespace(String s, int pos, int len) {
        while (pos < len && Character.isWhitespace(s.charAt(pos))) pos++;
        return pos;
    }

    private int findClosingQuote(String s, int startAfterQuote) {
        for (int i = startAfterQuote; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '\\') { i++; continue; }
            if (c == '"') return i;
        }
        return -1;
    }

    private int findClosingBracket(String s, int openPos, char open, char close) {
        int depth = 0;
        boolean inStr = false;
        boolean esc = false;
        for (int i = openPos; i < s.length(); i++) {
            char c = s.charAt(i);
            if (esc) { esc = false; continue; }
            if (c == '\\') { esc = true; continue; }
            if (c == '"') { inStr = !inStr; continue; }
            if (!inStr) {
                if (c == open) depth++;
                else if (c == close) { depth--; if (depth == 0) return i; }
            }
        }
        return -1;
    }

    private String unescapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\\"", "\"").replace("\\\\", "\\").replace("\\n", "\n")
                .replace("\\r", "\r").replace("\\t", "\t");
    }

    // Utilidades de extracción tipada
    private String getString(Map<String, Object> map, String key, String defaultVal) {
        Object v = map.get(key);
        return (v instanceof String) ? (String) v : defaultVal;
    }

    private int getInt(Map<String, Object> map, String key, int defaultVal) {
        Object v = map.get(key);
        if (v instanceof Number) return ((Number) v).intValue();
        return defaultVal;
    }

    private double getDouble(Map<String, Object> map, String key, double defaultVal) {
        Object v = map.get(key);
        if (v instanceof Number) return ((Number) v).doubleValue();
        return defaultVal;
    }

    @SuppressWarnings("unchecked")
    private List<String> getStringList(Map<String, Object> map, String key) {
        Object v = map.get(key);
        if (v instanceof List) return new ArrayList<>((List<String>) v);
        return new ArrayList<>();
    }

    /**
     * Carga de respaldo en memoria si no se encuentra el archivo JSON.
     */
    private void seedFallbackRecipes() {
        memoryStore.add(new Recipe(
                "rec_1", "Tortilla de Patatas Clásica",
                "Emblemática receta española jugosa con patatas doradas y cebolla caramelizada.",
                "https://cocinacasera.local/tortilla-espanola", "Cocina Tradicional",
                "https://images.unsplash.com/photo-1628294895950-9805252327bc?w=800",
                15, 20, "Fácil", Category.RAPIDA, 4, 4.9,
                List.of("Papa / Patata", "Huevos", "Cebolla", "Aceite de Oliva", "Sal"),
                List.of("Pelar y cortar las patatas.", "Pochar en aceite de oliva.", "Batir huevos y mezclar.", "Cuajar 3 min por lado."),
                List.of("clásico", "española", "económica")
        ));
    }
}
