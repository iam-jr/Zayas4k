// Interacciones mínimas para la plantilla
(function(){
  // Slider simple (si existen .slide)
  const slides = Array.from(document.querySelectorAll('.slide'));
  if (slides.length > 0) {
    let current = 0;
    const show = (i) => slides.forEach((s,idx)=> s.classList.toggle('active', idx===i));
    setInterval(()=>{ current = (current + 1) % slides.length; show(current); }, 2500);
  }
})();
