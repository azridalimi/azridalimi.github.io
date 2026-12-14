document.addEventListener("DOMContentLoaded", () => {
  const diamond = document.querySelector(".sharp-cursor-diamond");
  const spark = document.querySelector(".sharp-cursor-spark");

  if (!diamond || !spark || window.matchMedia("(hover: none)").matches) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let dx = mouseX;
  let dy = mouseY;

  window.addEventListener("pointermove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    diamond.style.opacity = "1";
    spark.style.opacity = "1";

    // Spark tajam ikut terus tepat pada posisi kursor
    spark.style.transform = `translate3d(${mouseX.toFixed(1)}px, ${mouseY.toFixed(1)}px, 0) translate(-50%, -50%) rotate(45deg)`;
  });

  document.addEventListener("pointerleave", () => {
    diamond.style.opacity = "0";
    spark.style.opacity = "0";
  });

  document.addEventListener("pointerover", (e) => {
    if (e.target.closest("a, button, input, textarea, .info-tile, .btn")) {
      document.body.classList.add("sharp-hover");
    }
  });

  document.addEventListener("pointerout", (e) => {
    if (e.target.closest("a, button, input, textarea, .info-tile, .btn")) {
      document.body.classList.remove("sharp-hover");
    }
  });

  document.addEventListener("pointerdown", (e) => {
    const burst = document.createElement("span");
    burst.className = "sharp-click-burst";
    burst.style.left = `${e.clientX}px`;
    burst.style.top = `${e.clientY}px`;
    document.body.appendChild(burst);

    burst.addEventListener("animationend", () => {
      burst.remove();
    });
  });

  function animateSharpCursor() {
    dx += (mouseX - dx) * 0.22;
    dy += (mouseY - dy) * 0.22;

    diamond.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(45deg)`;
    requestAnimationFrame(animateSharpCursor);
  }

  animateSharpCursor();
});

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

document.addEventListener("DOMContentLoaded", () => {
  const slides = document.querySelector(".slides");
  const slideItems = document.querySelectorAll(".slide");
  const dotsContainer = document.querySelector(".navigation-dots");

  if (!slides || !slideItems.length || !dotsContainer) return;

  let currentIndex = 0;
  const totalSlides = slideItems.length;

  dotsContainer.innerHTML = "";
  const dots = [];

  slideItems.forEach((_, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = idx === 0 ? "dot active" : "dot";
    btn.setAttribute("aria-label", `Go to slide ${idx + 1}`);
    btn.addEventListener("click", () => {
      currentIndex = idx;
      updateSlider();
    });
    dotsContainer.appendChild(btn);
    dots.push(btn);
  });

  function updateSlider() {
    slides.style.transform = `translateX(-${currentIndex * 100}%)`;
    dots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === currentIndex);
    });
  }

  function nextSlide() {
    currentIndex = (currentIndex + 1) % totalSlides;
    updateSlider();
  }

  setInterval(nextSlide, 3000);
});

document.addEventListener("DOMContentLoaded", () => {
  const track = document.getElementById("newsTrack");
  const prevBtn = document.querySelector(".news-nav.prev");
  const nextBtn = document.querySelector(".news-nav.next");

  if (!track) return;

  const step = () => {
    const card = track.querySelector(".news-card");
    return card ? card.getBoundingClientRect().width + 16 : 320;
  };

  prevBtn?.addEventListener("click", () => {
    track.scrollBy({ left: -step(), behavior: "smooth" });
  });

  nextBtn?.addEventListener("click", () => {
    track.scrollBy({ left: step(), behavior: "smooth" });
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const newsSlider = document.querySelector(".news-slider");
  const newsSlides = document.querySelector(".news-slides");
  const newsItems = document.querySelectorAll(".news-slide");
  const newsDotsContainer = document.querySelector(".news-dots");

  if (!newsSlider || !newsSlides || !newsItems.length || !newsDotsContainer) return;

  let newsIndex = 0;
  const totalNews = newsItems.length;
  newsDotsContainer.innerHTML = "";
  const newsDots = [];

  newsItems.forEach((_, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = idx === 0 ? "news-dot active" : "news-dot";
    btn.setAttribute("aria-label", `Go to news slide ${idx + 1}`);
    btn.addEventListener("click", () => {
      newsIndex = idx;
      updateNewsSlider();
      restartAutoSlide();
    });
    newsDotsContainer.appendChild(btn);
    newsDots.push(btn);
  });

  function updateNewsSlider() {
    newsSlides.style.transform = `translateX(-${newsIndex * 100}%)`;
    newsDots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === newsIndex);
    });
  }

  function nextNewsSlide() {
    newsIndex = (newsIndex + 1) % totalNews;
    updateNewsSlider();
  }

  let autoSlideTimer = setInterval(nextNewsSlide, 3000);

  function restartAutoSlide() {
    clearInterval(autoSlideTimer);
    autoSlideTimer = setInterval(nextNewsSlide, 3000);
  }

  newsSlider.addEventListener("pointerenter", () => clearInterval(autoSlideTimer));
  newsSlider.addEventListener("pointerleave", restartAutoSlide);
});