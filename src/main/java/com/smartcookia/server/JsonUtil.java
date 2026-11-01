package com.smartcookia.server;

import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.OptimizationResult;
import com.smartcookia.model.Recipe;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Utilidad nativa ultraligera de Serialización y Parseo JSON.
 * Permite ejecutar la aplicación en cualquier entorno Java sin dependencias binarias externas.
 */
public class JsonUtil {

    public static String toJson(Object obj) {
        if (obj == null) return "null";

        if (obj instanceof String) {
            return "\"" + escapeJson((String) obj) + "\"";
        }
        if (obj instanceof Number || obj instanceof Boolean) {
            return obj.toString();
        }
        if (obj instanceof Category) {
            Category c = (Category) obj;
            return "{\"name\":\"" + c.name() + "\",\"displayName\":\"" + escapeJson(c.getDisplayName()) + "\",\"code\":\"" + c.getCode() + "\"}";
        }
        if (obj instanceof Ingredient) {
            Ingredient ing = (Ingredient) obj;
            return "{" +
                    "\"id\":\"" + escapeJson(ing.getId()) + "\"," +
                    "\"name\":\"" + escapeJson(ing.getName()) + "\"," +
                    "\"normalizedName\":\"" + escapeJson(ing.getNormalizedName()) + "\"," +
                    "\"category\":\"" + escapeJson(ing.getCategory()) + "\"," +
                    "\"icon\":\"" + escapeJson(ing.getIcon()) + "\"," +
                    "\"defaultUnit\":\"" + escapeJson(ing.getDefaultUnit()) + "\"" +
                    "}";
        }
        if (obj instanceof Recipe) {
            Recipe r = (Recipe) obj;
            return "{" +
                    "\"id\":\"" + escapeJson(r.getId()) + "\"," +
                    "\"title\":\"" + escapeJson(r.getTitle()) + "\"," +
                    "\"description\":\"" + escapeJson(r.getDescription()) + "\"," +
                    "\"sourceUrl\":\"" + escapeJson(r.getSourceUrl()) + "\"," +
                    "\"sourcePlatform\":\"" + escapeJson(r.getSourcePlatform()) + "\"," +
                    "\"imageUrl\":\"" + escapeJson(r.getImageUrl()) + "\"," +
                    "\"prepTimeMinutes\":" + r.getPrepTimeMinutes() + "," +
                    "\"cookTimeMinutes\":" + r.getCookTimeMinutes() + "," +
                    "\"totalTimeMinutes\":" + r.getTotalTimeMinutes() + "," +
                    "\"difficulty\":\"" + escapeJson(r.getDifficulty()) + "\"," +
                    "\"idoScore\":" + r.getIdoScore() + "," +
                    "\"idoTier\":\"" + escapeJson(r.getIdoTier() != null ? r.getIdoTier() : "Medio") + "\"," +
                    "\"category\":" + toJson(r.getCategory()) + "," +
                    "\"servings\":" + r.getServings() + "," +
                    "\"rating\":" + r.getRating() + "," +
                    "\"ingredients\":" + toJson(r.getIngredients()) + "," +
                    "\"normalizedIngredients\":" + toJson(r.getNormalizedIngredients()) + "," +
                    "\"instructions\":" + toJson(r.getInstructions()) + "," +
                    "\"tags\":" + toJson(r.getTags()) +
                    "}";
        }
        if (obj instanceof OptimizationResult) {
            OptimizationResult opt = (OptimizationResult) obj;
            return "{" +
                    "\"recipe\":" + toJson(opt.getRecipe()) + "," +
                    "\"totalIngredientsRequired\":" + opt.getTotalIngredientsRequired() + "," +
                    "\"pantryMatchedCount\":" + opt.getPantryMatchedCount() + "," +
                    "\"potentialMatchedCount\":" + opt.getPotentialMatchedCount() + "," +
                    "\"missingCount\":" + opt.getMissingCount() + "," +
                    "\"pantryMatchPercentage\":" + opt.getPantryMatchPercentage() + "," +
                    "\"potentialMatchPercentage\":" + opt.getPotentialMatchPercentage() + "," +
                    "\"optimizationScore\":" + opt.getOptimizationScore() + "," +
                    "\"fullyPantryReady\":" + opt.isFullyPantryReady() + "," +
                    "\"fullyPotentialReady\":" + opt.isFullyPotentialReady() + "," +
                    "\"matchedExistingIngredients\":" + toJson(opt.getMatchedExistingIngredients()) + "," +
                    "\"matchedPotentialIngredients\":" + toJson(opt.getMatchedPotentialIngredients()) + "," +
                    "\"missingIngredients\":" + toJson(opt.getMissingIngredients()) + "," +
                    "\"recommendationBadge\":\"" + escapeJson(opt.getRecommendationBadge()) + "\"" +
                    "}";
        }
        if (obj instanceof List) {
            List<?> list = (List<?>) obj;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < list.size(); i++) {
                if (i > 0) sb.append(",");
                sb.append(toJson(list.get(i)));
            }
            sb.append("]");
            return sb.toString();
        }
        if (obj instanceof Map) {
            Map<?, ?> map = (Map<?, ?>) obj;
            StringBuilder sb = new StringBuilder("{");
            int i = 0;
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (i > 0) sb.append(",");
                sb.append("\"").append(escapeJson(String.valueOf(entry.getKey()))).append("\":").append(toJson(entry.getValue()));
                i++;
            }
            sb.append("}");
            return sb.toString();
        }

        return "\"" + escapeJson(obj.toString()) + "\"";
    }

    public static String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\b", "\\b")
                .replace("\f", "\\f")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    /**
     * Parsea un JSON plano a un Map<String, Object> simple.
     */
    public static Map<String, Object> parseJsonObject(String json) {
        Map<String, Object> map = new HashMap<>();
        if (json == null || json.trim().isEmpty()) return map;

        String clean = json.trim();
        if (clean.startsWith("{")) clean = clean.substring(1);
        if (clean.endsWith("}")) clean = clean.substring(0, clean.length() - 1);

        // Extraer campos de nivel superior
        Pattern fieldPattern = Pattern.compile("\"([^\"]+)\"\\s*:\\s*(\"(?:\\\\\"|[^\"])*\"|\\[[^\\]]*\\]|\\{[^\\}]*\\}|true|false|null|-?\\d+(?:\\.\\d+)?)");
        Matcher m = fieldPattern.matcher(clean);
        while (m.find()) {
            String key = m.group(1);
            String val = m.group(2).trim();

            if (val.startsWith("\"") && val.endsWith("\"")) {
                map.put(key, unescape(val.substring(1, val.length() - 1)));
            } else if (val.startsWith("[") && val.endsWith("]")) {
                map.put(key, parseStringList(val));
            } else if ("true".equalsIgnoreCase(val)) {
                map.put(key, true);
            } else if ("false".equalsIgnoreCase(val)) {
                map.put(key, false);
            } else if ("null".equalsIgnoreCase(val)) {
                map.put(key, null);
            } else {
                try {
                    if (val.contains(".")) {
                        map.put(key, Double.parseDouble(val));
                    } else {
                        map.put(key, Integer.parseInt(val));
                    }
                } catch (NumberFormatException e) {
                    map.put(key, val);
                }
            }
        }
        return map;
    }

    public static List<String> parseStringList(String jsonArray) {
        List<String> list = new ArrayList<>();
        if (jsonArray == null || !jsonArray.trim().startsWith("[")) return list;
        Pattern p = Pattern.compile("\"((?:\\\\\"|[^\"])*)\"");
        Matcher m = p.matcher(jsonArray);
        while (m.find()) {
            list.add(unescape(m.group(1)));
        }
        return list;
    }

    private static String unescape(String s) {
        if (s == null) return "";
        return s.replace("\\\"", "\"").replace("\\\\", "\\").replace("\\n", "\n").replace("\\r", "\r").replace("\\t", "\t");
    }
}
