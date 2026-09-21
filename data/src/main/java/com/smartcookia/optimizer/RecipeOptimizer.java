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

/**
 * Motor de Optimización y Cruce Gastronómico de SmartcookIA.
 * 
 * Compara las dos listas de despensa (Tengo en Casa vs Por Comprar)
 * contra los ingredientes normalizados y requeridos de cada receta.
 */
public class RecipeOptimizer {

    /**
     * Evalúa y optimiza una sola receta contra las dos cuadrillas de ingredientes.
     */
    public OptimizationResult evaluateRecipe(Recipe recipe, List<String> existingIngredients, List<String> potentialIngredients) {
        OptimizationResult result = new OptimizationResult(recipe);
        List<String> rawIngredients = recipe.getIngredients();
        List<String> normIngredients = recipe.getNormalizedIngredients();

        // Si la lista de ingredientes normalizados está vacía, usar raw normalizado
        if (normIngredients == null || normIngredients.isEmpty()) {
            normIngredients = new ArrayList<>();
            if (rawIngredients != null) {
                for (String r : rawIngredients) {
                    normIngredients.add(Ingredient.normalize(r));
                }
            }
        }

        if (normIngredients.isEmpty()) {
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

        int total = normIngredients.size();

        for (int i = 0; i < total; i++) {
            String norm = normIngredients.get(i);
            String display = (rawIngredients != null && i < rawIngredients.size()) ? rawIngredients.get(i) : norm;

            if (matchesAny(norm, normalizedExisting)) {
                matchedExisting.add(display);
            } else if (matchesAny(norm, normalizedPotential)) {
                matchedPotential.add(display);
            } else {
                missing.add(display);
            }
        }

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

        // Algoritmo de Scoring
        double score = (pantryMatchPercent * 0.70) + (potentialMatchPercent * 0.20);
        if (recipe.getTotalTimeMinutes() > 0 && recipe.getTotalTimeMinutes() <= 30) {
            score += 5.0; // Bonus por rapidez
        }
        if (recipe.getRating() >= 4.5) {
            score += 5.0; // Bonus por valoración
        }
        result.setOptimizationScore(Math.round(score * 10.0) / 10.0);

        // Badge de disponibilidad
        if (isFullPantry) {
            result.setRecommendationBadge("⭐ 100% Despensa Lista");
        } else if (isFullPotential) {
            result.setRecommendationBadge("🛒 100% con Compras");
        } else if (missingCount == 1) {
            result.setRecommendationBadge("⚡ Falta 1 Ingrediente");
        } else if (pantryMatchPercent >= 60.0) {
            result.setRecommendationBadge("🥗 " + (int) pantryMatchPercent + "% en Despensa");
        } else if (potentialMatchPercent >= 70.0) {
            result.setRecommendationBadge("🛍️ Viable con Compras (" + (int) potentialMatchPercent + "%)");
        } else {
            result.setRecommendationBadge((int) pantryMatchPercent + "% Despensa");
        }

        return result;
    }

    /**
     * Filtra y ordena recetas según la despensa y criterios aplicados.
     */
    public List<OptimizationResult> filterAndOptimize(List<Recipe> allRecipes,
                                                     List<String> existingIngredients,
                                                     List<String> potentialIngredients,
                                                     Category categoryFilter,
                                                     String matchMode, // "ALL", "ONLY_READY", "POTENTIAL_READY", "WITH_INGREDIENTS"
                                                     int maxTotalMinutes,
                                                     String difficultyFilter,
                                                     String sortBy) {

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
            // BEST_MATCH por defecto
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
        String t = targetNorm.trim();

        for (String item : inventory) {
            if (item.isEmpty()) continue;
            String cleanItem = item.trim();

            // Coincidencia directa o cruzada por subcadena o token
            if (t.equals(cleanItem) || t.contains(cleanItem) || cleanItem.contains(t)) {
                return true;
            }

            // Coincidencia por palabra clave principal (ej. "durazno" coincide con "duraznos en almibar")
            String[] tokens = t.split("\\s+");
            for (String tok : tokens) {
                if (tok.length() > 3 && (cleanItem.contains(tok) || tok.contains(cleanItem))) {
                    return true;
                }
            }
        }
        return false;
    }
}
