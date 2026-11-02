package com.smartcookia.service;

import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.Recipe;
import com.smartcookia.server.JsonUtil;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.sql.Array;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Servicio Central de Base de Datos PostgreSQL de SmartcookIA.
 * Conexión JDBC directa contra PostgreSQL (SMARTCOOKIA), eliminando
 * el uso de archivos JSON locales y ejecutando consultas SQL en tiempo real.
 */
public class DatabaseService {

    private static DatabaseService instance;

    private String host = "localhost";
    private int port = 5432;
    private String dbname = "SMARTCOOKIA";
    private String user = "postgres";
    private String password = "rapaz";

    private DatabaseService() {
        loadConfig();
    }

    public static synchronized DatabaseService getInstance() {
        if (instance == null) {
            instance = new DatabaseService();
        }
        return instance;
    }

    private void loadConfig() {
        File configFile = new File("db_config.ini");
        if (!configFile.exists()) {
            configFile = new File("../db_config.ini");
        }
        if (configFile.exists()) {
            try (BufferedReader reader = new BufferedReader(new FileReader(configFile))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    line = line.trim();
                    if (line.isEmpty() || line.startsWith("#") || line.startsWith(";")) continue;
                    if (line.startsWith("[") && line.endsWith("]")) continue;
                    String[] parts = line.split("=", 2);
                    if (parts.length == 2) {
                        String key = parts[0].trim().toLowerCase();
                        String value = parts[1].trim();
                        switch (key) {
                            case "host": this.host = value; break;
                            case "port": 
                                try { this.port = Integer.parseInt(value); } catch (NumberFormatException ignored) {}
                                break;
                            case "dbname": this.dbname = value; break;
                            case "user": this.user = value; break;
                            case "password": this.password = value; break;
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("⚠️ No se pudo leer db_config.ini: " + e.getMessage());
            }
        }
    }

    public Connection getConnection() throws Exception {
        loadConfig();
        Class.forName("org.postgresql.Driver");
        String url = "jdbc:postgresql://" + host + ":" + port + "/" + dbname;
        return DriverManager.getConnection(url, user, password);
    }

    /**
     * Diagnóstico y métricas en tiempo real de la base de datos PostgreSQL.
     */
    public Map<String, Object> getStatus() {
        loadConfig();
        Map<String, Object> status = new HashMap<>();
        long start = System.currentTimeMillis();

        status.put("host", host);
        status.put("port", port);
        status.put("database", dbname);
        status.put("user", user);

        try (Connection conn = getConnection()) {
            long ping = System.currentTimeMillis() - start;
            status.put("connected", true);
            status.put("pingMs", ping);

            try (Statement st = conn.createStatement();
                 ResultSet rs = st.executeQuery("SELECT version();")) {
                if (rs.next()) {
                    status.put("engineVersion", rs.getString(1));
                }
            }

            Map<String, Integer> counts = new HashMap<>();
            String[] tables = {"recipe", "category", "source", "step", "ingredient_raw", "ingredient_normalized", "term"};
            for (String table : tables) {
                try (Statement st = conn.createStatement();
                     ResultSet rs = st.executeQuery("SELECT count(*) FROM " + table + ";")) {
                    if (rs.next()) {
                        counts.put(table, rs.getInt(1));
                    }
                } catch (Exception ignored) {
                    counts.put(table, -1);
                }
            }

            try (Statement st = conn.createStatement();
                 ResultSet rs = st.executeQuery("SELECT language, count(*) FROM recipe GROUP BY language;")) {
                while (rs.next()) {
                    String lang = rs.getString(1);
                    counts.put("recetas_" + (lang != null ? lang : "es"), rs.getInt(2));
                }
            } catch (Exception ignored) {}

            status.put("tables", counts);
            status.put("message", "Conexión a PostgreSQL (SMARTCOOKIA) activa y operativa");

        } catch (Exception e) {
            status.put("connected", false);
            status.put("error", e.getMessage());
            status.put("message", "Error de conexión a PostgreSQL: " + e.getMessage());
        }

        return status;
    }

    /**
     * Estadísticas de fuentes (libros de receta) filtradas por idioma desde PostgreSQL.
     */
    public Map<String, Integer> getSourceStats(String catalog) {
        Map<String, Integer> stats = new LinkedHashMap<>();
        String sql;
        String lang = null;

        if ("es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog)) {
            lang = "es";
            sql = "SELECT s.name, count(r.id) as count FROM source s JOIN recipe r ON r.source_id = s.id WHERE r.language = 'es' GROUP BY s.name ORDER BY count DESC";
        } else if ("international".equalsIgnoreCase(catalog) || "en".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog)) {
            lang = "en";
            sql = "SELECT s.name, count(r.id) as count FROM source s JOIN recipe r ON r.source_id = s.id WHERE r.language = 'en' GROUP BY s.name ORDER BY count DESC";
        } else {
            sql = "SELECT s.name, count(r.id) as count FROM source s JOIN recipe r ON r.source_id = s.id GROUP BY s.name ORDER BY count DESC";
        }

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                stats.put(rs.getString("name"), rs.getInt("count"));
            }
        } catch (Exception e) {
            System.err.println("❌ Error al obtener fuentes desde PostgreSQL: " + e.getMessage());
        }
        return stats;
    }

    /**
     * Lista de fuentes como objetos con id, name, url y total de recetas.
     */
    public List<Map<String, Object>> getSources(String catalog) {
        List<Map<String, Object>> list = new ArrayList<>();
        String sql;
        if ("es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog)) {
            sql = "SELECT s.id, s.name, s.url, count(r.id) as count FROM source s JOIN recipe r ON r.source_id = s.id WHERE r.language = 'es' GROUP BY s.id, s.name, s.url ORDER BY count DESC";
        } else if ("international".equalsIgnoreCase(catalog) || "en".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog)) {
            sql = "SELECT s.id, s.name, s.url, count(r.id) as count FROM source s JOIN recipe r ON r.source_id = s.id WHERE r.language = 'en' GROUP BY s.id, s.name, s.url ORDER BY count DESC";
        } else {
            sql = "SELECT s.id, s.name, s.url, count(r.id) as count FROM source s JOIN recipe r ON r.source_id = s.id GROUP BY s.id, s.name, s.url ORDER BY count DESC";
        }

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> item = new HashMap<>();
                item.put("id", rs.getInt("id"));
                item.put("name", rs.getString("name"));
                item.put("domain", rs.getString("name"));
                item.put("url", rs.getString("url"));
                item.put("count", rs.getInt("count"));
                list.add(item);
            }
        } catch (Exception e) {
            System.err.println("❌ Error al consultar fuentes: " + e.getMessage());
        }
        return list;
    }

    /**
     * Consulta dinámica a la tabla recipe con filtros SQL exactos.
     * Ejemplo solicitado: select * from recipe where source = "" y que venga de lo proveniente.
     */
    public List<Recipe> getRecipes(String catalog, List<String> sourceNames, Integer maxTimeMinutes, Integer maxSteps, String query, int limit, int offset) {
        List<Recipe> list = new ArrayList<>();
        StringBuilder sql = new StringBuilder();
        List<Object> params = new ArrayList<>();

        sql.append("SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, r.ido_score, r.ido_tier, ");
        sql.append("s.name as source_name, s.url as source_url, c.name as category_name, ");
        sql.append("COALESCE((SELECT json_agg(ir.text ORDER BY ir.position) FROM ingredient_raw ir WHERE ir.recipe_id = r.id), '[]'::json) as raw_ings, ");
        sql.append("COALESCE((SELECT json_agg(DISTINCT n.name) FROM ingredient_normalized n WHERE n.recipe_id = r.id), '[]'::json) as norm_ings, ");
        sql.append("COALESCE((SELECT json_agg(st.text ORDER BY st.position) FROM step st WHERE st.recipe_id = r.id), '[]'::json) as instructions ");
        sql.append("FROM recipe r ");
        sql.append("LEFT JOIN source s ON r.source_id = s.id ");
        sql.append("LEFT JOIN category c ON r.category_id = c.id ");
        sql.append("WHERE 1=1 ");

        if ("es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog)) {
            sql.append("AND r.language = 'es' ");
        } else if ("international".equalsIgnoreCase(catalog) || "en".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog)) {
            sql.append("AND r.language = 'en' ");
        }

        // Filtro estricto por libros de recetas / fuentes (ej: Directo al Paladar, BBC Good Food)
        if (sourceNames != null && !sourceNames.isEmpty()) {
            sql.append("AND (");
            for (int i = 0; i < sourceNames.size(); i++) {
                if (i > 0) sql.append(" OR ");
                sql.append("LOWER(TRIM(s.name)) = LOWER(TRIM(?)) OR LOWER(s.name) LIKE ? ");
                String src = sourceNames.get(i).trim();
                params.add(src);
                params.add("%" + src.toLowerCase() + "%");
            }
            sql.append(") ");
        }

        if (maxTimeMinutes != null && maxTimeMinutes > 0 && maxTimeMinutes < 180) {
            sql.append("AND (COALESCE(r.total_minutes, 35) <= ?) ");
            params.add(maxTimeMinutes);
        }

        if (maxSteps != null && maxSteps > 0 && maxSteps < 30) {
            sql.append("AND (SELECT count(*) FROM step WHERE recipe_id = r.id) <= ? ");
            params.add(maxSteps);
        }

        if (query != null && !query.trim().isEmpty()) {
            sql.append("AND (r.title ILIKE ? OR r.description ILIKE ?) ");
            params.add("%" + query.trim() + "%");
            params.add("%" + query.trim() + "%");
        }

        sql.append("ORDER BY r.id ASC LIMIT ? OFFSET ?");
        params.add(limit > 0 ? limit : 60);
        params.add(offset >= 0 ? offset : 0);

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRowToRecipe(rs));
                }
            }
        } catch (Exception e) {
            System.err.println("❌ Error al ejecutar select de recetas en PostgreSQL: " + e.getMessage());
        }
        return list;
    }

    /**
     * Retorna recetas sorteadas de forma completamente aleatoria desde PostgreSQL.
     */
    public List<Recipe> getRandomRecipes(String catalog, int limit) {
        List<Recipe> list = new ArrayList<>();
        StringBuilder sql = new StringBuilder();
        List<Object> params = new ArrayList<>();

        sql.append("SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, r.ido_score, r.ido_tier, ");
        sql.append("s.name as source_name, s.url as source_url, c.name as category_name, ");
        sql.append("COALESCE((SELECT json_agg(ir.text ORDER BY ir.position) FROM ingredient_raw ir WHERE ir.recipe_id = r.id), '[]'::json) as raw_ings, ");
        sql.append("COALESCE((SELECT json_agg(DISTINCT n.name) FROM ingredient_normalized n WHERE n.recipe_id = r.id), '[]'::json) as norm_ings, ");
        sql.append("COALESCE((SELECT json_agg(st.text ORDER BY st.position) FROM step st WHERE st.recipe_id = r.id), '[]'::json) as instructions ");
        sql.append("FROM recipe r ");
        sql.append("LEFT JOIN source s ON r.source_id = s.id ");
        sql.append("LEFT JOIN category c ON r.category_id = c.id ");
        sql.append("WHERE 1=1 ");

        if ("es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog)) {
            sql.append("AND r.language = 'es' ");
        } else if ("international".equalsIgnoreCase(catalog) || "en".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog)) {
            sql.append("AND r.language = 'en' ");
        }

        sql.append("ORDER BY RANDOM() LIMIT ?");
        params.add(limit > 0 ? limit : 1);

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRowToRecipe(rs));
                }
            }
        } catch (Exception e) {
            System.err.println("❌ Error al sortear recetas en PostgreSQL: " + e.getMessage());
        }
        return list;
    }

    /**
     * Conteo total de recetas que cumplen con el conjunto de filtros SQL activo.
     */
    public int countRecipes(String catalog, List<String> sourceNames, Integer maxTimeMinutes, Integer maxSteps, String query) {
        StringBuilder sql = new StringBuilder();
        List<Object> params = new ArrayList<>();

        sql.append("SELECT count(r.id) ");
        sql.append("FROM recipe r ");
        sql.append("LEFT JOIN source s ON r.source_id = s.id ");
        sql.append("WHERE 1=1 ");

        if ("es".equalsIgnoreCase(catalog) || "spanish".equalsIgnoreCase(catalog)) {
            sql.append("AND r.language = 'es' ");
        } else if ("international".equalsIgnoreCase(catalog) || "en".equalsIgnoreCase(catalog) || "seriouseats".equalsIgnoreCase(catalog)) {
            sql.append("AND r.language = 'en' ");
        }

        if (sourceNames != null && !sourceNames.isEmpty()) {
            sql.append("AND (");
            for (int i = 0; i < sourceNames.size(); i++) {
                if (i > 0) sql.append(" OR ");
                sql.append("LOWER(TRIM(s.name)) = LOWER(TRIM(?)) OR LOWER(s.name) LIKE ? ");
                String src = sourceNames.get(i).trim();
                params.add(src);
                params.add("%" + src.toLowerCase() + "%");
            }
            sql.append(") ");
        }

        if (maxTimeMinutes != null && maxTimeMinutes > 0 && maxTimeMinutes < 180) {
            sql.append("AND (COALESCE(r.total_minutes, 35) <= ?) ");
            params.add(maxTimeMinutes);
        }

        if (maxSteps != null && maxSteps > 0 && maxSteps < 30) {
            sql.append("AND (SELECT count(*) FROM step WHERE recipe_id = r.id) <= ? ");
            params.add(maxSteps);
        }

        if (query != null && !query.trim().isEmpty()) {
            sql.append("AND (r.title ILIKE ? OR r.description ILIKE ?) ");
            params.add("%" + query.trim() + "%");
            params.add("%" + query.trim() + "%");
        }

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return rs.getInt(1);
                }
            }
        } catch (Exception e) {
            System.err.println("❌ Error al contar recetas en PostgreSQL: " + e.getMessage());
        }
        return 0;
    }

    /**
     * Obtiene una receta completa por su ID con todas sus instrucciones e ingredientes.
     */
    public Optional<Recipe> getRecipeById(String idStr) {
        if (idStr == null || idStr.trim().isEmpty()) return Optional.empty();
        int id;
        try {
            id = Integer.parseInt(idStr.trim());
        } catch (NumberFormatException e) {
            return Optional.empty();
        }

        String sql = "SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, r.ido_score, r.ido_tier, " +
                     "s.name as source_name, s.url as source_url, c.name as category_name, " +
                     "COALESCE((SELECT json_agg(ir.text ORDER BY ir.position) FROM ingredient_raw ir WHERE ir.recipe_id = r.id), '[]'::json) as raw_ings, " +
                     "COALESCE((SELECT json_agg(DISTINCT n.name) FROM ingredient_normalized n WHERE n.recipe_id = r.id), '[]'::json) as norm_ings, " +
                     "COALESCE((SELECT json_agg(st.text ORDER BY st.position) FROM step st WHERE st.recipe_id = r.id), '[]'::json) as instructions " +
                     "FROM recipe r " +
                     "LEFT JOIN source s ON r.source_id = s.id " +
                     "LEFT JOIN category c ON r.category_id = c.id " +
                     "WHERE r.id = ?";

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRowToRecipe(rs));
                }
            }
        } catch (Exception e) {
            System.err.println("❌ Error al buscar receta por ID en PostgreSQL: " + e.getMessage());
        }
        return Optional.empty();
    }

    public List<Ingredient> getPantryIngredients(String catalog) {
        return getPantryIngredients(catalog, 2500);
    }

    /**
     * Extrae los ingredientes más frecuentes de recetas en español directamente desde
     * la tabla ingredient_normalized para nutrir "Mi Despensa".
     */
    public List<Ingredient> getPantryIngredients(String catalog, int limit) {
        List<Ingredient> list = new ArrayList<>();
        int maxLimit = limit > 0 ? Math.min(limit, 10000) : 2500;
        String sql = "SELECT TRIM(REPLACE(REPLACE(n.name, 'count de ', ''), 'count ', '')) AS clean_name, count(*) as freq " +
                     "FROM ingredient_normalized n " +
                     "JOIN recipe r ON n.recipe_id = r.id " +
                     "WHERE r.language = 'es' AND length(trim(n.name)) > 2 " +
                     "GROUP BY clean_name " +
                     "ORDER BY freq DESC " +
                     "LIMIT " + maxLimit;

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            int idx = 1;
            while (rs.next()) {
                String rawName = rs.getString("clean_name");
                if (rawName == null || rawName.trim().isEmpty()) continue;
                String displayName = capitalizeWords(rawName.trim());
                String cat = inferCategory(rawName.toLowerCase());
                list.add(new Ingredient(
                        "db_ing_" + (idx++),
                        displayName,
                        cat,
                        cat,
                        inferUnit(rawName.toLowerCase())
                ));
            }
        } catch (Exception e) {
            System.err.println("❌ Error al consultar ingredientes de despensa en PostgreSQL: " + e.getMessage());
        }
        return list;
    }

    /**
     * Motor de búsqueda y comparación de despensa sobre PostgreSQL con ingredientes normalizados.
     * Cruza en milisegundos los ingredientes que tiene el usuario contra la base de datos
     * completa de recetas en español o internacional.
     */
    public Map<String, Object> searchRecipesByPantry(List<String> userIngredients, String catalog, String matchFilter, Integer maxTimeMinutes, String difficulty, int limit, int offset) {
        Map<String, Object> response = new HashMap<>();
        List<Map<String, Object>> recipeResults = new ArrayList<>();
        int total100 = 0;
        int totalMissingOne = 0;
        int totalFound = 0;

        if (userIngredients == null || userIngredients.isEmpty()) {
            response.put("recipes", recipeResults);
            response.put("total", 0);
            response.put("total100Percent", 0);
            response.put("totalMissingOne", 0);
            return response;
        }

        List<String> cleanPantry = new ArrayList<>();
        for (String item : userIngredients) {
            if (item != null && !item.trim().isEmpty()) {
                cleanPantry.add(Ingredient.normalize(item.trim()));
            }
        }

        if (cleanPantry.isEmpty()) {
            response.put("recipes", recipeResults);
            response.put("total", 0);
            response.put("total100Percent", 0);
            response.put("totalMissingOne", 0);
            return response;
        }

        String lang = "es";
        if ("international".equalsIgnoreCase(catalog) || "en".equalsIgnoreCase(catalog)) {
            lang = "en";
        }

        StringBuilder sql = new StringBuilder();
        sql.append("WITH user_pantry AS ( ");
        sql.append("    SELECT unnest(?::varchar[]) AS p_item ");
        sql.append("), ");
        sql.append("matching_items AS ( ");
        sql.append("    SELECT n.recipe_id, n.id as norm_id, n.name as norm_name ");
        sql.append("    FROM ingredient_normalized n ");
        sql.append("    JOIN recipe r ON r.id = n.recipe_id ");
        sql.append("    WHERE (r.language = ? OR ? = 'all') ");
        sql.append("      AND EXISTS ( ");
        sql.append("          SELECT 1 FROM user_pantry up ");
        sql.append("          WHERE n.name ILIKE '%' || up.p_item || '%' OR up.p_item ILIKE '%' || n.name || '%' ");
        sql.append("      ) ");
        sql.append("), ");
        sql.append("candidate_recipes AS ( ");
        sql.append("    SELECT mi.recipe_id, ");
        sql.append("           count(DISTINCT mi.norm_id) as matched_count, ");
        sql.append("           array_agg(DISTINCT mi.norm_name) as matched_names ");
        sql.append("    FROM matching_items mi ");
        sql.append("    GROUP BY mi.recipe_id ");
        sql.append("), ");
        sql.append("ranked_recipes AS ( ");
        sql.append("    SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, r.ido_score, r.ido_tier, ");
        sql.append("           s.name as source_name, s.url as source_url, c.name as category_name, ");
        sql.append("           count(DISTINCT all_n.id) as total_required, ");
        sql.append("           cr.matched_count, ");
        sql.append("           (count(DISTINCT all_n.id) - cr.matched_count) as missing_count, ");
        sql.append("           ROUND((cr.matched_count::numeric / count(DISTINCT all_n.id)::numeric) * 100, 1) as match_percent, ");
        sql.append("           cr.matched_names, ");
        sql.append("           COALESCE((SELECT json_agg(ir.text ORDER BY ir.position) FROM ingredient_raw ir WHERE ir.recipe_id = r.id), '[]'::json) as raw_ings, ");
        sql.append("           COALESCE((SELECT json_agg(DISTINCT n2.name) FROM ingredient_normalized n2 WHERE n2.recipe_id = r.id), '[]'::json) as all_norm_ings, ");
        sql.append("           COALESCE((SELECT json_agg(st.text ORDER BY st.position) FROM step st WHERE st.recipe_id = r.id), '[]'::json) as instructions ");
        sql.append("    FROM candidate_recipes cr ");
        sql.append("    JOIN recipe r ON r.id = cr.recipe_id ");
        sql.append("    LEFT JOIN source s ON r.source_id = s.id ");
        sql.append("    LEFT JOIN category c ON r.category_id = c.id ");
        sql.append("    JOIN ingredient_normalized all_n ON all_n.recipe_id = r.id ");
        sql.append("    WHERE 1=1 ");

        List<Object> filterParams = new ArrayList<>();
        if (maxTimeMinutes != null && maxTimeMinutes > 0 && maxTimeMinutes < 180) {
            sql.append("    AND (COALESCE(r.total_minutes, 35) <= ?) ");
            filterParams.add(maxTimeMinutes);
        }
        if (difficulty != null && !difficulty.equalsIgnoreCase("TODAS") && !difficulty.trim().isEmpty()) {
            sql.append("    AND (LOWER(r.difficulty) = LOWER(?) OR LOWER(r.ido_tier) = LOWER(?)) ");
            filterParams.add(difficulty.trim());
            filterParams.add(difficulty.trim());
        }

        sql.append("    GROUP BY r.id, s.name, s.url, c.name, cr.matched_count, cr.matched_names, r.ido_score, r.ido_tier ");
        sql.append(") ");

        sql.append("SELECT id, title, description, image_url, servings, total_minutes, difficulty, language, ido_score, ido_tier, ");
        sql.append("       source_name, source_url, category_name, total_required, matched_count, missing_count, ");
        sql.append("       match_percent, matched_names, raw_ings, all_norm_ings, instructions, ");
        sql.append("       COUNT(*) OVER() as full_count, ");
        sql.append("       COUNT(CASE WHEN missing_count = 0 THEN 1 END) OVER() as full_100_count, ");
        sql.append("       COUNT(CASE WHEN missing_count = 1 THEN 1 END) OVER() as full_missing_one_count ");
        sql.append("FROM ranked_recipes ");
        sql.append("WHERE 1=1 ");

        if ("100".equalsIgnoreCase(matchFilter) || "ONLY_READY".equalsIgnoreCase(matchFilter)) {
            sql.append("  AND missing_count = 0 ");
        } else if ("MISSING_ONE".equalsIgnoreCase(matchFilter) || "ALMOST".equalsIgnoreCase(matchFilter)) {
            sql.append("  AND missing_count = 1 ");
        }

        sql.append("ORDER BY missing_count ASC, COALESCE(ido_score, 5.0) ASC, match_percent DESC, matched_count DESC ");
        sql.append("LIMIT ? OFFSET ?;");

        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {

            Array pgArray = conn.createArrayOf("varchar", cleanPantry.toArray());
            ps.setArray(1, pgArray);
            ps.setString(2, lang);
            ps.setString(3, catalog != null ? catalog : "es");

            int paramIdx = 4;
            for (Object p : filterParams) {
                ps.setObject(paramIdx++, p);
            }

            int lim = limit > 0 ? Math.min(limit, 500) : 120;
            int off = Math.max(0, offset);
            ps.setInt(paramIdx++, lim);
            ps.setInt(paramIdx++, off);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    totalFound = rs.getInt("full_count");
                    total100 = rs.getInt("full_100_count");
                    totalMissingOne = rs.getInt("full_missing_one_count");

                    Map<String, Object> item = new HashMap<>();
                    item.put("id", rs.getInt("id"));
                    item.put("title", rs.getString("title"));
                    item.put("description", rs.getString("description"));
                    item.put("imageUrl", rs.getString("image_url"));
                    item.put("servings", rs.getInt("servings"));
                    item.put("totalMinutes", rs.getInt("total_minutes"));
                    item.put("difficulty", rs.getString("difficulty"));
                    item.put("idoScore", rs.getDouble("ido_score"));
                    item.put("idoTier", rs.getString("ido_tier") != null ? rs.getString("ido_tier") : "Medio");
                    item.put("sourcePlatform", rs.getString("source_name"));
                    item.put("sourceUrl", rs.getString("source_url"));
                    item.put("category", rs.getString("category_name"));

                    int totalReq = rs.getInt("total_required");
                    int matchedCnt = rs.getInt("matched_count");
                    int missingCnt = rs.getInt("missing_count");
                    double matchPct = rs.getDouble("match_percent");

                    item.put("totalIngredients", totalReq);
                    item.put("matchedCount", matchedCnt);
                    item.put("missingCount", missingCnt);
                    item.put("matchScore", (int) Math.round(matchPct));
                    item.put("matchPercentage", matchPct);
                    item.put("is100Percent", missingCnt == 0 && matchedCnt > 0);
                    item.put("isMissingOne", missingCnt == 1 && matchedCnt > 0);

                    Array matchedArr = rs.getArray("matched_names");
                    List<String> matchedNames = new ArrayList<>();
                    if (matchedArr != null) {
                        String[] arr = (String[]) matchedArr.getArray();
                        matchedNames.addAll(Arrays.asList(arr));
                    }
                    item.put("matchedNormalizedIngredients", matchedNames);

                    String rawIngsJson = rs.getString("raw_ings");
                    List<String> rawIngs = JsonUtil.parseStringList(rawIngsJson);
                    item.put("rawIngredients", rawIngs);
                    item.put("ingredients", rawIngs); // compatibilidad

                    String allNormJson = rs.getString("all_norm_ings");
                    List<String> allNorm = JsonUtil.parseStringList(allNormJson);
                    item.put("normalizedIngredients", allNorm);

                    String instrJson = rs.getString("instructions");
                    List<String> steps = JsonUtil.parseStringList(instrJson);
                    item.put("instructions", steps);

                    recipeResults.add(item);
                }
            }

        } catch (Exception e) {
            System.err.println("❌ Error en searchRecipesByPantry: " + e.getMessage());
            e.printStackTrace();
        }

        response.put("recipes", recipeResults);
        response.put("total", totalFound);
        response.put("total100Percent", total100);
        response.put("totalMissingOne", totalMissingOne);
        response.put("limit", limit);
        response.put("offset", offset);
        return response;
    }

    private Recipe mapRowToRecipe(ResultSet rs) throws Exception {
        int id = rs.getInt("id");
        String title = rs.getString("title");
        String desc = rs.getString("description");
        String img = rs.getString("image_url");
        int servings = rs.getInt("servings");
        int totalMin = rs.getInt("total_minutes");
        String diff = rs.getString("difficulty");
        String srcName = rs.getString("source_name");
        String srcUrl = rs.getString("source_url");
        String catName = rs.getString("category_name");

        String rawIngsJson = rs.getString("raw_ings");
        String normIngsJson = rs.getString("norm_ings");
        String instructionsJson = rs.getString("instructions");

        List<String> rawIngs = JsonUtil.parseStringList(rawIngsJson);
        List<String> normIngs = JsonUtil.parseStringList(normIngsJson);
        List<String> instructions = JsonUtil.parseStringList(instructionsJson);

        int prepMin = totalMin > 0 ? Math.max(5, (int)(totalMin * 0.35)) : 15;
        int cookMin = totalMin > 0 ? Math.max(5, totalMin - prepMin) : 20;

        Recipe r = new Recipe(
                String.valueOf(id),
                title != null ? title : "Receta sin título",
                desc != null ? desc : "",
                srcUrl != null ? srcUrl : "https://smartcookia.cl/recipes/" + id,
                srcName != null ? srcName : "Cocina Tradicional",
                img != null ? img : "",
                prepMin,
                cookMin,
                diff != null ? diff : "Fácil",
                Category.fromString(catName),
                servings > 0 ? servings : 4,
                4.8,
                rawIngs,
                normIngs,
                instructions,
                new ArrayList<>()
        );
        double idoScore = 5.0;
        String idoTier = "Medio";
        try {
            idoScore = rs.getDouble("ido_score");
            String tier = rs.getString("ido_tier");
            if (tier != null && !tier.isEmpty()) idoTier = tier;
        } catch (Exception ignored) {}

        r.setIdoScore(idoScore);
        r.setIdoTier(idoTier);
        return r;
    }

    private String capitalizeWords(String str) {
        if (str == null || str.isEmpty()) return str;
        String[] words = str.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (w.isEmpty()) continue;
            sb.append(Character.toUpperCase(w.charAt(0)));
            if (w.length() > 1) {
                sb.append(w.substring(1).toLowerCase());
            }
            sb.append(" ");
        }
        return sb.toString().trim();
    }

    private String inferCategory(String name) {
        if (name.contains("pollo") || name.contains("carne") || name.contains("cerdo") || name.contains("vacuno") || name.contains("ternera") || name.contains("jamon") || name.contains("pavo") || name.contains("tocino") || name.contains("salchicha") || name.contains("posta") || name.contains("lomo") || name.contains("cordero")) return "Proteínas";
        if (name.contains("merluza") || name.contains("salmon") || name.contains("atun") || name.contains("bacalao") || name.contains("camaron") || name.contains("pescado") || name.contains("marisco") || name.contains("chorito") || name.contains("almeja") || name.contains("calamar")) return "Proteínas";
        if (name.contains("cebolla") || name.contains("tomate") || name.contains("ajo") || name.contains("zanahoria") || name.contains("pimiento") || name.contains("patata") || name.contains("papa") || name.contains("espinaca") || name.contains("lechuga") || name.contains("calabacin") || name.contains("choclo") || name.contains("maiz") || name.contains("zapallo") || name.contains("apio") || name.contains("puerro") || name.contains("champinon") || name.contains("berenjena")) return "Verduras";
        if (name.contains("leche") || name.contains("queso") || name.contains("mantequilla") || name.contains("nata") || name.contains("crema") || name.contains("yogur") || name.contains("huevo") || name.contains("yema") || name.contains("clara")) return "Lácteos";
        if (name.contains("harina") || name.contains("arroz") || name.contains("pasta") || name.contains("fideo") || name.contains("espagueti") || name.contains("pan") || name.contains("lenteja") || name.contains("garbanzo") || name.contains("poroto") || name.contains("avena") || name.contains("levadura")) return "Despensa";
        if (name.contains("aceite") || name.contains("vinagre") || name.contains("sal") || name.contains("pimienta") || name.contains("oregano") || name.contains("comino") || name.contains("perejil") || name.contains("albahaca") || name.contains("azucar") || name.contains("canela") || name.contains("curcuma") || name.contains("pimenton") || name.contains("aji")) return "Condimentos";
        if (name.contains("manzana") || name.contains("limon") || name.contains("naranja") || name.contains("platano") || name.contains("frutilla") || name.contains("fresa") || name.contains("durazno") || name.contains("palta") || name.contains("uva") || name.contains("pera") || name.contains("pina") || name.contains("mango")) return "Frutas";
        return "Despensa";
    }

    private String inferUnit(String name) {
        if (name.contains("aceite") || name.contains("leche") || name.contains("agua") || name.contains("vino") || name.contains("vinagre") || name.contains("caldo")) return "ml";
        if (name.contains("huevo") || name.contains("limon") || name.contains("diente") || name.contains("cebolla") || name.contains("tomate") || name.contains("zanahoria") || name.contains("pimiento")) return "unidad";
        if (name.contains("sal") || name.contains("pimienta") || name.contains("oregano") || name.contains("comino") || name.contains("canela")) return "pizca";
        return "gramos";
    }
}
