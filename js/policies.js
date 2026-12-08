// Policy Modal Functions (clean and concise)

const policies = {
  terms: {
    title: '⚖️ Términos y Condiciones',
    content: `
      <h3 style="color:#7C3AED;margin-top:0;">Términos y Condiciones</h3>
      <p>Reserva por plataforma, confirmación por email, datos correctos a cargo del cliente.</p>
      <p><strong>Cambios/Cancelaciones:</strong> 24+ horas antes sin penalización. <strong>No-show:</strong> pierde cita.</p>
      <p>Servicio profesional por barbero licenciado (7+ años), higiene y calidad garantizadas.</p>
      <p><strong>Pago:</strong> Efectivo, ATH Móvil, PayPal.</p>
      <p style="margin-top:12px;font-size:.95em;color:#4B5563;"><strong>Última actualización:</strong> <strong>2025</strong></p>
    `
  },
  privacy: {
    title: '🔒 Política de Privacidad',
    content: `
      <h3 style="color:#7C3AED;margin-top:0;">Privacidad</h3>
      <p>Recopilamos: nombre, email, teléfono, Instagram (opcional), fecha/hora y servicio.</p>
      <p>Uso: confirmar citas, recordatorios y mejorar servicio. No compartimos con terceros.</p>
      <p>Seguridad estándar y derechos de acceso/corrección/eliminación.</p>
      <p style="margin-top:12px;font-size:.95em;color:#4B5563;"><strong>Última actualización:</strong> <strong>2025</strong></p>
    `
  },
  cancellation: {
    title: '❌ Política de Cancelación',
    content: `
      <h3 style="color:#7C3AED;margin-top:0;">Cancelación</h3>
      <p>Cliente: 24+ horas sin penalización; < 24 horas = pierde cita.</p>
      <p>No-show: pierde cita. Si cancelamos, reprogramación o crédito.</p>
      <p>Cómo cancelar: plataforma • WhatsApp +1 (939) 397-6152 • info@zayas4ka.com</p>
      <p style="margin-top:12px;font-size:.95em;color:#4B5563;"><strong>Última actualización:</strong> <strong>2025</strong></p>
    `
  },
  cookies: {
    title: '🍪 Política de Cookies',
    content: `
      <h3 style="color:#7C3AED;margin-top:0;">Cookies</h3>
      <p>Usamos cookies de sesión y preferencia para mejorar su experiencia.</p>
      <p>Puede controlarlas en su navegador; deshabilitarlas afecta funcionalidad. Sin seguimiento de terceros.</p>
      <p style="margin-top:12px;font-size:.95em;color:#4B5563;"><strong>Última actualización:</strong> <strong>2025</strong></p>
    `
  }
};

function openPolicyModal(key) {
  const modal = document.getElementById('policy-modal');
  if (!modal) return;
  const data = policies[key];
  if (!data) return;
  const titleEl = document.getElementById('policy-title');
  const contentEl = document.getElementById('policy-content');
  if (titleEl) titleEl.textContent = data.title;
  if (contentEl) contentEl.innerHTML = data.content;
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closePolicyModal() {
  const modal = document.getElementById('policy-modal');
  if (modal) {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
  }
}

// Cerrar modal al hacer click fuera
window.addEventListener('click', (e) => {
  const modal = document.getElementById('policy-modal');
  if (modal && e.target === modal) {
    closePolicyModal();
  }
});

// Cerrar modal con ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closePolicyModal();
  }
});
