import { formatDate, formatShortDate, formatTime, to12h } from './utils.js';
// Admin Panel JavaScript
document.addEventListener('DOMContentLoaded', () => {
  // All DOM element variables must be defined first
  // ...existing code...

  // Set default value for filter-date input to today (after DOM elements are defined)
  setTimeout(() => {
    const filterDateEl = document.getElementById('filter-date');
    if (filterDateEl) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      filterDateEl.value = `${yyyy}-${mm}-${dd}`;
      if (typeof filterBookings === 'function') filterBookings();
    }
    if (window.periodDayInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      window.periodDayInput.value = `${yyyy}-${mm}-${dd}`;
    }
    if (window.periodMonthInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      window.periodMonthInput.value = `${yyyy}-${mm}`;
    }
    if (window.periodYearInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      window.periodYearInput.value = `${yyyy}`;
    }
  }, 0);
  const API_BASE_URL = '';
  const ADMIN_PASSWORD = 'zayas787'; // ⚠️ CAMBIAR EN PRODUCCIÓN

  let loginSection = document.getElementById('login-section');
  let dashboardSection = document.getElementById('dashboard-section');
  let loginForm = document.getElementById('login-form');
  let logoutBtn = document.getElementById('logout-btn');
  let refreshBtn = document.getElementById('refresh-btn');
  let bookingsBody = document.getElementById('bookings-body');
  let upcomingBookingsDiv = document.getElementById('upcoming-bookings');

  let editModal = document.getElementById('edit-modal');
  let cancelModal = document.getElementById('cancel-modal');
  let editForm = document.getElementById('edit-form');
  let cancelForm = document.getElementById('cancel-form');

  // Period toggle elements
  let periodDayBtn = document.getElementById('period-day');
  let periodMonthBtn = document.getElementById('period-month');
  let periodYearBtn = document.getElementById('period-year');
  let periodLabel = document.getElementById('metric-period-label');
  let periodTotalEl = document.getElementById('metric-period-total');
  let currentPeriod = 'month'; // 'day' | 'month' | 'year'
  let periodDayInput = document.getElementById('period-day-input');
  let periodMonthInput = document.getElementById('period-month-input');
  let periodYearInput = document.getElementById('period-year-input');

  // Exportar a window para que sean accesibles globalmente
  window.periodDayInput = periodDayInput;
  window.periodMonthInput = periodMonthInput;
  window.periodYearInput = periodYearInput;

  // 📅 Cargar citas próximas después del login (se llama en loadBookings)
  // NO se ejecuta al cargar la página, solo después de login exitoso

  async function loadUpcomingBookings() {
    try {
      console.log('📡 Cargando citas próximas...');
      const response = await fetch(`${API_BASE_URL}/api/admin-bookings.php`);
      const data = await response.json();
      
      console.log('📥 Respuesta recibida:', data);
    
    if (data.success && data.bookings.length > 0) {
      console.log(`📦 Total de citas: ${data.bookings.length}`);
      
      // Obtener citas futuras ordenadas por fecha y hora
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      console.log(`📅 Hoy es: ${today}`);
      
      // Mostrar todas las citas para debug
      data.bookings.forEach((b, idx) => {
        console.log(`Cita ${idx}: ${b.name} - ${b.date} ${b.time} - Status: ${b.status}`);
      });
      
      // Incluir citas de hoy y futuras
      const upcomingBookings = data.bookings
        .filter(b => {
          const isConfirmed = !b.status || b.status === 'confirmed';
          const isFutureOrToday = b.date >= today;
          console.log(`Filtrando: ${b.name} - Confirmada: ${isConfirmed}, Futura: ${isFutureOrToday}`);
          return isConfirmed && isFutureOrToday;
        })
        .sort((a, b) => {
          if (a.date !== b.date) return new Date(a.date) - new Date(b.date);
          return a.time.localeCompare(b.time);
        });
      
      console.log(`✅ Citas próximas filtradas: ${upcomingBookings.length}`);
      
      if (upcomingBookings.length > 0) {
        renderUpcomingBookings(upcomingBookings);
      } else {
        upcomingBookingsDiv.innerHTML = '<div style="text-align: center; color: rgba(255,255,255,0.8); padding: 20px;">No hay citas próximas</div>';
      }
    } else {
      console.log('❌ No hay bookings o error en respuesta');
      upcomingBookingsDiv.innerHTML = '<div style="text-align: center; color: rgba(255,255,255,0.8); padding: 20px;">No hay citas registradas</div>';
    }
  } catch (error) {
    console.error('❌ Error cargando citas próximas:', error);
    upcomingBookingsDiv.innerHTML = '<div style="text-align: center; color: rgba(255,255,255,0.8); padding: 20px;">Error al cargar citas</div>';
  }
}

function renderUpcomingBookings(bookings) {
  // Usar funciones importadas de utils.js (ya importadas arriba)
  

  const serviceEmojis = {
    'Corte': '✂️',
    'Barba': '🧔',
    'Combo': '💈',
    'HouseCall': '🏠'
  };

  const serviceColors = {
    'Corte': { bg: 'rgba(34, 197, 94, 0.2)', border: '#22C55E', bgDark: 'rgba(34, 197, 94, 0.3)', text: '#22C55E' },
    'Barba': { bg: 'rgba(168, 85, 247, 0.2)', border: '#A855F7', bgDark: 'rgba(168, 85, 247, 0.3)', text: '#A855F7' },
    'Combo': { bg: 'rgba(59, 130, 246, 0.2)', border: '#3B82F6', bgDark: 'rgba(59, 130, 246, 0.3)', text: '#3B82F6' },
    'HouseCall': { bg: 'rgba(249, 115, 22, 0.2)', border: '#F97316', bgDark: 'rgba(249, 115, 22, 0.3)', text: '#F97316' }
  };
  
  upcomingBookingsDiv.innerHTML = bookings.map(b => {
    const colors = serviceColors[b.service] || serviceColors['Corte'];
    const emoji = serviceEmojis[b.service] || '✂️';
    return `
      <div style="
        background: linear-gradient(135deg, ${colors.bg}, rgba(255,255,255,0.01));
        border: 2px solid ${colors.border};
        border-radius: 14px;
        padding: 16px 18px;
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 18px;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        cursor: pointer;
        flex-wrap: wrap;
      "
      onmouseover="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 12px 28px rgba(0,0,0,0.3)'; this.style.background='linear-gradient(135deg, ${colors.bgDark}, rgba(255,255,255,0.02))';"
      onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.2)'; this.style.background='linear-gradient(135deg, ${colors.bg}, rgba(255,255,255,0.01))';">
        <div style="
          width: 55px;
          height: 55px;
          background: ${colors.bgDark};
          border: 2px solid ${colors.border};
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.8em;
          flex-shrink: 0;
        ">${emoji}</div>
        <div style="display: flex; flex-direction: column; flex: 1 1 0; min-width: 0; gap: 2px;">
          <div style="display: flex; align-items: center; gap: 8px; font-weight: 700; color: #fff; font-size: 1.08em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            <span style="font-size:1.1em;">👤</span> <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${b.name}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 2px;">
            <span style="background: ${colors.text}; color: #fff; border-radius: 20px; font-size: 0.85em; font-weight: 600; padding: 4px 10px; display: inline-block;">${emoji} ${b.service}</span>
            <span style="color: #e0e0e0; font-size: 0.95em;">🕐 ${formatTime(b.time)}</span>
            <span style="color: #e0e0e0; font-size: 0.95em;">📅 ${formatDate(b.date)}</span>
            ${b.phone ? `<span style=\"color:#e0e0e0;font-size:0.95em;\">📱 ${b.phone}</span>` : ''}
            ${b.instagram ? `<span style=\"color:#E4405F;font-size:0.95em;\">📷 <a href=\"https://instagram.com/${b.instagram.replace('@','')}\" target=\"_blank\" style=\"color:#E4405F;text-decoration:underline;\">@${b.instagram.replace('@','')}</a></span>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

let currentBookings = [];

// 🔐 Login
console.log('🔍 Elementos encontrados:', {
  loginForm: !!loginForm,
  loginSection: !!loginSection,
  dashboardSection: !!dashboardSection
});

if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    console.log('🔐 Formulario enviado');
    e.preventDefault();
    const password = document.getElementById('admin-password').value;
    console.log('🔑 Contraseña ingresada:', password ? '****' : '(vacío)');
    console.log('🔑 Contraseña correcta:', ADMIN_PASSWORD ? '****' : '(vacío)');
    
    if (password === ADMIN_PASSWORD) {
      console.log('✅ Login exitoso');
      loginSection.classList.remove('active');
      dashboardSection.classList.add('active');
      // Cargar bookings y actualizar métricas después
      loadBookings();
      loadUpcomingBookings(); // 📅 Cargar citas próximas solo después del login
    } else {
      console.log('❌ Contraseña incorrecta');
      document.getElementById('login-error').textContent = '❌ Contraseña incorrecta';
    }
  });
} else {
  console.error('❌ loginForm no encontrado');
}

// 🚪 Logout
logoutBtn.addEventListener('click', () => {
  loginSection.classList.add('active');
  dashboardSection.classList.remove('active');
  document.getElementById('admin-password').value = '';
  document.getElementById('login-error').textContent = '';
});

// 🔄 Refresh
if (refreshBtn) {
  refreshBtn.addEventListener('click', loadBookings);
}

// ➕ Mostrar/Ocultar formulario de cita manual
const addManualBookingBtn = document.getElementById('add-manual-booking-btn');
const manualBookingFormSection = document.getElementById('manual-booking-form-section');
const manualBookingForm = document.getElementById('manual-booking-form');
const cancelManualFormBtn = document.getElementById('cancel-manual-form');
const manualServiceSelect = document.getElementById('manual-service');
const manualHousecallSection = document.getElementById('manual-housecall-section');



if (addManualBookingBtn && manualBookingFormSection) {
  addManualBookingBtn.addEventListener('click', () => {
    manualBookingFormSection.style.display = 'flex';
  });
}

if (cancelManualFormBtn && manualBookingFormSection && manualBookingForm) {
  cancelManualFormBtn.addEventListener('click', () => {
    manualBookingFormSection.style.display = 'none';
    manualBookingForm.reset();
  });
}

if (manualBookingFormSection && manualBookingForm) {
  manualBookingFormSection.addEventListener('mousedown', (e) => {
    if (e.target === manualBookingFormSection) {
      manualBookingFormSection.style.display = 'none';
      manualBookingForm.reset();
    }
  });
}

if (manualServiceSelect && manualHousecallSection) {
  manualServiceSelect.addEventListener('change', (e) => {
    manualHousecallSection.style.display = e.target.value === 'HouseCall' ? 'block' : 'none';
  });
}

// 💾 Guardar cita manual
manualBookingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const bookingData = {
    clientName: document.getElementById('manual-client-name').value,
    clientEmail: document.getElementById('manual-client-email').value,
    clientPhone: document.getElementById('manual-client-phone').value,
    clientInstagram: document.getElementById('manual-client-instagram').value,
    service: document.getElementById('manual-service').value,
    date: document.getElementById('manual-date').value,
    time: document.getElementById('manual-time').value,
    housecallAddress: document.getElementById('manual-housecall-address').value || '',
    isManualEntry: true
  };
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/booking.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      showMessage('✅ Cita manual registrada correctamente', 'success');
      manualBookingForm.reset();
      manualBookingFormSection.style.display = 'none';
      loadBookings();
    } else {
      showMessage('❌ ' + data.message, 'error');
    }
  } catch (error) {
    showMessage('❌ Error al guardar cita manual', 'error');
    console.error(error);
  }
});

// 📊 Actualizar métricas del dashboard
function updateMetrics(bookings) {
  // Precios por servicio
  const servicePrices = {
    'Corte': 40,
    'Barba': 40,
    'Combo': 50,
    'HouseCall': 100
  };
  
  // Filtrar solo citas válidas (no canceladas)
  const confirmedBookings = bookings.filter(b => b.status !== 'cancelled');

  // Filtros por período
  let byPeriod = confirmedBookings;
  if (currentPeriod === 'day') {
    const selectedDay = periodDayInput && periodDayInput.value ? new Date(periodDayInput.value + 'T00:00:00') : new Date();
    const dayStr = selectedDay.toISOString().split('T')[0];
    byPeriod = confirmedBookings.filter(b => b.date === dayStr);
  } else if (currentPeriod === 'month') {
    let targetYear, targetMonth;
    if (periodMonthInput && periodMonthInput.value) {
      const [y, m] = periodMonthInput.value.split('-').map(Number);
      targetYear = y; targetMonth = m - 1;
    } else {
      const now = new Date();
      targetYear = now.getFullYear();
      targetMonth = now.getMonth();
    }
    byPeriod = confirmedBookings.filter(b => {
      const d = new Date(b.date + 'T00:00:00');
      return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });
  } else if (currentPeriod === 'year') {
    const targetYear = (periodYearInput && periodYearInput.value) ? Number(periodYearInput.value) : new Date().getFullYear();
    byPeriod = confirmedBookings.filter(b => {
      const d = new Date(b.date + 'T00:00:00');
      return d.getFullYear() === targetYear;
    });
  }
  
  // Contar y sumar por servicio
  const metrics = {
    'Corte': { count: 0, revenue: 0 },
    'Barba': { count: 0, revenue: 0 },
    'Combo': { count: 0, revenue: 0 },
    'HouseCall': { count: 0, revenue: 0 }
  };
  
  let totalCount = 0;
  let totalRevenue = 0;
  
  byPeriod.forEach(booking => {
    const service = booking.service;
    const price = servicePrices[service] || 40;
    
    if (metrics[service]) {
      metrics[service].count++;
      metrics[service].revenue += price;
      totalCount++;
      totalRevenue += price;
    }
  });
  
  // Actualizar elementos en el DOM
  document.getElementById('metric-corte-count').textContent = metrics['Corte'].count;
  document.getElementById('metric-corte-revenue').textContent = metrics['Corte'].revenue;
  
  document.getElementById('metric-barba-count').textContent = metrics['Barba'].count;
  document.getElementById('metric-barba-revenue').textContent = metrics['Barba'].revenue;
  
  document.getElementById('metric-combo-count').textContent = metrics['Combo'].count;
  document.getElementById('metric-combo-revenue').textContent = metrics['Combo'].revenue;
  
  document.getElementById('metric-housecall-count').textContent = metrics['HouseCall'].count;
  document.getElementById('metric-housecall-revenue').textContent = metrics['HouseCall'].revenue;
  
  document.getElementById('metric-total-count').textContent = totalCount;
  document.getElementById('metric-total-revenue').textContent = totalRevenue;

  // Resumen de período
  if (currentPeriod === 'day' && periodDayInput && periodDayInput.value) {
    // Mostrar fecha legible
    const d = new Date(periodDayInput.value + 'T00:00:00');
    const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    periodLabel.textContent = d.toLocaleDateString('es-ES', opts);
  } else if (currentPeriod === 'month' && periodMonthInput && periodMonthInput.value) {
    const [y, m] = periodMonthInput.value.split('-');
    const d = new Date(Number(y), Number(m) - 1, 1);
    const opts = { year: 'numeric', month: 'long' };
    // Mostrar el mes actual si es el mes actual
    const now = new Date();
    if (now.getFullYear() === d.getFullYear() && now.getMonth() === d.getMonth()) {
      periodLabel.textContent = 'Mes actual (' + d.toLocaleDateString('es-ES', opts) + ')';
    } else {
      periodLabel.textContent = d.toLocaleDateString('es-ES', opts);
    }
  } else if (currentPeriod === 'year' && periodYearInput && periodYearInput.value) {
    periodLabel.textContent = periodYearInput.value;
  } else {
    periodLabel.textContent = currentPeriod === 'day' ? 'Día seleccionado' : (currentPeriod === 'month' ? 'Mes seleccionado' : 'Año seleccionado');
  }
  periodTotalEl.textContent = totalRevenue;
  
  console.log(`📊 Métricas: Cortes=${metrics['Corte'].count} ($${metrics['Corte'].revenue}), Barbas=${metrics['Barba'].count} ($${metrics['Barba'].revenue}), Combos=${metrics['Combo'].count} ($${metrics['Combo'].revenue}), HouseCalls=${metrics['HouseCall'].count} ($${metrics['HouseCall'].revenue}), Total: ${totalCount} citas = $${totalRevenue}`);
}

// �📂 Cargar reservas
async function loadBookings() {
  try {
    console.log(`📡 Cargando citas desde: ${API_BASE_URL}/api/admin-bookings.php`);
    const response = await fetch(`${API_BASE_URL}/api/admin-bookings.php`);
    const data = await response.json();
    
    console.log('📥 Respuesta del servidor:', data);
    
    if (data.success) {
      currentBookings = data.bookings;
      // Actualizar métricas y tabla SIEMPRE después de cargar los datos
      updateMetrics(currentBookings);
      renderBookings(currentBookings);
      console.log(`✅ ${currentBookings.length} citas cargadas`);
    } else {
      console.error('❌ Error en respuesta:', data.error);
      showMessage('❌ Error cargando reservas: ' + data.error, 'error');
    }
  } catch (error) {
    showMessage('❌ Error cargando reservas', 'error');
    console.error('Error completo:', error);
  }
}

// Toggle período
// Toggle período
function setActive(btn) {
  [periodDayBtn, periodMonthBtn, periodYearBtn].forEach(b => {
    if (!b) return;
    if (b === btn) {
      b.style.background = '#7C3AED';
      b.style.color = 'white';
    } else {
      b.style.background = 'rgba(124,58,237,0.15)';
      b.style.color = '#4C1D95';
    }
  });
}

function showInputs() {
  if (periodDayInput) periodDayInput.style.display = currentPeriod === 'day' ? 'block' : 'none';
  if (periodMonthInput) periodMonthInput.style.display = currentPeriod === 'month' ? 'block' : 'none';
  if (periodYearInput) periodYearInput.style.display = currentPeriod === 'year' ? 'block' : 'none';
}

if (periodDayBtn && periodMonthBtn && periodYearBtn) {
  periodDayBtn.addEventListener('click', () => {
    currentPeriod = 'day';
    setActive(periodDayBtn);
    showInputs();
    // Poner el input de fecha al día de hoy si está vacío o diferente
    if (periodDayInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const todayStr = `${yyyy}-${mm}-${dd}`;
      if (!periodDayInput.value || periodDayInput.value !== todayStr) {
        periodDayInput.value = todayStr;
      }
    }
    if (currentBookings && currentBookings.length) updateMetrics(currentBookings);
  });
  
  periodMonthBtn.addEventListener('click', () => {
    currentPeriod = 'month';
    setActive(periodMonthBtn);
    showInputs();
    // Poner el input de mes al mes actual si está vacío
    if (periodMonthInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const monthStr = `${yyyy}-${mm}`;
      if (!periodMonthInput.value || periodMonthInput.value !== monthStr) {
        periodMonthInput.value = monthStr;
      }
    }
    if (currentBookings && currentBookings.length) updateMetrics(currentBookings);
  });
  
  periodYearBtn.addEventListener('click', () => {
    currentPeriod = 'year';
    setActive(periodYearBtn);
    showInputs();
    // Poner el input de año al año actual si está vacío
    if (periodYearInput) {
      const today = new Date();
      const yyyy = today.getFullYear();
      if (!periodYearInput.value || periodYearInput.value !== String(yyyy)) {
        periodYearInput.value = String(yyyy);
      }
    }
    if (currentBookings && currentBookings.length) updateMetrics(currentBookings);
  });

  // Input change handlers to recompute
  ['change','input'].forEach(evt => {
    if (periodDayInput) periodDayInput.addEventListener(evt, () => currentBookings && currentBookings.length && updateMetrics(currentBookings));
    if (periodMonthInput) periodMonthInput.addEventListener(evt, () => currentBookings && currentBookings.length && updateMetrics(currentBookings));
    if (periodYearInput) periodYearInput.addEventListener(evt, () => currentBookings && currentBookings.length && updateMetrics(currentBookings));
  });

  // Inicializar el período por defecto visualmente
  setActive(periodMonthBtn);
  showInputs();
}

// 📋 Renderizar tabla
function renderBookings(bookings) {
  if (bookings.length === 0) {
    bookingsBody.innerHTML = '<tr class="loading"><td colspan="9">📭 Sin reservas</td></tr>';
    return;
  }

  // Función para formatear fecha completa en español
  const formatFullDate = (dateStr) => {
    const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const date = new Date(dateStr + 'T00:00:00');
    const dayName = days[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${dayName} ${day} de ${month} de ${year}`;
  };

  // Función para convertir hora a formato AM/PM
  const formatTime = (time24) => {
    const [hours, minutes] = time24.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12;
    return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
  };

  // Ya vienen ordenadas por created_at del servidor (más reciente primero)
  // No necesitamos reordenar aquí
  bookingsBody.innerHTML = bookings.map(booking => {
    // Si algún campo es undefined, null, vacío o '---', no mostrar nada
    const safe = val => (val && val !== 'undefined' && val !== '—' && val !== '---') ? val : '';
    return `
      <tr style="border-bottom: 3px solid #111;">
        <td><strong>${safe(booking.name)}</strong></td>
        <td>${safe(booking.email)}</td>
        <td>${safe(booking.phone)}</td>
        <td>${booking.instagram && booking.instagram !== 'undefined' && booking.instagram !== '—' && booking.instagram !== '---' ? `<a href="https://instagram.com/${booking.instagram.replace('@', '')}" target="_blank" style="color: #E4405F;">@${booking.instagram.replace('@', '')}</a>` : ''}</td>
        <td>${safe(booking.service)}</td>
        <td><strong>${formatFullDate(booking.date)}</strong></td>
        <td>${formatTime(booking.time)}</td>
        <td>
          ${booking.status === 'cancelled' 
            ? '<span class="status-cancelled">❌ Cancelada</span>'
            : '<span class="status-confirmed">✅ Confirmada</span>'
          }
        </td>
        <td>
          <div class="actions" style="display:flex;gap:8px;">
            ${booking.status !== 'cancelled' ? `
              <button class="btn-edit" onclick="openEditModal('${booking.id}')">✏️ Editar</button>
              <button class="btn-delete" onclick="openCancelModal('${booking.id}')">❌ Cancelar</button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ✏️ Abrir modal de edición
window.openEditModal = function openEditModal(bookingId) {
  const booking = currentBookings.find(b => b.id === bookingId);
  if (!booking) return;

  document.getElementById('edit-id').value = booking.id;
  document.getElementById('edit-name').value = booking.name;
  document.getElementById('edit-email').value = booking.email;
  document.getElementById('edit-service').value = booking.service;
  document.getElementById('edit-date').value = booking.date;
  document.getElementById('edit-time').value = booking.time;
  document.getElementById('edit-notes').value = booking.notes || '';

  editModal.classList.add('active');
}

// ❌ Abrir modal de cancelación
window.openCancelModal = function openCancelModal(bookingId) {
  const booking = currentBookings.find(b => b.id === bookingId);
  if (!booking) return;

  document.getElementById('cancel-id').value = booking.id;
  document.getElementById('cancel-client-name').textContent = `Cliente: ${booking.name}`;
  document.getElementById('cancel-reason').value = '';
  document.getElementById('notify-client').checked = true;

  cancelModal.classList.add('active');
}

// 💾 Guardar cambios de cita
editForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const bookingId = document.getElementById('edit-id').value;
  const newDate = document.getElementById('edit-date').value;
  const newTime = document.getElementById('edit-time').value;
  const notes = document.getElementById('edit-notes').value;

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin-bookings.php?id=${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: newDate,
        time: newTime,
        notes
      })
    });

    const data = await response.json();

    if (data.success) {
      showMessage('✅ Cita actualizada correctamente', 'success');
      editModal.classList.remove('active');
      loadBookings();
    } else {
      showMessage(`❌ ${data.message || 'Error al actualizar'}`, 'error');
    }
  } catch (error) {
    showMessage('❌ Error al actualizar cita', 'error');
    console.error(error);
  }
});

// ❌ Cancelar cita
cancelForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const bookingId = document.getElementById('cancel-id').value;
  const reason = document.getElementById('cancel-reason').value;
  const notifyClient = document.getElementById('notify-client').checked;

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin-bookings.php?id=${bookingId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason,
        notifyClient
      })
    });

    const data = await response.json();

    if (data.success) {
      showMessage('✅ Cita cancelada correctamente', 'success');
      cancelModal.classList.remove('active');
      loadBookings();
    } else {
      showMessage(`❌ ${data.message || 'Error al cancelar'}`, 'error');
    }
  } catch (error) {
    showMessage('❌ Error al cancelar cita', 'error');
    console.error(error);
  }
});

// Cerrar modales
document.querySelectorAll('.close-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.target.closest('.modal').classList.remove('active');
  });
});

document.querySelectorAll('.btn-cancel').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.target.closest('.modal').classList.remove('active');
  });
});

// Cerrar modal al hacer click fuera
document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });
});

// 📢 Mostrar mensajes
function showMessage(text, type) {
  const msgEl = document.getElementById('status-message');
  msgEl.textContent = text;
  msgEl.className = `show ${type}`;
  
  setTimeout(() => {
    msgEl.classList.remove('show');
  }, 5000);
}

// 🔍 Filtros
const filterDateEl = document.getElementById('filter-date');
const filterStatusEl = document.getElementById('filter-status');
if (filterDateEl) filterDateEl.addEventListener('change', filterBookings);
if (filterStatusEl) filterStatusEl.addEventListener('change', filterBookings);

function filterBookings() {
  const dateFilter = document.getElementById('filter-date')?.value;
  const statusFilter = document.getElementById('filter-status')?.value;

  let filtered = currentBookings;

  if (dateFilter) {
    filtered = filtered.filter(b => b.date === dateFilter);
  }

  if (statusFilter) {
    filtered = filtered.filter(b => b.status === statusFilter);
  }

  renderBookings(filtered);
}

}); // <-- Cierra el bloque DOMContentLoaded correctamente
