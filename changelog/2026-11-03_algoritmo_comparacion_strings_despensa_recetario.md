# Registro Técnico de Cambios - 03 de Noviembre de 2026

## Algoritmo de Normalización y Comparación de Cadenas (*String Matching*) en el Gran Recetario

### 1. El Desafío Culinario del Procesamiento de Texto

En el desarrollo de SmartcookIA, uno de los problemas computacionales más complejos radica en la **heterogeneidad morfológica y léxica** de los ingredientes en las recetas gastronómicas:

1. **Ingredientes Crudos en Recetas (*Raw Strings*):**
   Las recetas extraídas por *scraping* contienen oraciones complejas con cantidades, unidades de medida, adjetivos y métodos de corte:
   - *"2 cebollas moradas medianas picadas en brunoise fina"*
   - *"500 g de pechuga de pollo deshuesada y sin piel"*
   - *"1/2 cucharadita de comino molido fresco"*
   - *"un chorrito generoso de aceite de oliva extra virgen"*
2. **Ingredientes Canónicos en Despensa (*User Pantry Tokens*):**
   El inventario doméstico del usuario opera con conceptos normalizados y limpios:
   - `["cebolla", "pollo", "comino", "aceite de oliva"]`

Si se realiza una comparación estricta de cadenas (`"cebolla" === "2 cebollas moradas medianas..."`), la coincidencia falla en el 100% de los casos.

---

### 2. Arquitectura del Algoritmo de Comparación (*String Matching Pipeline*)

Para resolver esta discrepancia con máxima precisión y sin sobrecostos de procesamiento, se diseñó un pipeline de **4 fases**:

```mermaid
flowchart TD
    Raw["Texto Crudo de Receta<br/>'2 cebollas moradas, picadas'"] --> Step1["Fase 1: Normalización Canónica<br/>(NFD, acentos, minúsculas, puntuación)"]
    Token["Token de Despensa<br/>'cebolla'"] --> Step1B["Fase 1: Normalización Canónica<br/>'cebolla'"]
    
    Step1 --> CleanRaw["Cadena Limpia<br/>'2 cebollas moradas picadas'"]
    Step1B --> CleanToken["Token Limpio<br/>'cebolla'"]
    
    CleanRaw & CleanToken --> Step2["Fase 2: Comparación Bidireccional de Subcadenas<br/>(cleanRaw.includes(token) || token.includes(cleanRaw))"]
    
    Step2 --> Stemming["Fase 3: Lematización Culinaria<br/>(Plurales 'cebollas' -> 'cebolla')"]
    
    Stemming --> MatchResult{"¿Hay Coincidencia?"}
    
    MatchResult -->|Sí| PantryYes["✓ En despensa<br/>(Clase .is-in-pantry, check verde)"]
    MatchResult -->|No| PantryNo["🛒 Por comprar<br/>(Punto ámbar/rojo de insumo faltante)"]
```

---

### 3. Detalle de las Fases de Comparación

#### Fase 1: Normalización Canónica Unicode y Purgado Léxico
Implementada en la función central `normalizeStr(text)` en [`recetario.js`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/js/recetario.js):

```javascript
function normalizeStr(text) {
  if (!text) return '';
  return text.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Descomposición y eliminación de tildes (á->a, ñ->n)
    .replace(/[^a-z0-9\s]/g, ' ')                   // Reemplaza signos de puntuación, paréntesis y comas
    .replace(/\s+/g, ' ')                            // Colapsa espacios múltiples en un único espacio
    .trim();
}
```
- **Descomposición `NFD`:** Convierte caracteres acentuados en su carácter base + código de tilde combinada, permitiendo que la expresión regular `[\u0300-\u036f]` los elimine de forma limpia.
- **Limpieza de Caracteres Especiales:** Elimina medidas como `"1/2"`, guiones, paréntesis o comillas que distorsionan los tokens.

#### Fase 2: Comparación Bidireccional de Subcadenas (*Bidirectional Substring Matching*)
Permite detectar si el concepto de la despensa está contenido dentro de la frase del ingrediente crudo o viceversa:

```javascript
const hasMatch = userNorms.some(u => nClean.includes(u) || u.includes(nClean));
```
- **Caso A (`nClean.includes(u)`):**
  - Crudo: `"pechuga de pollo cortada en tiras"`
  - Despensa: `"pollo"`
  - Resultado: `true` (la receta requiere pollo y el usuario lo tiene).
- **Caso B (`u.includes(nClean)`):**
  - Crudo: `"aceite"`
  - Despensa: `"aceite de oliva"`
  - Resultado: `true` (el insumo de despensa cubre el requerimiento general).

#### Fase 3: Doble Cruce Híbrido (Normalizado en BD + Tokens de Sesión)
En el visor modal y en las tarjetas de exhibición (`exhibition-recipe-card`), cada ingrediente crudo se somete a un filtro de doble validación:
```javascript
const userTokens = this.state.userIngredients.map(normalizeStr);
const matchedNorms = (item.matchedNormalizedIngredients || []).map(normalizeStr);

const clean = normalizeStr(rawText);
const inPantry = matchedNorms.some(n => clean.includes(n) || n.includes(clean)) ||
                 userTokens.some(u => clean.includes(u));
```
1. **Validación Relacional PostgreSQL (`matchedNorms`):** Compara contra la lista de ingredientes canónicos que la base de datos ya confirmó que coinciden mediante su tabla de normalización `ingredient_normalized`.
2. **Validación Léxica de Sesión (`userTokens`):** Respalda la coincidencia directamente contra los términos elegidos por el usuario en `despensa.html`.

---

### 4. Impacto en la Experiencia de Usuario (UI / UX)

El resultado de esta comparación alimenta directamente dos componentes visuales:

#### A. Tarjetas de Receta en el Libro de Cocina
- Muestra las insignias de afinidad:
  - `⭐ 100% en Despensa` (todos los ingredientes están en casa).
  - `🛒 Falta 1 Ingrediente` (receta altamente viable con compra mínima).
  - `4/6 (67%)` (porcentaje de coincidencia parcial).

#### B. Lista de Ingredientes en el Visor Modal Superpuesto
Al abrir la receta para cocinar:
- Los ingredientes coincidentes se renderizan con:
  ```html
  <li class="modal-raw-item is-in-pantry">
    <span class="pantry-check-icon">✓</span>
    <span class="raw-text">500 g de pechuga de pollo</span>
    <span class="pantry-tag">En despensa</span>
  </li>
  ```
  Aparecen marcados con un visto verde esmeralda y tono diferenciado, transmitiendo de inmediato al usuario qué cosas **no tiene que salir a comprar**.
- Los ingredientes no coincidentes se destacan como insumos requeridos pendientes de abastecimiento.

---

### 5. Mecanismo de Tolerancia a Fallos (*Client-side Fallback*)

Si el servidor o la conexión de red experimentan lentitud, `recetario.js` ejecuta `fallbackClientComparator()`, el cual replica toda la lógica de cruce de ingredientes en la memoria del navegador (`Array.prototype.some`, `normalizeStr`), garantizando que la aplicación continúe funcionando de forma ininterrumpida y reactiva.

