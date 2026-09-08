package com.smartcookia.service;

import com.smartcookia.model.Ingredient;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Catálogo Maestro de Ingredientes Comunes organizados por categorías.
 */
public class IngredientCatalog {

    private static final List<Ingredient> MASTER_CATALOG = new ArrayList<>();

    static {
        // --- VERDURAS Y HORTALIZAS ---
        add("ing_1", "Cebolla", "Verduras", "VEG", "unidad");
        add("ing_2", "Ajo", "Verduras", "VEG", "diente");
        add("ing_3", "Tomate", "Verduras", "VEG", "unidad");
        add("ing_4", "Pimiento Rojo", "Verduras", "VEG", "unidad");
        add("ing_5", "Pimiento Verde", "Verduras", "VEG", "unidad");
        add("ing_6", "Zanahoria", "Verduras", "VEG", "unidad");
        add("ing_7", "Papa / Patata", "Verduras", "VEG", "unidad");
        add("ing_8", "Espinaca", "Verduras", "VEG", "manojo");
        add("ing_9", "Brócoli", "Verduras", "VEG", "cabeza");
        add("ing_10", "Champiñones", "Verduras", "VEG", "g");
        add("ing_11", "Calabacín / Zucchini", "Verduras", "VEG", "unidad");
        add("ing_12", "Aguacate / Palta", "Verduras", "VEG", "unidad");
        add("ing_13", "Lechuga", "Verduras", "VEG", "unidad");
        add("ing_14", "Pepino", "Verduras", "VEG", "unidad");

        // --- PROTEÍNAS Y CARNES ---
        add("ing_15", "Pechuga de Pollo", "Proteínas", "PROT", "g");
        add("ing_16", "Huevos", "Proteínas", "PROT", "unidad");
        add("ing_17", "Carne Molida / Picada", "Proteínas", "PROT", "g");
        add("ing_18", "Atún en lata", "Proteínas", "PROT", "lata");
        add("ing_19", "Salmón", "Proteínas", "PROT", "filete");
        add("ing_20", "Camarones", "Proteínas", "PROT", "g");
        add("ing_21", "Tofu", "Proteínas", "PROT", "bloque");
        add("ing_22", "Tocino / Panceta", "Proteínas", "PROT", "tiras");
        add("ing_23", "Lentejas", "Proteínas", "PROT", "taza");
        add("ing_24", "Garbanzos", "Proteínas", "PROT", "taza");

        // --- LÁCTEOS Y DERIVADOS ---
        add("ing_25", "Leche", "Lácteos", "DAIRY", "ml");
        add("ing_26", "Queso Mozzarella", "Lácteos", "DAIRY", "g");
        add("ing_27", "Queso Parmesano", "Lácteos", "DAIRY", "g");
        add("ing_28", "Mantequilla", "Lácteos", "DAIRY", "cda");
        add("ing_29", "Crema de Leche / Nata", "Lácteos", "DAIRY", "ml");
        add("ing_30", "Yogurt Griego", "Lácteos", "DAIRY", "g");
        add("ing_31", "Queso Crema", "Lácteos", "DAIRY", "g");

        // --- DESPENSA, GRANOS Y PASTAS ---
        add("ing_32", "Arroz", "Despensa", "GRAIN", "taza");
        add("ing_33", "Pasta / Espagueti", "Despensa", "GRAIN", "g");
        add("ing_34", "Harina de Trigo", "Despensa", "GRAIN", "taza");
        add("ing_35", "Avena", "Despensa", "GRAIN", "taza");
        add("ing_36", "Pan de Molde", "Despensa", "GRAIN", "rebanada");
        add("ing_37", "Aceite de Oliva", "Despensa", "OIL", "cda");
        add("ing_38", "Salsa de Tomate", "Despensa", "SAUCE", "taza");
        add("ing_39", "Salsa de Soya", "Despensa", "SAUCE", "cda");
        add("ing_40", "Miel", "Despensa", "SWEET", "cda");
        add("ing_41", "Azúcar", "Despensa", "SWEET", "cda");
        add("ing_42", "Caldo de Pollo / Verduras", "Despensa", "SOUP", "taza");

        // --- CONDIMENTOS Y HIERBAS ---
        add("ing_43", "Sal", "Condimentos", "SPICE", "pizca");
        add("ing_44", "Pimienta Negra", "Condimentos", "SPICE", "pizca");
        add("ing_45", "Orégano", "Condimentos", "HERB", "cdta");
        add("ing_46", "Albahaca", "Condimentos", "HERB", "hojas");
        add("ing_47", "Perejil", "Condimentos", "HERB", "manojo");
        add("ing_48", "Comino", "Condimentos", "SPICE", "cdta");
        add("ing_49", "Pimentón dulce / Paprika", "Condimentos", "SPICE", "cdta");
        add("ing_50", "Limón", "Condimentos", "CITRUS", "unidad");
    }

    private static void add(String id, String name, String category, String icon, String defaultUnit) {
        MASTER_CATALOG.add(new Ingredient(id, name, category, icon, defaultUnit));
    }

    public static List<Ingredient> getAllIngredients() {
        return Collections.unmodifiableList(MASTER_CATALOG);
    }

    public static Map<String, List<Ingredient>> getIngredientsByCategory() {
        return MASTER_CATALOG.stream().collect(Collectors.groupingBy(Ingredient::getCategory));
    }

    public static List<Ingredient> search(String query) {
        if (query == null || query.trim().isEmpty()) {
            return getAllIngredients();
        }
        String normalizedQuery = Ingredient.normalize(query);
        return MASTER_CATALOG.stream()
                .filter(ing -> ing.getNormalizedName().contains(normalizedQuery) || ing.getCategory().toLowerCase().contains(normalizedQuery))
                .collect(Collectors.toList());
    }
}
