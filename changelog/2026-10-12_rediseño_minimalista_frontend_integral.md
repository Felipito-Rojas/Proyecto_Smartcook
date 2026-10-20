# Registro de Cambios - 12 de Octubre de 2026

## Rediseño Minimalista Integral del Frontend y Posicionamiento Editorial

### 1. Resumen Ejecutivo
Siguiendo las mejores prácticas profesionales de diseño de interfaces web, se llevó a cabo una intervención integral sobre todas las vistas y componentes visuales de SmartcookIA (`index.html`, `filtros.html`, `internacional.html`, `despensa.html`, `login.html`, `styles.css`). Se preservó rigurosamente la identidad cromática del proyecto (tonos cálidos marfil `#FAF7F2`, acentos dorados `#C59B27`, carbón `#181A1D`, terracota `#E05A47` y verde despensa `#2E7D32`), eliminando elementos redundantes, corrigiendo enlaces obsoletos, puliendo microinteracciones y dotando a cada campo y tarjeta de información gastronómica de alto valor práctico.

---

### 2. Diagnóstico y Correcciones Estructurales

#### A. Eliminación de Inconsistencias y Enlaces Huérfanos
- **Hero Slider en `index.html`:** Los botones de llamada a la acción en los slides aún apuntaban a `#recetario` y `#source-filter-section`, secciones que fueron desacopladas del inicio cuando el recetario se trasladó a `filtros.html`. Se actualizaron hacia destinos funcionales directos: `filtros.html`, `despensa.html` e `internacional.html`.
- **Eliminación de Marcado Inerte:** Se removió el modal huérfano `#telemetry-modal` de `index.html`, limpiando el árbol DOM de elementos sin invocación visual.
- **Limpieza de Copys Informales:** El acordeón explicativo de `index.html` presentaba textos preliminares con muletillas informales. Se reescribieron con lenguaje editorial gastronómico profesional y descripciones precisas de las funcionalidades (Filtros Culinarios, Cocina Internacional, Despensa Inteligente y Perfil de Usuario).

#### B. Pulido de Encabezados y Metadatos en `filtros.html`
- **Reemplazo de Eyebrows Técnicos:** Se sustituyó el texto técnico `"CATÁLOGO INDEXADO & SCRAPEADO"` por una presentación de marca gastronómica: `"CATÁLOGO GASTRONÓMICO NACIONAL • MARTITA, GOURMET Y DE REYES"`.
- **Reducción de Sobrecarga Visual:** Se perfeccionó el espaciado del buscador flotante y el conteo de recetas para evitar redundancias de lectura con la barra de herramientas de la cuadrícula.

#### C. Unificación de Pies de Página Institucionales
- Se equiparó el pie de página oficial con los créditos de autoría universitaria (**Benjamín Fuentes & Felipe Rojas • Universidad de Playa Ancha**) en `despensa.html` y `login.html`, logrando un cierre visual armónico y uniforme en las cinco pantallas de la plataforma.

---

### 3. Refinamiento en el Sistema de Diseño CSS (`styles.css`)

#### A. Tarjeta de Receta (`.recipe-card-compact`)
- **Geometría y Elevación:** Radio de esquina unificado a `14px`, borde de `1px solid var(--border-warm)` y sombra contenida (`0 2px 8px rgba(24, 26, 29, 0.04)`), con elevación sutil de `translateY(-3px)` y realce en dorado suave al interactuar.
- **Tipografía Editorial:** Título `.card-title` estilizado con `Playfair Display`, peso 700 y color carbón `#181A1D`, mejorando la legibilidad e impronta gastronómica.
- **Píldoras de Metadatos:** Ajuste de contraste y padding en `.card-meta-pill`, `.diff-easy`, `.diff-medium`, `.diff-hard`, `.card-time-pill` y `.card-steps-pill`.
- **Badge de Fuente (`.card-source-badge`):** Rediseñado con vidrio esmerilado translúcido (`backdrop-filter: blur(8px)`), borde ultrafino y tipografía mayúscula nítida.

#### B. Componentes del Catálogo de Despensa e Ingredientes
- **Tarjetas de Ingrediente (`.picker-ingredient-item`):** Mantienen estados activos diferenciados para ingredientes en casa (`.is-selected-exist`) y compras proyectadas (`.is-selected-pot`), con microanimaciones optimizadas que previenen saltos abruptos.

---

### 4. Sincronización y Despliegue
- Se sincronizaron en caliente todos los recursos estáticos desde `src/main/resources/static/` a `bin/static/`.
- Se liberó el puerto de red `8080` terminando procesos colgados en segundo plano para asegurar el arranque limpio del backend Java sin errores de enlace (`BindException`).
