package com.smartcookia.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Manejador de Archivos Estáticos (HTML, CSS, JS, imágenes).
 * Busca recursos en el sistema de archivos local o dentro del JAR/Classpath.
 */
public class StaticFileHandler implements HttpHandler {

    private final String staticDir;

    public StaticFileHandler(String staticDir) {
        this.staticDir = staticDir;
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        if (path.equals("/") || path.isEmpty()) {
            path = "/index.html";
        }

        // Sanitización para prevenir directory traversal
        path = path.replace("..", "");

        byte[] content = loadResource(path);
        if (content == null && !path.endsWith(".html") && !path.contains(".")) {
            // SPA fallback
            content = loadResource("/index.html");
            path = "/index.html";
        }

        if (content == null) {
            String notFound = "<h1>404 Recurso No Encontrado</h1><p>El archivo solicitado no existe en SmartcookIA.</p>";
            byte[] notFoundBytes = notFound.getBytes();
            exchange.getResponseHeaders().set("Content-Type", "text/html; charset=UTF-8");
            exchange.sendResponseHeaders(404, notFoundBytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(notFoundBytes);
            }
            return;
        }

        String mimeType = getMimeType(path);
        exchange.getResponseHeaders().set("Content-Type", mimeType);
        exchange.getResponseHeaders().set("Cache-Control", "no-cache, no-store, must-revalidate");
        exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        exchange.getResponseHeaders().set("X-Frame-Options", "SAMEORIGIN");
        exchange.getResponseHeaders().set("Referrer-Policy", "strict-origin-when-cross-origin");
        exchange.getResponseHeaders().set("X-XSS-Protection", "1; mode=block");
        exchange.sendResponseHeaders(200, content.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(content);
        }
    }

    private byte[] loadResource(String path) {
        try {
            // 1. Intentar cargar desde el sistema de archivos local
            Path localPath = Paths.get(staticDir, path);
            if (Files.exists(localPath) && !Files.isDirectory(localPath)) {
                return Files.readAllBytes(localPath);
            }

            // 2. Intentar cargar alternativo relativo a raíz del proyecto
            File fallback = new File("src/main/resources/static" + path);
            if (fallback.exists() && !fallback.isDirectory()) {
                return Files.readAllBytes(fallback.toPath());
            }

            // 3. Intentar desde Classpath
            try (InputStream is = getClass().getResourceAsStream("/static" + path)) {
                if (is != null) {
                    return is.readAllBytes();
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String getMimeType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html; charset=UTF-8";
        if (lower.endsWith(".css")) return "text/css; charset=UTF-8";
        if (lower.endsWith(".js")) return "application/javascript; charset=UTF-8";
        if (lower.endsWith(".json")) return "application/json; charset=UTF-8";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }
}
