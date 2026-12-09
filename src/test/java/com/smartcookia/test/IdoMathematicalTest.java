package com.smartcookia.test;

import com.smartcookia.optimizer.IdoCalculator;

/**
 * Suite de Pruebas Unitarias para el Modelo Matemático del IDO (MCDA / SAW).
 */
public class IdoMathematicalTest {

    public static void run() {
        System.out.println("  [TEST SUITE] IdoMathematicalTest");

        // 1. Verificación de suma de ponderaciones = 1.0
        double weightSum = IdoCalculator.WEIGHT_INGREDIENTS + IdoCalculator.WEIGHT_STEPS + IdoCalculator.WEIGHT_TIME;
        TestRunner.assertTrue("La suma de pesos SAW debe ser exactamente 1.0", Math.abs(weightSum - 1.0) < 0.0001);

        // 2. Límites inferiores: Valores mínimos o nulos deben converger estrictamente a 1.0
        double minScore1 = IdoCalculator.calculateScore(1, 1, 1);
        TestRunner.assertEquals("Caso mínimo (1 ing, 1 paso, 1 min) debe ser 1.0", 1.0, minScore1, 0.01);

        double minScoreZero = IdoCalculator.calculateScore(0, 0, 0);
        TestRunner.assertEquals("Caso con ceros debe ser acotado a 1.0", 1.0, minScoreZero, 0.01);

        // 3. Límites superiores: Valores extremos o desbordantes deben acotarse estrictamente a 10.0
        double maxScore = IdoCalculator.calculateScore(50, 50, 1000);
        TestRunner.assertEquals("Caso extremo masivo debe acotarse a 10.0", 10.0, maxScore, 0.01);

        // 4. Verificación de monotonicidad: Receta con más pasos y más ingredientes debe tener mayor o igual IDO
        double simpleDish = IdoCalculator.calculateScore(4, 3, 20);
        double complexDish = IdoCalculator.calculateScore(14, 10, 90);
        TestRunner.assertTrue("Plato complejo (" + complexDish + ") debe tener mayor IDO que plato simple (" + simpleDish + ")",
                complexDish > simpleDish);

        // 5. Verificación de clasificación por Tiers canónicos
        TestRunner.assertEquals("Puntaje 2.1 debe ser Simple", "Simple", IdoCalculator.classifyTier(2.1));
        TestRunner.assertEquals("Puntaje 3.5 debe ser Simple (límite superior)", "Simple", IdoCalculator.classifyTier(3.5));
        TestRunner.assertEquals("Puntaje 3.6 debe ser Medio", "Medio", IdoCalculator.classifyTier(3.6));
        TestRunner.assertEquals("Puntaje 6.5 debe ser Medio (límite superior)", "Medio", IdoCalculator.classifyTier(6.5));
        TestRunner.assertEquals("Puntaje 6.6 debe ser Alto", "Alto", IdoCalculator.classifyTier(6.6));
        TestRunner.assertEquals("Puntaje 8.5 debe ser Alto (límite superior)", "Alto", IdoCalculator.classifyTier(8.5));
        TestRunner.assertEquals("Puntaje 8.6 debe ser Experto", "Experto", IdoCalculator.classifyTier(8.6));
        TestRunner.assertEquals("Puntaje 10.0 debe ser Experto", "Experto", IdoCalculator.classifyTier(10.0));
    }
}
