package com.smartcookia.model;

import java.util.ArrayList;
import java.util.List;

/**
 * Representa el resultado del análisis de optimización de una receta
 * frente a los ingredientes existentes y potenciales del usuario.
 */
public class OptimizationResult {
    private Recipe recipe;
    private int totalIngredientsRequired;
    private int pantryMatchedCount;
    private int potentialMatchedCount;
    private int missingCount;
    
    private double pantryMatchPercentage;     // Coincidencia con despensa actual (0 - 100%)
    private double potentialMatchPercentage;  // Coincidencia considerando despensa + potenciales (0 - 100%)
    private double optimizationScore;         // Puntuación integral (coincidencia, tiempo, facilidad)
    
    private boolean fullyPantryReady;         // 100% lista para cocinar sin comprar nada
    private boolean fullyPotentialReady;      // 100% completable con los potenciales
    
    private List<String> matchedExistingIngredients;   // Ingredientes que ya tienes (Verde)
    private List<String> matchedPotentialIngredients;  // Ingredientes que podrías conseguir (Amarillo/Dorado)
    private List<String> missingIngredients;           // Ingredientes que faltan por completo (Rojo)
    
    private String recommendationBadge; // "⭐ 100% Despensa", "🚀 Fácil y Rápida", "🛒 Requiere 1 ingrediente", etc.

    public OptimizationResult() {
        this.matchedExistingIngredients = new ArrayList<>();
        this.matchedPotentialIngredients = new ArrayList<>();
        this.missingIngredients = new ArrayList<>();
    }

    public OptimizationResult(Recipe recipe) {
        this();
        this.recipe = recipe;
        this.totalIngredientsRequired = recipe.getIngredients().size();
    }

    public Recipe getRecipe() { return recipe; }
    public void setRecipe(Recipe recipe) { this.recipe = recipe; }

    public int getTotalIngredientsRequired() { return totalIngredientsRequired; }
    public void setTotalIngredientsRequired(int totalIngredientsRequired) { this.totalIngredientsRequired = totalIngredientsRequired; }

    public int getPantryMatchedCount() { return pantryMatchedCount; }
    public void setPantryMatchedCount(int pantryMatchedCount) { this.pantryMatchedCount = pantryMatchedCount; }

    public int getPotentialMatchedCount() { return potentialMatchedCount; }
    public void setPotentialMatchedCount(int potentialMatchedCount) { this.potentialMatchedCount = potentialMatchedCount; }

    public int getMissingCount() { return missingCount; }
    public void setMissingCount(int missingCount) { this.missingCount = missingCount; }

    public double getPantryMatchPercentage() { return pantryMatchPercentage; }
    public void setPantryMatchPercentage(double pantryMatchPercentage) { this.pantryMatchPercentage = pantryMatchPercentage; }

    public double getPotentialMatchPercentage() { return potentialMatchPercentage; }
    public void setPotentialMatchPercentage(double potentialMatchPercentage) { this.potentialMatchPercentage = potentialMatchPercentage; }

    public double getOptimizationScore() { return optimizationScore; }
    public void setOptimizationScore(double optimizationScore) { this.optimizationScore = optimizationScore; }

    public boolean isFullyPantryReady() { return fullyPantryReady; }
    public void setFullyPantryReady(boolean fullyPantryReady) { this.fullyPantryReady = fullyPantryReady; }

    public boolean isFullyPotentialReady() { return fullyPotentialReady; }
    public void setFullyPotentialReady(boolean fullyPotentialReady) { this.fullyPotentialReady = fullyPotentialReady; }

    public List<String> getMatchedExistingIngredients() { return matchedExistingIngredients; }
    public void setMatchedExistingIngredients(List<String> matchedExistingIngredients) { this.matchedExistingIngredients = matchedExistingIngredients; }

    public List<String> getMatchedPotentialIngredients() { return matchedPotentialIngredients; }
    public void setMatchedPotentialIngredients(List<String> matchedPotentialIngredients) { this.matchedPotentialIngredients = matchedPotentialIngredients; }

    public List<String> getMissingIngredients() { return missingIngredients; }
    public void setMissingIngredients(List<String> missingIngredients) { this.missingIngredients = missingIngredients; }

    public String getRecommendationBadge() { return recommendationBadge; }
    public void setRecommendationBadge(String recommendationBadge) { this.recommendationBadge = recommendationBadge; }
}
