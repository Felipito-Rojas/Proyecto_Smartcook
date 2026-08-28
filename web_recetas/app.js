document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('recipe-grid');
    const countDisplay = document.getElementById('recipe-count');
    const statusMessage = document.getElementById('status-message');

    // Cargar datos
    fetch('dereyes_recetas.json')
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            if (!data || data.length === 0) {
                showError('No hay recetas disponibles.');
                return;
            }
            
            // Ordenar por ID_receta asegurando el orden correcto
            data.sort((a, b) => a.ID_receta - b.ID_receta);
            
            // Renderizar tarjetas
            renderRecipes(data);
            
            // Actualizar contador
            countDisplay.textContent = `${data.length} recetas encontradas`;
        })
        .catch(error => {
            console.error('Error fetching data:', error);
            showError('No se pudieron cargar las recetas. Verifica que el archivo dereyes_recetas.json esté disponible.');
            countDisplay.style.display = 'none';
        });

    function renderRecipes(recipes) {
        grid.innerHTML = '';
        statusMessage.style.display = 'none';
        
        recipes.forEach(recipe => {
            // Manejo seguro de campos nulos/ausentes
            const nombre = recipe.nombre || 'Sin nombre';
            const porciones = recipe.porciones ? recipe.porciones : '--';
            const dificultad = recipe.dificultad || 'No especificada';
            const tiempo = recipe.tiempo_receta ? `${recipe.tiempo_receta} min` : '--';
            
            const card = document.createElement('article');
            card.className = 'recipe-card';
            card.setAttribute('data-recipe-id', recipe.ID_receta);
            
            card.innerHTML = `
                <h2>${nombre}</h2>
                <div class="recipe-info">
                    <span class="info-item">
                        <span class="icon">👥</span> Porciones: ${porciones}
                    </span>
                    <span class="info-item">
                        <span class="icon">◈</span> Dificultad: <span class="badge">${dificultad}</span>
                    </span>
                    <span class="info-item">
                        <span class="icon">⏱</span> Tiempo: ${tiempo}
                    </span>
                </div>
            `;
            
            grid.appendChild(card);
        });
    }

    function showError(message) {
        statusMessage.textContent = message;
        statusMessage.style.display = 'block';
    }
});
