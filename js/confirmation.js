// Confirmation Page Script

// Leer parámetros de la URL
const params = new URLSearchParams(window.location.search);
const name = params.get('name') || 'Cliente';
const date = params.get('date') || '';
const time = params.get('time') || '';
const service = params.get('service') || '';

const email = params.get('email') || '';
const phone = params.get('phone') || '';
const instagram = params.get('instagram') || '';
const address = params.get('address') || '';

console.log('Parámetros recibidos:', { name, date, time, service, email });

// Convertir hora 24h a 12h
function to12Hour(time24) {
  if (!time24) return '';
  const [hours, minutes] = time24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

// Formatear fecha completa en español
function formatFullDate(dateStr) {
  if (!dateStr) return '';
  const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  const d = new Date(dateStr + 'T00:00:00');
  return `${days[d.getDay()]} ${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
}

// Generar contenido .ics
function generateIcsContent(clientName, service, dateStr, timeStr) {
  const [year, month, day] = dateStr.split('-');
  const [hours, minutes] = timeStr.split(':');

  const startDateTime = `${year}${month}${day}T${hours}${minutes}00`;
  const endHours = String(parseInt(hours) + 1).padStart(2, '0');
  const endDateTime = `${year}${month}${day}T${endHours}${minutes}00`;
  const uid = `booking-${dateStr}-${timeStr}@zayas4k.com`;

  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Zayas4K Barber//Booking//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:${uid}
DTSTART:${startDateTime}
DTEND:${endDateTime}
SUMMARY:${service} - Zayas4k Barber
LOCATION:Carolina, Puerto Rico
DESCRIPTION:Cita de ${service} en Zayas4k Barber con cliente ${clientName}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`;
}

// Actualizar página


const hasDetails = name && date && time && service && email;
if (hasDetails) {
  document.getElementById('clientName').textContent = name;
  document.getElementById('resDate').textContent = formatFullDate(date);
  document.getElementById('resTime').textContent = to12Hour(time);
  document.getElementById('resService').textContent = service;
  document.getElementById('clientEmail').textContent = email;
  // Mostrar todos los datos en el mensaje principal
  let extraInfo = '';
  if (phone) extraInfo += `<br><b>Teléfono:</b> ${phone}`;
  if (instagram) extraInfo += `<br><b>Instagram:</b> ${instagram}`;
  if (address && service === 'HouseCall') extraInfo += `<br><b>Dirección:</b> ${address}`;
  document.getElementById('confirmation-details').innerHTML = `
    <p style="margin: 0 0 8px 0; font-size: 1.1em; font-weight: 600;">Hola, <span id="clientName">${name}</span>!</p>
    <p style="margin: 0 0 8px 0;">Tu cita es para el <strong id="resDate">${formatFullDate(date)}</strong> a las <strong id="resTime">${to12Hour(time)}</strong> para el servicio de <strong id="resService">${service}</strong>.</p>
    <p style="margin: 0 0 8px 0;">Te hemos enviado un correo de confirmación a <strong id="clientEmail">${email}</strong>. Revisa tu inbox o tu spam.</p>
    <p style='margin:0 0 8px 0;'>${extraInfo}</p>
  `;
  // Detalles calendario
  document.getElementById('calDate').textContent = formatFullDate(date);
  document.getElementById('calTime').textContent = to12Hour(time);
  document.getElementById('calService').textContent = service;
  document.getElementById('calPhone').textContent = phone || '-';
  document.getElementById('calInstagram').textContent = instagram || '-';
  // Mostrar precio según servicio
  let price = '';
  switch (service) {
    case 'Corte': price = '$40'; break;
    case 'Barba': price = '$40'; break;
    case 'Combo': price = '$50'; break;
    case 'HouseCall': price = '$100'; break;
    default: price = '';
  }
  document.getElementById('calPrice').textContent = price;
  
  // Mostrar dirección SOLO si es HouseCall
  const housecallRow = document.getElementById('housecallRow');
  if (housecallRow) {
    if (service === 'HouseCall' && address) {
      document.getElementById('calAddress').textContent = address;
      housecallRow.style.display = 'block';
    } else {
      housecallRow.style.display = 'none';
    }
  }
  
  document.getElementById('confirmation-details').style.display = '';
  document.getElementById('confirmation-missing').style.display = 'none';
} else {
  document.getElementById('confirmation-details').style.display = 'none';
  document.getElementById('confirmation-missing').style.display = '';
}

// Enlaces calendario
if (date && time && service) {
  const icsContent = generateIcsContent(name, service, date, time);

  const startDate = new Date(`${date}T${time}:00`);
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

  // Descargar .ics
  const downloadBtn = document.getElementById('download-ics');
  const blob = new Blob([icsContent], { type: 'text/calendar' });
  downloadBtn.href = URL.createObjectURL(blob);
  downloadBtn.download = 'cita-zayas4k.ics';

  // Apple Calendar
  document.getElementById('add-apple').href =
    `data:text/calendar;charset=utf-8,${encodeURIComponent(icsContent)}`;

  // Google Calendar
  const startStr = startDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const endStr = endDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  document.getElementById('add-google').href =
    `https://calendar.google.com/calendar/render?action=TEMPLATE` +
    `&text=${encodeURIComponent(service + ' - Zayas4k Barber')}` +
    `&dates=${startStr}Z/${endStr}Z` +
    `&details=${encodeURIComponent('Cita para ' + service + ' en Zayas4k Barber. Cliente: ' + name)}` +
    `&location=${encodeURIComponent('Carolina, Puerto Rico')}`;
}
