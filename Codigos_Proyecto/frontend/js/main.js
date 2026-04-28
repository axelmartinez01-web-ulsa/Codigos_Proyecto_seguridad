const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const registerForm = document.getElementById('register-form');
const registerError = document.getElementById('register-error');
const regRolSelect = document.getElementById('reg-rol');
const specialPasswordGroup = document.getElementById('special-password-group');
const showRegisterBtn = document.getElementById('show-register');
const showLoginBtn = document.getElementById('show-login');
const notifBtn = document.getElementById('notif-btn');
const notifPanel = document.getElementById('notif-panel');
const dashboardContent = document.getElementById('dashboard-content');
const sidebarItems = document.querySelectorAll('.sidebar ul li');
let currentUserRole = null;
let currentUserEmail = null;

const apiHost = window.location.hostname === '127.0.0.1' ? '127.0.0.1:3001' : 'localhost:3001';
const API_LOGIN_URL = `http://${apiHost}/api/login`;
const API_REGISTER_URL = `http://${apiHost}/api/register`;

const localUsers = [
  { email: 'juan.perez@ulsa.edu.ni', password: '1234', nombre: 'Juan Perez', rol: 'Responsable' },
  { email: 'ismael.cortez@ulsa.edu.ni', password: '1234', nombre: 'Alejandro Ismael Cortez Zapata', rol: 'Estudiante' }
];

// Datos simulados
let sessions = JSON.parse(localStorage.getItem('sessions')) || [
  { id: 1, club: 'Club de Robótica', date: '2026-05-04', time: '10:00', endTime: '12:00', aula: 'F201', duration: 2 },
  { id: 2, club: 'Club de Programación', date: '2026-05-05', time: '14:00', endTime: '16:00', aula: 'A102', duration: 2 },
  { id: 3, club: 'Club de Innovación', date: '2026-05-06', time: '09:00', endTime: '11:00', aula: 'B305', duration: 2 }
];
let members = JSON.parse(localStorage.getItem('members')) || [
  { id: 1, nombre: 'Ana López', email: 'ana.lopez@ulsa.edu.ni' },
  { id: 2, nombre: 'Carlos García', email: 'carlos.garcia@ulsa.edu.ni' },
  { id: 3, nombre: 'María Rodríguez', email: 'maria.rodriguez@ulsa.edu.ni' }
];
let notifications = JSON.parse(localStorage.getItem('notifications')) || [
  { text: 'Nueva sesión programada en F201', date: '27/04/2026 11:00' },
  { text: 'Solicitud de membresía pendiente', date: '26/04/2026 17:30' }
];

let clubMemberships = JSON.parse(localStorage.getItem('clubMemberships')) || {};

let clubs = JSON.parse(localStorage.getItem('clubs')) || [
  { id: 1, nombre: 'Club de Robótica', responsable: 'Juan Pérez', miembros: 18, aula: 'A102', estado: 'Activo' },
  { id: 2, nombre: 'Club de Programación', responsable: 'Alejandro Cortez', miembros: 24, aula: 'B305', estado: 'Activo' },
  { id: 3, nombre: 'Club de Innovación', responsable: 'María Rodríguez', miembros: 14, aula: 'F201', estado: 'Planeado' }
];

let roles = JSON.parse(localStorage.getItem('roles')) || [
  { nombre: 'Responsable', descripcion: 'Gestiona el club y coordina actividades.' },
  { nombre: 'Estudiante', descripcion: 'Participa en actividades y asiste a sesiones.' },
  { nombre: 'Administrador', descripcion: 'Supervisa la plataforma y la gestión de permisos.' },
  { nombre: 'Decano', descripcion: 'Toma decisiones estratégicas sobre los clubes.' }
];

const reportData = {
  sesionesProgramadas: 12,
  asistenciaPromedio: '82%',
  miembrosActivos: 56,
  clubesActivos: 3
};

let calendarStartDate = getWeekStart(new Date());

function getWeekStart(date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function formatDateLabel(date) {
  return date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatRangeLabel(start, end) {
  const startLabel = start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const endLabel = end.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `${startLabel} - ${endLabel}`;
}

function renderCalendarWeek() {
  const grid = document.getElementById('calendar-grid');
  const range = document.getElementById('calendar-range');
  if (!grid || !range) return;

  const weekDates = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(calendarStartDate);
    d.setDate(d.getDate() + i);
    weekDates.push(d);
  }

  range.textContent = formatRangeLabel(weekDates[0], weekDates[6]);
  grid.innerHTML = '';

  grid.innerHTML += '<div class="calendar-header"></div>';
  weekDates.forEach(date => {
    grid.innerHTML += `<div class="calendar-header">${formatDateLabel(date)}</div>`;
  });

  grid.innerHTML += '<div class="calendar-time-cell"><strong>Eventos</strong></div>';
  weekDates.forEach(date => {
    const dayString = date.toISOString().slice(0, 10);
    const events = sessions.filter(session => session.date === dayString);
    const eventHtml = events.map(event => {
      const start = event.time;
      const end = event.endTime;
      return `<div class="calendar-event"><strong>${event.club}</strong><small>${start} - ${end}</small><small>${event.aula}</small></div>`;
    }).join('');
    grid.innerHTML += `<div class="calendar-day-cell">${eventHtml || '<div class="calendar-empty">Sin eventos</div>'}</div>`;
  });
}

function changeCalendarWeek(offset) {
  calendarStartDate.setDate(calendarStartDate.getDate() + offset * 7);
  renderCalendarWeek();
}

function resetCalendarWeek() {
  calendarStartDate = getWeekStart(new Date());
  renderCalendarWeek();
}

async function showDashboard(userName, userRole, email) {
  document.querySelector('.login-container').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  currentUserRole = userRole;
  currentUserEmail = email;
  if (userName) {
    const profileLabel = document.querySelector('.profile p');
    if (profileLabel) profileLabel.textContent = 'Bienvenido, ' + userName;
  }

  // Actualizar header según rol
  const headerSpan = document.querySelector('.header span');
  const headerDiv = document.querySelector('.header div');
  if (headerSpan) headerSpan.textContent = userRole === 'Responsable' ? 'Dashboard Responsable' : 'Gestión de Club ULSA';
  if (headerDiv && userRole === 'Responsable') {
    headerDiv.innerHTML = `
      <button id="notif-btn" style="background:none;border:none;cursor:pointer;font-size:1.3em;position:relative;">
        🔔<span id="notif-count" style="position:absolute;top:-8px;right:-8px;background:#f44336;color:#fff;border-radius:50%;padding:2px 6px;font-size:0.7em;">0</span>
      </button>
      <div id="notif-panel" style="display:none;position:absolute;right:0;top:32px;background:#fff;border:1px solid #e3e6ef;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.10);width:260px;z-index:10;">
        <div style="padding:12px 16px;border-bottom:1px solid #e3e6ef;font-weight:bold;">Notificaciones</div>
        <ul style="list-style:none;padding:0;margin:0;"></ul>
      </div>
      <button onclick="openModal('notification-modal')" style="background:#FFD700;color:#000;border:none;border-radius:5px;padding:8px 12px;margin-left:10px;cursor:pointer;">Enviar Notif</button>
    `;
    // Reasignar variables
    const notifBtn = document.getElementById('notif-btn');
    const notifPanel = document.getElementById('notif-panel');
    notifBtn?.addEventListener('click', function(event) {
      event.stopPropagation();
      if (notifPanel) {
        notifPanel.style.display = notifPanel.style.display === 'block' ? 'none' : 'block';
      }
    });
    updateNotifications();
  }

  // Adaptar dashboard según el rol
  navigateSection('panel');
  if (false) {
    const dashboardGrid = document.querySelector('.dashboard-grid');
    dashboardGrid.innerHTML = ''; // Limpiar contenido existente

    if (userRole === 'Responsable') {
      // Dashboard para Responsable: Enfoque en gestión de clubes y sesiones
      dashboardGrid.innerHTML = `
        <div class="card">
          <h3>Gestión de Mi Club</h3>
          <p>Administra miembros, sesiones y reportes.</p>
          <button class="login-btn" style="margin-top:10px;" onclick="showMembers()">Ver Miembros</button>
          <button class="login-btn" style="margin-top:10px;" onclick="openModal('session-modal')">Programar Sesión</button>
          <button class="login-btn" style="margin-top:10px;" onclick="viewReports()">Ver Reportes</button>
        </div>
        <div class="card">
          <h3>Próximas Sesiones</h3>
          <p>Sesiones programadas para esta semana.</p>
          <div id="sessions-list">
            <!-- Sesiones dinámicas -->
          </div>
          <button class="login-btn" style="margin-top:10px;" onclick="openModal('attendance-modal')">Tomar Asistencia</button>
        </div>
      `;
      loadSessions();
      loadMembers();
    } else if (userRole === 'Estudiante') {
      // Dashboard para Estudiante: Enfoque en calendario y participación
      dashboardGrid.innerHTML = `
        <div class="card">
          <h3>Mis Clubes</h3>
          <p>Clubes a los que perteneces.</p>
          <button class="login-btn" style="margin-top:10px;">Club de Robótica</button>
          <button class="login-btn" style="margin-top:10px;">Club de Programación</button>
          <div style="display:flex;gap:10px;margin-top:18px;">
            <button class="login-btn" style="background:#2196f3;">Ver Todos</button>
            <button class="login-btn" style="background:#43a047;">Unirme a Nuevo</button>
          </div>
        </div>
        <div class="card">
          <h3>Calendario de Sesiones</h3>
          <p>Próximas actividades en tus clubes.</p>
          <button class="login-btn" style="margin-top:10px;">Hoy: Reunión General</button>
          <button class="login-btn" style="margin-top:10px;">Mañana: Taller Avanzado</button>
          <button class="login-btn" style="margin-top:10px;">Sábado: Evento Especial</button>
        </div>
      `;
    } else {
      // Dashboard general (por defecto o para otros roles)
      dashboardGrid.innerHTML = `
        <div class="card">
          <h3>Mis Clubes</h3>
          <button class="login-btn" style="margin-top:10px;">Club 1</button>
          <button class="login-btn" style="margin-top:10px;">Club 2</button>
          <button class="login-btn" style="margin-top:10px;">Club 3</button>
          <div style="display:flex;gap:10px;margin-top:18px;">
            <button class="login-btn" style="background:#2196f3;">Ver Clubes</button>
            <button class="login-btn" style="background:#43a047;">Crear Club</button>
          </div>
        </div>
        <div class="card">
          <h3>Próximas Sesiones</h3>
          <button class="login-btn" style="margin-top:10px;">Tema de Hoy</button>
          <button class="login-btn" style="margin-top:10px;">Tema de Mañana</button>
          <button class="login-btn" style="margin-top:10px;">Tema del Sábado</button>
        </div>
      `;
    }
  }
}

loginForm?.addEventListener('submit', async function(event) {
  event.preventDefault();
  if (loginError) {
    loginError.style.display = 'none';
    loginError.textContent = '';
  }

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!email || !password) {
    if (loginError) {
      loginError.textContent = 'Por favor completa todos los campos.';
      loginError.style.display = 'block';
    }
    return;
  }

  // Primero intentar con backend
  try {
    const response = await fetch(API_LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      throw new Error('Backend not ok');
    }

    const data = await response.json();
    if (data.success) {
      currentUserEmail = email;
      showDashboard(data.nombre, data.rol, email);
      return;
    } else {
      throw new Error(data.message || 'Credenciales incorrectas');
    }
  } catch (error) {
    // Fallback a localUsers
    const fallbackUser = localUsers.find(u => u.email === email && u.password === password);
    if (fallbackUser) {
      currentUserEmail = email;
      showDashboard(fallbackUser.nombre, fallbackUser.rol, email);
      return;
    }

    if (loginError) {
      loginError.textContent = 'Credenciales incorrectas o error de conexión';
      loginError.style.display = 'block';
    }
    console.error(error);
  }
});

registerForm?.addEventListener('submit', async function(event) {
  event.preventDefault();
  if (registerError) {
    registerError.style.display = 'none';
    registerError.textContent = '';
  }

  const nombre = document.getElementById('reg-nombre').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value.trim();
  const rol = document.getElementById('reg-rol').value;
  const specialPassword = document.getElementById('reg-special-password').value.trim();

  if (!nombre || !email || !password || !rol) {
    if (registerError) {
      registerError.textContent = 'Por favor completa todos los campos.';
      registerError.style.display = 'block';
    }
    return;
  }

  if (!email.endsWith('@ulsa.edu.ni')) {
    if (registerError) {
      registerError.textContent = 'El correo debe ser institucional (@ulsa.edu.ni).';
      registerError.style.display = 'block';
    }
    return;
  }

  // Validación para roles avanzados
  if (rol === 'Administrador' || rol === 'Decano') {
    const correctSpecialPassword = 'ulsaadmin2024'; // Contraseña especial
    if (specialPassword !== correctSpecialPassword) {
      if (registerError) {
        registerError.textContent = 'Contraseña especial incorrecta para rol avanzado.';
        registerError.style.display = 'block';
      }
      return;
    }
  }

  try {
    const response = await fetch(API_REGISTER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, email, password, rol, specialPassword })
    });

    if (!response.ok) {
      const errorData = await response.json();
      if (registerError) {
        registerError.textContent = errorData?.message || 'Error en el registro';
        registerError.style.display = 'block';
      }
      return;
    }

    const data = await response.json();
    if (data.success) {
      alert('Registro exitoso. Ahora puedes iniciar sesión.');
      showLoginForm();
      registerForm.reset();
    } else if (registerError) {
      registerError.textContent = data.message || 'Error en el registro';
      registerError.style.display = 'block';
    }
  } catch (error) {
    // Fallback local
    const existingUser = localUsers.find(u => u.email === email);
    if (existingUser) {
      if (registerError) {
        registerError.textContent = 'El correo ya está registrado.';
        registerError.style.display = 'block';
      }
      return;
    }

    // Validación para roles avanzados en fallback
    if (rol === 'Administrador' || rol === 'Decano') {
      const correctSpecialPassword = 'ulsaadmin2024';
      if (specialPassword !== correctSpecialPassword) {
        if (registerError) {
          registerError.textContent = 'Contraseña especial incorrecta para rol avanzado.';
          registerError.style.display = 'block';
        }
        return;
      }
    }

    localUsers.push({ nombre, email, password, rol });
    alert('Registro exitoso (modo demo). Ahora puedes iniciar sesión.');
    showLoginForm();
    registerForm.reset();
    console.error(error);
  }
});

function showRegisterForm() {
  const loginContainer = document.querySelector('.login-container');
  const registerContainer = document.getElementById('register-container');
  if (loginContainer) loginContainer.style.display = 'none';
  if (registerContainer) registerContainer.style.display = 'block';
}

function showLoginForm() {
  const loginContainer = document.querySelector('.login-container');
  const registerContainer = document.getElementById('register-container');
  if (registerContainer) registerContainer.style.display = 'none';
  if (loginContainer) loginContainer.style.display = 'block';
}

regRolSelect?.addEventListener('change', function() {
  const selectedRol = regRolSelect.value;
  if (selectedRol === 'Administrador' || selectedRol === 'Decano') {
    specialPasswordGroup.style.display = 'block';
  } else {
    specialPasswordGroup.style.display = 'none';
  }
});

showRegisterBtn?.addEventListener('click', function() {
  showRegisterForm();
});

showLoginBtn?.addEventListener('click', function() {
  showLoginForm();
});

sidebarItems.forEach(item => {
  item.addEventListener('click', function() {
    const section = this.dataset.section;
    if (section) {
      navigateSection(section);
    }
  });
});

function setActiveSidebarBySection(section) {
  sidebarItems.forEach(item => {
    if (item.dataset.section === section) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

function setHeaderTitle(section) {
  const headerSpan = document.querySelector('.header span');
  if (!headerSpan) return;
  let title = 'Dashboard';

  switch (section) {
    case 'panel':
      title = currentUserRole === 'Responsable' ? 'Panel Principal' : 'Gestión de Club ULSA';
      break;
    case 'clubs':
      title = 'Gestión de Clubes';
      break;
    case 'members':
      title = 'Gestión de Miembros';
      break;
    case 'roles':
      title = 'Directivas y Roles';
      break;
    case 'calendar':
      title = 'Calendario';
      break;
    case 'reports':
      title = 'Reportes';
      break;
  }

  headerSpan.textContent = title;
}

function navigateSection(section) {
  setActiveSidebarBySection(section);
  setHeaderTitle(section);
  renderSection(section);
}

function renderSection(section) {
  if (!dashboardContent) return;

  switch (section) {
    case 'clubs':
      const studentJoined = currentUserRole === 'Estudiante' && currentUserEmail ? (clubMemberships[currentUserEmail] || []) : [];
      dashboardContent.innerHTML = `
        <div class="dashboard-grid">
          <div class="card" style="width: 100%;">
            <h3>Gestión de Clubes</h3>
            <p>Organiza los clubes existentes y crea nuevos equipos.</p>
            <table class="data-table">
              <thead>
                <tr><th>Club</th><th>Responsable</th><th>Miembros</th><th>Aula</th><th>Estado</th>${currentUserRole === 'Estudiante' ? '<th>Acción</th>' : ''}</tr>
              </thead>
              <tbody>
                ${clubs.map(club => `
                  <tr>
                    <td>${club.nombre}</td>
                    <td>${club.responsable}</td>
                    <td>${club.miembros}</td>
                    <td>${club.aula}</td>
                    <td>${club.estado}</td>
                    ${currentUserRole === 'Estudiante' ? `<td><button class="login-btn" style="padding:6px 10px; font-size:0.9em;" onclick="toggleClubMembership(${club.id})">${studentJoined.includes(club.id) ? 'Salirse' : 'Unirse'}</button></td>` : ''}
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <button class="login-btn" style="margin-top:10px; background:#43a047;" onclick="openModal('club-modal')">Crear Club</button>
          </div>
        </div>
      `;
      if (currentUserRole === 'Estudiante') {
        const joinedClubs = clubs.filter(club => studentJoined.includes(club.id));
        dashboardContent.innerHTML += `
          <div class="dashboard-grid">
            <div class="card">
              <h3>Mis Clubes</h3>
              ${joinedClubs.length ? `<ul>${joinedClubs.map(club => `<li>${club.nombre} - ${club.aula}</li>`).join('')}</ul>` : '<p>No estás inscrito en ningún club aún.</p>'}
            </div>
          </div>
        `;
      }
      break;
    case 'members':
      dashboardContent.innerHTML = `
        <div class="dashboard-grid">
          <div class="card">
            <h3>Gestión de Miembros</h3>
            <p>Revisa y administra los miembros del club.</p>
            <table class="data-table">
              <thead>
                <tr><th>Nombre</th><th>Correo</th><th>Estado</th></tr>
              </thead>
              <tbody>
                ${members.map(member => `
                  <tr>
                    <td>${member.nombre}</td>
                    <td>${member.email}</td>
                    <td>Activo</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <button class="login-btn" style="margin-top:10px; background:#43a047;" onclick="openModal('member-modal')">Agregar Miembro</button>
          </div>
        </div>
      `;
      break;
    case 'roles':
      dashboardContent.innerHTML = `
        <div class="dashboard-grid">
          <div class="card">
            <h3>Directivas y Roles</h3>
            <p>Define permisos y responsabilidades dentro de los clubes.</p>
            <table class="data-table">
              <thead>
                <tr><th>Rol</th><th>Descripción</th></tr>
              </thead>
              <tbody>
                ${roles.map(role => `
                  <tr>
                    <td>${role.nombre}</td>
                    <td>${role.descripcion}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <button class="login-btn" style="margin-top:10px;" onclick="openModal('role-modal')">Editar Roles</button>
          </div>
        </div>
      `;
      break;
    case 'calendar':
      dashboardContent.innerHTML = `
        <div class="calendar-view">
          <div class="calendar-controls">
            <div>
              <strong>Calendario Semanal</strong>
              <span id="calendar-range" style="color:#6b7280;margin-left:10px;font-weight:400;"></span>
            </div>
            <div>
              <button type="button" onclick="changeCalendarWeek(-1)">Anterior</button>
              <button type="button" onclick="changeCalendarWeek(1)">Siguiente</button>
              <button type="button" onclick="resetCalendarWeek()">Hoy</button>
            </div>
          </div>
          <div class="calendar-grid" id="calendar-grid"></div>
        </div>
      `;
      renderCalendarWeek();
      break;
    case 'reports':
      dashboardContent.innerHTML = `
        <div class="dashboard-grid">
          <div class="card">
            <h3>Reportes</h3>
            <p>Accede a estadísticas de asistencia y actividades.</p>
            <div class="report-box"><strong>Sesiones programadas:</strong> ${reportData.sesionesProgramadas}</div>
            <div class="report-box"><strong>Asistencia promedio:</strong> ${reportData.asistenciaPromedio}</div>
            <div class="report-box"><strong>Miembros activos:</strong> ${reportData.miembrosActivos}</div>
            <div class="report-box"><strong>Clubes activos:</strong> ${reportData.clubesActivos}</div>
          </div>
        </div>
      `;
      break;
    default:
      renderPanelPrincipal();
  }
}

function renderPanelPrincipal() {
  if (!dashboardContent) return;

  if (currentUserRole === 'Responsable') {
    dashboardContent.innerHTML = `
      <div class="dashboard-grid">
        <div class="card">
          <h3>Gestión de Mi Club</h3>
          <p>Administra miembros, sesiones y reportes.</p>
          <button class="login-btn" style="margin-top:10px;" onclick="showMembers()">Ver Miembros</button>
          <button class="login-btn" style="margin-top:10px;" onclick="openModal('session-modal')">Programar Sesión</button>
          <button class="login-btn" style="margin-top:10px;" onclick="viewReports()">Ver Reportes</button>
        </div>
        <div class="card">
          <h3>Próximas Sesiones</h3>
          <p>Sesiones programadas para esta semana.</p>
          <div id="sessions-list"></div>
          <button class="login-btn" style="margin-top:10px;" onclick="openModal('attendance-modal')">Tomar Asistencia</button>
        </div>
      </div>
    `;
    loadSessions();
  } else if (currentUserRole === 'Estudiante') {
    const joined = clubMemberships[currentUserEmail] || [];
    const joinedClubs = clubs.filter(club => joined.includes(club.id));
    dashboardContent.innerHTML = `
      <div class="dashboard-grid">
        <div class="card" style="width:100%;">
          <h3>Mis Clubes</h3>
          ${joinedClubs.length ? `<ul>${joinedClubs.map(club => `<li>${club.nombre} (${club.aula})</li>`).join('')}</ul>` : '<p>No estás inscrito en ningún club aún.</p>'}
          <div style="display:flex;gap:10px;margin-top:18px;">
            <button class="login-btn" style="background:#2196f3;" onclick="navigateSection('clubs')">Ver Todos</button>
            <button class="login-btn" style="background:#43a047;" onclick="navigateSection('clubs')">Unirme a Nuevo</button>
          </div>
        </div>
        <div class="card">
          <h3>Calendario de Sesiones</h3>
          <p>Próximas actividades en tus clubes.</p>
          <button class="login-btn" style="margin-top:10px;">Hoy: Reunión General</button>
          <button class="login-btn" style="margin-top:10px;">Mañana: Taller Avanzado</button>
          <button class="login-btn" style="margin-top:10px;">Sábado: Evento Especial</button>
        </div>
      </div>
    `;
  } else {
    dashboardContent.innerHTML = `
      <div class="dashboard-grid">
        <div class="card">
          <h3>Mis Clubes</h3>
          <button class="login-btn" style="margin-top:10px;">Club 1</button>
          <button class="login-btn" style="margin-top:10px;">Club 2</button>
          <button class="login-btn" style="margin-top:10px;">Club 3</button>
          <div style="display:flex;gap:10px;margin-top:18px;">
            <button class="login-btn" style="background:#2196f3;">Ver Clubes</button>
            <button class="login-btn" style="background:#43a047;">Crear Club</button>
          </div>
        </div>
        <div class="card">
          <h3>Próximas Sesiones</h3>
          <button class="login-btn" style="margin-top:10px;">Tema de Hoy</button>
          <button class="login-btn" style="margin-top:10px;">Tema de Mañana</button>
          <button class="login-btn" style="margin-top:10px;">Tema del Sábado</button>
        </div>
      </div>
    `;
  }
}

// Funciones para Responsable
function openModal(modalId) {
  if (modalId === 'attendance-modal') {
    loadAttendance();
  }
  if (modalId === 'session-modal') {
    loadSessionClubOptions();
  }
  if (modalId === 'role-modal') {
    loadRoleEditor();
  }
  document.getElementById(modalId).style.display = 'flex';
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

function loadSessionClubOptions() {
  const clubSelect = document.getElementById('session-club');
  if (!clubSelect) return;
  clubSelect.innerHTML = '<option value="">Selecciona club</option>';
  if (clubs.length === 0) {
    clubSelect.innerHTML = '<option value="">No hay clubes disponibles</option>';
    return;
  }

  clubs.forEach(club => {
    const option = document.createElement('option');
    option.value = club.nombre;
    option.textContent = club.nombre;
    clubSelect.appendChild(option);
  });
}

function loadSessions() {
  const sessionsList = document.getElementById('sessions-list');
  if (!sessionsList) return;
  sessionsList.innerHTML = '';
  sessions.forEach(session => {
    const sessionDiv = document.createElement('div');
    sessionDiv.innerHTML = `<button class="login-btn" style="margin-top:5px;">${session.date} ${session.time} - ${session.aula} (${session.club})</button>`;
    sessionsList.appendChild(sessionDiv);
  });
}

function loadMembers() {
  // Para mostrar miembros, quizás en un modal o alert por ahora
}

function showMembers() {
  const membersList = members.map(m => m.nombre).join('\n');
  alert('Miembros del Club:\n' + membersList);
}

function createClub(event) {
  event.preventDefault();
  const nombre = document.getElementById('club-name').value.trim();
  const responsable = document.getElementById('club-responsable').value.trim();
  const aula = document.getElementById('club-aula').value;
  const estado = document.getElementById('club-status').value;

  if (!nombre || !responsable || !aula || !estado) {
    alert('Por favor completa todos los campos del club.');
    return;
  }

  const nextId = clubs.length ? Math.max(...clubs.map(c => c.id)) + 1 : 1;
  clubs.push({ id: nextId, nombre, responsable, miembros: 0, aula, estado });
  localStorage.setItem('clubs', JSON.stringify(clubs));
  closeModal('club-modal');
  renderSection('clubs');
  document.getElementById('club-form').reset();
}

function addMember(event) {
  event.preventDefault();
  const nombre = document.getElementById('member-name').value.trim();
  const email = document.getElementById('member-email').value.trim();

  if (!nombre || !email) {
    alert('Por favor completa todos los campos del miembro.');
    return;
  }

  if (!email.endsWith('@ulsa.edu.ni')) {
    alert('El correo debe ser institucional (@ulsa.edu.ni).');
    return;
  }

  if (members.some(m => m.email === email)) {
    alert('Este correo ya está registrado como miembro.');
    return;
  }

  const nextId = members.length ? Math.max(...members.map(m => m.id)) + 1 : 1;
  members.push({ id: nextId, nombre, email });
  localStorage.setItem('members', JSON.stringify(members));
  closeModal('member-modal');
  renderSection('members');
  document.getElementById('member-form').reset();
}

function toggleClubMembership(clubId) {
  if (currentUserRole !== 'Estudiante' || !currentUserEmail) {
    alert('Solo los estudiantes pueden unirse a clubes.');
    return;
  }

  const joined = clubMemberships[currentUserEmail] || [];
  const index = joined.indexOf(clubId);

  if (index === -1) {
    joined.push(clubId);
    alert('Te has unido al club correctamente.');
  } else {
    joined.splice(index, 1);
    alert('Te has salido del club.');
  }

  clubMemberships[currentUserEmail] = joined;
  localStorage.setItem('clubMemberships', JSON.stringify(clubMemberships));
  renderSection('clubs');
}

function loadRoleEditor() {
  const roleEditor = document.getElementById('role-editor');
  if (!roleEditor) return;
  roleEditor.innerHTML = roles.map((role, index) => `
    <div class="role-row" style="margin-bottom:12px;">
      <label style="display:block;font-weight:600;">${role.nombre}</label>
      <input type="text" id="role-desc-${index}" value="${role.descripcion}" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;" />
    </div>
  `).join('');
}

function saveRoles(event) {
  event.preventDefault();
  roles.forEach((role, index) => {
    const input = document.getElementById(`role-desc-${index}`);
    if (input) {
      role.descripcion = input.value.trim();
    }
  });
  localStorage.setItem('roles', JSON.stringify(roles));
  closeModal('role-modal');
  renderSection('roles');
}

function viewReports() {
  alert('Reportes: Funcionalidad en desarrollo. Aquí irían estadísticas de asistencia.');
}

// Programar Sesión
document.getElementById('session-form')?.addEventListener('submit', function(event) {
  event.preventDefault();
  const date = document.getElementById('session-date').value;
  const time = document.getElementById('session-time').value;
  const duration = parseInt(document.getElementById('session-duration').value);
  const aula = document.getElementById('session-aula').value;
  const club = document.getElementById('session-club').value;

  if (!club) {
    alert('Selecciona el club asociado a esta sesión.');
    return;
  }

  // Calcular hora fin
  const [hours, minutes] = time.split(':').map(Number);
  const endTime = new Date();
  endTime.setHours(hours + duration, minutes);
  const endTimeStr = endTime.toTimeString().slice(0, 5);

  // Verificar conflictos
  const conflict = sessions.find(s => s.aula === aula && s.date === date &&
    ((time >= s.time && time < s.endTime) || (endTimeStr > s.time && endTimeStr <= s.endTime)));
  if (conflict) {
    alert('Conflicto detectado: El aula está ocupada en ese horario.');
    return;
  }

  sessions.push({ date, time, endTime: endTimeStr, aula, duration, club });
  localStorage.setItem('sessions', JSON.stringify(sessions));
  loadSessions();
  closeModal('session-modal');
  document.getElementById('session-form').reset();
});

// Asistencia
function loadAttendance() {
  const attendanceList = document.getElementById('attendance-list');
  attendanceList.innerHTML = '';
  members.forEach(member => {
    const item = document.createElement('div');
    item.className = 'attendance-item';
    item.innerHTML = `
      <label>${member.nombre}</label>
      <input type="checkbox" id="attend-${member.id}">
    `;
    attendanceList.appendChild(item);
  });
}

function saveAttendance() {
  const attendance = {};
  members.forEach(member => {
    const checkbox = document.getElementById(`attend-${member.id}`);
    attendance[member.id] = checkbox.checked;
  });
  alert('Asistencia guardada: ' + JSON.stringify(attendance, null, 2));
  closeModal('attendance-modal');
}

// Notificaciones
function sendNotification() {
  const text = document.getElementById('notification-text').value.trim();
  if (!text) {
    alert('Escribe un mensaje.');
    return;
  }
  notifications.push({ text, date: new Date().toLocaleString() });
  localStorage.setItem('notifications', JSON.stringify(notifications));
  updateNotifications();
  closeModal('notification-modal');
  document.getElementById('notification-text').value = '';
}

function updateNotifications() {
  const notifList = document.querySelector('#notif-panel ul');
  if (notifList) {
    notifList.innerHTML = '';
    notifications.slice(-2).forEach(notif => {
      const li = document.createElement('li');
      li.innerHTML = `<div style="padding:10px 16px;border-bottom:1px solid #f4f6fb;">${notif.text}</div>`;
      notifList.appendChild(li);
    });
  }
  const count = document.getElementById('notif-count');
  if (count) count.textContent = notifications.length;
}

// Inicializar notificaciones
updateNotifications();
