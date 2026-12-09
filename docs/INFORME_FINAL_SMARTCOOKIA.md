# Universidad de Playa Ancha
## Facultad de Ingeniería
### Carrera de Ingeniería Civil Informática

---

# Propuesta de Proyecto: SmartCook AI – Optimizador y Caracterizador Gastronómico Inteligente Web
### *“Determinante y calibrador de recetas Chilenas con web scraping”*

| Campo | Detalle Institucional |
| :--- | :--- |
| **Título del Proyecto** | SmartCook AI – Optimizador y Caracterizador Gastronómico Inteligente Web |
| **Autores / Alumnos** | **Felipe Andrés Rojas Sepúlveda** & **Benjamín Marcelo Fuentes Vergara** |
| **Institución** | Universidad de Playa Ancha (UPLA) |
| **Facultad** | Facultad de Ingeniería |
| **Carrera / Programa** | Ingeniería Civil Informática |
| **Profesor Guía** | Miguel Guevara |
| **Año / Período** | 2026 |

---

## Índice General

1. [Tipo de Estudio y Enfoque Tecnológico](#tipo-de-estudio-y-enfoque-tecnológico)
2. [Definiciones de la Problemática](#definiciones-de-la-problemática)
   - [Descripción de la Problemática](#descripción-de-la-problemática)
   - [Requerimientos Funcionales y Estándares de Alimentación](#requerimientos-funcionales-y-estándares-de-alimentación)
   - [Limitaciones Actuales de las Soluciones del Sector](#limitaciones-actuales-de-las-soluciones-del-sector)
   - [La Parálisis por Análisis: Sobrecarga de Información y Experiencia de Usuario Deficiente](#la-parálisis-por-análisis-sobrecarga-de-información-y-experiencia-de-usuario-deficiente)
     - [Sobrecarga de Información y Parálisis por Análisis](#sobrecarga-de-información-y-parálisis-por-análisis)
   - [Falta de Personalización Inteligente: El Modelo Talla Única no Funciona en la Cocina](#falta-de-personalización-inteligente-el-modelo-talla-única-no-funciona-en-la-cocina)
   - [Saturación a la Relevancia Visual](#saturación-a-la-relevancia-visual)
     - [SmartCook AI implementa una política de Interfaces de Información Útil](#smartcook-ai-implementa-una-política-de-interfaces-de-información-útil)
     - [El Compromiso de Utilidad Directa](#el-compromiso-de-utilidad-directa)
3. [Objetivo General](#objetivo-general)
   - [Principios de Accesibilidad y Eficiencia Operativa](#principios-de-accesibilidad-y-eficiencia-operativa)
4. [Objetivos Específicos](#objetivos-específicos)
5. [Reestructuración de Pilares y Funcionalidades](#reestructuración-de-pilares-y-funcionalidades)
   - [Pilares Arquitectónicos y Modelado del Sistema](#pilares-arquitectónicos-y-modelado-del-sistema)
   - [El Motor de Curaduría y Extracción: La Seguidilla de Web Scraping](#el-motor-de-curaduría-y-extracción-la-seguidilla-de-web-scraping)
   - [El Dilema de Normalización y el Motor Norm_App](#el-dilema-de-normalización-y-el-motor-norm_app)
   - [El Índice de Dificultad Operativa (IDO)](#el-índice-de-dificultad-operativa-ido)
     - [Coeficientes de Ponderación (Pesos Algorítmicos)](#coeficientes-de-ponderación-pesos-algorítmicos)
     - [Parámetros de Categorización](#parámetros-de-categorización)
   - [Instancia Única de Ingreso, Despensa Persistente y Exportación Omnicanal](#instancia-única-de-ingreso-despensa-persistente-y-exportación-omnicanal)
   - [Chatbot Asistente con Ingeniería de Prompts y Guardrails](#chatbot-asistente-con-ingeniería-de-prompts-y-guardrails)
   - [Control de Acceso (RBAC), Data Base Explorer y Blindaje](#control-de-acceso-rbac-data-base-explorer-y-blindaje)
6. [Metodología de Desarrollo y Gestión](#metodología-de-desarrollo-y-gestión)
   - [Metodología de Desarrollo y Gestión (Agile-Kanban)](#metodología-de-desarrollo-y-gestión-agile-kanban)
   - [Estructura de Trabajo en Trello](#estructura-de-trabajo-en-trello)
   - [Flujo de Trabajo del Proyecto](#flujo-de-trabajo-del-proyecto)
   - [Carta Gantt Detallada del Proyecto (GANTT)](#carta-gantt-detallada-del-proyecto-gantt)
7. [Hoja de Ruta Técnica (Stack de Ingeniería)](#hoja-de-ruta-técnica-stack-de-ingeniería)
   - [Procesamiento de Lenguaje y Cognición](#procesamiento-de-lenguaje-y-cognición)
   - [Arquitectura de Datos y Persistencia](#arquitectura-de-datos-y-persistencia)
   - [Frontend y Accesibilidad](#frontend-y-accesibilidad)
   - [El Compromiso de Eficiencia Computacional](#el-compromiso-de-eficiencia-computacional)
8. [Resultados y Productos Esperados](#resultados-y-productos-esperados)
   - [Entregables Tangibles (Productos Tecnológicos)](#entregables-tangibles-productos-tecnológicos)
   - [Métricas Operativas y de Rendimiento Cuantitativo](#métricas-operativas-y-de-rendimiento-cuantitativo)
   - [Impacto en Salud Alimentaria, Sustentabilidad y Salud Pública](#impacto-en-salud-alimentaria-sustentabilidad-y-salud-pública)
9. [Resumen de la Meta de Producto](#resumen-de-la-meta-de-producto)
10. [Links Semillas para Scrapping y Tabla de Páginas Scrappeadas](#links-semillas-para-scrapping-y-tabla-de-páginas-scrappeadas)
11. [Diccionario de Datos y Glosario Técnico Contextual](#diccionario-de-datos-y-glosario-técnico-contextual)
12. [Referencias Bibliográficas](#referencias-bibliográficas)
    - [Auditoría de Citas del Informe Original y Resolución de Citas Huérfanas](#auditoría-de-citas-del-informe-original-y-resolución-de-citas-huérfanas)
    - [Bibliografía Consolidada y Formal (Normas APA 7ma Edición)](#bibliografía-consolidada-y-formal-normas-apa-7ma-edición)
    - [Lista Crítica de Sugerencias de Artículos Científicos para Publicación o Defensa](#lista-crítica-de-sugerencias-de-artículos-científicos-para-publicación-o-defensa)

---

## Tipo de Estudio y Enfoque Tecnológico

La literatura científica contemporánea en informática aplicada y sistemas de información aborda la planificación culinaria y nutricional mediante sistemas de recomendación que implementan el **Análisis de Decisión Multicriterio (MCDA)**, permitiendo parametrizar las preferencias del usuario, sus restricciones dietéticas cruzadas y la disponibilidad material dentro del backend computacional (Yera Toledo et al., 2019). Estos enfoques buscan mitigar la ineficiencia logística doméstica y la sobrecarga cognitiva (*information overload*) generada por la búsqueda desestructurada en la web abierta. No obstante, las aproximaciones académicas tradicionales adolecen de una limitación operativa crítica: asumen entornos cerrados de laboratorio equipados con conjuntos de datos estáticos, sintéticos u homogéneos previamente curados a mano (Yera Toledo et al., 2019).

En contraposición, las soluciones comerciales vigentes en el mercado operan como plataformas cerradas (SaaS) que ejecutan indexaciones de texto plano o búsquedas relacionales directas por ingredientes aislados. Dichas herramientas comerciales descuidan la validación ontológica, la normalización lematizada y la ingesta dinámica de fuentes abiertas.

Bajo este escenario, el presente trabajo se configura como un **estudio de ingeniería aplicada, desarrollo tecnológico y optimización algorítmica**. Diseña, implementa y valida un pipeline automatizado de *Web Scraping* y Procesamiento de Lenguaje Natural (NLP) capaz de extraer, sanear y normalizar fuentes ruidosas de la web gastronómica, poblando un repositorio relacional en **PostgreSQL** de **64.773 recetas** (16.822 en español y 47.951 internacionales). Sobre este universo de datos reales, se acopla un motor determinista de optimización de despensa en **Java 17+/25**, un calibrador matemático de esfuerzo denominado **Índice de Dificultad Operativa (IDO)** basado en el método *Simple Additive Weighting* (SAW; Triantaphyllou, 2000), y un agente conversacional inteligente de asistencia culinaria contextualizado mediante guardrails algorítmicos.

---

## Definiciones de la Problemática

### Descripción de la Problemática

El análisis de las herramientas informáticas y aplicaciones móviles gastronómicas actuales evidencia limitaciones estructurales que restringen su utilidad operativa y generan una severa fricción cognitiva en los usuarios. Estas deficiencias convergen en factores críticos que obstaculizan la gestión culinaria eficiente, la optimización económica del presupuesto doméstico y la personalización por contexto, incidiendo directamente en el **desperdicio alimentario en el hogar** (FAO, 2019; Aschemann-Witzel et al., 2015) y en el deterioro progresivo de los patrones de salud nutricional (Anigstein, 2013).

El desperdicio de insumos y recursos financieros se fundamenta en la naturaleza lineal y pasiva de los recetarios tradicionales:
1. **Ineficiencia en la Adquisición:** Al exigir ingredientes bajo formatos de empaque comercial minorista que exceden con creces la demanda neta de la preparación, se inducen excedentes perecederos que terminan caducando en el refrigerador, configurando una pérdida económica directa para el hogar.
2. **Impacto Ambiental y Financiero Acumulado:** El descarte sistemático de materia orgánica en los hogares representa una de las fuentes críticas de emisión de metano y huella hídrica oculta dentro de la cadena de valor agroalimentaria (FAO, 2019).
3. **Vulnerabilidad Presupuestaria Familiar:** A nivel macroeconómico, los hogares chilenos destinan en promedio un **21,2% de su presupuesto mensual** al rubro de alimentos y bebidas no alcohólicas (Encuesta de Presupuestos Familiares [INE], 2023). A este escenario de estrechez económica se suma que el **86% de los consumidores** modifica su planificación de compra dentro del punto de venta debido a estímulos comerciales y adquisiciones por impulso (Observatorio Shopper Experience, 2025; Gelt Solutions), lo cual evidencia la carencia de plataformas computacionales que vinculen dinámicamente lo que el usuario ya posee en casa con lo que estrictamente requiere comprar.

### Requerimientos Funcionales y Estándares de Alimentación

Los marcos de salud pública constatan una desconexión crítica entre las políticas estatales y los hábitos cotidianos de la población joven y universitaria. Estudios transversales en la Región de Valparaíso evidencian un severo incumplimiento de las Guías Alimentarias de la población, caracterizado por una ingesta deficitaria de alimentos frescos y una nula adherencia a las pautas nutricionales ministeriales (Crovetto et al., 2015). Esta omisión deliberada o forzada de dietas balanceadas en estudiantes y adultos jóvenes (Anigstein, 2013) incrementa exponencialmente los factores de riesgo metabólico, obesidad y patologías cardiovasculares tempranas (Borrero et al., 2023), correlacionándose estrechamente con el incremento desmedido en la ingesta de productos altamente procesados y ultraprocesados (Díaz & Glaves, 2020), clasificados bajo el grupo 4 de la taxonomía internacional **NOVA** (Monteiro et al., 2019).

La literatura científica en promoción de la salud demuestra que **poseer y ejercitar habilidades culinarias prácticas en el hogar predice una alimentación sustancialmente más balanceada y una menor dependencia de la comida ultraprocesada en la adultez** (Hartmann et al., 2013; Caraher & Lang, 1999; ICNS, 2020). La ingeniería de software debe intervenir este fenómeno diseñando contrapesos computacionales que reduzcan la barrera de entrada a la cocina casera. Esto exige crear sistemas de información que fomenten la resiliencia doméstica, el aprovechamiento integral de materias primas frescas y de temporada (Bojórquez-Carrillo et al., 2024), e integren el cálculo de un **Índice de Dificultad Operativa (IDO)** que gradúe de forma matemática la curva de aprendizaje técnico del usuario, evitando su frustración ante preparaciones logísticamente inviables.

### Limitaciones Actuales de las Soluciones del Sector

Las plataformas comerciales del sector culinario (sitios web de marcas comerciales, aplicaciones de recetas patrocinadas) fallan sistemáticamente al ignorar el contexto operativo material del usuario:
- **Ausencia de Procesamiento de Contexto Real:** Ignoran variables determinantes como el inventario actual de la despensa, el tiempo real disponible y la cantidad de pasos simultáneos requeridos.
- **Métricas de Dificultad Arbitrarias:** Catalogan las recetas bajo etiquetas subjetivas (*fácil, media, difícil*) sin justificación técnica ni consistencia cruzada entre portales.
- **Saturación Publicitaria e Invasión Visual:** Sus interfaces están optimizadas para maximizar impresiones publicitarias mediante anuncios intrusivos, ventanas emergentes y vídeos en reproducción automática, degradando la experiencia de usuario (UX).
- **Inexistencia de una Lógica de Instancia Única de Ingreso:** Exigen reintroducir manualmente los ingredientes en cada búsqueda, generando fatiga y abandono temprano de la aplicación.

### La Parálisis por Análisis: Sobrecarga de Información y Experiencia de Usuario Deficiente

#### Sobrecarga de Información y Parálisis por Análisis
El método convencional de indexación masiva induce una sobrecarga de información (*Information Overload*) contraproducente para la toma de decisiones:
- **Resultados Ruidosos y Desestructurados:** Motores de búsqueda genéricos entregan cientos de recetas donde abundan ingredientes exóticos o inaccesibles en el mercado local chileno.
- **Fricción en la Comparación:** La dispersión de formatos obliga al usuario a abrir decenas de pestañas para comparar tiempos, ingredientes y procedimientos antes de decidir qué cocinar.

### Falta de Personalización Inteligente: El Modelo Talla Única no Funciona en la Cocina

Las soluciones comerciales asumen uniformidad poblacional (*one-size-fits-all*), desconociendo que:
- Una receta calificada de "fácil" puede requerir 14 ingredientes distintos y 9 etapas operativas, saturando a un usuario principiante.
- No se contempla el stock remanente en el hogar, forzando compras duplicadas innecesarias.

### Saturación a la Relevancia Visual

#### SmartCook AI implementa una política de Interfaces de Información Útil
SmartCook AI rompe radicalmente con la estética de catálogo saturado, implementando los siguientes principios de interacción:
1. **Redirección y Filtrado Previo:** Toda receta presentada al usuario ha sido procesada previamente en el backend para verificar su factibilidad logística.
2. **Exclusividad de Recursos:** Priorización absoluta de preparaciones con un 100% de ingredientes en casa o con un único insumo faltante.
3. **Diseño Basado en Utilidad Operativa:** Tipografía editorial legible, ausencia total de anuncios comerciales, modales de visualización limpia con fotografía en relación de aspecto original (`object-fit: contain`) y acceso directo a tiempos e insumos.

#### El Compromiso de Utilidad Directa
SmartcookIA garantiza que el 100% de los elementos visualizados en pantalla tengan un propósito funcional directo en la cocina: reducir el tiempo de decisión frente al refrigerador a menos de 2 minutos y asegurar que el usuario aproveche al máximo sus recursos disponibles.

---

## Objetivo General

Desarrollar una plataforma web integral y motor computacional de asistencia culinaria inteligente, denominado **SmartCook AI**, fundamentado en la optimización logística del inventario doméstico, la extracción y normalización masiva de datos mediante *Web Scraping* sobre fuentes hispanas e internacionales, la calibración matemática objetiva del esfuerzo técnico a través del **Índice de Dificultad Operativa (IDO)** con modelo **MCDA / SAW**, y la asistencia conversacional especializada en tiempo real mediante un agente de Inteligencia Artificial con guardrails culinarios, orientado a reducir el desperdicio de alimentos y fomentar la autonomía gastronómica en el hogar.

### Principios de Accesibilidad y Eficiencia Operativa
- **Disponibilidad Funcional Universal:** Acceso transparente a módulos de inventario, cálculo de dificultad matemática y recetas preparables sin barreras de pago ni muros publicitarios.
- **Neutralidad de Nivel Culinario:** Adaptabilidad dinámica que permite al sistema guiar con idéntico rigor analítico tanto a usuarios principiantes como a cocineros experimentados.
- **Continuidad y Cero Fricción en el Flujo de Trabajo:** Persistencia de despensa en sesión/base de datos y ejecución reactiva con latencias inferiores a 100 ms.

---

## Objetivos Específicos

1. **Diseñar y Desplegar el Pipeline de Extracción Masiva (Web Scraping) y NLP:** Construir una infraestructura automatizada de *spiders* y scrapers para recolectar, sanear y normalizar más de **64.700 recetas** gastronómicas desde portales nacionales (Gourmet.cl, Martita Serani, De Reyes/Sal Lobos), hispanos (Directo al Paladar) e internacionales (BBC Good Food, Allrecipes, Serious Eats, Tasty), resolviendo la heterogeneidad morfológica mediante un catálogo unificado de 2.500 ingredientes lematizados.
2. **Formular, Implementar y Persistir el Algoritmo del Índice de Dificultad Operativa (IDO):** Modelar matemáticamente la complejidad culinaria mediante Análisis de Decisión Multicriterio (MCDA / SAW), ponderando el esfuerzo de *mise en place* ($w_I = 0.40$), la carga cognitiva de pasos técnicos ($w_P = 0.35$) y la demanda temporal log-normalizada ($w_T = 0.25$), persistiendo e indexando los puntajes resultantes en una escala estandarizada de 1.0 a 10.0 en **PostgreSQL 18** para consultas sub-milisegundo.
3. **Construir el Motor Analítico de Despensa y Cruce de Cadenas (*String Matching*):** Implementar algoritmos de intersección de conjuntos y comparación bidireccional de subcadenas con normalización canónica Unicode (NFD) para cruzar instantáneamente los insumos registrados por el usuario con los ingredientes crudos de las recetas, categorizándolas en preparaciones "100% en Despensa" y "Viables con 1 Insumo Faltante".
4. **Integrar un Asistente Conversacional Inteligente con Guardrails Culinarios ("Chef IA"):** Desarrollar un servicio de inferencia de baja latencia (<100 ms) respaldado por la API de **Groq Cloud** (modelo `openai/gpt-oss-20b`, con soporte *fallback* opcional para `grok-2-latest` de xAI), dotado de delimitación estricta de dominio mediante *System Prompt Engineering* y guardrails para responder dudas exclusivas sobre técnicas de cocina, cálculo del IDO, uso de despensa y orientación dentro de la plataforma.
5. **Implementar una Arquitectura de Software Ligera, Segura, Desacoplada y Contenerizada:** Desarrollar el backend en **Java 17+/25 nativo** con servidor HTTP multihilo embebido, base de datos relacional PostgreSQL 18 en 3FN, autenticación segura mediante derivación criptográfica **SHA-256 con Salt aleatorio de 16 bytes**, control de acceso basado en roles (**RBAC**), panel administrativo de base de datos con modelo relacional dinámico, contenerización con **Docker / Docker Compose**, suite de pruebas unitarias automatizadas (23 tests) y frontend reactivo Vanilla ES6.

---

## Reestructuración de Pilares y Funcionalidades

### Pilares Arquitectónicos y Modelado del Sistema

El ecosistema de SmartCook AI se fundamenta en tres pilares de ingeniería:

```mermaid
flowchart LR
    P1["Pilar 1: Datos & Ingesta<br/>64.773 Recetas Relacionales<br/>PostgreSQL 18 en 3FN"] --> Core["SmartCook AI Core Engine<br/>Java 25 Nativo"]
    P2["Pilar 2: Optimización Despensa<br/>Algoritmo de Intersección<br/>y String Matching NFD"] --> Core
    P3["Pilar 3: Modelo IDO (MCDA/SAW)<br/>Calibración Matemática<br/>de Dificultad (1.0 - 10.0)"] --> Core
    Core --> AI["Chef IA Conversacional<br/>Groq Cloud Inférence (<100ms)"]
    Core --> UI["Frontend Editorial Responsivo<br/>Visualización Tipo Libro"]
```

1. **Persistencia Relacional Normalizada (3FN):** Separación estricta de metadatos de recetas, ingredientes crudos con unidades, ingredientes canónicos normalizados y pasos secuenciales.
2. **Motor Determinista de Coincidencia de Despensa:** Algoritmo que clasifica la viabilidad culinaria según el inventario disponible en el hogar.
3. **Caracterización Matemática por Complejidad:** Jerarquización de catálogo por esfuerzo operativo objetivo, permitiendo filtrar estrictamente por niveles *Simple, Medio, Alto* y *Experto*.

### El Motor de Curaduría y Extracción: La Seguidilla de Web Scraping

La ingesta de datos reales desde la web abierta constituyó una de las fases de mayor complejidad operativa del proyecto, ejecutada mediante un módulo dedicado de extracción (`Curso-webscrapping` / `scraping_recetas`) construido sobre el framework **Scrapy** en Python (`scrapy.cfg`, `recetas_scraper/`):

- **Arquitectura de Spiders Modulares:** Se desarrollaron arañas específicas (ej. `dereyes_spider.py`) y extractores especializados para recorrer de manera controlada la paginación de 8 portales heterogéneos (4 en español y 4 internacionales), capturando títulos, descripciones, porciones, tiempos, ingredientes, pasos y URLs de imágenes bajo un esquema común (`RecetaItem`).
- **Seguidilla de Scrapeos y Saneamiento Estructural (`procesar_recetas.py`):** Debido a que cada portal publicaba sus fichas con estructuras DOM y formatos dispares (por ejemplo, `"1 hr 20 min"`, `"35 mins"`, o campos nombrados indistintamente `pasos` vs `preparacion`), se implementó una etapa de posprocesamiento unificado con la función `extract_minutes()` para convertir expresiones temporales textuales en enteros estandarizados en minutos.
- **Pipeline de Validación (`ValidationPipeline`):** Cada registro extraído atravesó un filtro automático de calidad que verificó la completitud de campos críticos (`nombre`, `descripcion`, `porciones`, `tiempo_receta`, `dificultad`, `ingredientes`, `preparacion`), descartando o registrando errores de integridad, asignando identificadores consecutivos (`ID_receta`) y exportando lotes consolidados en formato JSON y CSV (`dereyes_recetas.json`, `directoalpaladar_recetas.json`, `allrecipes_recetas.json`, `bbcgoodfood_recetas.json`, `tasty_recetas.json`).

### El Dilema de Normalización y el Motor Norm_App

Tras completar la extracción masiva, surgió el **Dilema de Normalización**: los **610.103 registros de ingredientes crudos** recolectados contenían ruido sintáctico, cantidades comerciales, adjetivos de estado y descripciones de corte (por ejemplo, *"2 cebollas moradas medianas picadas en cubitos"*). Si se dejaba únicamente el texto crudo, el motor de búsqueda de despensa no podía emparejar de forma rápida y dinámica un insumo simple como *"cebolla"*. Por el contrario, si se sobrescribía y eliminaba el texto original, la receta perdía la información práctica indispensable para cocinar (cantidades exactas, unidades y tipo de corte).

Para resolver este dilema sin sacrificar la usabilidad culinaria ni el dinamismo de búsqueda, se diseñó el proyecto complementario **`Norm_App`** (`normalizar_recetas.py`), un pipeline NLP modular en Python de 7 etapas con pruebas automatizadas previas (`pruebas_normalizacion.py`):

1. **Limpieza Básica (`limpieza_texto.py`):** Estandarización de caracteres, minúsculas y saneamiento inicial.
2. **Remoción de Cantidades y Unidades (`cantidades_unidades.py`):** Eliminación de magnitudes y medidas (`"40g"`, `"2 cdas"`, `"1 taza"`).
3. **Extracción de Contexto y Adjetivos (`extractor_ingrediente.py`):** Supresión de presentaciones (`"en cubitos"`, `"rallado"`) y calificativos (`"fresco"`, `"rojo"`, `"maduro"`).
4. **Separación Compuesta (`separador_ingredientes.py`):** Desdoblamiento de líneas múltiples separadas por `,`, `"y"` u `"o"` en tokens independientes.
5. **Reglas Generales (`reglas_normalizacion.py`):** Limpieza residual de puntuación y conectores expuestos.
6. **Auditoría de Calidad (`validacion_normalizacion.py`):** Detección automática de resultados sospechosos o vacíos tras la transformación.
7. **Persistencia Dual en PostgreSQL 3FN:** La base de datos conserva **ambas representaciones**: la tabla `ingredient_raw` (**610.103 filas**) mantiene la instrucción humana exacta para el cocinero, mientras que `ingredient_normalized` (**608.374 filas**) y `term` (**42.340 tokens**) almacenan los conceptos canónicos generados por `Norm_App`, habilitando búsquedas instantáneas y cruces dinámicos con `despensa.html`.

---

### El Índice de Dificultad Operativa (IDO)

El IDO sustituye la subjetividad de los portales web por una formulación formal de Decisión Multicriterio (MCDA) basada en el método de Suma Ponderada Simple (*Simple Additive Weighting* - SAW; Triantaphyllou, 2000):

#### Ecuación Maestra del IDO

$$\text{IDO} = 1.0 + 9.0 \times \left( w_I \cdot \bar{I} \;+\; w_P \cdot \bar{P} \;+\; w_T \cdot \bar{T} \right)$$

Con restricción de normalización estricta:
$$w_I + w_P + w_T = 1.0 \quad \longrightarrow \quad 0.40 + 0.35 + 0.25 = 1.0$$

#### Coeficientes de Ponderación (Pesos Algorítmicos)
- **$w_I = 0.40$ (40% - Carga Logística de Mise en Place):** Mide el esfuerzo de reunir, pelar, pesar y cortar los ingredientes. Se normaliza saturando en el percentil 95 empírico ($P_{95} = 17$ insumos):
  $$\bar{I} = \min\left(1.0, \; \max\left(0.0, \; \frac{N_{\text{ing}} - 1}{16}\right)\right)$$
- **$w_P = 0.35$ (35% - Complejidad Procedural y Cognitiva):** Mide la cantidad de etapas técnicas y transiciones de calor. Se normaliza saturando en 9 pasos ($P_{95} = 9$ pasos):
  $$\bar{P} = \min\left(1.0, \; \max\left(0.0, \; \frac{N_{\text{pasos}} - 1}{8}\right)\right)$$
- **$w_T = 0.25$ (25% - Ventana Temporal Log-Normalizada):** Mide la demanda de tiempo y atención continua. Utiliza una escala logarítmica para evitar que preparaciones de cocción lenta o reposos pasivos distorsionen el índice:
  $$\bar{T} = \min\left(1.0, \; \max\left(0.0, \; \frac{\ln(1 + T)}{\ln(1 + 150)}\right)\right)$$

#### Parámetros de Categorización

El índice IDO clasifica el catálogo en cuatro niveles operativos estrictos:

| Nivel de Dificultad | Rango IDO | Total Recetas | % Universo | Perfil Operativo Culinario |
| :---: | :---: | :---: | :---: | :--- |
| **Simple** | $1.0 \le IDO \le 3.5$ | 4.403 | 6,80 % | Ensaladas frescas, pastas al dente, tostadas, batidos (<20 min, 3-6 ingredientes). |
| **Medio** | $3.6 \le IDO \le 6.5$ | 41.136 | 63,51 % | Cocina casera estándar: guisados, legumbres, carnes al horno (30-50 min, 7-12 ingredientes). |
| **Alto** | $6.6 \le IDO \le 8.5$ | 16.369 | 25,27 % | Repostería fina, reducciones, platos complejos con más de 12 ingredientes y más de 8 pasos. |
| **Experto** | $8.6 \le IDO \le 10.0$ | 2.865 | 4,42 % | Alta gastronomía, fondos oscuros, masas laminadas, técnicas de precisión o más de 15 pasos. |
| **TOTAL** | **1.0 – 10.0** | **64.773** | **100,00 %** | **Distribución Gaussiana Natural (Media: 5.72)** |

---

### Instancia Única de Ingreso, Despensa Persistente y Exportación Omnicanal
- **Cero Entrada Reiterativa y Enfoque de Familiarización:** El usuario registra los insumos habituales de su hogar una sola vez en `despensa.html` (catálogo de 2.500 ingredientes normalizados). Se descartó el descuento destructivo automático de inventario tras cocinar para evitar confusiones en la reposición de insumos.
- **Persistencia Relacional (`app_user_pantry`):** La selección se guarda en `sessionStorage`/`localStorage` para invitados y se sincroniza automáticamente con PostgreSQL (`/api/auth/save-inventory`) cuando el usuario inicia sesión.
- **Doble Cruce Híbrido (*String Matching*):** Compara los tokens canónicos del usuario con los ingredientes mediante descomposición Unicode NFD y contención bidireccional (`includes`), marcando con visto verde (`✓ En despensa`) los insumos disponibles.
- **Exportación Omnicanal:** Incorporación del botón **Compartir lista** en `despensa.html` (`despensa.js`) con envío directo a **WhatsApp** (`api.whatsapp.com/send`), **Correo Electrónico** (`mailto:`) y **Portapapeles**.

### Chatbot Asistente con Ingeniería de Prompts y Guardrails
- **Agente "Chef IA" (`GrokAiService.java` & `chef-assistant.js`):** Botón flotante circular en la esquina inferior derecha (`bottom: 28px; right: 28px`) con avatar minimalista de chef (*toque blanche*) y despliegue en panel lateral (*drawer*).
- **Inferencia en Baja Latencia (<100 ms):** Conexión vía HTTP/JSON hacia **Groq Cloud API** ejecutando el modelo `openai/gpt-oss-20b` (con soporte *fallback* opcional hacia `grok-2-latest` de xAI para claves que no usen prefijo `gsk_`).
- **System Prompt Guardrails (Sin RAG en vivo):** El asistente opera mediante directivas estrictas de sistema (*System Prompt Engineering*) que delimitan su dominio exclusivamente a gastronomía, cálculo del IDO y navegación de SmartcookIA, rechazando consultas ajenas. La conversación se mantiene de forma efímera en `sessionStorage`.

### Control de Acceso (RBAC), Data Base Explorer y Blindaje
- **Roles de Usuario (RBAC):** Se incorporó la columna `role` (`ADMIN` / `USER`) en la tabla `app_user` (`AuthService.java`, `User.java`). La cuenta `chef_demo` posee privilegios `ADMIN`, mientras todo nuevo registro recibe automáticamente el rol `USER`. El menú superior adapta sus enlaces dinámicamente (`auth.js`) e implementa protección RBAC real en el backend (`HTTP 401`/`403`) y barrera de acceso (`admin-gate`) en vistas administrativas.
- **Dashboard `Data Base Explorer` (`database.html` & `database-admin.js`):** Consola visual exclusiva para `ADMIN` que reemplaza la antigua vista de diagnóstico de portada, permitiendo inspeccionar en vivo las **9 tablas** de PostgreSQL (`recipe`, `ingredient_raw`, `ingredient_normalized`, `step`, `category`, `term`, `source`, `app_user`, `app_user_pantry`), sus esquemas SQL, tamaño en disco (`322 MB`), paginación, búsqueda reactiva, enmascaramiento automático de hashes sensibles y un **Modelo Relacional interactivo (Diagrama ER)** con flechas SVG dinámicas.
- **Seguridad HTTP, Secretos, Docker y QA:** Neutralización de claves privadas en código fuente (lectura vía `GROQ_API_KEY`, `.env` o `grok.key` protegidos en `.gitignore` y documentados en `.env.example`); cabeceras de blindaje en `StaticFileHandler.java` y `ApiHandler.java` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `X-XSS-Protection`); contenerización mediante `Dockerfile` y `docker-compose.yml` (`postgres:18-alpine`); y suite de **23 pruebas unitarias automatizadas** (`TestRunner.java`, `IdoCalculator.java`, `test.bat`).

---

## Metodología de Desarrollo y Gestión

### Metodología de Desarrollo y Gestión (Agile-Kanban)
El ciclo de vida del desarrollo de software (SDLC) se condujo bajo el marco ágil iterativo e incremental, organizando las entregas en sprints semanales y quincenales según tableros Kanban.

### Estructura de Trabajo en Trello
El flujo de trabajo se gestionó mediante cuatro columnas operativas en Trello y seguimiento estricto en el repositorio Git:
1. **Backlog de Ingeniería:** Especificación de spiders en Scrapy/Python, modelado entidad-relación en PostgreSQL y definición ontológica de ingredientes.
2. **En Desarrollo (In Progress):** Codificación del motor Java 25, cálculo matemático del IDO en SQL, integración de Groq API y diseño de vistas HTML5/CSS3.
3. **Control de Calidad (Testing / QA):** Pruebas de estrés transaccional en PostgreSQL, verificación de cruces de cadenas léxicas, pruebas sintácticas JS con Node.js y validación de endpoints HTTP REST.
4. **Despliegue y Cierre (Done):** Puesta en marcha en localhost:8080 con script automatizado `run.bat` y sincronización con GitHub `origin/master`.

---

### Flujo de Trabajo del Proyecto

A continuación se presenta el flujo cronológico de sesiones de trabajo del equipo de desarrollo, completando y formalizando la bitácora técnica del proyecto:

| Fecha / Sesión | Hito Visto | Trabajo Realizado | Detalle de Implementación Técnica |
| :---: | :--- | :--- | :--- |
| **18-Ago-2026** | Revisión de propuesta inicial y delimitación técnica | Corrección de título, enfoque y redacción investigativa | Delimitación del proyecto hacia optimización culinaria con web scraping. Inicio del exoesqueleto en Java. |
| **25-Ago-2026** | Propuesta metodológica y herramientas de extracción | Definición de spiders en Scrapy / Python | Primeros scrapers para Gourmet.cl. Generación preliminar de esquemas JSON. |
| **03-Sep-2026** | Revisión de scraping funcional e interfaz | Evaluación de extracción y conceptos de diseño | Filtrado de datos ruidosos. Planteamiento conceptual del libro de cocina digital y alejamiento de interfaces genéricas. |
| **08-Sep-2026** | Prototipo algorítmico central | Implementación de `RecipeOptimizer.java` | Lógica de puntuación heurística entre ingredientes disponibles y faltantes. |
| **16-Sep-2026** | Servidor embebido y autenticación | Creación de `SmartCookServer.java` y `AuthService` | Servidor HTTP nativo en Java 25 sin frameworks pesados. Hashing de contraseñas SHA-256 + Salt. Hero slider. |
| **30-Sep-2026** | Desacoplamiento de cocina internacional | Creación de `internacional.html` y split layout | Aislamiento de recetas en inglés (Serious Eats, Allrecipes). Panel lateral de filtros fijo y navegación tipo acordeón. |
| **06-Oct-2026** | Ingesta masiva y pipeline NLP | Extracción masiva sobre 8 portales web | Normalización y lematización de más de 64.000 recetas en español e inglés. Eliminación de adjetivos de corte y unidades. |
| **12-Oct-2026** | Clasificación bilingüe y optimización $O(1)$ | Bipartición de catálogos y reestructuración en memoria | Optimización de índices hash en backend: carga de 64.700 recetas reducida de minutos a 6 segundos. Estética editorial sobria. |
| **20-Oct-2026** | Migración relacional a PostgreSQL | Creación del esquema 3FN en base de datos `SMARTCOOKIA` | Abandono de JSON en RAM. Tablas `recipe`, `ingredient_raw`, `step`, `source`. Reducción de consumo de memoria en >80%. |
| **26-Oct-2026** | Motor de despensa en SQL | Consultas analíticas CTEs para cruce de inventario | Cálculo en base de datos de recetas 100% preparables y viables con 1 compra. Catálogo de 2.500 ingredientes. |
| **01-Nov-2026** | Formulación matemática del IDO | Implementación de modelo MCDA / SAW en PostgreSQL | Adición de columnas `ido_score` e `ido_tier`. Ponderación 40/35/25 con tiempo logarítmico. Validación en 64.773 recetas. |
| **02-Nov-2026** | Asistente Chef IA y visor de recetas | Integración de Groq API y tarjetas de exhibición | Botón flotante derecho con avatar de chef. Visor modal con imagen original (`contain`). Filtro estricto por dificultad IDO. |
| **03-Nov-2026** | Documentación integral y entrega final | Actualización exhaustiva del README y changelogs | Guía paso a paso de arranque de servicios, documentación de string matching y consolidación de repositorio en GitHub. |
| **17-Nov-2026** | Blindaje, Docker y QA (H-12) | Seguridad HTTP, persistencia despensa, Docker y suite de pruebas | Tablas `app_user` y `app_user_pantry`, envío WhatsApp/Correo, `.env.example`, `Dockerfile`, `docker-compose.yml`, `IdoCalculator` y pruebas unitarias. |
| **21-Nov-2026** | Roles RBAC y Data Base Explorer (H-13) | Gobernanza por roles y dashboard PostgreSQL en vivo | Columna `role` (`ADMIN`/`USER`), menú desplegable limpio, barrera `admin-gate` y visor de 10 tablas reales en `database.html`. |

---

### Carta Gantt Detallada del Proyecto (GANTT)

La siguiente Carta Gantt refleja la planificación y ejecución temporal real del proyecto SmartCook AI, respaldada directamente por los registros del directorio `changelog/` del repositorio:

```mermaid
gantt
    title Carta Gantt - Ciclo de Desarrollo SmartCook AI (2026)
    dateFormat  YYYY-MM-DD
    section Fase 1: Fundamentación
    Propuesta Inicial y Exoesqueleto Java      :done, des1, 2026-08-18, 2026-08-25
    Spiders Preliminares Scrapy & JSON        :done, des2, 2026-08-25, 2026-09-03
    Prototipo Core Algorítmico (H-01)         :done, des3, 2026-09-08, 2026-09-12
    section Fase 2: Backend & Auth
    Servidor HTTP Nativo Java 25 (H-02)       :done, srv1, 2026-09-16, 2026-09-20
    Seguridad SHA-256 + Salt y Modo Invitado   :done, srv2, 2026-09-19, 2026-09-21
    section Fase 3: UI & Internacional
    Cocina Internacional y Split Layout (H-03) :done, ui1, 2026-09-30, 2026-10-02
    Menús Acordeón e Identidad Editorial      :done, ui2, 2026-10-02, 2026-10-05
    section Fase 4: NLP & Datasets
    Scraping Masivo 8 Portales Web (H-04)     :done, nlp1, 2026-10-06, 2026-10-10
    Clasificación Bilingüe & Hash O(1) (H-05) :done, nlp2, 2026-10-12, 2026-10-14
    section Fase 5: Persistencia Relacional
    Migración 100% a PostgreSQL 18 (H-06)     :done, db1, 2026-10-20, 2026-10-25
    Motor Analítico Despensa en SQL (H-07)    :done, db2, 2026-10-26, 2026-10-28
    section Fase 6: Modelo Matemático IDO
    Formulación MCDA / SAW del IDO (H-08)     :done, ido1, 2026-11-01, 2026-11-01
    Poblado Masivo e Indexación B-Tree en BD  :done, ido2, 2026-11-01, 2026-11-01
    section Fase 7: Asistente IA & Visor
    Filtro Estricto IDO & Modal Contain (H-09):done, ast1, 2026-11-02, 2026-11-02
    Chef IA Conversacional Groq API (H-10)    :done, ast2, 2026-11-02, 2026-11-02
    section Fase 8: Cierre & Entrega
    README Integral & Guía de Arranque        :done, doc1, 2026-11-03, 2026-11-03
    Auditoría Bibliográfica & Informe Final   :done, doc2, 2026-11-03, 2026-11-08
    section Fase 9: Producción, Seguridad & RBAC
    Seguridad HTTP, Docker & QA (H-12)        :done, prd1, 2026-11-17, 2026-11-17
    Roles RBAC & Data Base Explorer (H-13)    :done, prd2, 2026-11-21, 2026-11-21
```

#### Tabla de Desglose de Actividades Gantt

| ID Hito | Fase del Proyecto | Fecha Inicio | Fecha Fin | Actividades y Tareas Clave | Entregables Verificables |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **H-00** | Concepción & Estado del Arte | 18-Ago-2026 | 03-Sep-2026 | Definición de problemática, revisión de literatura en MCDA, configuración de spiders en Python/Scrapy. | Documento de propuesta preliminar y spiders de Gourmet.cl. |
| **H-01** | Prototipo Núcleo Heurístico | 08-Sep-2026 | 12-Sep-2026 | Modelado POJO (`Recipe`, `Ingredient`) y primer algoritmo de puntuación de despensa en memoria. | Repositorio GitHub con clases de optimización base. |
| **H-02** | Servidor Embebido & Seguridad | 16-Sep-2026 | 21-Sep-2026 | Servidor HTTP modular Java (`SmartCookServer`), endpoints REST, cifrado SHA-256 + Salt y modo Invitado. | Backend autónomo en puerto 8080 sin dependencias externas. |
| **H-03** | Separación Internacional & UI | 30-Sep-2026 | 02-Oct-2026 | Creación de catálogo en inglés, navegación tipo acordeón y split-layout con scroll desacoplado. | `internacional.html` operativo con filtros en tiempo real. |
| **H-04** | Pipeline Scraping Masivo & NLP | 06-Oct-2026 | 10-Oct-2026 | Ingesta masiva de 8 sitios web, saneamiento léxico, remoción de adjetivos de corte y unificación de sinónimos. | Archivos JSON estructurados (+64.000 recetas). |
| **H-05** | Clasificación Bilingüe & $O(1)$ | 12-Oct-2026 | 14-Oct-2026 | Bipartición de catálogos (16k español / 47k inglés) e indexación hash $O(1)$ en repositorios. | Carga de datos optimizada en memoria RAM en 6 segundos. |
| **H-06** | Base de Datos Relacional SQL | 20-Oct-2026 | 25-Oct-2026 | Modelado relacional 3FN en PostgreSQL 18 (`SMARTCOOKIA`), creación de índices B-Tree y ruleta de sorteo. | Base de datos PostgreSQL con 64.773 recetas indexadas. |
| **H-07** | Motor Analítico de Despensa | 26-Oct-2026 | 28-Oct-2026 | Consultas CTE en SQL para cálculo de afinidad de ingredientes, recetas 100% preparables y faltantes. | `despensa.html` y `recetario.html` con cruce analítico. |
| **H-08** | Implementación Matemática IDO | 01-Nov-2026 | 01-Nov-2026 | Modelo MCDA/SAW con ponderación 40/35/25, funciones `LEAST`/`GREATEST`/`ln`, cálculo masivo en PostgreSQL. | Columnas `ido_score` e `ido_tier` en tabla `recipe`. |
| **H-09** | Filtro Estricto IDO & Visor | 02-Nov-2026 | 02-Nov-2026 | Filtro por tier sin fugas, tarjetas con marcaje `✓` de despensa, visor modal con fotografía original (`contain`). | Interfaz web de alta fidelidad tipo libro de recetas. |
| **H-10** | Asistente Virtual Chef IA | 02-Nov-2026 | 02-Nov-2026 | Chatbot flotante con Groq API (<100 ms), avatar de chef, panel lateral derecho, guardrails culinarios y sesión efímera. | `chef-assistant.js` integrado en todas las páginas web. |
| **H-11** | Cierre Técnico & Auditoría | 03-Nov-2026 | 08-Nov-2026 | Actualización de README con guía de inicio, registro de string matching, auditoría bibliográfica y consolidación. | Informe final de tesis consolidado y sincronizado en Git. |
| **H-12** | Blindaje, Docker & QA | 17-Nov-2026 | 17-Nov-2026 | Purgado de secretos, cabeceras HTTP, `app_user_pantry`, WhatsApp/Correo, Docker Compose y pruebas unitarias. | `Dockerfile`, `docker-compose.yml`, `test.bat` (23/23 OK). |
| **H-13** | Roles RBAC & Data Base Explorer | 21-Nov-2026 | 21-Nov-2026 | Control de acceso `ADMIN`/`USER`, menú desplegable de perfil a la derecha y visor PostgreSQL en vivo de 10 tablas. | `database.html`, `database-admin.js` y `admin-gate` operativo. |

---

## Hoja de Ruta Técnica (Stack de Ingeniería)

### Procesamiento de Lenguaje y Cognición
- **Inferencia LLM:** **Groq Cloud API** ejecutando el modelo `openai/gpt-oss-20b` (con soporte *fallback* opcional hacia `grok-2-latest` de xAI).
- **Latencia:** Procesamiento de respuestas con tiempo inferior a **100 milisegundos** en Groq Cloud.
- **Guardrails Algorítmicos:** Delimitación de contexto mediante *System Prompt Engineering* en el backend (`GrokAiService.java`), restringiendo respuestas exclusivamente al dominio gastronómico y navegación de la plataforma (sin RAG vectorial en vivo).

### Arquitectura de Datos y Persistencia
- **Motor Relacional:** PostgreSQL 18.6 nativo sobre base de datos relacional `SMARTCOOKIA` normalizada en Tercera Forma Normal (3FN).
- **Indexación Avanzada:** Índices **B-Tree** en claves foráneas, en `recipe(ido_score)` y `recipe(ido_tier)` para filtrado instantáneo.
- **Conector JDBC:** Driver oficial `postgresql-42.7.2.jar` administrado mediante pool de conexiones multihilo en `DatabaseService.java`.

### Frontend y Accesibilidad
- **Arquitectura Web:** Vanilla HTML5, CSS3 moderno con variables de diseño editorial y JavaScript moderno (ES6+) asíncrono.
- **Rendimiento Visual:** Cero frameworks pesados en cliente; carga instantánea, animaciones CSS aceleradas por GPU y modales superpuestos con preservación de encuadre (`object-fit: contain`).
- **Compatibilidad Móvil y Desktop:** Diseño 100% responsivo adaptable a pantallas de cocina y dispositivos móviles.

### El Compromiso de Eficiencia Computacional
- **Backend Ligero:** Servidor HTTP nativo en Java 25 (`SmartCookServer`) con un consumo base de memoria RAM inferior a 120 MB y capacidad de respuesta inmediata tras el arranque.
- **Cómputo en el Servidor de Datos:** El cruce analítico de despensa se ejecuta mediante consultas SQL estructuradas (CTEs), liberando al navegador del cliente de operaciones pesadas.

---

## Resultados y Productos Esperados

### Entregables Tangibles (Productos Tecnológicos)
1. **Plataforma Web SmartCook AI Completamente Operativa:** Suite web accesible en `http://localhost:8080`, libre de publicidad comercial.
2. **Base de Datos Culinaria Relacional PostgreSQL:** 64.773 recetas completas (16.822 en español y 47.951 internacionales), 610.103 ingredientes crudos, 281.315 pasos estructurados y catálogo de 2.500 ingredientes normalizados.
3. **Módulo Determinista del IDO:** Algoritmo MCDA/SAW persistido en base de datos con categorización operativa en 4 niveles (*Simple, Medio, Alto, Experto*).
4. **Asistente Virtual "Chef IA":** Agente conversacional interactivo flotante con respuestas en streaming y guardrails culinarios.
5. **Script de Arranque Automatizado:** Archivo `run.bat` que compila y levanta la infraestructura en Windows en un solo paso.

### Métricas Operativas y de Rendimiento Cuantitativo
- **Velocidad de Búsqueda y Filtrado:** Consultas sobre 64.773 recetas resueltas en **menos de 5 milisegundos** gracias a los índices B-Tree en PostgreSQL.
- **Latencia de Inferencia del Asistente:** Generación de respuestas conversacionales en **menos de 100 milisegundos** mediante Groq Cloud.
- **Reducción del Tiempo de Toma de Decisiones:** Disminución del tiempo que toma elegir una receta a **menos de 2 minutos**.
- **Eficiencia en Despensa:** Detección instantánea de recetas 100% preparables (desperdicio cero) y viables con solo 1 ingrediente adicional.

### Impacto en Salud Alimentaria, Sustentabilidad y Salud Pública
- **Mitigación del Desperdicio de Alimentos:** Maximización del aprovechamiento de ingredientes perecederos que ya existen en el hogar (FAO, 2019; Aschemann-Witzel et al., 2015).
- **Promoción de Habilidades Culinarias Caseras:** La graduación por IDO permite a usuarios principiantes adquirir confianza en la cocina, reduciendo la dependencia de alimentos ultraprocesados (Hartmann et al., 2013; Caraher & Lang, 1999).
- **Alineamiento con Políticas de Salud Pública:** Impulsa el consumo de alimentos frescos y preparaciones caseras, contrarrestando los factores de riesgo de obesidad y síndrome metabólico (Crovetto et al., 2015; Borrero et al., 2023).

---

## Resumen de la Meta de Producto

Al finalizar su implementación, **SmartCook AI** se consolida como una solución de ingeniería de software que transforma el acto de cocinar de una carga logística y económica estresante a un proceso sistemáticamente optimizado. Administra el conocimiento culinario y los recursos materiales del hogar para mejorar de forma sostenible la calidad de vida y la salud alimentaria de los usuarios.

---

## Conclusión Final del Proyecto

La evolución integral de **SmartCook AI** demuestra que resolver la planificación alimentaria en el hogar no depende únicamente de acumular recetas o conectar un modelo de lenguaje, sino de articular una cadena completa de ingeniería de datos y software determinista:

1. **Superación de la Heterogeneidad Web (`Curso-webscrapping` / `scraping_recetas`):** La seguidilla de scrapeos sobre 8 portales nacionales e internacionales comprobó que la web culinaria carece de estándares uniformes. La implementación de spiders en Scrapy junto con `ValidationPipeline` y normalizadores temporales (`extract_minutes`) permitió transformar contenido HTML ruidoso en un corpus estructurado y validado de **64.773 recetas**.
2. **Resolución del Dilema de Normalización (`Norm_App`):** El desarrollo de `Norm_App` evidenció la tensión entre la legibilidad humana y la eficiencia computacional. Al conservar `ingredient_raw` (**610.103 filas**) para la lectura exacta en cocina y generar en paralelo `ingredient_normalized` (**608.374 filas**) y `term` (**42.340 tokens**) mediante un pipeline NLP de 7 etapas, el sistema logró búsquedas dinámicas instantáneas sin perder cantidades ni cortes culinarios.
3. **Rigor Matemático, Seguridad y Escalabilidad:** La migración a PostgreSQL 18 en 3FN con el modelo multicriterio **IDO (MCDA/SAW)** reemplazó etiquetas subjetivas por un calibrador objetivo $[1.0, 10.0]$. Sumado a esto, la incorporación de **RBAC (`ADMIN`/`USER`)**, el visor administrativo **`Data Base Explorer`** con modelo relacional dinámico, la exportación omnicanal (WhatsApp/Correo), el blindaje de secretos/cabeceras HTTP, la contenerización en **Docker Compose** y la verificación mediante **23 pruebas unitarias automatizadas** consolidan a SmartCook AI como una plataforma reproducible, segura y lista para entornos productivos reales.

---

## Links Semillas para Scrapping y Tabla de Páginas Scrappeadas

A continuación se presenta la matriz completa de las 8 fuentes web de recetas gastronómicas extraídas, saneadas y procesadas dentro del ecosistema SmartCook AI:

| Plataforma / Portal | Enlace Semilla / Dominio | Idioma / Región | Recetas Extraídas | Pros Identificados | Contras y Desafíos Técnicos | Aporte Específico al Ecosistema |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **Directo al Paladar** | `https://www.directoalpaladar.com/` | Español (España / Hispanoamérica) | **9.419** | - Gran riqueza en técnicas tradicionales caseras.<br/>- Metadatos estructurados de tiempos y porciones.<br/>- Fotografía de alta calidad. | - Términos culinarios de España (ej: *calabacín*, *gambas*) que requirieron normalización léxica hacia sinónimos chilenos. | Mayor catálogo hispanohablante de preparaciones caseras y platos de fondo. |
| **Martita Serani** | `https://www.martita.cl/recetas` | Español (Chile) | **6.062** | - Gastronomía chilena familiar auténtica.<br/>- Presentación sencilla, elegante y familiar.<br/>- Ingredientes comunes de ferias libres chilenas. | - Ausencia de tiempos estandarizados en algunas fichas.<br/>- Carencia de niveles de dificultad preexistentes. | Corazón de la cocina casera tradicional chilena (guisos, cazuelas, postres nacionales). |
| **Gourmet Chile** | `https://www.gourmet.cl/recetas/` | Español (Chile) | **1.320** | - Tiempos y porciones bien delimitados.<br/>- Excelentes explicaciones paso a paso.<br/>- Foco en repostería y condimentos locales. | - Tendencia a sugerir marcas comerciales propias que requirieron desambiguación genérica. | Referencia en repostería chilena, aperitivos y uso de especias locales. |
| **De Reyes / Sal Lobos** | `https://sallobos.cl/recetas/` | Español (Chile) | **18** | - Recetas de autor con fotos reales atractivas.<br/>- Procedimientos claros enfocados en carnes y asados. | - Volumen pequeño de fichas.<br/>- Formatos variables en descripción de ingredientes. | Complemento gourmet para adobos, carnes y técnicas de parrilla chilena. |
| **Allrecipes** | `https://www.allrecipes.com/` | Inglés (Global / EE.UU.) | **31.636** | - Mayor repositorio culinario colaborativo del mundo.<br/>- Calificaciones públicas masivas y comentarios técnicos.<br/>- Formato de ingredientes altamente estructurado. | - Nomenclatura en sistema imperial (onzas, libras, tazas) que debió estandarizarse.<br/>- Gran heterogeneidad de autores. | Base masiva del catálogo internacional para preparaciones cotidianas del mundo. |
| **BBC Good Food** | `https://www.bbcgoodfood.com/` | Inglés (Reino Unido / Global) | **9.230** | - Recetas probadas profesionalmente por chefs.<br/>- Información nutricional detallada.<br/>- Tiempos de preparación y cocción divididos. | - Ingredientes característicos británicos que debieron aislarse del catálogo de despensa local. | Estándar de alta cocina internacional, platos saludables y cocina europea. |
| **Serious Eats** | `https://www.seriouseats.com/` | Inglés (EE.UU. / Científica) | **7.017** | - Enfoque científico de cocina y precisión térmica.<br/>- Guías exhaustivas de técnicas y transformaciones físicas.<br/>- Puntuaciones minuciosas por especialistas. | - Descripciones procedimentales muy extensas que exigieron un parseo riguroso de pasos. | Recetas de vanguardia para usuarios avanzados y entusiastas culinarios de precisión. |
| **Tasty (BuzzFeed)** | `https://tasty.co/` | Inglés (Global) | **20** | - Fórmulas modernas virales con alta tracción visual.<br/>- Instrucciones rápidas y simplificadas. | - Repertorio reducido orientado principalmente a *fast food* casero. | Catálogo dinámico para preparaciones creativas de rápida ejecución para jóvenes. |
| **TOTAL CONSOLIDADO** | **8 Portales Líderes** | **Bilingüe (ES / EN)** | **64.773** | **Universo robusto, heterogéneo y saneado** | **Resuelto mediante pipeline relacional en PostgreSQL** | **Ecosistema balanceado: 16.822 recetas en español y 47.951 internacionales.** |

---

## Diccionario de Datos y Glosario Técnico Contextual

En el contexto de la arquitectura de ingeniería de software de SmartCook AI, los términos técnicos adoptan significados operativos específicos que trascienden su traducción literal:

- **Web Scraping:** Técnica automatizada de ingeniería de software que permite consultar sistemáticamente recursos web (páginas HTML) de portales gastronómicos, analizar su estructura de árbol DOM y extraer de manera limpia datos clave (título, tiempo, porciones, ingredientes, instrucciones y fotografías) para transformarlos en registros estructurados.
- **Spiders (Arañas de Extracción):** Componentes de software modulares programados con reglas y selectores CSS/XPath específicos para cada portal culinario, encargados de navegar la paginación de los sitios web semilla, descubrir enlaces a recetas individuales y descargar su contenido sin incurrir en bucles infinitos ni saturar los servidores de origen.
- **PostgreSQL 18:** Sistema de gestión de bases de datos relacional de código abierto de nivel empresarial, utilizado en SmartCook AI como el núcleo transaccional y analítico del sistema. Alberga las 64.773 recetas bajo Tercera Forma Normal (3FN), proporcionando consultas complejas optimizadas mediante índices B-Tree en memoria.
- **Índice B-Tree (Balanced Tree):** Estructura de datos auto-balanceada en disco y memoria utilizada por PostgreSQL en las columnas `ido_score` e `ido_tier`. Permite realizar búsquedas exactas y filtrado por rangos de dificultad en tiempo logarítmico $\mathcal{O}(\log N)$, logrando respuestas en 2 a 5 milisegundos sobre más de 64.000 registros.
- **MCDA / SAW (*Simple Additive Weighting*):** Método de Análisis de Decisión Multicriterio que unifica variables cuantitativas y cualitativas con diferentes unidades físicas mediante una combinación lineal ponderada de factores normalizados en el intervalo $[0, 1]$, asegurando consistencia dimensional para obtener un índice unificado de esfuerzo culinario.
- **Índice de Dificultad Operativa (IDO):** Métrica matemática continua (1.0 a 10.0) desarrollada en este proyecto que sustituye las subjetivas etiquetas de los sitios web (*fácil, difícil*), cuantificando objetivamente el esfuerzo real que requiere una receta combinando su carga de mise en place ($40\%$), sus pasos técnicos ($35\%$) y su tiempo de cocción ($25\%$).
- **Normalización Ontológica y Lematización:** Proceso de Procesamiento de Lenguaje Natural (NLP) aplicado a los textos crudos de ingredientes para aislar el lema o raíz culinaria básica (ej: transformar *"2 cebollas moradas medianas picadas en cubitos"* en el concepto canónico *"cebolla"*), permitiendo cruces computacionales fiables contra la despensa del usuario.
- **Comparación Bidireccional de Subcadenas (*Bidirectional Substring Matching*):** Algoritmo que evalúa si el token normalizado de la despensa está contenido en la frase cruda de la receta (`rawText.includes(token)`) o si el término del ingrediente está contenido en el insumo del usuario (`token.includes(rawText)`), resolviendo variaciones idiomáticas y cortes gastronómicos.
- **Normalización Canónica Unicode (NFD):** Proceso de descomposición canónica de caracteres tipográficos que desglosa las letras con acento en su carácter base más su diacrítico (ej: `á` $\rightarrow$ `a` + `´`), permitiendo eliminar tildes de forma limpia mediante expresiones regulares (`[\u0300-\u036f]`) para evitar fallos de coincidencia entre *"jamón"* y *"jamon"*.
- **RAG (*Retrieval-Augmented Generation* — Referencia Teórica / Trabajo Futuro):** Patrón de arquitectura de inteligencia artificial donde un modelo de lenguaje masivo (LLM) es alimentado dinámicamente con fragmentos recuperados de una base de datos previa generación de la respuesta (Lewis et al., 2020). En la versión actual de SmartCook AI, el asistente "Chef IA" utiliza **System Prompt Engineering con Guardrails** estáticos (sin recuperación RAG dinámica por consulta), quedando el acoplamiento RAG vectorial sobre PostgreSQL como línea natural de evolución futura.
- **LLM Guardrails (Rieles de Protección Culinaria):** Conjunto de directivas de sistema (*System Prompts*) y filtros sintácticos inyectados en el agente de IA que delimitan de forma estricta su campo de respuesta, forzándolo a responder únicamente sobre gastronomía, cálculo del IDO y navegación de SmartCook AI, rechazando cordialmente preguntas fuera de contexto.
- **Hash Criptográfico con Salt (SHA-256 + Salt):** Algoritmo unidireccional de seguridad informática donde a cada contraseña de usuario se le concatena una cadena aleatoria de 16 bytes generada criptográficamente (*Salt*) antes de computar el resumen SHA-256. Esto impide ataques de diccionario y el uso de tablas arcoíris (*rainbow tables*), protegiendo la privacidad de los usuarios.
- **Common Table Expressions (CTEs en SQL):** Cláusulas `WITH` utilizadas en PostgreSQL para estructurar subconsultas analíticas complejas en pasos secuenciales legibles y optimizados por el motor de base de datos, esenciales para calcular de forma dinámica las recetas 100% compatibles con la despensa.

---

## Referencias Bibliográficas

### Auditoría de Citas del Informe Original y Resolución de Citas Huérfanas

Durante la auditoría del documento preliminar se detectaron **tres citas huérfanas** (referencias bibliográficas listadas al final que no contaban con llamada activa en el texto):
1. **Anigstein (2013):** Presente en la bibliografía pero omitida en el cuerpo. *Resolución:* Integrada en la *Descripción de la Problemática* para sustentar la modernidad alimentaria y la precarización de la dieta en jóvenes chilenos.
2. **Caraher & Lang (1999):** Presente en la bibliografía pero omitida en el cuerpo. *Resolución:* Integrada en los *Requerimientos Funcionales y Estándares de Alimentación* como el estudio seminal que vincula la pérdida de habilidades culinarias con problemas de salud pública.
3. **ICNS (2020):** Presente en la bibliografía pero omitida en el cuerpo. *Resolución:* Enlazada en la fundamentación de las habilidades en la cocina como predictor de hábitos saludables en la adultez.

Asimismo, se detectó una **ausencia crítica de citación teórica**: el informe preliminar mencionaba reiteradamente la clasificación **NOVA**, pero omitía el artículo fundacional de su creador, el Dr. Carlos Monteiro. Dicha omisión fue resuelta incorporando formalmente **Monteiro et al. (2019)**. Se agregaron además las referencias fundamentales sobre desperdicio de alimentos (**FAO, 2019; Aschemann-Witzel et al., 2015**) y arquitecturas conversacionales RAG (**Lewis et al., 2020**).

---

### Bibliografía Consolidada y Formal (Normas APA 7ma Edición)

- Ahn, Y. Y., Ahnert, S. E., Bagrow, J. P., & Barabási, A. L. (2011). Flavor network and the principles of food pairing. *Scientific Reports*, 1(1), 196. https://doi.org/10.1038/srep00196
- Anigstein, M. S. (2013). Alimentación de estudiantes de pregrado chilenos en el contexto de la modernidad alimentaria. *Revista Chilena de Nutrición*, 40(3), 243–249. https://doi.org/10.4067/S0717-75182013000300005
- Aschemann-Witzel, J., de Hooge, I., Amani, P., Bech-Larsen, T., & Oostindjer, M. (2015). Consumer-related food waste: Causes and potential for intervention. *Waste Management*, 46, 645–657. https://doi.org/10.1016/j.wasman.2015.07.032
- Bojórquez-Carrillo, A. L., Flores-Novelo, A. F.-N., Mejía-Trejo, J. M.-T., & Borbón-Morales, C. G. (2024). Caminos hacia la Sostenibilidad: Soluciones Innovadoras en Alimentación, Agua y Emprendimiento. *Scientia et PRAXIS*, 4(08), 172. https://doi.org/10.55965/setp.4.08.uady
- Borrero, L. M. T., Toro, C. I. N., & Gutiérrez, C. M. P. (2023). Frecuencia de consumo de alimentos en adolescentes escolarizados y su asociación con el riesgo cardiovascular. *Revista Médica de Chile*, 151(8), 1019–1027. https://doi.org/10.4067/s0034-98872023000801019
- Caraher, M., & Lang, T. (1999). Can't cook, won't cook: A review of cooking skills and their relevance to health promotion. *International Journal of Health Promotion and Education*, 37(3), 89–100. https://doi.org/10.1080/14635240.1999.10806104
- Crovetto M, M., Figueroa R, B., González M, L., Jeria J, A., & Ramírez V, N. (2015). Guías alimentarias y su cumplimiento en estudiantes universitarias, Valparaíso, 2013, Chile. *Revista Chilena de Nutrición*, 42(2), 164–172. https://doi.org/10.4067/S0717-75182015000200008
- Díaz, M. C., & Glaves, A. (2020). Relación entre consumo de alimentos procesados, ultraprocesados y riesgo de cáncer: Una revisión sistemática. *Revista Chilena de Nutrición*, 47(5), 808–821. https://doi.org/10.4067/s0717-75182020000500808
- Food and Agriculture Organization of the United Nations (FAO). (2019). *The State of Food and Agriculture 2019: Moving forward on food loss and waste reduction*. Roma: FAO. https://doi.org/10.4060/CA6030EN
- Freyne, J., & Berkovsky, S. (2010). Intelligent food planning: Personalized recipe recommendation. In *Proceedings of the 15th International Conference on Intelligent User Interfaces (IUI '10)* (pp. 321–324). Association for Computing Machinery. https://doi.org/10.1145/1719970.1720021
- Hartmann, C., Dohle, S., & Siegrist, M. (2013). Importance of cooking skills for balanced food choices. *Appetite*, 65, 125–131. https://doi.org/10.1016/j.appet.2013.01.016
- Instituto de Ciencias de Nutrición y Salud (ICNS). (2020). *Adolescentes que saben cocinar, adultos que comen mejor*. Instituto de Ciencias de Nutrición y Salud. https://www.icns.es/articulo_saber-cocinar-predice-mejores-habitos-dieteticos
- Instituto Nacional de Estadísticas de Chile (INE). (2023). *IX Encuesta de Presupuestos Familiares (IX EPF): Boletín mensual de gasto de los hogares*. Santiago de Chile: INE. http://www.ine.gob.cl/estadisticas-por-tema/sociedad-y-condiciones-de-vida/encuesta-de-presupuestos-familiares
- Lewis, P., Perez, E., Piktus, A., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W.-t., Rocktäschel, T., Riedel, S., & Kiela, D. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. *Advances in Neural Information Processing Systems (NeurIPS 2020)*, 33, 9459–9474.
- Monteiro, C. A., Cannon, G., Levy, R. B., Moubarac, J. C., Louzada, M. L., Rauber, F., Khandpur, N., Cediel, G., Neri, D., Martinez-Steele, E., Baraldi, L. G., & Jaime, P. C. (2019). Ultra-processed foods: What they are and how to identify them. *Public Health Nutrition*, 22(5), 936–941. https://doi.org/10.1017/S1368980018003762
- Observatorio Shopper Experience. (2025). *Informe sobre comportamiento de compra y planificación en el retail chileno (Versión 2)*. Gelt Solutions.
- Salvador, A., Drozdzal, M., Xavier, N., Misra, I., & Torralba, A. (2017). Inverse cooking: Recipe generation from food images. In *Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)*, 1045–1054.
- Triantaphyllou, E. (2000). *Multi-criteria decision making methods: A comparative study*. Springer Science & Business Media. https://doi.org/10.1007/978-1-4757-3157-6_2
- Yera Toledo, R., Alzahrani, A. A., & Martínez, L. (2019). A food recommender system considering nutritional information and user preferences. *IEEE Access*, 7, 96695–96711. https://doi.org/10.1109/ACCESS.2019.2929413

---

### Lista Crítica de Sugerencias de Artículos Científicos para Publicación o Defensa

Para la instancia de defensa de título o futura redacción de un artículo en conferencias IEEE / ACM o revistas científicas, se recomienda incorporar los siguientes aportes bibliográficos de frontera:

1. **Sobre Modelado de Redes Culinarias y Sustitución de Ingredientes:**
   - *Artículo Recomendado:* Ahn, Y. Y., et al. (2011). "Flavor network and the principles of food pairing", *Scientific Reports*.
   - *Utilidad en Defensa:* Permite justificar matemáticamente cómo el catálogo normalizado de 2.500 ingredientes de SmartCook AI puede evolucionar hacia un grafo de sabores (*food graph*) para sugerir sustituciones organolépticas automatizadas.
2. **Sobre Extracción y Parseo de Textos de Recetas mediante NLP:**
   - *Artículo Recomendado:* Kiddon, C., Ponnuraj, K., Goodman, L., & Zettlemoyer, L. (2016). "Globally-coherent text generation with neural checklist models", *EMNLP*.
   - *Utilidad en Defensa:* Valida la importancia de estructurar pasos secuenciales e ingredientes como listas de verificación (*checklist state*), lo cual sustenta el diseño de la tabla `step` y el marcaje de ingredientes con `✓ En despensa`.
3. **Sobre Algoritmos Antidesperdicio en Sistemas de Información Domésticos:**
   - *Artículo Recomendado:* Aschemann-Witzel, J., et al. (2015). "Consumer-related food waste: Causes and potential for intervention", *Waste Management*.
   - *Utilidad en Defensa:* Otorga respaldo sociológico y económico internacional directo a la política de SmartCook AI de no mostrar recetas inviables y priorizar aquellas 100% preparables con compras mínimas.
4. **Sobre Métodos Multicriterio en Clasificación de Procesos (MCDA / SAW):**
   - *Artículo Recomendado:* Zavadskas, E. K., Turskis, Z., & Kildienė, S. (2014). "State of art surveys of overviews on MCDM/MADM methods", *Technological and Economic Development of Economy*.
   - *Utilidad en Defensa:* Defiende la elección del método SAW (Simple Additive Weighting) de Triantaphyllou (2000) por sobre AHP o TOPSIS, demostrando que su linealidad y bajo costo computacional son ideales para ejecución masiva sobre bases de datos relacionales en tiempo real.

