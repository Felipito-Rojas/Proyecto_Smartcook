package com.smartcookia.service;

import com.smartcookia.model.Ingredient;
import com.smartcookia.model.Recipe;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

/**
 * Catálogo Dinámico y Maestro de Ingredientes de SmartcookIA.
 * 
 * Extrae y categoriza todos los ingredientes requeridos en las recetas
 * de los archivos JSON para que el usuario pueda seleccionarlos en la Despensa.
 */
public class IngredientCatalog {

    private static final List<Ingredient> DYNAMIC_CATALOG = new CopyOnWriteArrayList<>();

    static {
        seedDefaultPantry();
    }

    /**
     * Reconstruye el catálogo maestro a partir de la lista de ingredientes de PostgreSQL.
     */
    public static synchronized void populateFromDatabase(List<Ingredient> ingredients) {
        if (ingredients != null && !ingredients.isEmpty()) {
            DYNAMIC_CATALOG.clear();
            DYNAMIC_CATALOG.addAll(ingredients);
            System.out.println("🌿 Catálogo de Ingredientes cargado directamente desde PostgreSQL: " + DYNAMIC_CATALOG.size() + " ingredientes.");
        }
    }

    /**
     * Reconstruye el catálogo maestro extrayendo todos los ingredientes únicos
     * presentes en el recetario activo.
     */
    public static synchronized void populateFromRecipes(List<Recipe> recipes) {
        if (recipes == null || recipes.isEmpty()) {
            return;
        }

        Set<String> seenNormalized = new HashSet<>();
        List<Ingredient> extracted = new ArrayList<>();

        for (Recipe r : recipes) {
            // Priorizar lista de ingredientes normalizados de la receta
            List<String> norms = r.getNormalizedIngredients();
            if (norms != null && !norms.isEmpty()) {
                for (String norm : norms) {
                    if (norm == null || norm.trim().isEmpty()) continue;
                    String cleanNorm = cleanIngredientToken(norm);
                    if (isValidIngredient(cleanNorm) && !seenNormalized.contains(cleanNorm)) {
                        seenNormalized.add(cleanNorm);
                        extracted.add(createIngredientFromNormalized(cleanNorm));
                    }
                }
            } else if (r.getIngredients() != null) {
                for (String raw : r.getIngredients()) {
                    if (raw == null || raw.trim().isEmpty()) continue;
                    String norm = Ingredient.normalize(raw);
                    String cleanNorm = cleanIngredientToken(norm);
                    if (isValidIngredient(cleanNorm) && !seenNormalized.contains(cleanNorm)) {
                        seenNormalized.add(cleanNorm);
                        extracted.add(createIngredientFromNormalized(cleanNorm));
                    }
                }
            }
        }

        if (!extracted.isEmpty()) {
            extracted.sort(Comparator.comparing(Ingredient::getName, String.CASE_INSENSITIVE_ORDER));
            DYNAMIC_CATALOG.clear();
            DYNAMIC_CATALOG.addAll(extracted);
            System.out.println("🌿 Catálogo de Ingredientes Dinámico listo: " + DYNAMIC_CATALOG.size() + " ingredientes disponibles en despensa.");
        }
    }

    /**
     * Retorna todos los ingredientes disponibles para la despensa.
     */
    public static List<Ingredient> getAllIngredients() {
        return Collections.unmodifiableList(DYNAMIC_CATALOG);
    }

    /**
     * Agrupa los ingredientes por su categoría gastronómica.
     */
    public static Map<String, List<Ingredient>> getIngredientsByCategory() {
        return DYNAMIC_CATALOG.stream().collect(Collectors.groupingBy(Ingredient::getCategory));
    }

    /**
     * Busca ingredientes por texto o categoría de forma tolerante a tildes.
     */
    public static List<Ingredient> search(String query) {
        if (query == null || query.trim().isEmpty()) {
            return getAllIngredients();
        }
        String normQuery = Ingredient.normalize(query);
        return DYNAMIC_CATALOG.stream()
                .filter(ing -> ing.getNormalizedName().contains(normQuery)
                        || ing.getCategory().toLowerCase().contains(normQuery)
                        || Ingredient.normalize(ing.getName()).contains(normQuery))
                .collect(Collectors.toList());
    }

    /**
     * Limpia y simplifica un token de ingrediente para catálogo.
     */
    private static String cleanIngredientToken(String str) {
        if (str == null) return "";
        String s = str.trim().toLowerCase();
        
        // Quitar paréntesis explicativos ej. "(para el caramelo)", "(opcional)"
        s = s.replaceAll("\\s*\\([^)]*\\)", "");

        // Limpieza de prefijos de cantidad, preposiciones y unidades múltiples veces
        for (int i = 0; i < 4; i++) {
            s = s.replaceAll("^(a\\s+|de\\s+|y\\s+|o\\s+|en\\s+)", "");
            s = s.replaceAll("^[0-9/.,½¼¾⅓⅔\\s]+", "");
            s = s.replaceAll("^(a\\s+|cda|cdas|cdta|cdtas|cucharada|cucharadas|cucharadita|cucharaditas|taza|tazas|tz|tzs|gramo|gramos|gr|grs|g|kilo|kilos|kg|lata|latas|sobre|sobres|sobrecito|pizca|pizcas|paquete|paquetes|litro|litros|ml|cc|diente|dientes|rebanada|rebanadas|tiras|hoja|hojas|trozo|trozos|unidades|unidad|pza|a gusto|al gusto|aprox)\\s+(de\\s+)?", "");
            s = s.replaceAll("^(a\\s+|de\\s+|y\\s+|o\\s+|en\\s+)", "");
            s = s.trim();
        }

        return s.trim();
    }

    private static boolean isValidIngredient(String token) {
        if (token == null || token.trim().length() < 2) return false;
        // Evitar números sueltos o strings puramente numéricos
        if (token.matches("^[0-9\\s]+$")) return false;
        return true;
    }

    /**
     * Crea un objeto Ingredient estructurado con nombre legible, categoría e icono.
     */
    private static Ingredient createIngredientFromNormalized(String normName) {
        String displayName = capitalizeWords(normName);
        String category = deduceCategory(normName);
        String icon = getIconForCategory(category);
        String defaultUnit = getDefaultUnitForCategory(category);
        String id = "ing_" + normName.replaceAll("[^a-z0-9]", "_").replaceAll("_+", "_");

        return new Ingredient(id, displayName, category, icon, defaultUnit);
    }

    /**
     * Deduce la categoría gastronómica basada en palabras clave.
     */
    private static String deduceCategory(String norm) {
        String s = norm.toLowerCase();

        // 1. CONDIMENTOS Y HIERBAS
        if (s.contains("sal") || s.contains("pimienta") || s.contains("oregano") || s.contains("comino") ||
            s.contains("merken") || s.contains("aji") || s.contains("laurel") || s.contains("canela") ||
            s.contains("vainilla") || s.contains("curry") || s.contains("paprika") || s.contains("pimenton") ||
            s.contains("albahaca") || s.contains("perejil") || s.contains("cilantro") || s.contains("eneldo") ||
            s.contains("romero") || s.contains("tomillo") || s.contains("jengibre") || s.contains("nuez moscada") ||
            s.contains("clavo") || s.contains("azafran") || s.contains("sofrito") || s.contains("especias")) {
            return "Condimentos";
        }

        // 2. FRUTAS Y DULCES
        if (s.contains("durazno") || s.contains("manzana") || s.contains("platano") || s.contains("banana") ||
            s.contains("frutilla") || s.contains("fresa") || s.contains("naranja") || s.contains("limon") ||
            s.contains("maracuya") || s.contains("frambuesa") || s.contains("arandano") || s.contains("pina") ||
            s.contains("mango") || s.contains("pera") || s.contains("uva") || s.contains("pasas") || s.contains("ciruela") ||
            s.contains("damasco") || s.contains("cereza") || s.contains("miel") || s.contains("chocolate") ||
            s.contains("manjar") || s.contains("mermelada") || s.contains("almibar")) {
            return "Frutas";
        }

        // 3. LÁCTEOS Y HUEVOS
        if (s.contains("leche") || s.contains("queso") || s.contains("crema") || s.contains("mantequilla") ||
            s.contains("yogurt") || s.contains("ricotta") || s.contains("quesillo")) {
            return "Lácteos";
        }

        // 4. PROTEÍNAS Y CARNES
        if (s.contains("pollo") || s.contains("carne") || s.contains("huevo") || s.contains("pescado") ||
            s.contains("atun") || s.contains("salmon") || s.contains("vacuno") || s.contains("cerdo") ||
            s.contains("pavo") || s.contains("tocino") || s.contains("panceta") || s.contains("jamon") ||
            s.contains("camaron") || s.contains("marisco") || s.contains("lenteja") || s.contains("garbanzo") ||
            s.contains("poroto") || s.contains("tofu") || s.contains("posta") || s.contains("reineta") ||
            s.contains("chorizo") || s.contains("longaniza")) {
            return "Proteínas";
        }

        // 5. VERDURAS Y HORTALIZAS
        if (s.contains("cebolla") || s.contains("ajo") || s.contains("tomate") || s.contains("pimiento") ||
            s.contains("zanahoria") || s.contains("papa") || s.contains("patata") || s.contains("espinaca") ||
            s.contains("brocoli") || s.contains("champinon") || s.contains("calabacin") || s.contains("zucchini") ||
            s.contains("palta") || s.contains("aguacate") || s.contains("lechuga") || s.contains("pepino") ||
            s.contains("choclo") || s.contains("maiz") || s.contains("zapallo") || s.contains("acelga") ||
            s.contains("apio") || s.contains("coliflor") || s.contains("berenjena") || s.contains("puerro") ||
            s.contains("betarraga") || s.contains("esparrago") || s.contains("alcachofa") || s.contains("arvejas")) {
            return "Verduras";
        }

        // 6. DESPENSA Y GRANOS (Default)
        return "Despensa";
    }

    private static String getIconForCategory(String category) {
        switch (category) {
            case "Verduras": return "🥬";
            case "Proteínas": return "🥩";
            case "Lácteos": return "🧀";
            case "Condimentos": return "🌿";
            case "Frutas": return "🍎";
            default: return "🌾";
        }
    }

    private static String getDefaultUnitForCategory(String category) {
        switch (category) {
            case "Verduras": return "unidad";
            case "Proteínas": return "g";
            case "Lácteos": return "ml";
            case "Condimentos": return "cdta";
            case "Frutas": return "unidad";
            default: return "taza";
        }
    }

    private static String capitalizeWords(String str) {
        if (str == null || str.isEmpty()) return "";
        String[] words = str.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (w.isEmpty()) continue;
            if (sb.length() > 0) sb.append(" ");
            if (w.equalsIgnoreCase("de") || w.equalsIgnoreCase("en") || w.equalsIgnoreCase("con") || w.equalsIgnoreCase("y") || w.equalsIgnoreCase("o")) {
                sb.append(w.toLowerCase());
            } else {
                sb.append(Character.toUpperCase(w.charAt(0))).append(w.substring(1).toLowerCase());
            }
        }
        return sb.toString();
    }

    private static void seedDefaultPantry() {
        add("ing_cebolla", "Cebolla", "Verduras", "🥬", "unidad");
        add("ing_ajo", "Ajo", "Verduras", "🥬", "diente");
        add("ing_tomate", "Tomate", "Verduras", "🥬", "unidad");
        add("ing_huevos", "Huevos", "Proteínas", "🥩", "unidad");
        add("ing_aceite", "Aceite de Oliva", "Despensa", "🌾", "cda");
        add("ing_arroz", "Arroz", "Despensa", "🌾", "taza");
        add("ing_sal", "Sal", "Condimentos", "🌿", "pizca");
    }

    private static void add(String id, String name, String category, String icon, String defaultUnit) {
        DYNAMIC_CATALOG.add(new Ingredient(id, name, category, icon, defaultUnit));
    }
}
