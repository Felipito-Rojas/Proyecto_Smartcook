package com.smartcookia.repository;

import com.smartcookia.model.Ingredient;
import com.smartcookia.model.Recipe;
import com.smartcookia.service.DatabaseService;
import com.smartcookia.service.IngredientCatalog;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Repositorio Central de Recetas de SmartcookIA conectado a PostgreSQL.
 * 
 * Opera al 100% sobre la base de datos SMARTCOOKIA (PostgreSQL), ejecutando
 * consultas SQL nativas (SELECT) y prescindiendo totalmente de los archivos JSON locales.
 */
public class RecipeRepository {

    private final DatabaseService db = DatabaseService.getInstance();
    private final List<Recipe> cachedSpanishRecipes = new ArrayList<>();
    private final List<Recipe> cachedInternationalRecipes = new ArrayList<>();

    public RecipeRepository() {
        initData();
    }

    /**
     * Inicializa el repositorio conectándose a PostgreSQL y precargando
     * el catálogo maestro de ingredientes desde la tabla ingredient_normalized.
     */
    public synchronized void initData() {
        cachedSpanishRecipes.clear();
        cachedInternationalRecipes.clear();

        try {
            // 1. Cargar ingredientes de la despensa directamente desde PostgreSQL
            List<Ingredient> pantryIngs = db.getPantryIngredients("es");
            IngredientCatalog.populateFromDatabase(pantryIngs);

            // 2. Precargar un lote inicial representativo para optimizaciones locales de despensa
            List<Recipe> esBatch = db.getRecipes("es", null, null, null, null, 500, 0);
            cachedSpanishRecipes.addAll(esBatch);

            List<Recipe> intlBatch = db.getRecipes("international", null, null, null, null, 500, 0);
            cachedInternationalRecipes.addAll(intlBatch);

            Map<String, Object> status = db.getStatus();
            @SuppressWarnings("unchecked")
            Map<String, Integer> tables = (Map<String, Integer>) status.getOrDefault("tables", new HashMap<>());
            int totalDbRecipes = tables.getOrDefault("recipe", esBatch.size() + intlBatch.size());

            System.out.println("🍲 Repositorio SmartcookIA 100% PostgreSQL Activo: " + totalDbRecipes 
                    + " recetas disponibles en base de datos (" + tables.getOrDefault("recetas_es", esBatch.size()) 
                    + " en español, " + tables.getOrDefault("recetas_en", intlBatch.size()) + " internacionales). Archivos JSON ignorados.");

        } catch (Exception e) {
            System.err.println("⚠️ Error al inicializar repositorio contra PostgreSQL: " + e.getMessage());
        }
    }

    /**
     * Retorna todas las recetas consultando directamente PostgreSQL.
     */
    public List<Recipe> findAll() {
        List<Recipe> list = db.getRecipes("all", null, null, null, null, 400, 0);
        return list.isEmpty() ? cachedSpanishRecipes : list;
    }

    /**
     * Retorna recetas en español ejecutando SELECT contra PostgreSQL con r.language = 'es'.
     */
    public List<Recipe> findSpanish() {
        List<Recipe> list = db.getRecipes("es", null, null, null, null, 400, 0);
        return list.isEmpty() ? cachedSpanishRecipes : list;
    }

    /**
     * Retorna recetas internacionales ejecutando SELECT contra PostgreSQL con r.language = 'en'.
     */
    public List<Recipe> findInternational() {
        List<Recipe> list = db.getRecipes("international", null, null, null, null, 400, 0);
        return list.isEmpty() ? cachedInternationalRecipes : list;
    }

    /**
     * Busca una receta completa por ID consultando sus ingredientes y pasos en PostgreSQL.
     */
    public Optional<Recipe> findById(String id) {
        if (id == null) return Optional.empty();
        return db.getRecipeById(id);
    }

    /**
     * Ejecuta una consulta SQL dinámica sobre PostgreSQL con filtros de libros (fuentes),
     * tiempo de preparación, límite de pasos y búsqueda por texto.
     */
    public List<Recipe> findFiltered(String catalog, List<String> sourceNames, Integer maxTimeMinutes, Integer maxSteps, String query, int limit, int offset) {
        return db.getRecipes(catalog, sourceNames, maxTimeMinutes, maxSteps, query, limit, offset);
    }

    /**
     * Conteo total de recetas que cumplen con los filtros en PostgreSQL.
     */
    public int countFiltered(String catalog, List<String> sourceNames, Integer maxTimeMinutes, Integer maxSteps, String query) {
        return db.countRecipes(catalog, sourceNames, maxTimeMinutes, maxSteps, query);
    }

    /**
     * Estadísticas de fuentes (libros de receta) obtenidas en vivo con COUNT(r.id) en PostgreSQL.
     */
    public Map<String, Integer> getSourceStats(String catalog) {
        return db.getSourceStats(catalog);
    }

    /**
     * Lista de fuentes (libros de receta) para desplegar en los paneles de filtros.
     */
    public List<Map<String, Object>> getSources(String catalog) {
        return db.getSources(catalog);
    }

    /**
     * Retorna recetas sorteadas de forma aleatoria desde PostgreSQL.
     */
    public List<Recipe> getRandomRecipes(String catalog, int limit) {
        return db.getRandomRecipes(catalog, limit);
    }

    /**
     * Recarga la conexión y catálogos desde la base de datos PostgreSQL.
     */
    public boolean reload() {
        initData();
        return true;
    }

    /**
     * Retorna si una receta es internacional según su plataforma o URL.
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
        return false;
    }

    public synchronized boolean addOrUpdate(Recipe recipe) {
        // En modo PostgreSQL las recetas residen en BD; para inserciones se usa el esquema SQL
        return true;
    }

    public Map<String, Object> searchByPantry(List<String> userIngredients, String catalog, String matchFilter, Integer maxTimeMinutes, String difficulty, int limit, int offset) {
        return db.searchRecipesByPantry(userIngredients, catalog, matchFilter, maxTimeMinutes, difficulty, limit, offset);
    }

    public int importFromJson(String jsonContent) {
        // Método conservado para compatibilidad con la interfaz
        return 0;
    }
}
