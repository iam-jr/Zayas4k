console.log("[DEBUG] app.js cargado correctamente");
/**
 * Zayas4k — Calendario de reservas (DEMO local, estilo Booksy violeta)
 * - 12h am/pm y último inicio 7:00 pm (fijo).
 * - Anti-jank: bloquea altura del grid de horas durante el re-render.
 * - SIN persistencia de datos personales ni de UI (no se guarda nombre/email/teléfono ni selecciones).
 * - ICS + Google Calendar con TZ y ubicación.
 */

/* ===================== Configuración ===================== */
const TIMEZONE = "America/Puerto_Rico";
const OPEN_DAYS = [2, 3, 4, 5, 6]; // 0=Dom ... 6=Sáb (Mar–Sáb) para servicios en barbería
const OPEN_HOUR = 8;               // 8:00 am (barbería)
const CLOSE_HOUR = 19;             // 7:00 pm (barbería)
const SLOT_MINUTES = 15;
const STORAGE_KEY = "z4k_bookings_v1"; // SOLO reservas DEMO (no datos personales)
const DEMO_SEED = true;

/* ===================== Estado (no se persiste) ===================== */
let viewYear, viewMonth;   // mes visible
let selectedDate = null;   // Date (día)
let selectedTime = null;   // "HH:MM" 24h
let selectedService = null;// {name, duration, price}

/* ===================== Slideshow automático ===================== */
function initSlideshow() {
  const slides = $$('.slide');
  if (slides.length === 0) return;
  
  let currentSlide = 0;
  
  function showSlide(index) {
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === index);
    });
  }
  
  function nextSlide() {
    currentSlide = (currentSlide + 1) % slides.length;
    showSlide(currentSlide);
  }
  
  // Cambiar cada 2 segundos
  setInterval(nextSlide, 2000);
}

/* ===================== Utils ===================== */
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const pad = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const isToday = (d) => startOfDay(d).getTime() === startOfDay(new Date()).getTime();
const clamp = (num, min, max) => Math.max(min, Math.min(num, max));
const fmtMonth = (y, m) =>
  new Date(y, m, 1).toLocaleString("es-PR", { month: "long", year: "numeric", timeZone: TIMEZONE });

function safeJSONParse(str, fallback = {}) { try { return JSON.parse(str) || fallback; } catch { return fallback; } }
const loadBookings = () => safeJSONParse(localStorage.getItem(STORAGE_KEY), {});
const saveBookings = (data) => localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

const isHouseCallSelected = () => {
  const sel = document.getElementById("serviceId");
  return sel?.value === "HouseCall";
};


import { to12h } from './utils.js';

/* 12h para UI (manteniendo 24h interna) */
// Ya importada desde utils.js



/* ===================== Calendario ===================== */
function renderCalendar(y, m) {
  viewYear = y; viewMonth = m;
  const cal = $("#calendar");
  if (!cal) return;

  // Anti-jank: bloquear altura mientras re-renderiza
  const prevH = cal.offsetHeight;
  if (prevH > 0) cal.style.minHeight = prevH + "px";

  cal.innerHTML = "";

  // Encabezados
  const dows = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  dows.forEach((dn) => {
    const el = document.createElement("div");
    el.className = "dow";
    el.textContent = dn;
    cal.appendChild(el);
  });

  const first = new Date(y, m, 1);
  const startOffset = (first.getDay() + 6) % 7; // Lunes=0
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  // Relleno
  for (let i = 0; i < startOffset; i++) {
    const slot = document.createElement("div");
    slot.setAttribute("aria-hidden", "true");
    cal.appendChild(slot);
  }

  const bookings = loadBookings();
  const houseCall = isHouseCallSelected();
  const todaySoD = startOfDay(new Date());

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(y, m, day);
    const open = houseCall ? true : OPEN_DAYS.includes(d.getDay());
    const past = startOfDay(d) < todaySoD; // hoy no es "pasado"

    const tile = document.createElement("button");
    tile.className = "day";
    tile.type = "button";
    tile.setAttribute("role", "gridcell");
    tile.setAttribute("tabindex", past || !open ? "-1" : "0");
    tile.setAttribute("aria-disabled", (!open || past) ? "true" : "false");
    tile.dataset.date = d.toISOString();

    const num = document.createElement("div");
    num.className = "num";
    num.textContent = day;

    const badge = document.createElement("div");
    badge.className = "badge";

    // disponibilidad
    const totalSlots = generateDaySlots(d, 45, houseCall).length;
    const used = (bookings[dateKey(d)] || []).length;
    const free = Math.max(totalSlots - used, 0);

    if (!open) {
      setBadge(badge, "Cerrado", "red"); tile.title = "Cerrado";
    } else if (free <= 0) {
      setBadge(badge, "Lleno", "red"); tile.title = "Sin espacios";
    } else if (free < totalSlots * 0.35) {
      setBadge(badge, "Parcial", "orange"); tile.title = `Quedan pocos (${free})`;
    } else {
      setBadge(badge, "Disponible", "white"); tile.title = `Disponible (${free})`;
    }

    if (isToday(d)) tile.dataset.today = "true";

    tile.appendChild(num);
    tile.appendChild(badge);

    if (!past && open) {
      tile.addEventListener("click", () => onSelectDay(tile, cal));
      tile.addEventListener("keydown", (ev) => handleDayKeyDown(ev, tile, cal));
    }

    cal.appendChild(tile);
  }

  const header = $("#current-month");
  if (header) header.textContent = fmtMonth(y, m);

  requestAnimationFrame(()=>{ cal.style.minHeight = ""; });
}

function setBadge(el, text, tone) {
  el.className = "badge " + tone;
  el.textContent = text;
}

function onSelectDay(tile, calRoot) {
  $$(".day.selected", calRoot).forEach((n) => {
    n.classList.remove("selected");
    n.setAttribute("aria-selected", "false");
  });

  tile.classList.add("selected");
  tile.setAttribute("aria-selected", "true");

  selectedDate = new Date(tile.dataset.date);
  selectedTime = null; // reset hora
  stepTo(2);
  renderHours();
  updateSummary();
  enableReserveIfReady();
}

function handleDayKeyDown(ev, tile, calRoot) {
  const code = ev.key;
  const days = $$(".day:not([aria-disabled='true'])", calRoot);
  const idx = days.indexOf(tile);
  if (idx < 0) return;

  const cols = 7;
  let nextIndex = null;

  if (code === "ArrowRight") nextIndex = clamp(idx + 1, 0, days.length - 1);
  else if (code === "ArrowLeft") nextIndex = clamp(idx - 1, 0, days.length - 1);
  else if (code === "ArrowDown") nextIndex = clamp(idx + cols, 0, days.length - 1);
  else if (code === "ArrowUp") nextIndex = clamp(idx - cols, 0, days.length - 1);
  else if (code === "Home") nextIndex = 0;
  else if (code === "End") nextIndex = days.length - 1;
  else if (code === "Enter" || code === " ") { ev.preventDefault(); tile.click(); return; }

  if (nextIndex !== null) {
    ev.preventDefault();
    days[nextIndex].focus({ preventScroll: true });
  }
}

/* ===================== Slots / Horas ===================== */
/* 10:00 am → 7:00 pm (incluyente) en pasos de SLOT_MINUTES */
function generateDaySlots(dateObj, serviceMinutes, allowAllDay=false){
  const slots = [];

  const startHour = allowAllDay ? 0 : OPEN_HOUR;
  const endHour = allowAllDay ? 23 : CLOSE_HOUR;

  const start = new Date(dateObj);
  start.setHours(startHour, 0, 0, 0);

  const end = new Date(dateObj);
  end.setHours(endHour, allowAllDay ? 59 : 0, 0, 0); // si all-day, permitir último inicio 23:45

  // Siempre empezar en punto (ej: 8:00, 8:15...)
  for (let t = new Date(start); t.getTime() <= end.getTime(); ){
    const hh = pad(t.getHours());
    const mm = pad(t.getMinutes());
    slots.push(`${hh}:${mm}`);
    t.setMinutes(t.getMinutes() + SLOT_MINUTES, 0, 0);
  }
  return slots;
}

async function renderHours(){
  const grid = $("#hours");
  if (!grid) return;

  // Anti-jank: bloquear altura mientras re-renderiza
  const prevH = grid.offsetHeight;
  if (prevH > 0) grid.style.minHeight = prevH + "px";

  grid.innerHTML = "";

  // Limpia aviso anterior (si existía)
  const prevNotice = grid.previousElementSibling;
  if (prevNotice && prevNotice.classList?.contains("muted")) prevNotice.remove();

  if (!selectedDate) {
    grid.innerHTML = `<p class="muted">Antes de escoger la hora, elige un dia. Horas según el día abierto (Mar–Sáb 8:00am–7:00pm) y la duración del servicio.</p>`;
    requestAnimationFrame(()=>{ grid.style.minHeight = ""; });
    return;
  }

  // Duración del servicio
  const sel = $("#serviceId");
  const opt = sel?.options[sel.selectedIndex];
  const houseCall = isHouseCallSelected();
  const serviceMinutes = opt && opt.dataset.duration ? parseInt(opt.dataset.duration, 10) : 45;

  const allStarts = generateDaySlots(selectedDate, serviceMinutes, houseCall);

  // Quitar horas pasadas si es hoy
  const now = new Date();
  const validStarts = allStarts.filter((h) => {
    if (!isToday(selectedDate)) return true;
    const [hh, mm] = h.split(":").map((n) => parseInt(n, 10));
    const cand = new Date(selectedDate);
    cand.setHours(hh, mm, 0, 0);
    return cand.getTime() > now.getTime() + 5 * 60 * 1000;
  });

  // Consultar backend para horas ocupadas
  const year = selectedDate.getFullYear();
  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const day = String(selectedDate.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;
  
  let busy = new Set();
  try {
    const res = await fetch(`/api/booked-times.php?date=${dateStr}`);
    const data = await res.json();
    // Bloquear la hora reservada y los siguientes 45 minutos (ej: 14:15 bloquea 14:15, 14:30, 14:45, 15:00)
    busy = new Set();
    if (data.times && Array.isArray(data.times)) {
      data.times.forEach((t) => {
        // t = '14:15' por ejemplo
        const [h, m] = t.split(":").map(Number);
        for (let i = 0; i < 4; i++) {
          const d = new Date(2000, 0, 1, h, m + i * 15);
          const hh = String(d.getHours()).padStart(2, '0');
          const mm = String(d.getMinutes()).padStart(2, '0');
          busy.add(`${hh}:${mm}`);
        }
      });
    }
  } catch (err) {
    console.error('Error obteniendo horas ocupadas:', err);
  }

  const frag = document.createDocumentFragment();
  validStarts.forEach((h, idx) => {
    const b = document.createElement("button");
    b.className = "hour";
    b.type = "button";
    b.textContent = to12h(h);
    b.dataset.time24 = h;

    if (busy.has(h)) {
      b.classList.add("is-full");
      b.setAttribute("aria-disabled", "true");
      b.disabled = true;
      b.title = "Ocupado";
    } else {
      b.setAttribute("tabindex", "0");
      b.addEventListener("click", () => onSelectHour(b, grid, h));
      b.addEventListener("keydown", (ev) => handleHourKeyDown(ev, b, grid));
      if (idx === 0 && $(".day.selected")) b.dataset.autofocus = "true";
    }

    frag.appendChild(b);
  });
  grid.appendChild(frag);

  const allBusy = validStarts.length > 0 && validStarts.every((h) => busy.has(h));
  if (allBusy) {
    const prevNotice = grid.previousElementSibling;
    if (prevNotice && prevNotice.classList?.contains("muted")) prevNotice.remove();
    const notice = document.createElement("p");
    notice.className = "muted";
    notice.textContent = "No hay horas disponibles para este día.";
    grid.insertAdjacentElement("beforebegin", notice);
  }

  requestAnimationFrame(() => {
    const auto = $(".hour[data-autofocus='true']", grid);
    if (auto) { auto.focus({ preventScroll: true }); auto.removeAttribute("data-autofocus"); }
    grid.style.minHeight = "";
  });
}

function onSelectHour(btn, grid, time) {
  $$(".hour.selected", grid).forEach((n) => n.classList.remove("selected"));
  btn.classList.add("selected");
  selectedTime = time; // 24h
  stepTo(3);
  updateSummary();
  enableReserveIfReady();
}

function handleHourKeyDown(ev, btn, gridRoot) {
  const code = ev.key;
  const hours = $$(".hour", gridRoot);
  const idx = hours.indexOf(btn);
  if (idx < 0) return;

  const cols = getComputedStyle(gridRoot).gridTemplateColumns.split(" ").length || 3;
  let nextIndex = null;

  if (code === "ArrowRight") nextIndex = clamp(idx + 1, 0, hours.length - 1);
  else if (code === "ArrowLeft") nextIndex = clamp(idx - 1, 0, hours.length - 1);
  else if (code === "ArrowDown") nextIndex = clamp(idx + cols, 0, hours.length - 1);
  else if (code === "ArrowUp") nextIndex = clamp(idx - cols, 0, hours.length - 1);
  else if (code === "Home") nextIndex = 0;
  else if (code === "End") nextIndex = hours.length - 1;
  else if (code === "Enter" || code === " ") { ev.preventDefault(); btn.click(); return; }

  if (nextIndex !== null) {
    ev.preventDefault();
    hours[nextIndex].focus({ preventScroll: true });
  }
}

/* ===================== Pasos ===================== */
function stepTo(n) {
  $$(".step").forEach((el, i) => el.classList.toggle("active", i === n - 1));
}

/* ===================== Servicio / Datos del cliente ===================== */
$("#serviceId")?.addEventListener("change", (e) => {
  const opt = e.target.options[e.target.selectedIndex];
  const prevService = selectedService ? selectedService.name : null;
  if (opt && opt.value) {
    selectedService = {
      name: opt.value,
      duration: parseInt(opt.dataset.duration, 10),
      price: parseFloat(opt.dataset.price),
    };
    if ($("#serviceDuration")) $("#serviceDuration").value = `${selectedService.duration} min`;
    if ($("#servicePrice")) $("#servicePrice").value = `$${selectedService.price.toFixed(2)}`;
    // Solo reinicia calendario y hora si HouseCall está involucrado
    const isNowHouseCall = opt.value === "HouseCall";
    const wasHouseCall = prevService === "HouseCall";
    if (isNowHouseCall || wasHouseCall) {
      renderCalendar(viewYear, viewMonth);
      renderHours();
    }
  } else {
    selectedService = null;
    if ($("#serviceDuration")) $("#serviceDuration").value = "—";
    if ($("#servicePrice")) $("#servicePrice").value = "—";
  }
  updateSummary();
  enableReserveIfReady();
});

/* IMPORTANTE: No guardar datos del cliente en ningún lado */
$$("#client-form input, #client-form select").forEach((el) => {
  el.addEventListener("input", () => {
    // Solo actualizar UI; NO guardamos en localStorage / sessionStorage
    updateSummary();
    enableReserveIfReady();
  });
});

/* ===================== Resumen ===================== */
function updateSummary() {
  const parts = [];
  if (selectedService) {
    let label = escapeHTML(selectedService.name);
    // Si el nombre contiene "Masaje" o es el combo, mostrarlo
    if (label.toLowerCase().includes('masaje')) {
      label += ' (Masaje)';
    }
    parts.push(`Servicio: <strong>${label}</strong>`);
  }
  if (selectedDate)
    parts.push(
      `Día: <strong>${selectedDate.toLocaleDateString("es-PR", {
        weekday: "long", day: "2-digit", month: "long", year: "numeric",
      })}</strong>`
    );
  if (selectedTime) parts.push(`Hora: <strong>${to12h(selectedTime)}</strong>`);
  const name = $("#clientName")?.value?.trim();
  if (name) parts.push(`Cliente: <strong>${escapeHTML(name)}</strong>`);
  if ($("#summary")) $("#summary").innerHTML = parts.length ? parts.join(" • ") : "Selecciona día, hora y servicio para ver el resumen.";
}

function enableReserveIfReady() {
  const ready =
    selectedDate &&
    selectedTime &&
    selectedService &&
    $("#clientName")?.checkValidity() &&
    $("#clientEmail")?.checkValidity();

  if ($("#reserve-btn")) $("#reserve-btn").disabled = !ready;
  if ($("#add-ics")) $("#add-ics").disabled = !ready;
  $("#add-google")?.classList.toggle("disabled", !ready);
}




/* ===================== ICS y Google Calendar ===================== */
$("#add-ics")?.addEventListener("click", () => {
  const { startUTC, endUTC, title, desc } = buildEventTimes();
  const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Z4K//Barber//ES
BEGIN:VEVENT
UID:${crypto.randomUUID()}
DTSTAMP:${toICS(new Date())}
DTSTART:${toICS(startUTC)}
DTEND:${toICS(endUTC)}
SUMMARY:${title}
DESCRIPTION:${desc}
LOCATION:Ponce, PR
END:VEVENT
END:VCALENDAR`;
  const blob = new Blob([ics], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "zayas4k.ics";
  a.click();
  URL.revokeObjectURL(url);
});

$("#add-google")?.addEventListener("click", (e) => {
  if (e.currentTarget.classList.contains("disabled")) return;
  const { startUTC, endUTC, title, desc } = buildEventTimes();
  const fmt = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const href =
    `https://calendar.google.com/calendar/render` +
    `?action=TEMPLATE` +
    `&text=${encodeURIComponent(title)}` +
    `&details=${encodeURIComponent(desc)}` +
    `&location=${encodeURIComponent("Ponce, PR")}` +
    `&ctz=${encodeURIComponent(TIMEZONE)}` +
    `&dates=${fmt(startUTC)}/${fmt(endUTC)}`;
  e.currentTarget.href = href;
});

function buildEventTimes() {
  const [hh, mm] = (selectedTime || "00:00").split(":").map(Number);
  const start = new Date(selectedDate); start.setHours(hh, mm, 0, 0);
  const end = new Date(start.getTime() + selectedService.duration * 60000);

  const startUTC = new Date(start.getTime() - start.getTimezoneOffset() * 60000);
  const endUTC = new Date(end.getTime() - end.getTimezoneOffset() * 60000);

  const title = `Cita ${selectedService.name} — Zayas4k Barber`;
  const desc = `Servicio: ${selectedService.name} (${selectedService.duration} min) — $${selectedService.price.toFixed(2)}. Ubicación: Carolina, PR.`;
  return { startUTC, endUTC, title: sanitizeICS(title), desc: sanitizeICS(desc) };
}

function toICS(d) {
  // YYYYMMDDTHHMMSSZ
  const y = d.getUTCFullYear();
  const m = pad(d.getUTCMonth() + 1);
  const da = pad(d.getUTCDate());
  const hh = pad(d.getUTCHours());
  const mm = pad(d.getUTCMinutes());
  const ss = pad(d.getUTCSeconds());
  return `${y}${m}${da}T${hh}${mm}${ss}Z`;
}

/* ===================== Nav Meses ===================== */
$("#prev-month")?.addEventListener("click", () => {
  const d = new Date(viewYear, viewMonth - 1, 1);
  renderCalendar(d.getFullYear(), d.getMonth());
  renderHours();
});
$("#next-month")?.addEventListener("click", () => {
  const d = new Date(viewYear, viewMonth + 1, 1);
  renderCalendar(d.getFullYear(), d.getMonth());
  renderHours();
});

/* CTA (ir al paso 1) */
["cta-open", "cta-open-2", "cta-open-mobile"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => stepTo(1));
});
/* ===================== Reserva Backend ===================== */

// Botón de reserva

document.getElementById("reserve-btn")?.addEventListener("click", async () => {
  const msg = document.getElementById("msg");
  if (msg) msg.textContent = "";
  if (!selectedDate || !selectedTime || !selectedService) {
    if (msg) {
      msg.textContent = "Por favor completa fecha, hora y servicio";
      msg.className = "status error";
    }
    return;
  }

  const clientName = document.getElementById("clientName")?.value?.trim();
  const clientEmail = document.getElementById("clientEmail")?.value?.trim();
  const clientPhone = document.getElementById("clientPhone")?.value?.trim();
  const clientInstagram = document.getElementById("clientInstagram")?.value?.trim();
  const housecallAddress = document.getElementById("housecallAddress")?.value?.trim();

  if (!clientName || !clientEmail) {
    if (msg) {
      msg.textContent = "Por favor, ingresa nombre y email.";
      msg.className = "status error";
    }
    return;
  }

  const year = selectedDate.getFullYear();
  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
  const day = String(selectedDate.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;

  const payload = {
    clientName,
    clientEmail,
    clientPhone,
    clientInstagram,
    service: selectedService.name,
    date: dateStr,
    time: selectedTime,
    housecallAddress: selectedService.name === 'HouseCall' ? housecallAddress : ''
  };

  try {
    const res = await fetch('api/booking.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      if (msg) {
        msg.textContent = "✅ ¡Cita confirmada! Redirigiendo...";
        msg.className = "status success";
      }
      setTimeout(() => {
        // Pasar detalles por URL
        const params = new URLSearchParams({
          name: clientName,
          date: dateStr,
          time: selectedTime,
          service: selectedService.name,
          email: clientEmail,
          phone: clientPhone,
          instagram: clientInstagram,
          address: payload.housecallAddress
        });
        // Redirigir a la página correcta y pasar todos los datos
        window.location.href = `confirmacion/index.html?${params.toString()}`;
      }, 1200);
    } else {
      if (msg) {
        msg.textContent = `❌ ${data.message || "Error al confirmar cita"}`;
        msg.className = "status error";
      }
    }
  } catch (err) {
    console.error("❌ Error:", err);
    if (msg) {
      msg.textContent = "❌ Error de conexión. Intenta de nuevo.";
      msg.className = "status error";
    }
  }
});

/* ===================== Slideshow automático ===================== */


/* ===================== Inicio ===================== */
(function init() {
  // Iniciar slideshow
  initSlideshow();
  
  const d = new Date(); // no se restaura selección (no persistimos UI)
  renderCalendar(d.getFullYear(), d.getMonth());
  renderHours();

  // WhatsApp / Teléfono (no se guardan)
  const phone = "+19393976152".replace(/\D/g, "");
  const wa = `https://wa.me/19393976152`;
  ["whats-link", "cta-whatsapp", "cta-whatsapp-fab"].forEach((id) => {
    const a = document.getElementById(id);
    if (a) a.href = wa;
  });

  updateSummary();
  enableReserveIfReady();
})();

/* ===================== Escapes ===================== */
function sanitizeICS(s) { return String(s).replace(/[\n\r,;]/g, " "); }
function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
// --- Reset robusto (función + delegación de eventos) ---
function resetAll() {
  selectedDate = null;
  selectedTime = null;
  $$(".day.selected").forEach(n => n.classList.remove("selected"));
  $$(".hour.selected").forEach(n => n.classList.remove("selected"));
  // No cambiar el servicio seleccionado, solo limpiar fecha/hora
  updateSummary();
  enableReserveIfReady();
  renderCalendar(viewYear, viewMonth);
  renderHours();
}

document.getElementById("reset-btn")?.addEventListener("click", () => {
  resetAll();
});
