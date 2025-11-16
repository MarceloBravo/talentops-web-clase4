// Elementos del DOM
const inputTarea = document.getElementById('input-tarea');
const body = document.body;
const btnAgregar = document.getElementById('btn-agregar');
const categoriaSelect = document.getElementById('categoria-tarea');
const btnLimpiar = document.getElementById('btn-limpiar-completadas');
const listaTareas = document.getElementById('lista-tareas');
const emptyState = document.querySelector('.empty-state');
const filtroBtns = document.querySelectorAll('.filtro-btn');
const stats = {
    total: document.getElementById('total-tareas'),
    completadas: document.getElementById('tareas-completadas'),
    pendientes: document.getElementById('tareas-pendientes')
};
const btnExportJSON = document.getElementById('export-json');
const btnExportCSV = document.getElementById('export-csv');

let tareas = JSON.parse(localStorage.getItem('tareas')) || [];
let filtroActual = 'todas';
let busquedaACtual = '';

// Funciones de utilidad
function guardarTareas() {
    localStorage.setItem('tareas', JSON.stringify(tareas));
}

function actualizarEstadisticas() {
    const total = tareas.length;
    const completadas = tareas.filter(t => t.completada).length;
    const pendientes = total - completadas;

    stats.total.textContent = total;
    stats.completadas.textContent = completadas;
    stats.pendientes.textContent = pendientes;

    btnLimpiar.style.display = completadas > 0 ? 'block' : 'none';
}

function crearElementoTarea(tarea) {
    const div = document.createElement('div');
    div.className = `tarea ${tarea.completada ? 'completed' : ''}`;
    div.setAttribute('draggable', true);
    div.dataset.id = tarea.id;

    div.innerHTML = `
    <input type="checkbox" class="checkbox" ${tarea.completada ? 'checked' : ''}>
    <span class="texto-tarea">${tarea.texto}</span>
    <input type="text" class="editor" value="${tarea.texto}" maxlength="100">
    <span class="categoria-tag">${tarea.categoria}</span>
    <div class="acciones">
        <button class="btn btn-small btn-primary btn-editar" data-action="edit">Editar</button>
        <button class="btn btn-small btn-danger btn-eliminar" data-action="delete">Eliminar</button>
    </div>
    `;

    return div;
}

function mostrarTareas() {
    listaTareas.innerHTML = '';
    let tareasFiltradas = tareas;

    switch (filtroActual) {
        case 'pendientes':
            tareasFiltradas = tareas.filter(t => !t.completada);
            break;
        case 'completadas':
            tareasFiltradas = tareas.filter(t => t.completada);
            break;
    }
        
    const query = busquedaACtual;
    if (query) {
        tareasFiltradas =  tareasFiltradas.filter(t => t.texto.toLowerCase().includes(query));
    }

    if (tareasFiltradas.length === 0) {
    mostrarEmptyState();
    return;
    }

    tareasFiltradas.forEach(tarea => {
    const elementoTarea = crearElementoTarea(tarea);
    listaTareas.appendChild(elementoTarea);
    });
}

function mostrarEmptyState() {
    if (tareas.length === 0) {
    listaTareas.innerHTML = '';
    listaTareas.appendChild(emptyState);
    }
}

function filtrarTareas() {
    mostrarTareas();
}

// Event listeners principales
btnAgregar.addEventListener('click', (e) => {
    e.preventDefault();
    const texto = inputTarea.value.trim();

    if (texto) {
    const nuevaTarea = {
        id: Date.now(),
        texto: texto,
        completada: false,
        fechaCreacion: new Date().toISOString(),
        categoria: categoriaSelect.value
    };

    tareas.push(nuevaTarea);
    inputTarea.value = '';
    guardarTareas();
    actualizarEstadisticas();

    if (filtroActual === 'todas' || filtroActual === 'pendientes') {
        const elementoTarea = crearElementoTarea(nuevaTarea);
        if (listaTareas.contains(emptyState)) {
            listaTareas.innerHTML = '';
        }
        listaTareas.appendChild(elementoTarea);
    } else {
        filtrarTareas(); // Si estamos en un filtro, re-renderizamos para que aparezca si cumple la condición
    }
    }
});

// Agregar tarea al presionar Enter
inputTarea.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
    btnAgregar.click();
    }
});

// --- Delegación de Eventos para la lista de tareas ---
listaTareas.addEventListener('click', e => {
    const tareaDiv = e.target.closest('.tarea');
    if (!tareaDiv) return;

    const tareaId = Number(tareaDiv.dataset.id);
    const tarea = tareas.find(t => t.id === tareaId);
    const action = e.target.dataset.action;

    // Acción: Marcar como completada
    if (e.target.matches('.checkbox')) {
        tarea.completada = e.target.checked;
        tareaDiv.classList.toggle('completed', tarea.completada);
        guardarTareas();
        actualizarEstadisticas();
        // Retrasamos el filtrado para que la animación de tachado sea visible
        setTimeout(() => filtrarTareas(), 300);
    }

    // Acción: Editar/Guardar tarea
    if (action === 'edit') {
        const btnEditar = e.target;
        const editor = tareaDiv.querySelector('.editor');
        const textoTarea = tareaDiv.querySelector('.texto-tarea');

        if (tareaDiv.classList.contains('editando')) {
            const nuevoTexto = editor.value.trim();
            if (nuevoTexto && nuevoTexto !== tarea.texto) {
                tarea.texto = nuevoTexto;
                textoTarea.textContent = nuevoTexto;
                guardarTareas();
            }
            tareaDiv.classList.remove('editando');
            btnEditar.textContent = 'Editar';
        } else {
            tareaDiv.classList.add('editando');
            editor.focus();
            editor.select();
            btnEditar.textContent = 'Guardar';
        }
    }

    // Acción: Eliminar tarea
    if (action === 'delete') {
        if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
            tareaDiv.classList.add('removing');
            // Esperamos a que termine la animación para eliminar del DOM y del array
            setTimeout(() => {
                tareas = tareas.filter(t => t.id !== tareaId);
                guardarTareas();
                // Volvemos a renderizar para asegurar consistencia, especialmente con filtros
                mostrarTareas(); 
                actualizarEstadisticas();
            }, 300);
        }
    }
});

// Delegación para eventos de teclado en el editor
listaTareas.addEventListener('keydown', e => {
    if (e.target.matches('.editor') && (e.key === 'Enter' || e.key === 'Escape')) {
        e.target.closest('.tarea').querySelector('[data-action="edit"]').click();
    }
});

// Filtros
filtroBtns.forEach(btn => {
    btn.addEventListener('click', () => {
    filtroBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filtroActual = btn.dataset.filtro;
    filtrarTareas();
    });
});

// Limpiar tareas completadas
btnLimpiar.addEventListener('click', () => {
    if (confirm('¿Estás seguro de que quieres eliminar todas las tareas completadas?')) {
    tareas = tareas.filter(t => !t.completada);
    guardarTareas();
    actualizarEstadisticas();
    filtrarTareas();
    }
});

const themeToggle = document.getElementById('theme-toggle');
themeToggle.addEventListener('change', () => {
    if (themeToggle.checked) {
        body.setAttribute('data-theme', 'dark');
    } else {
        body.removeAttribute('data-theme');
    }
});

const searchInput = document.getElementById('search-input');
searchInput.addEventListener('input', () => {
    busquedaACtual = searchInput.value.trim().toLowerCase();
    filtrarTareas();
});

// --- Funcionalidad de Arrastrar y Soltar (Drag and Drop) ---
let draggedItem = null;

listaTareas.addEventListener('dragstart', e => {
    if (e.target.classList.contains('tarea')) {
        draggedItem = e.target;
        // Usamos setTimeout para evitar que el elemento desaparezca brevemente
        setTimeout(() => e.target.classList.add('dragging'), 0);
    }
});

listaTareas.addEventListener('dragend', e => {
    if (draggedItem) {
        draggedItem.classList.remove('dragging');
        draggedItem = null;

        // Actualizar el orden en el array 'tareas' basado en el nuevo orden del DOM
        const nuevosIds = [...listaTareas.querySelectorAll('.tarea')].map(t => Number(t.dataset.id));
        tareas.sort((a, b) => nuevosIds.indexOf(a.id) - nuevosIds.indexOf(b.id));
        guardarTareas();
    }
});

listaTareas.addEventListener('dragover', e => {
    e.preventDefault(); // Permitir que se pueda soltar el elemento
    const afterElement = getDragAfterElement(listaTareas, e.clientY);
    const dragging = document.querySelector('.dragging');
    if (dragging) {
        if (afterElement == null) {
            listaTareas.appendChild(dragging);
        } else {
            listaTareas.insertBefore(dragging, afterElement);
        }
    }
});

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.tarea:not(.dragging)')];
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// --- Exportación de datos ---
function descargarArchivo(contenido, nombreArchivo, tipoContenido) {
    const a = document.createElement("a");
    const file = new Blob([contenido], { type: tipoContenido });
    a.href = URL.createObjectURL(file);
    a.download = nombreArchivo;
    a.click();
    URL.revokeObjectURL(a.href);
}

btnExportJSON.addEventListener('click', () => {
    // Usamos JSON.stringify con formato para que el archivo sea legible
    descargarArchivo(JSON.stringify(tareas, null, 2), 'tareas.json', 'application/json');
});

btnExportCSV.addEventListener('click', () => {
    const cabecera = 'id,texto,completada,fechaCreacion,categoria';
    // Mapeamos cada tarea a una fila de CSV, escapando comillas en el texto
    const filas = tareas.map(t => `${t.id},"${t.texto.replace(/"/g, '""')}",${t.completada},${t.fechaCreacion},${t.categoria}`);
    const contenidoCSV = [cabecera, ...filas].join('\n');
    descargarArchivo(contenidoCSV, 'tareas.csv', 'text/csv;charset=utf-8;');
});

// Inicialización
actualizarEstadisticas();
mostrarTareas();