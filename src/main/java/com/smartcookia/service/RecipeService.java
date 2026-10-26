package com.smartcookia.service;

import com.smartcookia.model.Category;
import com.smartcookia.model.OptimizationResult;
import com.smartcookia.model.Recipe;
import com.smartcookia.optimizer.RecipeOptimizer;
import com.smartcookia.repository.RecipeRepository;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Servicio Central de Gestión de Recetas, Catálogo y Optimización Gastronómica.
 */
public class RecipeService {

    private static RecipeService instance;
    private final RecipeRepository repository;
    private final RecipeOptimizer optimizer;

    private RecipeService() {
        this.repository = new RecipeRepository();
        this.optimizer = new RecipeOptimizer();
    }

    public static synchronized RecipeService getInstance() {
        if (instance == null) {
            instance = new RecipeService();
        }
        return instance;
    }

    /**
     * Retorna todas las recetas activas en el catálogo.
     */
    public List<Recipe> getAllRecipes() {
        return repository.findAll();
    }

    /**
     * Retorna únicamente las recetas del catálogo en español.
     */
    public List<Recipe> getSpanishRecipes() {
        return repository.findSpanish();
    }

    /**
     * Retorna únicamente las recetas internacionales (Serious Eats).
     */
    public List<Recipe> getInternationalRecipes() {
        return repository.findInternational();
    }

    /**
     * Busca una receta por su ID.
     */
    public Optional<Recipe> getRecipeById(String id) {
        return repository.findById(id);
    }

    /**
     * Agrega una receta al catálogo garantizando no duplicados.
     */
    public boolean addRecipe(Recipe recipe) {
        return repository.addOrUpdate(recipe);
    }

    /**
     * Importa recetas en lote desde una cadena JSON (e.g. salida de Scrapy).
     */
    public int importRecipesFromJson(String jsonContent) {
        return repository.importFromJson(jsonContent);
    }

    /**
     * Recarga el recetario desde el archivo JSON de datos.
     */
    public boolean reloadRecipes() {
        return repository.reload();
    }

    /**
     * Obtiene recetas filtradas directamente desde la base de datos PostgreSQL.
     */
    public List<Recipe> findFiltered(String catalog, List<String> sources, Integer maxTimeMinutes, Integer maxSteps, String query, int limit, int offset) {
        return repository.findFiltered(catalog, sources, maxTimeMinutes, maxSteps, query, limit, offset);
    }

    /**
     * Conteo total de recetas filtradas en PostgreSQL.
     */
    public int countFiltered(String catalog, List<String> sources, Integer maxTimeMinutes, Integer maxSteps, String query) {
        return repository.countFiltered(catalog, sources, maxTimeMinutes, maxSteps, query);
    }

    /**
     * Sortea recetas al azar desde PostgreSQL.
     */
    public List<Recipe> getRandomRecipes(String catalog, int limit) {
        return repository.getRandomRecipes(catalog, limit);
    }

    /**
     * Obtiene el repositorio subyacente para operaciones de datos avanzadas.
     */
    public RecipeRepository getRepository() {
        return repository;
    }

    /**
     * Ejecuta la optimización y categorización de recetas contra las dos cuadrillas de despensa.
     */
    public List<OptimizationResult> optimize(List<String> existingIngredients,
                                            List<String> potentialIngredients,
                                            String categoryName,
                                            String matchMode,
                                            int maxTimeMinutes,
                                            String difficulty,
                                            String sortBy) {
        Category cat = Category.fromString(categoryName);
        return optimizer.filterAndOptimize(
                repository.findAll(),
                existingIngredients,
                potentialIngredients,
                cat,
                matchMode,
                maxTimeMinutes,
                difficulty,
                sortBy
        );
    }

    /**
     * Búsqueda nativa de despensa en PostgreSQL con ingredientes normalizados.
     */
    public Map<String, Object> searchByPantry(List<String> userIngredients,
                                             String catalog,
                                             String matchFilter,
                                             Integer maxTimeMinutes,
                                             String difficulty,
                                             int limit,
                                             int offset) {
        return repository.searchByPantry(userIngredients, catalog, matchFilter, maxTimeMinutes, difficulty, limit, offset);
    }
}
