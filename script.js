document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Pause background video if user prefers reduced motion
  const bgVideo = document.getElementById("bgCosmicVideo");
  if (prefersReducedMotion && bgVideo) {
    bgVideo.pause();
  }

  /* =========================================================
     1. MOBILE NAVIGATION & ACTIVE SECTION SCROLL-SPY
     ========================================================= */
  const navMenu = document.getElementById("navMenu");
  const hamburgerBtn = document.getElementById("hamburgerBtn");
  const navLinks = document.querySelectorAll(".nav-link");

  function closeMobileMenu() {
    if (!navMenu || !hamburgerBtn) return;
    navMenu.classList.remove("active");
    hamburgerBtn.setAttribute("aria-expanded", "false");
  }

  hamburgerBtn?.addEventListener("click", () => {
    if (!navMenu) return;
    const isOpen = navMenu.classList.toggle("active");
    hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", closeMobileMenu);
  });

  document.addEventListener("click", (e) => {
    if (
      navMenu?.classList.contains("active") &&
      !e.target.closest(".navbar")
    ) {
      closeMobileMenu();
    }
  });

  // Highlight current section in navbar
  const sections = document.querySelectorAll("main section[id]");
  if ("IntersectionObserver" in window && sections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            navLinks.forEach((link) => {
              link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-28% 0px -58% 0px", threshold: 0 }
    );

    sections.forEach((sec) => spyObserver.observe(sec));
  }

  /* =========================================================
     2. IDLE-AWARE CURSOR ORBIT TRAIL
     ========================================================= */
  const pathEl = document.querySelector(".orbit-trail-path");
  const tipEl = document.querySelector(".orbit-pointer-tip");
  const supportsHover = !window.matchMedia("(hover: none)").matches;

  if (pathEl && tipEl && supportsHover && !prefersReducedMotion) {
    const trailLength = 24;
    const points = [];
    let pointerActive = false;
    let idleTimer = null;
    let rafId = null;

    function startOrbitLoop() {
      if (rafId === null) {
        rafId = requestAnimationFrame(renderOrbitTrail);
      }
    }

    window.addEventListener("pointermove", (e) => {
      pointerActive = true;
      tipEl.style.opacity = "1";
      tipEl.style.left = `${e.clientX}px`;
      tipEl.style.top = `${e.clientY}px`;

      points.push({ x: e.clientX, y: e.clientY });
      if (points.length > trailLength) {
        points.shift();
      }

      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        pointerActive = false;
      }, 90);

      startOrbitLoop();
    });

    document.addEventListener("pointerleave", () => {
      pointerActive = false;
      tipEl.style.opacity = "0";
    });

    const interactiveSelector = "a, button, input, textarea, .info-tile, .btn, .slide";
    document.addEventListener("pointerover", (e) => {
      if (e.target.closest(interactiveSelector)) {
        document.body.classList.add("orbit-hover");
      }
    });

    document.addEventListener("pointerout", (e) => {
      if (e.target.closest(interactiveSelector)) {
        document.body.classList.remove("orbit-hover");
      }
    });

    function renderOrbitTrail() {
      if (!pointerActive && points.length > 0) {
        points.shift();
      } else if (points.length > 2) {
        for (let i = 0; i < points.length - 1; i++) {
          points[i].x += (points[i + 1].x - points[i].x) * 0.16;
          points[i].y += (points[i + 1].y - points[i].y) * 0.16;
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
        rafId = requestAnimationFrame(renderOrbitTrail);
      } else {
        pathEl.setAttribute("d", "");
        rafId = null;
      }
    }
  }

  /* =========================================================
     3. CAPTIONED GALLERY SLIDER & ACCESSIBLE LIGHTBOX
     ========================================================= */
  const gallerySlider = document.getElementById("gallerySlider");
  const slidesTrack = document.getElementById("gallerySlides");
  const slideItems = document.querySelectorAll("#gallerySlides .slide");
  const dotsContainer = document.querySelector(".navigation-dots");
  const prevBtn = document.getElementById("galleryPrev");
  const nextBtn = document.getElementById("galleryNext");
  const counterEl = document.getElementById("galleryCounter");
  const playToggleBtn = document.getElementById("galleryPlayToggle");
  const playIconEl = document.getElementById("galleryPlayIcon");

  const lightbox = document.getElementById("galleryLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  let lastFocusedElement = null;

  if (slidesTrack && slideItems.length && dotsContainer) {
    let currentIndex = 0;
    const totalSlides = slideItems.length;
    let isUserPaused = prefersReducedMotion;
    let isHoverPaused = false;
    let sliderTimer = null;

    dotsContainer.innerHTML = "";
    const dots = [];

    slideItems.forEach((slide, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = idx === 0 ? "dot active" : "dot";
      const title = slide.dataset.title || `Photo ${idx + 1}`;
      btn.setAttribute("aria-label", `View slide ${idx + 1}: ${title}`);
      btn.addEventListener("click", () => {
        goToSlide(idx);
      });
      dotsContainer.appendChild(btn);
      dots.push(btn);

      // Click slide to enlarge in lightbox
      slide.addEventListener("click", () => {
        openLightbox(slide);
      });
    });

    function formatSlideNum(num) {
      return String(num).padStart(2, "0");
    }

    function updateGalleryUI() {
      slidesTrack.style.transform = `translateX(-${currentIndex * 100}%)`;
      dots.forEach((dot, idx) => {
        dot.classList.toggle("active", idx === currentIndex);
      });
      if (counterEl) {
        counterEl.textContent = `${formatSlideNum(currentIndex + 1)} / ${formatSlideNum(totalSlides)}`;
      }
    }

    function goToSlide(index) {
      currentIndex = (index + totalSlides) % totalSlides;
      updateGalleryUI();
      syncAutoPlay();
    }

    function syncPlayButton() {
      if (!playToggleBtn || !playIconEl) return;
      playIconEl.textContent = isUserPaused ? "▶" : "❚❚";
      playToggleBtn.setAttribute("aria-label", isUserPaused ? "Resume slideshow" : "Pause slideshow");
    }

    function syncAutoPlay() {
      clearInterval(sliderTimer);
      if (!isUserPaused && !isHoverPaused && lightbox?.hidden !== false) {
        sliderTimer = setInterval(() => {
          currentIndex = (currentIndex + 1) % totalSlides;
          updateGalleryUI();
        }, 6000);
      }
    }

    prevBtn?.addEventListener("click", () => goToSlide(currentIndex - 1));
    nextBtn?.addEventListener("click", () => goToSlide(currentIndex + 1));

    playToggleBtn?.addEventListener("click", () => {
      isUserPaused = !isUserPaused;
      syncPlayButton();
      syncAutoPlay();
    });

    gallerySlider?.addEventListener("pointerenter", () => {
      isHoverPaused = true;
      syncAutoPlay();
    });

    gallerySlider?.addEventListener("pointerleave", () => {
      isHoverPaused = false;
      syncAutoPlay();
    });

    // Jump link from Featured Project card directly to specific gallery photo
    document.querySelectorAll("[data-gallery-jump]").forEach((jumpLink) => {
      jumpLink.addEventListener("click", () => {
        const targetIdx = Number(jumpLink.getAttribute("data-gallery-jump")) || 0;
        goToSlide(targetIdx);
      });
    });

    function openLightbox(slide) {
      if (!lightbox || !lightboxImg || !lightboxCaption) return;
      const img = slide.querySelector("img");
      const caption = slide.querySelector(".caption-text")?.textContent || slide.dataset.title || "";
      if (!img) return;

      lastFocusedElement = document.activeElement;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = caption;
      lightbox.hidden = false;
      clearInterval(sliderTimer);
      lightboxClose?.focus();
    }

    function closeLightbox() {
      if (!lightbox || lightbox.hidden) return;
      lightbox.hidden = true;
      lightboxImg.src = "";
      syncAutoPlay();
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
    }

    lightboxClose?.addEventListener("click", closeLightbox);
    lightbox?.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        closeMobileMenu();
      } else if (!lightbox?.hidden && e.key === "ArrowLeft") {
        goToSlide(currentIndex - 1);
        openLightbox(slideItems[currentIndex]);
      } else if (!lightbox?.hidden && e.key === "ArrowRight") {
        goToSlide(currentIndex + 1);
        openLightbox(slideItems[currentIndex]);
      }
    });

    syncPlayButton();
    updateGalleryUI();
    syncAutoPlay();
  }

  /* =========================================================
     4. INTERACTIVE EDUCATIONAL JOURNEY (STEPPER + LEAFLET MAP)
     ========================================================= */
  const journeyData = [
    {
      km: 0,
      coords: [3.7676, 100.9927],
      shortLabel: "SMK Ungku Aziz",
      type: "Secondary School • Sabak Bernam, Selangor",
      year: "2020 – 2024",
      school: "Sekolah Menengah Kebangsaan Ungku Aziz",
      desc: "Completed secondary education at SMK Ungku Aziz, building strong academic discipline and an early passion for STEM innovation and computing.",
      points: ["Sabak Bernam, Selangor", "Secondary Education", "STEM Foundation"],
      link: "https://ms.wikipedia.org/wiki/Sekolah_Menengah_Kebangsaan_Ungku_Aziz",
      linkText: "Wikipedia Info →"
    },
    {
      km: 120,
      coords: [4.4626, 101.1687],
      shortLabel: "KMPk (Perak)",
      type: "Matriculation • Gopeng, Perak",
      year: "2025 – 2026",
      school: "Kolej Matrikulasi Perak (KMPk)",
      desc: "Pursued Jurusan Sains Komputer and graduated with a 4.00 Pointer while leading Peer-Assisted Learning (PAL) and national STEM competitions.",
      points: ["4.00 CGPA", "Computer Science", "Database & Programming", "PAL Leadership"],
      link: "https://sites.google.com/view/kmpk-pdp-online",
      linkText: "KMPk Portal →"
    },
    {
      km: 580,
      coords: [1.5594, 103.6382],
      shortLabel: "UTM Johor Bahru",
      type: "University • Skudai, Johor Bahru",
      year: "2026 – Present",
      school: "Universiti Teknologi Malaysia (UTM)",
      desc: "Pursuing undergraduate studies in Computer Science (Data Engineering) as an MNRB Scholarship recipient, focusing on data pipelines, cloud architecture, and analytics.",
      points: ["Data Engineering", "MNRB Scholar", "Faculty of Computing"],
      link: "#coursework",
      linkText: "View UTM Coursework →"
    }
  ];

  const kmEl = document.getElementById("journeyKm");
  const mapEl = document.getElementById("malaysiaMap");
  const stepPills = document.querySelectorAll(".journey-step-pill");

  if (kmEl) {
    let currentStop = 0;
    let displayedKm = 0;
    let map = null;
    const markers = [];

    if (mapEl && typeof L !== "undefined") {
      map = L.map("malaysiaMap", { scrollWheelZoom: false }).setView([3.15, 102.1], 6);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18
      }).addTo(map);

      const routeCoords = journeyData.map((d) => d.coords);
      L.polyline(routeCoords, {
        color: "#e6c7c8",
        weight: 2.5,
        dashArray: "7 7",
        opacity: 0.8
      }).addTo(map);

      journeyData.forEach((item, i) => {
        const icon = L.divIcon({
          className: "",
          html: `<div class="journey-map-pin ${i === 0 ? "active" : ""}"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });

        const marker = L.marker(item.coords, { icon })
          .addTo(map)
          .bindPopup(`<strong>${item.shortLabel}</strong><br><small>${item.year}</small>`);

        marker.on("click", () => renderJourney(i, true));
        markers.push(marker);
      });
    }

    function animateKmCounter(targetKm) {
      if (prefersReducedMotion) {
        displayedKm = targetKm;
        kmEl.textContent = String(targetKm);
        return;
      }

      const startKm = displayedKm;
      const diff = targetKm - startKm;
      const duration = 450;
      const startTime = performance.now();

      function tick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        displayedKm = Math.round(startKm + diff * eased);
        kmEl.textContent = String(displayedKm);
        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      }

      requestAnimationFrame(tick);
    }

    function renderJourney(index, flyMap = false) {
      currentStop = index;
      const item = journeyData[index];

      animateKmCounter(item.km);
      document.getElementById("jType").textContent = item.type;
      document.getElementById("jYear").textContent = item.year;
      document.getElementById("jSchool").textContent = item.school;
      document.getElementById("jDesc").textContent = item.desc;

      const list = document.getElementById("jPoints");
      if (list) {
        list.innerHTML = item.points.map((pt) => `<li>${pt}</li>`).join("");
      }

      stepPills.forEach((pill, i) => {
        const isActive = i === index;
        pill.classList.toggle("active", isActive);
        pill.setAttribute("aria-selected", String(isActive));
      });

      const linkEl = document.getElementById("jLink");
      const linkWrap = document.getElementById("jLinkWrap");
      if (linkEl && linkWrap) {
        if (item.link) {
          linkEl.href = item.link;
          linkEl.textContent = item.linkText;
          if (item.link.startsWith("#")) {
            linkEl.removeAttribute("target");
            linkEl.removeAttribute("rel");
          } else {
            linkEl.target = "_blank";
            linkEl.rel = "noopener noreferrer";
          }
          linkWrap.style.display = "block";
        } else {
          linkWrap.style.display = "none";
        }
      }

      if (map && markers.length) {
        markers.forEach((m, i) => {
          const dot = m.getElement()?.querySelector(".journey-map-pin");
          if (dot) dot.classList.toggle("active", i === index);
        });
        if (flyMap) {
          map.flyTo(item.coords, 8, { duration: prefersReducedMotion ? 0 : 0.9 });
          markers[index].openPopup();
        }
      }
    }

    stepPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const idx = Number(pill.dataset.stop) || 0;
        renderJourney(idx, true);
      });
    });

    document.getElementById("prevStop")?.addEventListener("click", () => {
      const prev = (currentStop - 1 + journeyData.length) % journeyData.length;
      renderJourney(prev, true);
    });

    document.getElementById("nextStop")?.addEventListener("click", () => {
      const next = (currentStop + 1) % journeyData.length;
      renderJourney(next, true);
    });

    renderJourney(0, false);
  }

  /* =========================================================
     5. COURSEWORK CATEGORY FILTER PILLS
     ========================================================= */
  const filterPills = document.querySelectorAll(".filter-pill");
  const courseTiles = document.querySelectorAll(".course-tile");

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const filter = pill.dataset.filter || "all";

      filterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("active", active);
        p.setAttribute("aria-selected", String(active));
      });

      courseTiles.forEach((tile) => {
        const matches = filter === "all" || tile.dataset.category === filter;
        tile.hidden = !matches;
      });
    });
  });

  /* =========================================================
     6. QUICK CONNECT MESSAGE COMPOSER
     ========================================================= */
  const connectForm = document.getElementById("quickConnectForm");
  const formStatus = document.getElementById("formStatus");

  connectForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("senderName");
    const orgInput = document.getElementById("senderOrg");
    const msgInput = document.getElementById("senderMessage");

    const name = nameInput?.value.trim() || "";
    const org = orgInput?.value.trim() || "";
    const message = msgInput?.value.trim() || "";

    if (!name || !message) {
      if (formStatus) {
        formStatus.style.color = "#fca5a5";
        formStatus.textContent = "Please enter your name and a short message first.";
      }
      (!name ? nameInput : msgInput)?.focus();
      return;
    }

    const header = org ? `Hi Azri, I'm ${name} (${org}).` : `Hi Azri, I'm ${name}.`;
    const formattedNote = `${header}\n\n${message}`;

    try {
      await navigator.clipboard.writeText(formattedNote);
      if (formStatus) {
        formStatus.style.color = "#86efac";
        formStatus.textContent = "Copied to clipboard! Opening LinkedIn...";
      }
    } catch {
      if (formStatus) {
        formStatus.style.color = "#fde68a";
        formStatus.textContent = "Opening LinkedIn profile...";
      }
    }

    setTimeout(() => {
      window.open("https://www.linkedin.com/in/muhammad-azri-224b6241a/", "_blank", "noopener,noreferrer");
    }, 450);
  });
});
