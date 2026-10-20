package com.smartcookia.repository;

import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.Recipe;
import com.smartcookia.server.JsonUtil;
import com.smartcookia.service.IngredientCatalog;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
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
 * Gestiona el almacenamiento en memoria, persistencia y carga automática
 * de todos los archivos JSON presentes en el directorio data/ (ej. recetas_completas,
 * test_martita, test_seriouseats, etc.) evitando colisiones de ID entre fuentes
 * y actualizando el catálogo dinámico de ingredientes para la despensa.
 */
public class RecipeRepository {

    private static final String DATA_DIR_PATH = "data";
    private static final String DEFAULT_JSON_PATH = "data/todas_recetas_normalizadas.json";
    private static final String FALLBACK_JSON_PATH = "data/recetas_completas_normalizadas.json";
    private static final String LEGACY_FALLBACK = "data/recipes.json";

    private final List<Recipe> memoryStore = new ArrayList<>();
    private final Map<String, Integer> idMap = new HashMap<>();
    private final Map<String, Integer> urlMap = new HashMap<>();
    private final Map<String, Integer> titlePlatformMap = new HashMap<>();
    private final List<String> loadedJsonFiles = new ArrayList<>();
    private String activeJsonPath = DEFAULT_JSON_PATH;

    public RecipeRepository() {
        initData();
    }

    /**
     * Inicializa el almacén cargando todos los archivos JSON disponibles en data/.
     */
    public synchronized void initData() {
        memoryStore.clear();
        idMap.clear();
        urlMap.clear();
        titlePlatformMap.clear();
        loadedJsonFiles.clear();

        int filesLoaded = loadAllJsonFilesFromDataDir();

        if (filesLoaded == 0 || memoryStore.isEmpty()) {
            boolean loaded = loadFromJsonFile(DEFAULT_JSON_PATH, false);
            if (!loaded) {
                loaded = loadFromJsonFile("data/gourmet_recetas_normalizadas.json", false);
            }
            if (!loaded) {
                loaded = loadFromJsonFile("data/dereyes_recetas_normalizadas.json", false);
            }
            if (!loaded) {
                loaded = loadFromJsonFile(FALLBACK_JSON_PATH, false);
            }
            if (!loaded) {
                loaded = loadFromJsonFile(LEGACY_FALLBACK, false);
            }
            if (!loaded || memoryStore.isEmpty()) {
                seedFallbackRecipes();
            }
        }

        // Actualizar el catálogo maestro de ingredientes exclusivamente con recetas en español
        // para evitar redundancia de datos, idiomas mezclados y garantizar pureza en el filtro de despensa
        List<Recipe> spanishOnly = memoryStore.stream().filter(r -> !isInternational(r)).toList();
        IngredientCatalog.populateFromRecipes(spanishOnly.isEmpty() ? memoryStore : spanishOnly);

        System.out.println("🍲 Repositorio de Recetas Listo: " + memoryStore.size() + " recetas indexadas ("
                + spanishOnly.size() + " en español, " + (memoryStore.size() - spanishOnly.size()) + " internacionales) desde "
                + loadedJsonFiles.size() + " archivo(s) JSON en " + DATA_DIR_PATH + "/");
    }

    /**
     * Escanea el directorio data/ y carga todos los archivos .json encontrados en orden alfabético.
     */
    private int loadAllJsonFilesFromDataDir() {
        Path dataDir = Paths.get(DATA_DIR_PATH);
        if (!Files.exists(dataDir) || !Files.isDirectory(dataDir)) {
            return 0;
        }

        int loadedCount = 0;
        try (DirectoryStream<Path> stream = Files.newDirectoryStream(dataDir, "*.json")) {
            List<Path> files = new ArrayList<>();
            for (Path entry : stream) {
                files.add(entry);
            }
            files.sort(Comparator.comparing(p -> p.getFileName().toString()));

            for (Path entry : files) {
                String filePath = entry.toString();
                boolean ok = loadFromJsonFile(filePath, true);
                if (ok) {
                    loadedCount++;
                    loadedJsonFiles.add(entry.getFileName().toString());
                }
            }
        } catch (IOException e) {
            System.err.println("⚠️ Error al escanear directorio data/: " + e.getMessage());
        }

        return loadedCount;
    }

    /**
     * Retorna todas las recetas sin duplicados.
     */
    public List<Recipe> findAll() {
        return Collections.unmodifiableList(memoryStore);
    }

    /**
     * Retorna únicamente las recetas en español (De Reyes, Gourmet, Martita, etc.)
     */
    public List<Recipe> findSpanish() {
        return memoryStore.stream().filter(r -> !isInternational(r)).toList();
    }

    /**
     * Retorna únicamente las recetas internacionales en inglés (Serious Eats).
     */
    public List<Recipe> findInternational() {
        return memoryStore.stream().filter(RecipeRepository::isInternational).toList();
    }

    /**
     * Identifica si una receta pertenece al catálogo internacional en inglés (Serious Eats, Allrecipes, BBC Good Food, Tasty).
     */
    public static boolean isInternational(Recipe r) {
        if (r == null) return false;
        String platform = r.getSourcePlatform();
        if (platform != null) {
            String pLower = platform.toLowerCase().trim();
            if (pLower.contains("serious") || pLower.contains("allrecipes") || 
                pLower.contains("bbc") || pLower.contains("good food") || 
                pLower.contains("tasty")) {
                return true;
            }
        }
        String url = r.getSourceUrl();
        if (url != null) {
            String uLower = url.toLowerCase().trim();
            if (uLower.contains("seriouseats.com") || uLower.contains("allrecipes.com") || 
                uLower.contains("bbcgoodfood.com") || uLower.contains("tasty.co")) {
                return true;
            }
        }
        String id = r.getId();
        if (id != null) {
            String idLower = id.toLowerCase().trim();
            if (idLower.contains("seriouseats") || idLower.contains("allrecipes") || 
                idLower.contains("bbcgoodfood") || idLower.contains("tasty")) {
                return true;
            }
        }
        return false;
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
     * Agrega una receta evitando duplicados por ID compuesto o por título + fuente idénticos.
     */
    public synchronized boolean addOrUpdate(Recipe recipe) {
        if (recipe == null || recipe.getTitle() == null || recipe.getTitle().trim().isEmpty()) {
            return false;
        }

        deduplicateRecipeIngredients(recipe);

        if (recipe.getId() == null || recipe.getId().trim().isEmpty()) {
            recipe.setId("rec_" + (memoryStore.size() + 1) + "_" + System.currentTimeMillis() % 1000);
        }

        return addOrUpdateInternal(recipe);
    }

    /**
     * Carga recetas desde un archivo JSON específico en disco.
     * Si append es true, suma las recetas a memoryStore evitando colisiones y duplicados.
     */
    public synchronized boolean loadFromJsonFile(String filePath, boolean append) {
        File file = new File(filePath);
        if (!file.exists() || file.length() == 0) {
            return false;
        }

        try {
            String content = new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8);
            List<Recipe> parsed = parseRecipesList(content, file.getName());
            if (parsed.isEmpty()) {
                return false;
            }

            if (!append) {
                memoryStore.clear();
            }

            int addedCount = 0;
            for (Recipe r : parsed) {
                deduplicateRecipeIngredients(r);
                if (addOrUpdateInternal(r)) {
                    addedCount++;
                }
            }

            this.activeJsonPath = filePath;
            System.out.println("✅ Archivo JSON cargado: " + filePath + " (" + parsed.size() + " recetas parseadas, " + addedCount + " indexadas)");
            return true;
        } catch (Exception e) {
            System.err.println("⚠️ Advertencia al leer JSON de recetas (" + filePath + "): " + e.getMessage());
            return false;
        }
    }

    /**
     * Inserta o actualiza una receta en el memoryStore verificando en O(1) con tablas hash:
     * 1. Mismo ID único compuesto.
     * 2. Misma URL de origen no vacía.
     * 3. Mismo título normalizado y misma fuente/plataforma.
     */
    private boolean addOrUpdateInternal(Recipe recipe) {
        if (recipe == null || recipe.getTitle() == null || recipe.getTitle().trim().isEmpty()) {
            return false;
        }

        String idKey = (recipe.getId() != null) ? recipe.getId().toLowerCase().trim() : "";
        String normUrl = (recipe.getSourceUrl() != null) ? recipe.getSourceUrl().trim().toLowerCase() : "";
        String titleKey = normalizeTitle(recipe.getTitle()) + "###" +
                (recipe.getSourcePlatform() != null ? recipe.getSourcePlatform().toLowerCase().trim() : "");

        Integer existingIndex = null;
        if (!idKey.isEmpty() && idMap.containsKey(idKey)) {
            existingIndex = idMap.get(idKey);
        } else if (!normUrl.isEmpty() && urlMap.containsKey(normUrl)) {
            existingIndex = urlMap.get(normUrl);
        } else if (titlePlatformMap.containsKey(titleKey)) {
            existingIndex = titlePlatformMap.get(titleKey);
        }

        if (existingIndex != null && existingIndex >= 0 && existingIndex < memoryStore.size()) {
            memoryStore.set(existingIndex, recipe);
        } else {
            int newIdx = memoryStore.size();
            memoryStore.add(recipe);
            if (!idKey.isEmpty()) idMap.put(idKey, newIdx);
            if (!normUrl.isEmpty()) urlMap.put(normUrl, newIdx);
            titlePlatformMap.put(titleKey, newIdx);
        }

        return true;
    }

    /**
     * Importa una lista de recetas desde una cadena JSON (e.g. export de Scrapy).
     */
    public synchronized int importFromJson(String jsonContent) {
        if (jsonContent == null || jsonContent.trim().isEmpty()) {
            return 0;
        }

        List<Recipe> parsedList = parseRecipesList(jsonContent, "import");
        int count = 0;
        for (Recipe r : parsedList) {
            if (addOrUpdate(r)) {
                count++;
            }
        }

        // Actualizar ingredientes globales
        IngredientCatalog.populateFromRecipes(memoryStore);

        // Guardar cambios en el archivo activo
        saveToJsonFile(activeJsonPath);
        return count;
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
     * Recarga todas las recetas desde todos los archivos JSON en data/.
     */
    public synchronized boolean reload() {
        initData();
        return !memoryStore.isEmpty();
    }

    public List<String> getLoadedJsonFiles() {
        return Collections.unmodifiableList(loadedJsonFiles);
    }

    /**
     * Retorna estadísticas de recetas agrupadas por portal de origen.
     */
    public Map<String, Integer> getSourceStats() {
        return getSourceStats("all");
    }

    /**
     * Retorna estadísticas de recetas agrupadas por portal de origen filtradas por catálogo ("es", "international", "all").
     */
    public Map<String, Integer> getSourceStats(String catalog) {
        Map<String, Integer> stats = new LinkedHashMap<>();
        boolean onlySpanish = "es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog);
        boolean onlyInternational = "international".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog);

        for (Recipe r : memoryStore) {
            if (onlySpanish && isInternational(r)) continue;
            if (onlyInternational && !isInternational(r)) continue;

            String domain = r.getSourcePlatform();
            if (domain == null || domain.trim().isEmpty() || domain.equalsIgnoreCase("Cocina Casera")) {
                if (r.getSourceUrl() != null && !r.getSourceUrl().isEmpty()) {
                    domain = extractDomain(r.getSourceUrl());
                } else {
                    domain = "Cocina Casera";
                }
            }
            stats.merge(domain, 1, Integer::sum);
        }
        return stats;
    }

    /**
     * Normaliza un título para comparaciones seguras.
     */
    private static String normalizeTitle(String title) {
        if (title == null) return "";
        return title.trim().toLowerCase()
                .replaceAll("[áàäâ]", "a")
                .replaceAll("[éèëê]", "e")
                .replaceAll("[íìïî]", "i")
                .replaceAll("[óòöô]", "o")
                .replaceAll("[úùüû]", "u")
                .replaceAll("[ñ]", "n")
                .replaceAll("[^a-z0-9]", "");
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

    // =========================================================================
    // PARSER JSON MULTI-FORMATO ROBUSTO Y TOLERANTE
    // =========================================================================

    private List<Recipe> parseRecipesList(String json, String sourceFileName) {
        List<Recipe> list = new ArrayList<>();
        if (json == null || json.trim().isEmpty()) return list;

        String clean = json.trim();
        if (!clean.startsWith("[") || !clean.endsWith("]")) {
            if (clean.startsWith("{") && clean.endsWith("}")) {
                Recipe r = parseSingleRecipe(clean, sourceFileName);
                if (r != null) list.add(r);
            }
            return list;
        }

        // Extraer objetos { ... } balanceados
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
                        Recipe r = parseSingleRecipe(objJson, sourceFileName);
                        if (r != null) list.add(r);
                        startIdx = -1;
                    }
                }
            }
        }

        return list;
    }

    /**
     * Parsea una receta individual desde JSON soportando:
     * - Formatos normalizados de scraping (Gourmet, Martita, Serious Eats, De Reyes, etc.)
     * - Campos: fuente, titulo/nombre/title, porciones, tiempo_de_preparacion, tiempo_de_coccion,
     *   categoria, imagen, ingredientes con original y normalizado, pasos/preparacion/instructions.
     */
    private Recipe parseSingleRecipe(String objJson, String sourceFileName) {
        try {
            Map<String, Object> map = parseJsonObjectDeep(objJson);
            if (map.isEmpty()) return null;

            // 1. TÍTULO
            String title = getString(map, "titulo", null);
            if (title == null || title.isEmpty()) {
                title = getString(map, "nombre", null);
            }
            if (title == null || title.isEmpty()) {
                title = getString(map, "title", "Receta sin título");
            }
            title = capitalizeFirstLetter(title.trim());

            // 2. DESCRIPCIÓN
            String description = getString(map, "descripcion", "");
            if (description.isEmpty()) {
                description = getString(map, "description", "");
            }

            // 3. URL Y PLATAFORMA (FUENTE)
            String sourceUrl = getString(map, "url", "");
            if (sourceUrl.isEmpty()) {
                sourceUrl = getString(map, "sourceUrl", "");
            }

            String sourcePlatform = getString(map, "fuente", "");
            if (sourcePlatform.isEmpty()) {
                sourcePlatform = getString(map, "sourcePlatform", "");
            }
            if (sourcePlatform.isEmpty() && sourceFileName != null) {
                String fn = sourceFileName.toLowerCase();
                if (fn.contains("dereyes")) {
                    sourcePlatform = "De Reyes";
                } else if (fn.contains("gourmet")) {
                    sourcePlatform = "Gourmet";
                } else if (fn.contains("martita")) {
                    sourcePlatform = "Martita";
                } else if (fn.contains("directoalpaladar")) {
                    sourcePlatform = "Directo al Paladar";
                } else if (fn.contains("seriouseats")) {
                    sourcePlatform = "Serious Eats";
                } else if (fn.contains("allrecipes")) {
                    sourcePlatform = "Allrecipes";
                } else if (fn.contains("bbcgoodfood")) {
                    sourcePlatform = "BBC Good Food";
                } else if (fn.contains("tasty")) {
                    sourcePlatform = "Tasty";
                }
            }
            if (sourcePlatform.isEmpty()) {
                if (!sourceUrl.isEmpty()) {
                    sourcePlatform = extractDomain(sourceUrl);
                } else {
                    sourcePlatform = "Cocina Casera";
                }
            }
            if (sourcePlatform.equalsIgnoreCase("gourmet.cl")) {
                sourcePlatform = "Gourmet";
            }

            // 4. IMAGEN
            String imageUrl = getString(map, "imagen", "");
            if (imageUrl.isEmpty()) {
                imageUrl = getString(map, "imageUrl", "");
            }
            if (imageUrl.isEmpty() || !imageUrl.startsWith("http")) {
                imageUrl = getThematicImage(title);
            }

            // 5. TIEMPO DE PREPARACIÓN Y COCCIÓN
            int prepTime = 0;
            int cookTime = 0;

            if (map.containsKey("tiempo_receta")) {
                Object tr = map.get("tiempo_receta");
                if (tr instanceof Number) {
                    prepTime = ((Number) tr).intValue();
                } else if (tr instanceof String) {
                    prepTime = parseTimeString((String) tr);
                }
            } else {
                if (map.containsKey("tiempo_de_preparacion")) {
                    prepTime = parseTimeString(getString(map, "tiempo_de_preparacion", ""));
                } else {
                    prepTime = getInt(map, "prepTimeMinutes", 15);
                }

                if (map.containsKey("tiempo_de_coccion")) {
                    cookTime = parseTimeString(getString(map, "tiempo_de_coccion", ""));
                } else {
                    cookTime = getInt(map, "cookTimeMinutes", 0);
                }
            }
            if (prepTime <= 0 && cookTime > 0) {
                prepTime = cookTime;
                cookTime = 0;
            } else if (prepTime <= 0) {
                prepTime = 20;
            }

            // 6. PORCIONES
            int servings = 4;
            if (map.containsKey("porciones")) {
                servings = getInt(map, "porciones", 4);
            } else if (map.containsKey("servings")) {
                servings = getInt(map, "servings", 4);
            }

            // 7. INSTRUCCIONES / PASOS / PREPARACIÓN
            List<String> instructions = extractInstructionsList(map);

            // 8. DIFICULTAD
            String difficulty = getString(map, "dificultad", "");
            if (difficulty.isEmpty()) {
                difficulty = getString(map, "difficulty", "");
            }
            if (difficulty.isEmpty()) {
                int stepCount = instructions.size();
                if (stepCount <= 4) {
                    difficulty = "Fácil";
                } else if (stepCount <= 7) {
                    difficulty = "Media";
                } else {
                    difficulty = "Difícil";
                }
            } else {
                String diffLower = difficulty.toLowerCase();
                if (diffLower.contains("facil") || diffLower.contains("fácil") || diffLower.contains("easy")) {
                    difficulty = "Fácil";
                } else if (diffLower.contains("med") || diffLower.contains("intermed")) {
                    difficulty = "Media";
                } else if (diffLower.contains("dif") || diffLower.contains("hard") || diffLower.contains("alta")) {
                    difficulty = "Difícil";
                }
            }

            // 9. INGREDIENTES (Originales y Normalizados)
            List<String> readableIngredients = new ArrayList<>();
            List<String> normalizedIngredients = new ArrayList<>();
            extractIngredients(map, readableIngredients, normalizedIngredients);

            // 10. CATEGORÍA
            Category category = Category.RAPIDA;
            Object catObj = map.get("categoria");
            if (catObj == null) catObj = map.get("category");

            if (catObj instanceof String) {
                category = Category.fromString((String) catObj);
            } else if (catObj instanceof List) {
                List<?> catList = (List<?>) catObj;
                if (!catList.isEmpty() && catList.get(0) != null) {
                    category = Category.fromString(catList.get(0).toString());
                }
            } else if (catObj instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> catMap = (Map<String, Object>) catObj;
                category = Category.fromString((String) catMap.get("name"));
            }

            if (category == Category.TODAS) {
                category = deduceCategoryFromContent(title, readableIngredients);
            }

            // 11. ID ÚNICO Y SCOPEADO POR ARCHIVO/FUENTE
            String fileClean = (sourceFileName != null)
                    ? sourceFileName.replaceAll("(?i)\\.json$", "").replaceAll("[^a-zA-Z0-9_]", "_")
                    : "rec";
            String rawId = null;
            if (map.containsKey("ID_receta") && map.get("ID_receta") != null) {
                rawId = String.valueOf(map.get("ID_receta")).trim();
            } else if (map.containsKey("id") && map.get("id") != null) {
                rawId = String.valueOf(map.get("id")).trim();
            }

            String id;
            if (rawId != null && !rawId.isEmpty()) {
                id = fileClean + "_" + rawId;
            } else if (!sourceUrl.isEmpty()) {
                id = fileClean + "_" + Math.abs(sourceUrl.hashCode());
            } else {
                id = fileClean + "_" + normalizeTitle(title);
            }

            // 12. TAGS Y RATING
            List<String> tags = getStringList(map, "tags");
            double rating = getDouble(map, "rating", 4.8);

            return new Recipe(id, title, description, sourceUrl, sourcePlatform, imageUrl,
                    prepTime, cookTime, difficulty, category, servings, rating,
                    readableIngredients, normalizedIngredients, instructions, tags);

        } catch (Exception e) {
            System.err.println("⚠️ Error al deserializar receta JSON: " + e.getMessage());
            return null;
        }
    }

    private static String capitalizeFirstLetter(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    /**
     * Extrae las instrucciones desde 'pasos', 'preparacion' o 'instructions'.
     */
    private List<String> extractInstructionsList(Map<String, Object> map) {
        List<String> list = new ArrayList<>();
        Object pasosObj = map.get("pasos");
        if (pasosObj == null) pasosObj = map.get("preparacion");
        if (pasosObj == null) pasosObj = map.get("instructions");

        if (pasosObj instanceof List) {
            for (Object item : (List<?>) pasosObj) {
                if (item instanceof String) {
                    String str = ((String) item).trim();
                    if (!str.isEmpty()) list.add(str);
                } else if (item instanceof Map) {
                    Object text = ((Map<?, ?>) item).get("texto");
                    if (text == null) text = ((Map<?, ?>) item).get("paso");
                    if (text != null && !text.toString().trim().isEmpty()) {
                        list.add(text.toString().trim());
                    }
                }
            }
        }
        return list;
    }

    /**
     * Extrae ingredientes tanto en texto legible (original) como en tokens normalizados.
     */
    @SuppressWarnings("unchecked")
    private void extractIngredients(Map<String, Object> map, List<String> readableOut, List<String> normalizedOut) {
        Object ingObj = map.get("ingredientes");
        if (ingObj == null) ingObj = map.get("ingredients");

        if (ingObj instanceof List) {
            List<?> rawList = (List<?>) ingObj;
            for (Object item : rawList) {
                if (item instanceof String) {
                    String raw = ((String) item).trim();
                    if (!raw.isEmpty()) {
                        readableOut.add(raw);
                        normalizedOut.add(Ingredient.normalize(raw));
                    }
                } else if (item instanceof Map) {
                    Map<String, Object> ingMap = (Map<String, Object>) item;
                    String original = getString(ingMap, "original", "");
                    if (original.isEmpty()) {
                        original = getString(ingMap, "name", "");
                    }

                    if (!original.isEmpty()) {
                        readableOut.add(original);
                    }

                    // Extraer campo 'normalizado' si viene
                    Object normObj = ingMap.get("normalizado");
                    if (normObj instanceof List) {
                        for (Object n : (List<?>) normObj) {
                            if (n != null && !n.toString().trim().isEmpty()) {
                                normalizedOut.add(Ingredient.normalize(n.toString()));
                            }
                        }
                    } else if (normObj instanceof String) {
                        normalizedOut.add(Ingredient.normalize((String) normObj));
                    } else if (!original.isEmpty()) {
                        normalizedOut.add(Ingredient.normalize(original));
                    }
                }
            }
        }
    }

    /**
     * Deduce la categoría culinaria a partir del título y los ingredientes.
     */
    private Category deduceCategoryFromContent(String title, List<String> ingredients) {
        String t = title.toLowerCase();
        if (t.contains("ensalada") || t.contains("verde") || t.contains("fit") || t.contains("diet") || t.contains("vegetariano") || t.contains("vegano")) {
            return Category.VEGETARIANA;
        }
        if (t.contains("torta") || t.contains("queque") || t.contains("budin") || t.contains("postre") ||
            t.contains("galleta") || t.contains("brownie") || t.contains("chocolate") || t.contains("mousse") ||
            t.contains("dulce") || t.contains("pan") || t.contains("masa") || t.contains("pastel") || t.contains("crumble")) {
            return Category.REPOSTERIA;
        }
        if (t.contains("guiso") || t.contains("cazuela") || t.contains("sopa") || t.contains("charquican") ||
            t.contains("porotos") || t.contains("lentejas") || t.contains("caldo")) {
            return Category.SOPA_Y_GUISO;
        }
        if (t.contains("pollo") || t.contains("carne") || t.contains("asado") || t.contains("pescado") || t.contains("salmon") || t.contains("chicken")) {
            return Category.ALTA_PROTEINA;
        }
        if (t.contains("pasta") || t.contains("pizza") || t.contains("aceite de oliva") || t.contains("tomate")) {
            return Category.MEDITERRANEA;
        }
        return Category.RAPIDA;
    }

    /**
     * Asigna una imagen gastronómica de calidad si la receta no tiene una.
     */
    private static String getThematicImage(String title) {
        String t = title.toLowerCase();
        if (t.contains("postre") || t.contains("budin") || t.contains("dulce") || t.contains("durazno") || t.contains("torta") || t.contains("crumble")) {
            return "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800";
        }
        if (t.contains("guiso") || t.contains("porotos") || t.contains("lentejas") || t.contains("sopa") || t.contains("cazuela")) {
            return "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800";
        }
        if (t.contains("pasta") || t.contains("espagueti") || t.contains("fideos") || t.contains("lasana") || t.contains("lasaña") || t.contains("empanada")) {
            return "https://images.unsplash.com/photo-1621996346565-e3d5d6281699?w=800";
        }
        if (t.contains("pollo") || t.contains("carne") || t.contains("asado") || t.contains("costillar") || t.contains("chicken") || t.contains("pescado")) {
            return "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=800";
        }
        if (t.contains("ensalada") || t.contains("verde") || t.contains("palta")) {
            return "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800";
        }
        return "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800";
    }

    /**
     * Parsea un string de tiempo de preparación a minutos enteros (soporta minutos, horas y formatos ISO-8601 como PT20M).
     */
    static int parseTimeString(String timeStr) {
        if (timeStr == null || timeStr.trim().isEmpty()) return 0;
        String lower = timeStr.toLowerCase().trim();
        int totalMinutes = 0;

        // Horas
        Pattern hoursPattern = Pattern.compile("(\\d+)\\s*(?:hora|hrs|hr|h)");
        Matcher hm = hoursPattern.matcher(lower);
        while (hm.find()) {
            totalMinutes += Integer.parseInt(hm.group(1)) * 60;
        }

        // Minutos
        Pattern minutesPattern = Pattern.compile("(\\d+)\\s*(?:minuto|min|m(?:in)?(?:utos)?)");
        Matcher mm = minutesPattern.matcher(lower);
        while (mm.find()) {
            totalMinutes += Integer.parseInt(mm.group(1));
        }

        if (totalMinutes == 0) {
            Pattern numPattern = Pattern.compile("(\\d+)");
            Matcher nm = numPattern.matcher(lower);
            if (nm.find()) {
                totalMinutes = Integer.parseInt(nm.group(1));
            }
        }

        return totalMinutes;
    }

    static String extractDomain(String url) {
        if (url == null || url.isEmpty()) return "Cocina Casera";
        try {
            String uLower = url.toLowerCase();
            if (uLower.contains("allrecipes.com")) return "Allrecipes";
            if (uLower.contains("bbcgoodfood.com")) return "BBC Good Food";
            if (uLower.contains("tasty.co")) return "Tasty";
            if (uLower.contains("seriouseats.com")) return "Serious Eats";
            if (uLower.contains("directoalpaladar.com")) return "Directo al Paladar";
            if (uLower.contains("dereyes.cl")) return "De Reyes";
            if (uLower.contains("gourmet.cl")) return "Gourmet";
            if (uLower.contains("martita.cl")) return "Martita";

            String clean = url.replace("https://", "").replace("http://", "").replace("www.", "");
            int slashIdx = clean.indexOf('/');
            if (slashIdx > 0) clean = clean.substring(0, slashIdx);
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
     * Parser JSON profundo que soporta objetos, arrays de strings y arrays de objetos.
     */
    private Map<String, Object> parseJsonObjectDeep(String json) {
        Map<String, Object> map = new LinkedHashMap<>();
        if (json == null || json.trim().isEmpty()) return map;

        String clean = json.trim();
        if (clean.startsWith("{")) clean = clean.substring(1);
        if (clean.endsWith("}")) clean = clean.substring(0, clean.length() - 1);

        int i = 0;
        int len = clean.length();

        while (i < len) {
            i = skipWhitespace(clean, i, len);
            if (i >= len) break;

            if (clean.charAt(i) != '"') { i++; continue; }
            int keyStart = i + 1;
            int keyEnd = findClosingQuote(clean, keyStart);
            if (keyEnd < 0) break;
            String key = clean.substring(keyStart, keyEnd);
            i = keyEnd + 1;

            i = skipWhitespace(clean, i, len);
            if (i >= len || clean.charAt(i) != ':') { i++; continue; }
            i++;
            i = skipWhitespace(clean, i, len);
            if (i >= len) break;

            char valChar = clean.charAt(i);
            if (valChar == '"') {
                int valStart = i + 1;
                int valEnd = findClosingQuote(clean, valStart);
                if (valEnd < 0) break;
                String val = unescapeJson(clean.substring(valStart, valEnd));
                map.put(key, val);
                i = valEnd + 1;
            } else if (valChar == '[') {
                int arrEnd = findClosingBracket(clean, i, '[', ']');
                if (arrEnd < 0) break;
                String arrContent = clean.substring(i, arrEnd + 1);
                map.put(key, parseArrayGeneric(arrContent));
                i = arrEnd + 1;
            } else if (valChar == '{') {
                int objEnd = findClosingBracket(clean, i, '{', '}');
                if (objEnd < 0) break;
                String objContent = clean.substring(i, objEnd + 1);
                map.put(key, parseJsonObjectDeep(objContent));
                i = objEnd + 1;
            } else if (valChar == 't' || valChar == 'f') {
                if (clean.startsWith("true", i)) {
                    map.put(key, true);
                    i += 4;
                } else if (clean.startsWith("false", i)) {
                    map.put(key, false);
                    i += 5;
                }
            } else if (valChar == 'n') {
                if (clean.startsWith("null", i)) {
                    map.put(key, null);
                    i += 4;
                }
            } else if (valChar == '-' || Character.isDigit(valChar)) {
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

    /**
     * Parsea un array JSON que puede contener strings u objetos.
     */
    private List<Object> parseArrayGeneric(String arrJson) {
        List<Object> list = new ArrayList<>();
        if (arrJson == null) return list;
        String clean = arrJson.trim();
        if (!clean.startsWith("[") || !clean.endsWith("]")) return list;

        clean = clean.substring(1, clean.length() - 1).trim();
        if (clean.isEmpty()) return list;

        int i = 0;
        int len = clean.length();

        while (i < len) {
            i = skipWhitespace(clean, i, len);
            if (i >= len) break;

            char c = clean.charAt(i);
            if (c == ',') {
                i++;
                continue;
            }

            if (c == '"') {
                int valStart = i + 1;
                int valEnd = findClosingQuote(clean, valStart);
                if (valEnd < 0) break;
                list.add(unescapeJson(clean.substring(valStart, valEnd)));
                i = valEnd + 1;
            } else if (c == '{') {
                int objEnd = findClosingBracket(clean, i, '{', '}');
                if (objEnd < 0) break;
                String objContent = clean.substring(i, objEnd + 1);
                list.add(parseJsonObjectDeep(objContent));
                i = objEnd + 1;
            } else if (c == '[') {
                int nestedEnd = findClosingBracket(clean, i, '[', ']');
                if (nestedEnd < 0) break;
                String nestedContent = clean.substring(i, nestedEnd + 1);
                list.add(parseArrayGeneric(nestedContent));
                i = nestedEnd + 1;
            } else if (c == 't' || c == 'f') {
                if (clean.startsWith("true", i)) { list.add(true); i += 4; }
                else if (clean.startsWith("false", i)) { list.add(false); i += 5; }
                else i++;
            } else if (c == 'n') {
                if (clean.startsWith("null", i)) { list.add(null); i += 4; }
                else i++;
            } else if (c == '-' || Character.isDigit(c)) {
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
                    if (hasDecimal) list.add(Double.parseDouble(numStr));
                    else list.add(Integer.parseInt(numStr));
                } catch (NumberFormatException e) {
                    list.add(numStr);
                }
                i = numEnd;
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

    private String getString(Map<String, Object> map, String key, String defaultVal) {
        Object v = map.get(key);
        return (v instanceof String) ? (String) v : defaultVal;
    }

    private int getInt(Map<String, Object> map, String key, int defaultVal) {
        Object v = map.get(key);
        if (v instanceof Number) return ((Number) v).intValue();
        if (v instanceof String) {
            try {
                String str = (String) v;
                Matcher m = Pattern.compile("(\\d+)").matcher(str);
                if (m.find()) {
                    return Integer.parseInt(m.group(1));
                }
            } catch (Exception e) {}
        }
        return defaultVal;
    }

    private double getDouble(Map<String, Object> map, String key, double defaultVal) {
        Object v = map.get(key);
        if (v instanceof Number) return ((Number) v).doubleValue();
        if (v instanceof String) {
            try {
                return Double.parseDouble((String) v);
            } catch (NumberFormatException e) {}
        }
        return defaultVal;
    }

    @SuppressWarnings("unchecked")
    private List<String> getStringList(Map<String, Object> map, String key) {
        Object v = map.get(key);
        if (v instanceof List) {
            List<String> res = new ArrayList<>();
            for (Object item : (List<?>) v) {
                if (item instanceof String) res.add((String) item);
            }
            return res;
        }
        return new ArrayList<>();
    }

    private void seedFallbackRecipes() {
        memoryStore.add(new Recipe(
                "rec_1", "Tortilla de Patatas Clásica",
                "Emblemática receta española jugosa con patatas doradas y cebolla caramelizada.",
                "https://cocinacasera.local/tortilla-espanola", "Cocina Tradicional",
                "https://images.unsplash.com/photo-1628294895950-9805252327bc?w=800",
                15, 20, "Fácil", Category.RAPIDA, 4, 4.9,
                List.of("Papa / Patata", "Huevos", "Cebolla", "Aceite de Oliva", "Sal"),
                List.of("papa", "huevos", "cebolla", "aceite", "sal"),
                List.of("Pelar y cortar las patatas.", "Pochar en aceite de oliva.", "Batir huevos y mezclar.", "Cuajar 3 min por lado."),
                List.of("clásico", "española", "económica")
        ));
    }
}
