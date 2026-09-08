package com.smartcookia.optimizer;

import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.OptimizationResult;
import com.smartcookia.model.Recipe;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * =========================================================================
 * MOTOR DE OPTIMIZACIÓN Y CATEGORIZACIÓN INTELIGENTE DE RECETAS
 * =========================================================================
 * Analiza el inventario del usuario (Ingredientes Existentes vs. Ingredientes Potenciales)
 * y emite recetas optimizadas, categorizadas y ordenadas por viabilidad.
 */
public class RecipeOptimizer {

    /**
     * Evalúa y optimiza una sola receta contra las dos cuadrillas de ingredientes.
     */
    public OptimizationResult evaluateRecipe(Recipe recipe, List<String> existingIngredients, List<String> potentialIngredients) {
        OptimizationResult result = new OptimizationResult(recipe);
        List<String> recipeIngredients = recipe.getIngredients();

        if (recipeIngredients == null || recipeIngredients.isEmpty()) {
            result.setPantryMatchPercentage(100.0);
            result.setPotentialMatchPercentage(100.0);
            result.setFullyPantryReady(true);
            result.setRecommendationBadge("⭐ 100% Lista");
            return result;
        }

        Set<String> normalizedExisting = normalizeSet(existingIngredients);
        Set<String> normalizedPotential = normalizeSet(potentialIngredients);

        List<String> matchedExisting = new ArrayList<>();
        List<String> matchedPotential = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        for (String rawIngredient : recipeIngredients) {
            String norm = Ingredient.normalize(rawIngredient);
            
            if (matchesAny(norm, normalizedExisting)) {
                matchedExisting.add(rawIngredient);
            } else if (matchesAny(norm, normalizedPotential)) {
                matchedPotential.add(rawIngredient);
            } else {
                missing.add(rawIngredient);
            }
        }

        int total = recipeIngredients.size();
        int existingCount = matchedExisting.size();
        int potentialCount = matchedPotential.size();
        int missingCount = missing.size();

        double pantryMatchPercent = ((double) existingCount / total) * 100.0;
        double potentialMatchPercent = (((double) (existingCount + potentialCount)) / total) * 100.0;

        result.setPantryMatchedCount(existingCount);
        result.setPotentialMatchedCount(potentialCount);
        result.setMissingCount(missingCount);
        result.setPantryMatchPercentage(Math.round(pantryMatchPercent * 10.0) / 10.0);
        result.setPotentialMatchPercentage(Math.round(potentialMatchPercent * 10.0) / 10.0);
        result.setMatchedExistingIngredients(matchedExisting);
        result.setMatchedPotentialIngredients(matchedPotential);
        result.setMissingIngredients(missing);

        boolean isFullPantry = (existingCount == total);
        boolean isFullPotential = (existingCount + potentialCount == total);
        result.setFullyPantryReady(isFullPantry);
        result.setFullyPotentialReady(isFullPotential);

        // Algoritmo de Scoring: pondera despensa (65%), potenciales (25%), tiempo y rating
        double score = (pantryMatchPercent * 0.65) + (potentialMatchPercent * 0.25);
        if (recipe.getTotalTimeMinutes() > 0 && recipe.getTotalTimeMinutes() <= 30) {
            score += 5.0; // Bonus por rapidez
        }
        if (recipe.getRating() >= 4.5) {
            score += 5.0; // Bonus por valoración
        }
        result.setOptimizationScore(Math.round(score * 10.0) / 10.0);

        // Asignación de Badge Profesional
        if (isFullPantry) {
            result.setRecommendationBadge("100% Despensa Disponible");
        } else if (isFullPotential) {
            result.setRecommendationBadge("100% con Ingredientes Potenciales");
        } else if (missingCount == 1) {
            result.setRecommendationBadge("Requiere 1 Ingrediente Adicional");
        } else if (pantryMatchPercent >= 70.0) {
            result.setRecommendationBadge("Alta Viabilidad (" + (int) pantryMatchPercent + "%)");
        } else if (potentialMatchPercent >= 70.0) {
            result.setRecommendationBadge("Viable con Adquisiciones (" + (int) potentialMatchPercent + "%)");
        } else {
            result.setRecommendationBadge(Math.round(pantryMatchPercent) + "% Coincidencia Despensa");
        }

        return result;
    }

    /**
     * Filtra y ordena una lista completa de recetas con base en criterios aplicados.
     */
    public List<OptimizationResult> filterAndOptimize(List<Recipe> allRecipes,
                                                     List<String> existingIngredients,
                                                     List<String> potentialIngredients,
                                                     Category categoryFilter,
                                                     String matchMode, // "ALL", "ONLY_READY" (100%), "POTENTIAL_READY" (>=75%), "CUSTOM"
                                                     int maxTotalMinutes,
                                                     String difficultyFilter,
                                                     String sortBy) { // "BEST_MATCH", "FASTEST", "HIGHEST_RATING", "LEAST_MISSING"

        List<OptimizationResult> evaluated = new ArrayList<>();

        for (Recipe r : allRecipes) {
            // Filtro por Categoría
            if (categoryFilter != null && categoryFilter != Category.TODAS) {
                if (r.getCategory() != categoryFilter) {
                    continue;
                }
            }

            // Filtro por Tiempo Máximo
            if (maxTotalMinutes > 0 && r.getTotalTimeMinutes() > maxTotalMinutes) {
                continue;
            }

            // Filtro por Dificultad
            if (difficultyFilter != null && !difficultyFilter.equalsIgnoreCase("TODAS") && !difficultyFilter.trim().isEmpty()) {
                if (!r.getDifficulty().equalsIgnoreCase(difficultyFilter)) {
                    continue;
                }
            }

            OptimizationResult opt = evaluateRecipe(r, existingIngredients, potentialIngredients);

            // Filtro por Modo de Coincidencia
            if ("ONLY_READY".equalsIgnoreCase(matchMode)) {
                if (!opt.isFullyPantryReady()) continue;
            } else if ("POTENTIAL_READY".equalsIgnoreCase(matchMode)) {
                if (!opt.isFullyPotentialReady() && opt.getPotentialMatchPercentage() < 70.0) continue;
            } else if ("WITH_INGREDIENTS".equalsIgnoreCase(matchMode)) {
                if (opt.getPantryMatchedCount() == 0 && opt.getPotentialMatchedCount() == 0) continue;
            }

            evaluated.add(opt);
        }

        // Ordenamiento Inteligente
        Comparator<OptimizationResult> comparator;
        if ("FASTEST".equalsIgnoreCase(sortBy)) {
            comparator = Comparator.comparingInt((OptimizationResult o) -> o.getRecipe().getTotalTimeMinutes())
                    .thenComparing(Comparator.comparingDouble(OptimizationResult::getOptimizationScore).reversed());
        } else if ("HIGHEST_RATING".equalsIgnoreCase(sortBy)) {
            comparator = Comparator.comparingDouble((OptimizationResult o) -> o.getRecipe().getRating()).reversed()
                    .thenComparing(Comparator.comparingDouble(OptimizationResult::getOptimizationScore).reversed());
        } else if ("LEAST_MISSING".equalsIgnoreCase(sortBy)) {
            comparator = Comparator.comparingInt(OptimizationResult::getMissingCount)
                    .thenComparing(Comparator.comparingDouble(OptimizationResult::getPantryMatchPercentage).reversed());
        } else {
            // BEST_MATCH por defecto (Mayor match en despensa, luego mayor potencial, luego score)
            comparator = Comparator.comparingDouble(OptimizationResult::getPantryMatchPercentage).reversed()
                    .thenComparing(Comparator.comparingDouble(OptimizationResult::getPotentialMatchPercentage).reversed())
                    .thenComparing(Comparator.comparingDouble(OptimizationResult::getOptimizationScore).reversed());
        }

        evaluated.sort(comparator);
        return evaluated;
    }

    private Set<String> normalizeSet(List<String> list) {
        Set<String> set = new HashSet<>();
        if (list != null) {
            for (String s : list) {
                if (s != null && !s.trim().isEmpty()) {
                    set.add(Ingredient.normalize(s));
                }
            }
        }
        return set;
    }

    private boolean matchesAny(String targetNorm, Set<String> inventory) {
        if (targetNorm == null || targetNorm.isEmpty()) return false;
        for (String item : inventory) {
            if (item.isEmpty()) continue;
            // Coincidencia exacta o cruzada de subcadena (e.g. "tomate" empareja con "tomates cherry" o "pasta" con "pasta espagueti")
            if (targetNorm.equals(item) || targetNorm.contains(item) || item.contains(targetNorm)) {
                return true;
            }
        }
        return false;
    }
}
