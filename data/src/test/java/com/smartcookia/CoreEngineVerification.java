package com.smartcookia;

import com.smartcookia.auth.AuthService;
import com.smartcookia.auth.PasswordHasher;
import com.smartcookia.model.Category;
import com.smartcookia.model.OptimizationResult;
import com.smartcookia.model.Recipe;
import com.smartcookia.optimizer.RecipeOptimizer;
import com.smartcookia.service.RecipeService;

import java.util.Arrays;
import java.util.List;

/**
 * Prueba de verificación integral para SmartcookIA.
 */
public class CoreEngineVerification {

    public static void main(String[] args) {
        System.out.println(">>> EJECUTANDO VERIFICACIÓN DE MOTOR SMARTCOOKIA <<<");

        // 1. Verificar Hashing Criptográfico
        System.out.println("\n[1] Verificando PasswordHasher y Autenticación...");
        String rawPass = "MiClaveSegura2026";
        String salt = PasswordHasher.generateSalt();
        String hash = PasswordHasher.hashPassword(rawPass, salt);
        
        boolean valid = PasswordHasher.verifyPassword(rawPass, hash, salt);
        boolean invalid = PasswordHasher.verifyPassword("ClaveErronea", hash, salt);
        
        if (valid && !invalid) {
            System.out.println("  [OK] Hash SHA-256 con Salt validado correctamente.");
        } else {
            throw new RuntimeException("Fallo en verificación de contraseñas");
        }

        // 2. Verificar AuthService
        AuthService auth = AuthService.getInstance();
        boolean reg = auth.register("chef_benja", "benja@smartcook.io", "superSecret123");
        String token = auth.login("chef_benja", "superSecret123");
        if (reg && token != null) {
            System.out.println("  [OK] Registro y Login con Token exitosos.");
        } else {
            throw new RuntimeException("Fallo en AuthService");
        }

        // 3. Verificar RecipeOptimizer con Cuadrillas Distintas
        System.out.println("\n[2] Verificando Motor de Optimización con Dos Cuadrillas...");
        RecipeOptimizer optimizer = new RecipeOptimizer();

        Recipe carbonara = new Recipe(
                "test_carb",
                "Pasta Carbonara",
                "Deliciosa pasta italiana casera",
                "https://cocinacasera.local/carb",
                "Cocina Tradicional",
                "/img/carb.jpg",
                10, 15, "Fácil",
                Category.RAPIDA, 2, 4.8,
                Arrays.asList("Pasta / Espagueti", "Huevos", "Queso Parmesano", "Tocino / Panceta", "Pimienta Negra"),
                Arrays.asList("Cocer pasta", "Mezclar huevo y queso"),
                Arrays.asList("italiana", "rápida")
        );

        // Cuadrilla 1: Ingredientes Existentes (Tengo pasta, huevos y pimienta)
        List<String> existing = Arrays.asList("Pasta / Espagueti", "Huevos", "Pimienta Negra");
        // Cuadrilla 2: Ingredientes Potenciales (Podría comprar Queso Parmesano)
        List<String> potential = Arrays.asList("Queso Parmesano");

        OptimizationResult opt = optimizer.evaluateRecipe(carbonara, existing, potential);

        System.out.println("  [RECETA] " + opt.getRecipe().getTitle());
        System.out.println("  [DESPENSA] " + opt.getPantryMatchPercentage() + "% (" + opt.getPantryMatchedCount() + "/" + opt.getTotalIngredientsRequired() + ")");
        System.out.println("  [POTENCIALES] " + opt.getPotentialMatchPercentage() + "%");
        System.out.println("  [FALTANTES] " + opt.getMissingIngredients());
        System.out.println("  [ESTADO] " + opt.getRecommendationBadge());
        System.out.println("  [SCORE] " + opt.getOptimizationScore());

        if (opt.getPantryMatchedCount() == 3 && opt.getPotentialMatchedCount() == 1 && opt.getMissingCount() == 1) {
            System.out.println("  [OK] Cálculo de cuadrillas validado.");
        } else {
            throw new RuntimeException("Fallo en cálculo de optimización de cuadrillas");
        }

        // 4. Verificar Catálogo de Recetas desde JSON
        System.out.println("\n[3] Verificando Repositorio y Catálogo Global de Recetas...");
        RecipeService service = RecipeService.getInstance();
        List<OptimizationResult> filtered = service.optimize(
                Arrays.asList("Papa / Patata", "Huevos", "Cebolla", "Aceite de Oliva", "Sal"),
                Arrays.asList("Pechuga de Pollo"),
                "TODAS",
                "ALL",
                0,
                "TODAS",
                "BEST_MATCH"
        );

        System.out.println("  [TOTAL RECETAS EN CATÁLOGO] " + service.getAllRecipes().size());
        System.out.println("  [TOP COINCIDENCIA] " + filtered.get(0).getRecipe().getTitle() + " (" + filtered.get(0).getPantryMatchPercentage() + "% en despensa)");

        System.out.println("\n===============================================================");
        System.out.println("  TODAS LAS VERIFICACIONES DEL NÚCLEO PASARON CON ÉXITO        ");
        System.out.println("===============================================================");
    }
}
