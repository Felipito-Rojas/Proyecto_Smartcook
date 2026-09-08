package com.smartcookia.model;

/**
 * Categorias culinarias para clasificacion y filtrado profesional de recetas.
 */
public enum Category {
    TODAS("Todas las categorias", "CAT-ALL"),
    RAPIDA("Rapida y Eficiente (Menos de 30 min)", "CAT-FAST"),
    VEGETARIANA("Vegetariana y Plant-Based", "CAT-VEG"),
    ALTA_PROTEINA("Alta Densidad Proteica", "CAT-PROT"),
    ECONOMICA("Optimizacion de Costes y Despensa", "CAT-ECO"),
    GOURMET("Alta Cocina y Especialidades", "CAT-GOURMET"),
    MEDITERRANEA("Cocina Mediterranea", "CAT-MED"),
    SOPA_Y_GUISO("Sopas, Caldos y Guisados", "CAT-SOUP"),
    REPOSTERIA("Reposteria y Panaderia", "CAT-BAKE"),
    DESAYUNO("Desayunos y Brunch", "CAT-BRUNCH");

    private final String displayName;
    private final String code;

    Category(String displayName, String code) {
        this.displayName = displayName;
        this.code = code;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getCode() {
        return code;
    }

    public static Category fromString(String text) {
        if (text == null || text.trim().isEmpty()) {
            return TODAS;
        }
        for (Category c : Category.values()) {
            if (c.name().equalsIgnoreCase(text) || c.displayName.equalsIgnoreCase(text)) {
                return c;
            }
        }
        return TODAS;
    }
}

