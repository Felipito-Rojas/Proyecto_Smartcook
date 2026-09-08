package com.smartcookia;

import com.smartcookia.server.SmartCookServer;

import java.awt.Desktop;
import java.io.File;
import java.net.URI;

/**
 * Punto de entrada principal de la aplicación SmartcookIA.
 */
public class Main {

    private static final int DEFAULT_PORT = 8080;

    public static void main(String[] args) {
        int port = DEFAULT_PORT;
        if (args.length > 0) {
            try {
                port = Integer.parseInt(args[0]);
            } catch (NumberFormatException ignored) {}
        }

        // Determinar directorio estático
        String staticPath = "src/main/resources/static";
        File staticFolder = new File(staticPath);
        if (!staticFolder.exists()) {
            staticPath = "./static";
        }

        try {
            SmartCookServer server = new SmartCookServer(port, staticPath);
            server.start();

            // Abrir automáticamente el navegador si está disponible en entorno de escritorio
            if (Desktop.isDesktopSupported() && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
                try {
                    Desktop.getDesktop().browse(new URI("http://localhost:" + port));
                } catch (Exception ignored) {
                }
            }

        } catch (Exception e) {
            System.err.println("❌ Error crítico al iniciar SmartcookIA: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
