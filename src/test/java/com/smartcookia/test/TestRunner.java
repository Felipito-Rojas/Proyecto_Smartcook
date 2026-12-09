package com.smartcookia.test;

/**
 * Ejecutor Central de Pruebas Unitarias Automatizadas (QA & Robustez) de SmartcookIA.
 * Ejecuta todas las suites de prueba, mide el tiempo de respuesta y emite un reporte
 * consolidado con código de salida 0 (éxito) o 1 (fallo).
 */
public class TestRunner {

    private static int totalTests = 0;
    private static int passedTests = 0;
    private static int failedTests = 0;

    public static void main(String[] args) {
        long startTime = System.currentTimeMillis();
        System.out.println("===============================================================");
        System.out.println("  🧪 SUITE DE PRUEBAS AUTOMATIZADAS SMARTCOOKIA (QA & UNIT)");
        System.out.println("===============================================================");

        try {
            IdoMathematicalTest.run();
            AuthSecurityTest.run();
        } catch (Exception e) {
            System.err.println("❌ Error catastrófico durante la ejecución de pruebas: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        }

        long elapsed = System.currentTimeMillis() - startTime;
        System.out.println("\n---------------------------------------------------------------");
        System.out.printf("  RESUMEN: Total: %d | Exitosas: %d | Fallidas: %d | Tiempo: %d ms%n",
                totalTests, passedTests, failedTests, elapsed);
        System.out.println("---------------------------------------------------------------");

        if (failedTests == 0) {
            System.out.println("  ✓ TODAS LAS PRUEBAS UNITARIAS PASARON EXITOSAMENTE (100% OK)");
            System.out.println("===============================================================");
            System.exit(0);
        } else {
            System.err.println("  ❌ EXISTEN PRUEBAS FALLIDAS. REVISA LOS DETALLES ANTERIORES.");
            System.out.println("===============================================================");
            System.exit(1);
        }
    }

    public static void assertTrue(String description, boolean condition) {
        totalTests++;
        if (condition) {
            passedTests++;
            System.out.println("    ✓ " + description);
        } else {
            failedTests++;
            System.err.println("    ❌ FALLO: " + description);
        }
    }

    public static void assertEquals(String description, Object expected, Object actual) {
        totalTests++;
        boolean match = (expected == null && actual == null) || (expected != null && expected.equals(actual));
        if (match) {
            passedTests++;
            System.out.println("    ✓ " + description);
        } else {
            failedTests++;
            System.err.println("    ❌ FALLO: " + description + " (Esperado: " + expected + ", Obtenido: " + actual + ")");
        }
    }

    public static void assertEquals(String description, double expected, double actual, double delta) {
        totalTests++;
        boolean match = Math.abs(expected - actual) <= delta;
        if (match) {
            passedTests++;
            System.out.println("    ✓ " + description);
        } else {
            failedTests++;
            System.err.println("    ❌ FALLO: " + description + " (Esperado: " + expected + ", Obtenido: " + actual + ")");
        }
    }
}
