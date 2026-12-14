document.addEventListener("DOMContentLoaded", () => {
  const pathEl = document.querySelector(".orbit-trail-path");
  const tipEl = document.querySelector(".orbit-pointer-tip");

  if (!pathEl || !tipEl || window.matchMedia("(hover: none)").matches) return;

  // Simpan sejarah titik kursor untuk membentuk jejak orbit panjang
  const trailLength = 26; // Naikkan angka ini (contoh: 36) jika mahu ekor orbit lebih panjang
  const points = [];
  let active = false;

  window.addEventListener("pointermove", (e) => {
    active = true;
    tipEl.style.opacity = "1";
    tipEl.style.left = `${e.clientX}px`;
    tipEl.style.top = `${e.clientY}px`;

    points.push({ x: e.clientX, y: e.clientY });
    if (points.length > trailLength) {
      points.shift();
    }
  });

  document.addEventListener("pointerleave", () => {
    active = false;
    tipEl.style.opacity = "0";
  });

  document.addEventListener("pointerover", (e) => {
    if (e.target.closest("a, button, input, textarea, .info-tile, .btn")) {
      document.body.classList.add("orbit-hover");
    }
  });

  document.addEventListener("pointerout", (e) => {
    if (e.target.closest("a, button, input, textarea, .info-tile, .btn")) {
      document.body.classList.remove("orbit-hover");
    }
  });

  function renderOrbitTrail() {
    // Jika mouse berhenti, ekor orbit perlahan-lahan mengecut ke hujung kursor
    if (!active && points.length > 0) {
      points.shift();
    } else if (points.length > 2) {
      // Tarik ekor sedikit ke arah titik hadapan supaya lengkungan orbit nampak memanjang & smooth
      for (let i = 0; i < points.length - 1; i++) {
        points[i].x += (points[i + 1].x - points[i].x) * 0.14;
        points[i].y += (points[i + 1].y - points[i].y) * 0.14;
      }
    }

    if (points.length >= 2) {
      let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const midX = ((prev.x + curr.x) / 2).toFixed(1);
        const midY = ((prev.y + curr.y) / 2).toFixed(1);
        d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${midX} ${midY}`;
      }
      const last = points[points.length - 1];
      d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      pathEl.setAttribute("d", d);
    } else {
      pathEl.setAttribute("d", "");
    }

    requestAnimationFrame(renderOrbitTrail);
  }

  renderOrbitTrail();
});