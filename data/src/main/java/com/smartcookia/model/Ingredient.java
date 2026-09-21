package com.smartcookia.model;

import java.util.Objects;

/**
 * Representa un ingrediente normalizado con su categoría y metadata.
 */
public class Ingredient {
    private String id;
    private String name;
    private String normalizedName;
    private String category; // "Verduras", "Proteínas", "Lácteos", "Despensa", "Frutas", "Especias"
    private String icon;
    private String defaultUnit;

    public Ingredient() {}

    public Ingredient(String id, String name, String category, String icon, String defaultUnit) {
        this.id = id;
        this.name = name;
        this.normalizedName = normalize(name);
        this.category = category;
        this.icon = icon;
        this.defaultUnit = defaultUnit;
    }

    public static String normalize(String str) {
        if (str == null) return "";
        return str.toLowerCase()
                .trim()
                .replaceAll("[áàäâ]", "a")
                .replaceAll("[éèëê]", "e")
                .replaceAll("[íìïî]", "i")
                .replaceAll("[óòöô]", "o")
                .replaceAll("[úùüû]", "u")
                .replaceAll("[ñ]", "n")
                .replaceAll("[^a-z0-9 ]", "");
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) {
        this.name = name;
        this.normalizedName = normalize(name);
    }

    public String getNormalizedName() { return normalizedName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    public String getDefaultUnit() { return defaultUnit; }
    public void setDefaultUnit(String defaultUnit) { this.defaultUnit = defaultUnit; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Ingredient that = (Ingredient) o;
        return Objects.equals(normalizedName, that.normalizedName);
    }

    @Override
    public int hashCode() {
        return Objects.hash(normalizedName);
    }
}
