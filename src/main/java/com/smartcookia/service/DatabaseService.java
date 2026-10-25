package com.smartcookia.service;

import com.smartcookia.model.Category;
import com.smartcookia.model.Ingredient;
import com.smartcookia.model.Recipe;
import com.smartcookia.server.JsonUtil;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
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

        sql.append("SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, ");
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

        sql.append("SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, ");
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

        String sql = "SELECT r.id, r.title, r.description, r.image_url, r.servings, r.total_minutes, r.difficulty, r.language, " +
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

    /**
     * Extrae los ingredientes más frecuentes de recetas en español directamente desde
     * la tabla ingredient_normalized para nutrir "Mi Despensa".
     */
    public List<Ingredient> getPantryIngredients(String catalog) {
        List<Ingredient> list = new ArrayList<>();
        String sql = "SELECT TRIM(REPLACE(REPLACE(n.name, 'count de ', ''), 'count ', '')) AS clean_name, count(*) as freq " +
                     "FROM ingredient_normalized n " +
                     "JOIN recipe r ON n.recipe_id = r.id " +
                     "WHERE r.language = 'es' AND length(trim(n.name)) > 2 " +
                     "GROUP BY clean_name " +
                     "ORDER BY freq DESC " +
                     "LIMIT 1000";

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
                        displayName,
                        cat,
                        inferUnit(rawName.toLowerCase())
                ));
            }
        } catch (Exception e) {
            System.err.println("❌ Error al consultar ingredientes de despensa en PostgreSQL: " + e.getMessage());
        }
        return list;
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
        if (name.contains("pollo") || name.contains("carne") || name.contains("cerdo") || name.contains("vacuno") || name.contains("ternera") || name.contains("jamon") || name.contains("pavo")) return "Carnes y Aves";
        if (name.contains("merluza") || name.contains("salmon") || name.contains("atun") || name.contains("bacalao") || name.contains("camaron") || name.contains("pescado") || name.contains("marisco")) return "Pescados y Mariscos";
        if (name.contains("cebolla") || name.contains("tomate") || name.contains("ajo") || name.contains("zanahoria") || name.contains("pimiento") || name.contains("patata") || name.contains("papa") || name.contains("espinaca") || name.contains("lechuga") || name.contains("calabacin")) return "Verduras y Hortalizas";
        if (name.contains("leche") || name.contains("queso") || name.contains("mantequilla") || name.contains("nata") || name.contains("crema") || name.contains("yogur")) return "Lácteos y Huevos";
        if (name.contains("huevo")) return "Lácteos y Huevos";
        if (name.contains("harina") || name.contains("arroz") || name.contains("pasta") || name.contains("fideo") || name.contains("espagueti") || name.contains("pan") || name.contains("lenteja") || name.contains("garbanzo")) return "Pastas, Arroces y Legumbres";
        if (name.contains("aceite") || name.contains("vinagre") || name.contains("sal") || name.contains("pimienta") || name.contains("oregano") || name.contains("comino") || name.contains("perejil") || name.contains("albahaca") || name.contains("azucar")) return "Condimentos, Aceites y Especias";
        if (name.contains("manzana") || name.contains("limon") || name.contains("naranja") || name.contains("platano") || name.contains("frutilla") || name.contains("fresa")) return "Frutas";
        return "Despensa General";
    }

    private String inferUnit(String name) {
        if (name.contains("aceite") || name.contains("leche") || name.contains("agua") || name.contains("vino") || name.contains("vinagre") || name.contains("caldo")) return "ml";
        if (name.contains("huevo") || name.contains("limon") || name.contains("diente") || name.contains("cebolla") || name.contains("tomate") || name.contains("zanahoria") || name.contains("pimiento")) return "unidad";
        if (name.contains("sal") || name.contains("pimienta") || name.contains("oregano") || name.contains("comino") || name.contains("canela")) return "pizca";
        return "gramos";
    }
}
