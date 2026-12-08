# Plantilla reutilizable (estructura y diseño exacto)

Esta carpeta contiene una plantilla lista para reutilizar el diseño actual (colores, tipografías, componentes) y crear otra página con diferente contenido.

## Estructura

- templates/site-template/
  - index.html: Layout base con secciones comunes (header, hero, pasos, servicios, contacto).
  - css/style.css: Copia del CSS con los mismos tokens de diseño para lograr el look exacto.
  - js/app.js: Interacciones mínimas (scroll suave, slideshow). No incluye lógica de reservas.

## Cómo personalizar

- Textos: Edita `templates/site-template/index.html` en los elementos con clases existentes (`.brand-title`, `.hero-title`, `.hero-sub`, etc.).
- Imágenes: Reemplaza rutas en `index.html` (ej: `img/...`). Puedes usar tu propio folder `img/`.
- Colores: Ajusta variables CSS en `css/style.css` (bloque `:root { ... }`).
- Secciones: Mantén las mismas clases para conservar estilos. Puedes duplicar/ocultar bloques.

## Opcional: integrar reservas

Si quieres replicar la funcionalidad de reservas:
- Reutiliza las mismas clases estructurales (`.steps`, `.calendar-grid`, `.hours-grid`, formulario) y carga `Public/js/app.js` y `Public/js/utils.js`.
- Asegúrate de mantener los `id` esperados por el JS (ej: `#calendar`, `#hours`, `#serviceId`, `#reserve-btn`).
- Backend disponible en `Public/api/booking.php` y `Public/api/booked-times.php`.

## Vista previa local

Puedes ejecutar el servidor PHP local desde VS Code:

```powershell
php -S localhost:8000 -t Public
```

Abre http://localhost:8000/templates/site-template/index.html para ver la plantilla.

