package com.smartcookia.server;

import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;

/**
 * Servidor Web Embebido para SmartcookIA.
 */
public class SmartCookServer {

    private final int port;
    private final String staticDir;
    private HttpServer server;

    public SmartCookServer(int port, String staticDir) {
        this.port = port;
        this.staticDir = staticDir;
    }

    public void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress(port), 0);
        
        // Rutas API REST
        server.createContext("/api", new ApiHandler());

        // Rutas de archivos estáticos (Frontend SPA)
        server.createContext("/", new StaticFileHandler(staticDir));

        // Thread pool
        server.setExecutor(Executors.newCachedThreadPool());
        server.start();

        System.out.println("===============================================================");
        System.out.println("   🍳 SMARTCOOKIA - ASISTENTE DE COCINA Y RECETAS CASERAS      ");
        System.out.println("===============================================================");
        System.out.println("  - Servidor Activo: http://localhost:" + port);
        System.out.println("  - Usuario Demo: chef_demo / Contraseña: cook1234");
        System.out.println("  - Base de Datos: PostgreSQL (SMARTCOOKIA en localhost:5432) - 100% Nativo");
        System.out.println("  - Presione Ctrl+C para detener el servicio.");
        System.out.println("===============================================================");
    }

    public void stop() {
        if (server != null) {
            server.stop(0);
            System.out.println("Servidor SmartcookIA detenido.");
        }
    }

    public int getPort() {
        return port;
    }
}
