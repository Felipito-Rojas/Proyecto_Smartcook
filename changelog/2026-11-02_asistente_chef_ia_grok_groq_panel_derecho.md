# Registro de Cambio: Asistente Conversacional Inteligente «Chef IA» (Groq / Grok API) y Panel Desplegable Derecho

- **Fecha de Implementación:** 2026-11-02
- **Autor / Desarrollador:** Benjamín Fuentes & Felipe Rojas
- **Módulos Involucrados:** `GrokAiService.java`, `ApiHandler.java`, `chef-assistant.js`, `styles.css`, todas las vistas HTML (`index.html`, `filtros.html`, `internacional.html`, `despensa.html`, `recetario.html`, `login.html`).
- **Estado:** ✅ Completado, Verificado en Vivo y Sincronizado en `master`.

---

## 1. Resumen Ejecutivo

Se integró en toda la plataforma un **Asistente Virtual Culinario Inteligente («Chef IA»)** concebido para orientar de manera ágil, concisa y especializada a los usuarios de **SmartcookIA**. El agente está motorizado por la infraestructura de inferencia de ultra baja latencia de **Groq Cloud / xAI** (modelo `openai/gpt-oss-20b` / `grok-2-latest`), respondiendo preguntas clave sobre el **Índice de Dificultad Operativa (IDO)**, la navegación entre catálogos y el cruce algorítmico de ingredientes en la despensa.

---

## 2. Requerimientos Cumplidos

1. **Botón Circular Flotante con Avatar Minimalista:**
   - Ubicación en el margen inferior derecho (`bottom: 28px; right: 28px;`) en todas y cada una de las páginas del sitio.
   - Avatar vectorial SVG de alta definición: silueta facial lisa y completamente neutral (sin ojos, nariz ni boca, diseño minimalista moderno), coronada por un gorro de chef tradicional (*toque blanche*) con pliegues abullonados, ribete dorado y punto de pulso verde en línea.
   - Tooltip flotante al pasar el cursor (`Chef IA • Grok`).

2. **Panel Desplegable Lateral Derecho (Chat Drawer):**
   - Transición fluida que se despliega desde el lateral derecho hacia el interior (`transform: translateX(105%)` a `translateX(0)`).
   - Telón de fondo con desenfoque de cristal (`backdrop-filter: blur(2px)`).
   - Botón de cierre "✕", atajo de teclado con tecla `Esc` y cierre automático al pulsar fuera del panel.

3. **Conversación Efímera por Sesión:**
   - La conversación se mantiene en memoria de sesión activa del navegador (`sessionStorage`), permitiendo al usuario continuar su diálogo mientras navega entre páginas sin perder el hilo conductor.
   - Al cerrar la pestaña o el navegador, la conversación se destruye automáticamente sin dejar rastro en la base de datos relacional.
   - Botón de reinicio manual (↺) en la cabecera para vaciar el historial cuando el usuario lo desee.

4. **Scroll Automático (Scroll Down):**
   - El contenedor de mensajes ejecuta un auto-scroll instantáneo hacia la parte inferior cada vez que se envía una consulta o se recibe una respuesta, acompañado de un indicador animado de tres puntos (*"Chef IA está pensando..."*).

5. **Respuestas Cortas y Delimitación Estricta de Dominio (Guardrails):**
   - Respuestas configuradas para máxima brevedad (2 a 3 párrafos concisos o viñetas directas).
   - **Conocimiento Especializado:** Domina la formulación del IDO, la ponderación del esfuerzo culinario, las diferencias entre el catálogo hispano (16.819 recetas) e internacional (47.903 recetas), y el uso de la despensa.
   - **Guardrail Culinario Estricto:** Si el usuario formula preguntas fuera de contexto (política, noticias, programación general, tareas ajenas a la cocina), el asistente rechaza la consulta cortésmente:
     > *"Como Chef Asistente de SmartcookIA, solo puedo responder preguntas culinarias y ayudarte a navegar por esta plataforma gastronómica."*

---

## 3. Configuración y Credenciales de la API

- **Proveedor Activo:** Groq Cloud Platform (`https://api.groq.com/openai/v1/chat/completions`) con soporte bi-direccional para xAI (`https://api.x.ai/v1/chat/completions`).
- **Modelo en Producción:** `openai/gpt-oss-20b` (tiempo de respuesta inferior a 100 ms).
- **Clave API Asignada (Ofuscada por Seguridad):**
  - Formato registrado: `gsk_MuAvLyPc4KOJ49**********************************DURTTH`
  - La clave fue resguardada localmente en el archivo `.env` y `grok.key`, excluidos del repositorio público mediante `.gitignore`.
- **Panel de Configuración Integrado:** La cabecera del chat cuenta con un botón de engranaje (⚙️) que permite visualizar el estado de la conexión o actualizar la clave en caliente en cualquier momento.

---

## 4. Arquitectura de Archivos

| Componente | Archivo | Responsabilidad |
| :--- | :--- | :--- |
| **Backend Service** | `src/main/java/com/smartcookia/service/GrokAiService.java` | Cliente HTTP asíncrono Java 25, gestión de prompts del sistema, guardrails y fallback local. |
| **Controlador REST** | `src/main/java/com/smartcookia/server/ApiHandler.java` | Expone los endpoints `POST /api/ai/chat`, `GET /api/ai/status` y `POST /api/ai/config`. |
| **Frontend Widget** | `src/main/resources/static/js/chef-assistant.js` | Inyección dinámica del avatar, drawer derecho, gestión de sesión y renderizado de mensajes. |
| **Estilos Globales** | `src/main/resources/static/css/styles.css` | Clases visuales `.chef-floating-btn`, `.chef-chat-drawer`, animaciones y diseño responsive. |
| **Vistas Web** | `index.html`, `filtros.html`, `despensa.html`, `recetario.html`, `internacional.html`, `login.html` | Carga diferida (`defer`) del asistente en todo el sitio. |

