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
        String clean = text.trim().toLowerCase();
        for (Category c : Category.values()) {
            if (c.name().equalsIgnoreCase(clean) || c.displayName.equalsIgnoreCase(clean)) {
                return c;
            }
        }
        if (clean.contains("dessert") || clean.contains("postre") || clean.contains("dulce") || clean.contains("reposteria") || clean.contains("bake") || clean.contains("pastas") || clean.contains("masas")) {
            return REPOSTERIA;
        }
        if (clean.contains("vegetar") || clean.contains("vegan") || clean.contains("salad") || clean.contains("ensalada")) {
            return VEGETARIANA;
        }
        if (clean.contains("soup") || clean.contains("sopa") || clean.contains("guiso") || clean.contains("caldo") || clean.contains("stew")) {
            return SOPA_Y_GUISO;
        }
        if (clean.contains("meat") || clean.contains("chicken") || clean.contains("pollo") || clean.contains("carne") || clean.contains("protein") || clean.contains("proteina") || clean.contains("pescado") || clean.contains("dinner") || clean.contains("entree")) {
            return ALTA_PROTEINA;
        }
        if (clean.contains("breakfast") || clean.contains("desayuno") || clean.contains("brunch")) {
            return DESAYUNO;
        }
        if (clean.contains("mediterran") || clean.contains("pizza")) {
            return MEDITERRANEA;
        }
        if (clean.contains("rapida") || clean.contains("quick") || clean.contains("easy") || clean.contains("fast")) {
            return RAPIDA;
        }
        return TODAS;
    }
}

