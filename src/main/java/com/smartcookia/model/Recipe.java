package com.smartcookia.model;

import java.util.ArrayList;
import java.util.List;

/**
 * Representa una receta gastronómica dentro del catálogo o importada desde JSON/BD.
 */
public class Recipe {
    private String id;
    private String title;
    private String description;
    private String sourceUrl;
    private String sourcePlatform; // e.g. "DirectoAlPaladar", "AllRecipes", "Cookpad", "InternalCatalog"
    private String imageUrl;
    private int prepTimeMinutes;
    private int cookTimeMinutes;
    private int totalTimeMinutes;
    private String difficulty; // "Fácil", "Media", "Difícil"
    private Category category;
    private int servings;
    private double rating;
    private List<String> ingredients; // Lista de ingredientes requeridos en texto
    private List<String> normalizedIngredients; // Lista normalizada para comparación rápida
    private List<String> instructions; // Pasos de preparación
    private List<String> tags; // e.g. "sin gluten", "alta fibra", "cena rapida"
    private double idoScore; // Índice de Dificultad Operativa (1.0 - 10.0)
    private String idoTier; // "Simple", "Medio", "Alto", "Experto"

    public Recipe() {
        this.ingredients = new ArrayList<>();
        this.normalizedIngredients = new ArrayList<>();
        this.instructions = new ArrayList<>();
        this.tags = new ArrayList<>();
    }

    public Recipe(String id, String title, String description, String sourceUrl, String sourcePlatform,
                  String imageUrl, int prepTimeMinutes, int cookTimeMinutes, String difficulty,
                  Category category, int servings, double rating, List<String> ingredients,
                  List<String> instructions, List<String> tags) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.sourceUrl = sourceUrl;
        this.sourcePlatform = sourcePlatform;
        this.imageUrl = imageUrl;
        this.prepTimeMinutes = prepTimeMinutes;
        this.cookTimeMinutes = cookTimeMinutes;
        this.totalTimeMinutes = prepTimeMinutes + cookTimeMinutes;
        this.difficulty = difficulty;
        this.category = category;
        this.servings = servings;
        this.rating = rating;
        this.ingredients = ingredients != null ? ingredients : new ArrayList<>();
        this.instructions = instructions != null ? instructions : new ArrayList<>();
        this.tags = tags != null ? tags : new ArrayList<>();
        this.normalizedIngredients = new ArrayList<>();
        if (this.ingredients != null) {
            for (String ing : this.ingredients) {
                this.normalizedIngredients.add(Ingredient.normalize(ing));
            }
        }
    }

    public Recipe(String id, String title, String description, String sourceUrl, String sourcePlatform,
                  String imageUrl, int prepTimeMinutes, int cookTimeMinutes, String difficulty,
                  Category category, int servings, double rating, List<String> ingredients,
                  List<String> normalizedIngredients, List<String> instructions, List<String> tags) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.sourceUrl = sourceUrl;
        this.sourcePlatform = sourcePlatform;
        this.imageUrl = imageUrl;
        this.prepTimeMinutes = prepTimeMinutes;
        this.cookTimeMinutes = cookTimeMinutes;
        this.totalTimeMinutes = prepTimeMinutes + cookTimeMinutes;
        this.difficulty = difficulty;
        this.category = category;
        this.servings = servings;
        this.rating = rating;
        this.ingredients = ingredients != null ? ingredients : new ArrayList<>();
        this.normalizedIngredients = normalizedIngredients != null && !normalizedIngredients.isEmpty()
                ? normalizedIngredients
                : new ArrayList<>();
        if (this.normalizedIngredients.isEmpty() && this.ingredients != null) {
            for (String ing : this.ingredients) {
                this.normalizedIngredients.add(Ingredient.normalize(ing));
            }
        }
        this.instructions = instructions != null ? instructions : new ArrayList<>();
        this.tags = tags != null ? tags : new ArrayList<>();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }

    public String getSourcePlatform() { return sourcePlatform; }
    public void setSourcePlatform(String sourcePlatform) { this.sourcePlatform = sourcePlatform; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public int getPrepTimeMinutes() { return prepTimeMinutes; }
    public void setPrepTimeMinutes(int prepTimeMinutes) {
        this.prepTimeMinutes = prepTimeMinutes;
        this.totalTimeMinutes = this.prepTimeMinutes + this.cookTimeMinutes;
    }

    public int getCookTimeMinutes() { return cookTimeMinutes; }
    public void setCookTimeMinutes(int cookTimeMinutes) {
        this.cookTimeMinutes = cookTimeMinutes;
        this.totalTimeMinutes = this.prepTimeMinutes + this.cookTimeMinutes;
    }

    public int getTotalTimeMinutes() { return totalTimeMinutes; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }

    public int getServings() { return servings; }
    public void setServings(int servings) { this.servings = servings; }

    public double getRating() { return rating; }
    public void setRating(double rating) { this.rating = rating; }

    public List<String> getIngredients() { return ingredients; }
    public void setIngredients(List<String> ingredients) {
        this.ingredients = ingredients;
        this.normalizedIngredients = new ArrayList<>();
        if (ingredients != null) {
            for (String ing : ingredients) {
                this.normalizedIngredients.add(Ingredient.normalize(ing));
            }
        }
    }

    public List<String> getNormalizedIngredients() { return normalizedIngredients; }

    public List<String> getInstructions() { return instructions; }
    public void setInstructions(List<String> instructions) { this.instructions = instructions; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }

    public double getIdoScore() { return idoScore; }
    public void setIdoScore(double idoScore) { this.idoScore = idoScore; }

    public String getIdoTier() { return idoTier; }
    public void setIdoTier(String idoTier) { this.idoTier = idoTier; }
}
