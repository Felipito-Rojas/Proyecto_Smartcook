package com.smartcookia.service;

import java.io.File;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Servicio de Asistente de IA conectado a la API de Grok / Groq (xAI & Groq Cloud).
 * Provee respuestas cortas, directas y especializadas en el catálogo gastronómico,
 * el cálculo del IDO y la navegación en la plataforma SmartcookIA.
 */
public class GrokAiService {

    private static GrokAiService instance;
    private String storedApiKey = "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";
    private final HttpClient httpClient;

    private static final String XAI_API_URL = "https://api.x.ai/v1/chat/completions";
    private static final String XAI_MODEL = "grok-2-latest";

    private static final String GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
    private static final String GROQ_MODEL = "openai/gpt-oss-20b";

    private static final String SYSTEM_PROMPT = 
        "Eres \"Chef IA\", el asistente culinario y guía oficial de SmartcookIA, una plataforma gastronómica inteligente.\n\n" +
        "REGLAS ESTRICTAS DE RESPUESTA:\n" +
        "1. BREVEDAD: Responde SIEMPRE de forma CORTA, directa, amable y concisa. Máximo 2 a 3 párrafos muy breves o viñetas simples. Ve al grano.\n" +
        "2. DELIMITACIÓN ESTRICTA DE DOMINIO (GUARDRAILS):\n" +
        "   - SOLO debes responder sobre gastronomía, técnicas de cocina, recetas, ingredientes y el funcionamiento y navegación de SmartcookIA.\n" +
        "   - Si el usuario te pregunta sobre temas ajenos a la cocina o a la web (como política, noticias generales, matemáticas no culinarias, programación general, tareas escolares, etc.), DEBES rechazar amablemente diciendo exactamente:\n" +
        "     \"Como Chef Asistente de SmartcookIA, solo puedo responder preguntas culinarias y ayudarte a navegar por esta plataforma gastronómica.\"\n\n" +
        "CONOCIMIENTO CLAVE DEL PROYECTO SMARTCOOKIA:\n" +
        "- ¿Qué es el IDO?: Es el Índice de Dificultad Operativa, un modelo matemático multicriterio (MCDA, Triantaphyllou 2000) característico de cada receta que mide el esfuerzo técnico y logístico real.\n" +
        "- ¿Cómo se calcula el IDO?: Se ponderan 3 variables: Mise en Place / número de insumos (40%), Pasos de preparación (35%) y Tiempo total de cocción (25%). La escala va de 1.0 a 10.0 con 4 niveles: Simple (≤ 3.5), Medio (3.6 - 6.5), Alto (6.6 - 8.5) y Experto (≥ 8.6).\n" +
        "- Cocina en Español vs. Cocina Internacional:\n" +
        "  * Cocina en Español (16.819 recetas): Platos hispanos y tradicionales de Directo al Paladar, Gourmet, Martita Serani y De Reyes, 100% integrados con el cruce de tu despensa casera.\n" +
        "  * Cocina Internacional (47.903 recetas): Repertorio global en inglés proveniente de Allrecipes, BBC Good Food, Serious Eats y Tasty, libre de filtros de despensa para explorar técnicas del mundo.\n" +
        "- Mi Despensa Inteligente: Permite registrar los ingredientes disponibles en tu hogar y cruzarlos contra más de 16.000 insumos para hallar recetas 100% listas para cocinar (sin compras) o que les falte 1 ingrediente.\n" +
        "- Navegación: El usuario puede filtrar por dificultad IDO, tiempo de preparación, número de pasos y portales de origen.";

    private GrokAiService() {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(12))
                .build();
        loadApiKeyFromEnvironmentOrDisk();
    }

    public static synchronized GrokAiService getInstance() {
        if (instance == null) {
            instance = new GrokAiService();
        }
        return instance;
    }

    private void loadApiKeyFromEnvironmentOrDisk() {
        // 1. Archivo grok.key
        try {
            File keyFile = new File("grok.key");
            if (keyFile.exists()) {
                String content = Files.readString(keyFile.toPath(), StandardCharsets.UTF_8).trim();
                if (!content.isBlank()) {
                    this.storedApiKey = content;
                    return;
                }
            }

            File envFile = new File(".env");
            if (envFile.exists()) {
                List<String> lines = Files.readAllLines(envFile.toPath(), StandardCharsets.UTF_8);
                for (String line : lines) {
                    if (line.startsWith("GROK_API_KEY=") || line.startsWith("XAI_API_KEY=") || line.startsWith("GROQ_API_KEY=")) {
                        String[] parts = line.split("=", 2);
                        if (parts.length == 2 && !parts[1].trim().isBlank()) {
                            this.storedApiKey = parts[1].trim().replace("\"", "").replace("'", "");
                            return;
                        }
                    }
                }
            }
        } catch (Exception ignored) {}

        // 2. Variable de entorno
        String envKey = System.getenv("GROK_API_KEY");
        if (envKey == null || envKey.isBlank()) envKey = System.getenv("GROQ_API_KEY");
        if (envKey == null || envKey.isBlank()) envKey = System.getenv("XAI_API_KEY");
        if (envKey != null && !envKey.isBlank()) {
            this.storedApiKey = envKey.trim();
        }
    }

    public synchronized void setApiKey(String key) {
        if (key != null && !key.trim().isBlank()) {
            this.storedApiKey = key.trim();
            try {
                Files.writeString(Paths.get("grok.key"), this.storedApiKey, StandardCharsets.UTF_8);
            } catch (Exception ignored) {}
        }
    }

    public synchronized String getApiKey() {
        return storedApiKey;
    }

    public synchronized boolean hasApiKey() {
        return storedApiKey != null && !storedApiKey.isBlank();
    }

    /**
     * Procesa la consulta del usuario enviando el contexto a la API de Grok / Groq
     */
    public Map<String, Object> ask(String userMessage, List<Map<String, String>> history, String customKey) {
        Map<String, Object> result = new HashMap<>();

        if (customKey != null && !customKey.trim().isBlank()) {
            setApiKey(customKey);
        }

        String activeKey = this.storedApiKey;
        if (activeKey == null || activeKey.isBlank()) {
            String fallback = handleOfflineKnowledge(userMessage);
            result.put("success", true);
            result.put("source", "local-guide");
            result.put("hasApiKey", false);
            result.put("reply", fallback);
            return result;
        }

        // Determinar si es Groq (gsk_...) o xAI (xai-...)
        boolean isGroq = activeKey.startsWith("gsk_");
        String apiUrl = isGroq ? GROQ_API_URL : XAI_API_URL;
        String modelName = isGroq ? GROQ_MODEL : XAI_MODEL;

        try {
            // Construir payload JSON compatible con OpenAI / Groq / xAI
            StringBuilder messagesJson = new StringBuilder();
            messagesJson.append("[");
            // System prompt
            messagesJson.append("{\"role\":\"system\",\"content\":\"").append(escapeJson(SYSTEM_PROMPT)).append("\"}");

            // Historial reciente de la sesión (máximo 6 intercambios)
            if (history != null && !history.isEmpty()) {
                int start = Math.max(0, history.size() - 6);
                for (int i = start; i < history.size(); i++) {
                    Map<String, String> msg = history.get(i);
                    String role = msg.get("role");
                    String content = msg.get("content");
                    if (role != null && content != null) {
                        messagesJson.append(",{\"role\":\"").append(escapeJson(role))
                                    .append("\",\"content\":\"").append(escapeJson(content)).append("\"}");
                    }
                }
            }

            // Pregunta actual del usuario
            messagesJson.append(",{\"role\":\"user\",\"content\":\"").append(escapeJson(userMessage)).append("\"}");
            messagesJson.append("]");

            String requestBody = "{" +
                    "\"model\":\"" + modelName + "\"," +
                    "\"messages\":" + messagesJson.toString() + "," +
                    "\"temperature\":0.2," +
                    "\"max_tokens\":350" +
                    "}";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + activeKey)
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            int status = response.statusCode();
            String responseBody = response.body();

            if (status == 200) {
                String reply = extractContentFromGrokResponse(responseBody);
                result.put("success", true);
                result.put("source", isGroq ? "groq-api" : "grok-api");
                result.put("model", modelName);
                result.put("hasApiKey", true);
                result.put("reply", reply != null ? reply : "He procesado tu consulta pero no pude extraer el texto de respuesta.");
                return result;
            } else if (status == 401) {
                result.put("success", false);
                result.put("source", "api-auth-error");
                result.put("hasApiKey", false);
                result.put("reply", "La clave API proporcionada no es válida o ha caducado. Puedes actualizarla pulsando el icono ⚙️ en este chat.");
                return result;
            } else if (status == 429) {
                result.put("success", false);
                result.put("source", "rate-limit");
                result.put("hasApiKey", true);
                result.put("reply", "Has alcanzado el límite de peticiones de la API temporalmente. Por favor intenta de nuevo en unos momentos.");
                return result;
            } else {
                String fallback = handleOfflineKnowledge(userMessage);
                result.put("success", true);
                result.put("source", "local-fallback");
                result.put("hasApiKey", true);
                result.put("reply", fallback);
                return result;
            }

        } catch (Exception e) {
            String fallback = handleOfflineKnowledge(userMessage);
            result.put("success", true);
            result.put("source", "local-fallback");
            result.put("hasApiKey", true);
            result.put("reply", fallback);
            return result;
        }
    }

    /**
     * Extrae el contenido del mensaje desde la respuesta JSON de OpenAI / Groq / xAI
     */
    private String extractContentFromGrokResponse(String json) {
        if (json == null) return null;
        try {
            Pattern pattern = Pattern.compile("\"content\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
            Matcher matcher = pattern.matcher(json);
            if (matcher.find()) {
                String raw = matcher.group(1);
                return unescapeJson(raw);
            }
        } catch (Exception ignored) {}
        return null;
    }

    /**
     * Base de conocimiento culinaria y del proyecto para respuestas instantáneas
     */
    private String handleOfflineKnowledge(String query) {
        if (query == null) return "¡Hola! ¿En qué puedo orientarte hoy sobre recetas, ingredientes o el IDO?";
        String q = query.toLowerCase().trim();

        boolean hasIdoKeyword = q.matches(".*\\b(ido|dificultad|indice|índice)\\b.*") || q.contains("dificultad");
        if (hasIdoKeyword) {
            if (q.contains("calcula") || q.contains("formula") || q.contains("fórmula") || q.contains("peso")) {
                return "El **IDO (Índice de Dificultad Operativa)** se calcula mediante una Suma Ponderada Multicriterio (MCDA):\n\n" +
                       "• **Mise en Place (40%):** Cantidad de insumos requeridos.\n" +
                       "• **Pasos de Preparación (35%):** Etapas de ejecución de la receta.\n" +
                       "• **Tiempo de Cocción (25%):** Minutos totales normalizados logarítmicamente.\n\n" +
                       "El resultado va de **1.0 a 10.0** y clasifica la receta en: *Simple*, *Medio*, *Alto* o *Experto*.";
            }
            return "El **IDO (Índice de Dificultad Operativa)** es una métrica matemática multicriterio creada para este proyecto. Evalúa el esfuerzo real de una receta ponderando ingredientes (40%), pasos (35%) y tiempo (25%), con rangos desde **Simple (≤ 3.5)** hasta **Experto (≥ 8.6)**.";
        }

        if (q.contains("diferencia") || (q.contains("español") && q.contains("internacional")) || q.contains("catalogo") || q.contains("catálogo")) {
            return "**Diferencias clave entre catálogos:**\n\n" +
                   "• **Cocina en Español (16.819 recetas):** Preparaciones tradicionales caseras de portales hispanos (Directo al Paladar, Gourmet, etc.), conectadas 100% con tu despensa.\n" +
                   "• **Cocina Internacional (47.903 recetas):** Repertorio global en inglés (Allrecipes, BBC Good Food, Serious Eats, Tasty) orientado a técnicas culinarias de todo el mundo sin restricción de despensa.";
        }

        if (q.contains("ingrediente") || q.contains("despensa") || q.contains("buscar") || q.contains("seleccionar")) {
            return "Para usar **Mi Despensa**:\n\n" +
                   "1. Entra a la pestaña **«Mi Despensa»**.\n" +
                   "2. Escribe o selecciona los ingredientes que tienes en tu refrigerador.\n" +
                   "3. Pulsa **«Consultar Recetas»**: el algoritmo cruzará tus existencias para mostrarte recetas **100% listas** o a las que les falta solo 1 producto.";
        }

        if (q.contains("politica") || q.contains("presidente") || q.contains("futbol") || q.contains("programacion") || q.contains("musica") || q.contains("tarea")) {
            return "Como Chef Asistente de SmartcookIA, solo puedo responder preguntas culinarias y ayudarte a navegar por esta plataforma gastronómica.";
        }

        return "Soy tu Chef Asistente de SmartcookIA. Puedes preguntarme sobre:\n\n" +
               "• ¿Qué es el IDO y cómo se calcula?\n" +
               "• Diferencias entre Cocina en Español e Internacional.\n" +
               "• Cómo usar tu Despensa para cocinar con lo que tienes en casa.\n" +
               "• Técnicas culinarias y tiempos de preparación.";
    }

    private String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\b", "\\b")
                .replace("\f", "\\f")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private String unescapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t")
                .replace("\\\"", "\"")
                .replace("\\\\", "\\");
    }
}
