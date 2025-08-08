// Sistema avanzado de gestión de tareas - TaskFlow Pro
let tareas = JSON.parse(localStorage.getItem("tareas")) || [];
let editingIndex = -1;
let currentFilter = 'todas';
let currentSort = 'fecha';

// Función principal para agregar/editar tareas
function agregarTarea() {
    const nombre = document.getElementById("tarea").value.trim();
    const fecha = document.getElementById("fecha").value;
    const btnText = document.querySelector('.btn-text');
    const btnLoader = document.querySelector('.btn-loader');

    if (nombre === "") {
        showMessage('📝 Por favor ingresa el nombre de la tarea', 'error');
        return;
    }

    // Mostrar loader
    btnText.style.display = 'none';
    btnLoader.style.display = 'block';

    setTimeout(() => {
        const nuevaTarea = {
            id: editingIndex === -1 ? Date.now() : tareas[editingIndex].id,
            nombre: nombre,
            fecha: fecha || null,
            estado: editingIndex === -1 ? 'pendiente' : tareas[editingIndex].estado,
            fechaCreacion: editingIndex === -1 ? new Date().toISOString() : tareas[editingIndex].fechaCreacion,
            fechaModificacion: new Date().toISOString(),
            prioridad: 'media',
            categoria: 'general',
            notas: ''
        };

        if (editingIndex === -1) {
            tareas.push(nuevaTarea);
            showMessage('✅ Tarea agregada exitosamente', 'success');
        } else {
            tareas[editingIndex] = nuevaTarea;
            showMessage('✅ Tarea actualizada exitosamente', 'success');
            editingIndex = -1;
            document.getElementById('addUpdateBtn').innerHTML = '<span class="btn-text">➕ AGREGAR TAREA</span><div class="btn-loader" style="display: none;">⏳</div>';
        }

        localStorage.setItem("tareas", JSON.stringify(tareas));
        document.getElementById("tarea").value = "";
        document.getElementById("fecha").value = "";
        
        // Restaurar botón
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        
        mostrarTareas();
        updateStats();
    }, 800);
}

// Mostrar todas las tareas con filtros aplicados
function mostrarTareas() {
    const tabla = document.getElementById("tablaTareas");
    const noTasksMessage = document.getElementById("noTasksMessage");
    
    // Aplicar filtros
    let tareasFiltradas = filtrarTareas();
    
    // Aplicar ordenamiento
    tareasFiltradas = ordenarTareas(tareasFiltradas);
    
    tabla.innerHTML = "";

    if (tareasFiltradas.length === 0) {
        noTasksMessage.style.display = 'block';
        return;
    } else {
        noTasksMessage.style.display = 'none';
    }

    tareasFiltradas.forEach((tarea, index) => {
        const originalIndex = tareas.findIndex(t => t.id === tarea.id);
        const fila = document.createElement("tr");
        
        // Determinar el color del estado
        const estadoClass = tarea.estado === 'completada' ? 'task-status-completed' : 'task-status-pending';
        const estadoIcon = tarea.estado === 'completada' ? '✅' : '⏳';
        
        // Formatear fecha
        const fechaTexto = tarea.fecha ? formatearFecha(tarea.fecha) : 'Sin fecha';
        const fechaClass = tarea.fecha && new Date(tarea.fecha) < new Date() && tarea.estado !== 'completada' ? 'text-red-500' : '';
        
        fila.innerHTML = `
            <td>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-weight: 600; color: #374151;">${tarea.nombre}</span>
                    ${tarea.fecha && new Date(tarea.fecha) < new Date() && tarea.estado !== 'completada' ? '<span style="color: #ef4444; font-size: 0.8em;">⚠️ Vencida</span>' : ''}
                </div>
            </td>
            <td class="${fechaClass}" style="color: #6b7280; font-weight: 500;">${fechaTexto}</td>
            <td class="${estadoClass}">${estadoIcon} ${tarea.estado.charAt(0).toUpperCase() + tarea.estado.slice(1)}</td>
            <td class="task-actions">
                <button onclick="toggleEstado(${originalIndex})" title="${tarea.estado === 'completada' ? 'Marcar como pendiente' : 'Marcar como completada'}">
                    ${tarea.estado === 'completada' ? '↩️' : '✅'}
                </button>
                <button onclick="editarTarea(${originalIndex})" title="Editar tarea">✏️</button>
                <button onclick="eliminarTarea(${originalIndex})" title="Eliminar tarea">🗑️</button>
                <button onclick="duplicarTarea(${originalIndex})" title="Duplicar tarea">📋</button>
            </td>
        `;
        
        // Agregar efecto hover
        fila.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
        });
        
        fila.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
        });
        
        tabla.appendChild(fila);
    });
}

// Filtrar tareas según el criterio actual
function filtrarTareas() {
    const searchTerm = document.getElementById("search").value.toLowerCase();
    
    return tareas.filter(tarea => {
        const matchesSearch = tarea.nombre.toLowerCase().includes(searchTerm);
        
        switch(currentFilter) {
            case 'pendientes':
                return matchesSearch && tarea.estado === 'pendiente';
            case 'completadas':
                return matchesSearch && tarea.estado === 'completada';
            case 'vencidas':
                return matchesSearch && tarea.fecha && new Date(tarea.fecha) < new Date() && tarea.estado !== 'completada';
            case 'hoy':
                const hoy = new Date().toISOString().split('T')[0];
                return matchesSearch && tarea.fecha === hoy;
            default:
                return matchesSearch;
        }
    });
}

// Ordenar tareas
function ordenarTareas(tareasList) {
    return tareasList.sort((a, b) => {
        switch(currentSort) {
            case 'nombre':
                return a.nombre.localeCompare(b.nombre);
            case 'fecha':
                if (!a.fecha && !b.fecha) return 0;
                if (!a.fecha) return 1;
                if (!b.fecha) return -1;
                return new Date(a.fecha) - new Date(b.fecha);
            case 'estado':
                return a.estado.localeCompare(b.estado);
            case 'creacion':
                return new Date(b.fechaCreacion) - new Date(a.fechaCreacion);
            default:
                return 0;
        }
    });
}

// Cambiar estado de una tarea
function toggleEstado(index) {
    const tarea = tareas[index];
    tarea.estado = tarea.estado === 'completada' ? 'pendiente' : 'completada';
    tarea.fechaModificacion = new Date().toISOString();
    
    if (tarea.estado === 'completada') {
        showMessage('🎉 ¡Tarea completada! ¡Excelente trabajo!', 'success');
        // Efecto de celebración
        createConfetti();
    } else {
        showMessage('↩️ Tarea marcada como pendiente', 'success');
    }
    
    localStorage.setItem("tareas", JSON.stringify(tareas));
    mostrarTareas();
    updateStats();
}

// Editar una tarea
function editarTarea(index) {
    const tarea = tareas[index];
    document.getElementById("tarea").value = tarea.nombre;
    document.getElementById("fecha").value = tarea.fecha || '';
    
    editingIndex = index;
    document.getElementById('addUpdateBtn').innerHTML = '<span class="btn-text">✏️ ACTUALIZAR TAREA</span><div class="btn-loader" style="display: none;">⏳</div>';
    
    // Scroll hacia arriba
    document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
    document.getElementById("tarea").focus();
    
    showMessage('✏️ Editando tarea. Modifica los campos y presiona "Actualizar"', 'success');
}

// Eliminar una tarea
function eliminarTarea(index) {
    const tarea = tareas[index];
    
    if (confirm(`¿Estás seguro de que deseas eliminar la tarea "${tarea.nombre}"?`)) {
        tareas.splice(index, 1);
        localStorage.setItem("tareas", JSON.stringify(tareas));
        
        showMessage('🗑️ Tarea eliminada correctamente', 'success');
        mostrarTareas();
        updateStats();
    }
}

// Duplicar una tarea
function duplicarTarea(index) {
    const tareaOriginal = tareas[index];
    const nuevaTarea = {
        ...tareaOriginal,
        id: Date.now(),
        nombre: tareaOriginal.nombre + ' (Copia)',
        estado: 'pendiente',
        fechaCreacion: new Date().toISOString(),
        fechaModificacion: new Date().toISOString()
    };
    
    tareas.push(nuevaTarea);
    localStorage.setItem("tareas", JSON.stringify(tareas));
    
    showMessage('📋 Tarea duplicada exitosamente', 'success');
    mostrarTareas();
    updateStats();
}

// Limpiar búsqueda
function clearSearch() {
    document.getElementById("search").value = '';
    mostrarTareas();
}

// Formatear fecha para mostrar
function formatearFecha(fecha) {
    const date = new Date(fecha);
    const hoy = new Date();
    const mañana = new Date(hoy);
    mañana.setDate(hoy.getDate() + 1);
    
    if (date.toDateString() === hoy.toDateString()) {
        return '🔥 Hoy';
    } else if (date.toDateString() === mañana.toDateString()) {
        return '⭐ Mañana';
    } else {
        return date.toLocaleDateString('es-ES', { 
            day: 'numeric', 
            month: 'short',
            year: date.getFullYear() !== hoy.getFullYear() ? 'numeric' : undefined
        });
    }
}

// Mostrar mensaje
function showMessage(text, type = 'error') {
    const existingMessages = document.querySelectorAll('.error-message, .success-message');
    existingMessages.forEach(msg => msg.remove());
    
    const message = document.createElement('div');
    message.className = type === 'error' ? 'error-message' : 'success-message';
    message.style.display = 'block';
    message.innerHTML = text;
    message.style.position = 'fixed';
    message.style.top = '20px';
    message.style.right = '20px';
    message.style.zIndex = '1000';
    message.style.maxWidth = '300px';
    message.style.animation = 'slideInRight 0.3s ease-out';
    
    document.body.appendChild(message);
    
    setTimeout(() => {
        message.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => {
            message.remove();
        }, 300);
    }, 3000);
}

// Actualizar estadísticas
function updateStats() {
    const total = tareas.length;
    const completadas = tareas.filter(t => t.estado === 'completada').length;
    const pendientes = tareas.filter(t => t.estado === 'pendiente').length;
    const vencidas = tareas.filter(t => t.fecha && new Date(t.fecha) < new Date() && t.estado !== 'completada').length;
    
    // Crear o actualizar panel de estadísticas
    let statsPanel = document.getElementById('statsPanel');
    if (!statsPanel) {
        statsPanel = document.createElement('div');
        statsPanel.id = 'statsPanel';
        statsPanel.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px; margin: 20px 0; padding: 20px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%); border-radius: 12px; border: 1px solid rgba(102, 126, 234, 0.1);">
                <div style="text-align: center; padding: 10px;">
                    <div style="font-size: 1.5em; font-weight: bold; color: #667eea;" id="totalTasks">${total}</div>
                    <div style="font-size: 0.8em; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px;">Total</div>
                </div>
                <div style="text-align: center; padding: 10px;">
                    <div style="font-size: 1.5em; font-weight: bold; color: #10b981;" id="completedTasks">${completadas}</div>
                    <div style="font-size: 0.8em; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px;">Completadas</div>
                </div>
                <div style="text-align: center; padding: 10px;">
                    <div style="font-size: 1.5em; font-weight: bold; color: #f59e0b;" id="pendingTasks">${pendientes}</div>
                    <div style="font-size: 0.8em; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px;">Pendientes</div>
                </div>
                <div style="text-align: center; padding: 10px;">
                    <div style="font-size: 1.5em; font-weight: bold; color: #ef4444;" id="overdueTasks">${vencidas}</div>
                    <div style="font-size: 0.8em; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px;">Vencidas</div>
                </div>
            </div>
        `;
        
        const container = document.querySelector('.form-container');
        const searchContainer = document.querySelector('.search-container');
        container.insertBefore(statsPanel, searchContainer);
    } else {
        document.getElementById('totalTasks').textContent = total;
        document.getElementById('completedTasks').textContent = completadas;
        document.getElementById('pendingTasks').textContent = pendientes;
        document.getElementById('overdueTasks').textContent = vencidas;
    }
}

// Crear efecto confetti para celebrar tareas completadas
function createConfetti() {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#10b981', '#f59e0b'];
    
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.style.position = 'fixed';
        confetti.style.width = '10px';
        confetti.style.height = '10px';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.left = Math.random() * window.innerWidth + 'px';
        confetti.style.top = '-10px';
        confetti.style.zIndex = '9999';
        confetti.style.borderRadius = '50%';
        confetti.style.pointerEvents = 'none';
        
        document.body.appendChild(confetti);
        
        const animation = confetti.animate([
            { transform: 'translateY(0px) rotate(0deg)', opacity: 1 },
            { transform: `translateY(${window.innerHeight + 100}px) rotate(720deg)`, opacity: 0 }
        ], {
            duration: 3000,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        });
        
        animation.onfinish = () => confetti.remove();
    }
}

// Agregar filtros rápidos
function addQuickFilters() {
    const filtersHTML = `
        <div style="display: flex; gap: 10px; margin: 15px 0; flex-wrap: wrap;">
            <button onclick="setFilter('todas')" class="filter-btn ${currentFilter === 'todas' ? 'active' : ''}" id="filter-todas">📋 Todas</button>
            <button onclick="setFilter('pendientes')" class="filter-btn ${currentFilter === 'pendientes' ? 'active' : ''}" id="filter-pendientes">⏳ Pendientes</button>
            <button onclick="setFilter('completadas')" class="filter-btn ${currentFilter === 'completadas' ? 'active' : ''}" id="filter-completadas">✅ Completadas</button>
            <button onclick="setFilter('vencidas')" class="filter-btn ${currentFilter === 'vencidas' ? 'active' : ''}" id="filter-vencidas">⚠️ Vencidas</button>
            <button onclick="setFilter('hoy')" class="filter-btn ${currentFilter === 'hoy' ? 'active' : ''}" id="filter-hoy">🔥 Hoy</button>
        </div>
        <style>
            .filter-btn {
                padding: 8px 16px;
                border: 2px solid #e5e7eb;
                background: rgba(255, 255, 255, 0.8);
                border-radius: 20px;
                font-size: 0.9em;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.3s ease;
                color: #6b7280;
            }
            .filter-btn:hover {
                border-color: #667eea;
                background: rgba(102, 126, 234, 0.1);
                color: #667eea;
            }
            .filter-btn.active {
                background: linear-gradient(135deg, #667eea, #764ba2);
                border-color: #667eea;
                color: white;
            }
        </style>
    `;
    
    const container = document.querySelector('.form-container');
    const searchContainer = document.querySelector('.search-container');
    
    const filtersDiv = document.createElement('div');
    filtersDiv.innerHTML = filtersHTML;
    container.insertBefore(filtersDiv, searchContainer);
}

// Establecer filtro
function setFilter(filter) {
    currentFilter = filter;
    
    // Actualizar botones activos
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`filter-${filter}`).classList.add('active');
    
    mostrarTareas();
}

// Inicialización cuando se carga la página
window.onload = function() {
    mostrarTareas();
    updateStats();
    addQuickFilters();
    
    // Agregar estilos para animaciones
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOutRight {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .error-message, .success-message {
            padding: 12px 16px;
            border-radius: 8px;
            margin: 15px 0;
            font-size: 0.9em;
            display: none;
            animation: slideDown 0.3s ease-out;
        }
        .error-message {
            background: linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.1) 100%);
            border: 1px solid rgba(239, 68, 68, 0.2);
            color: #dc2626;
        }
        .success-message {
            background: linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(16, 185, 129, 0.1) 100%);
            border: 1px solid rgba(34, 197, 94, 0.2);
            color: #059669;
        }
    `;
    document.head.appendChild(style);
    
    // Mensaje de bienvenida si no hay tareas
    if (tareas.length === 0) {
        setTimeout(() => {
            showMessage('👋 ¡Bienvenido a TaskFlow Pro! Agrega tu primera tarea para comenzar.', 'success');
        }, 1000);
    }
};
