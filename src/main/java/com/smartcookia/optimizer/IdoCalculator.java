package com.smartcookia.optimizer;

/**
 * Calculador y Calibrador del Índice de Dificultad Operativa (IDO).
 * Implementación formal del modelo de Decisión Multicriterio (MCDA / SAW; Triantaphyllou, 2000).
 * 
 * Ponderaciones canónicas:
 * - Mise en Place / Complejidad de Insumos (W1 = 0.40)
 * - Densidad Procedimental / Pasos (W2 = 0.35)
 * - Demanda Temporal Logarítmica (W3 = 0.25)
 * 
 * Escala acotada estrictamente en el intervalo [1.0, 10.0].
 */
public class IdoCalculator {

    public static final double WEIGHT_INGREDIENTS = 0.40;
    public static final double WEIGHT_STEPS = 0.35;
    public static final double WEIGHT_TIME = 0.25;

    public static final double MIN_SCORE = 1.0;
    public static final double MAX_SCORE = 10.0;

    /**
     * Calcula el puntaje escalar continuo del IDO en el rango [1.0, 10.0].
     *
     * @param ingredientsCount Cantidad de ingredientes declarados.
     * @param stepsCount       Cantidad de pasos o instrucciones secuenciales.
     * @param totalMinutes     Tiempo total de cocción y preparación en minutos.
     * @return Puntuación continua acotada entre 1.0 y 10.0 con 2 decimales de precisión.
     */
    public static double calculateScore(int ingredientsCount, int stepsCount, int totalMinutes) {
        int safeIngs = Math.max(ingredientsCount, 0);
        int safeSteps = Math.max(stepsCount, 0);
        int safeTime = Math.max(totalMinutes, 0);

        // Normalización dimensional de variables [0.0, 1.0]
        double iNorm = (safeIngs <= 1) ? 0.0 : Math.min(1.0, (safeIngs - 1.0) / 16.0);
        double pNorm = (safeSteps <= 1) ? 0.0 : Math.min(1.0, (safeSteps - 1.0) / 8.0);
        double tNorm = (safeTime <= 1) ? 0.0 : Math.min(1.0, Math.log(safeTime) / Math.log(150.0));

        // Suma ponderada aditiva (SAW)
        double saw = (WEIGHT_INGREDIENTS * iNorm) + (WEIGHT_STEPS * pNorm) + (WEIGHT_TIME * tNorm);

        // Escalado determinista [1.0 - 10.0]
        double score = MIN_SCORE + (9.0 * saw);

        // Restricción estricta de límites
        score = Math.max(MIN_SCORE, Math.min(MAX_SCORE, score));
        return Math.round(score * 100.0) / 100.0;
    }

    /**
     * Clasifica un puntaje IDO en uno de los 4 tiers cualitativos canónicos.
     */
    public static String classifyTier(double idoScore) {
        if (idoScore <= 3.5) {
            return "Simple";
        } else if (idoScore <= 6.5) {
            return "Medio";
        } else if (idoScore <= 8.5) {
            return "Alto";
        } else {
            return "Experto";
        }
    }
}
