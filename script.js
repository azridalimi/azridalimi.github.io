/* =========================================================
   Muhammad Azri · ePortfolio — interactions
   Modules: i18n · nav · typing · deck · coursework progress ·
            telemetry fallback · journey map · CV generator · reveal
   ========================================================= */
(function () {
    'use strict';

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const LANGS = ['en', 'ms', 'zh', 'ta'];
    const LANG_CODES = { en: 'EN', ms: 'MS', zh: 'ZH', ta: 'TA' };
    const STORAGE_KEY = 'azri-lang';

    let currentLang = 'en';

    /* ---------- i18n helpers ---------- */
    function t(key) {
        const dict = window.I18N || {};
        const v = (dict[currentLang] && dict[currentLang][key]);
        return v !== undefined ? v : (dict.en ? dict.en[key] : key);
    }

    function applyLang(lang) {
        currentLang = LANGS.includes(lang) ? lang : 'en';
        document.documentElement.lang = currentLang;
        document.title = t('meta.title');

        $$('[data-i18n]').forEach(el => {
            let text = t(el.dataset.i18n);
            if (typeof text !== 'string') return;
            if (el.dataset.i18nN) text = text.replace('{n}', el.dataset.i18nN);
            el.textContent = text;
        });
        $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
        $$('[data-i18n-alt]').forEach(el => el.setAttribute('alt', t(el.dataset.i18nAlt)));

        // Switcher state
        $('#langCode').textContent = LANG_CODES[currentLang];
        $$('#langMenu [data-lang]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.lang === currentLang)));
        $$('.drawer-lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === currentLang)));

        try { localStorage.setItem(STORAGE_KEY, currentLang); } catch (e) { /* storage blocked */ }

        Typing.restart(t('hero.roles'));
        JourneyMap.updatePopups();
    }

    /* ---------- Language switcher ---------- */
    function initLangSwitch() {
        const btn = $('#langBtn');
        const menu = $('#langMenu');
        const close = () => { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };

        btn.addEventListener('click', e => {
            e.stopPropagation();
            const open = !menu.classList.contains('open');
            menu.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', e => { if (!e.target.closest('#langSwitch')) close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

        $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
            applyLang(b.dataset.lang);
            close();
        }));
    }

    /* ---------- Navigation ---------- */
    function initNav() {
        const toggle = $('#navToggle');
        const links = $('#navLinks');
        const setOpen = open => {
            links.classList.toggle('open', open);
            toggle.setAttribute('aria-expanded', String(open));
        };
        toggle.addEventListener('click', () => setOpen(!links.classList.contains('open')));
        $$('.nav-link').forEach(a => a.addEventListener('click', () => setOpen(false)));
        document.addEventListener('click', e => { if (!e.target.closest('.nav')) setOpen(false); });

        // Active link highlighting
        const map = new Map($$('.nav-link').map(a => [a.getAttribute('href').slice(1), a]));
        const io = new IntersectionObserver(entries => {
            entries.forEach(en => {
                if (en.isIntersecting) {
                    $$('.nav-link').forEach(a => a.classList.remove('active'));
                    const a = map.get(en.target.id);
                    if (a) a.classList.add('active');
                }
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main section[id]').forEach(s => io.observe(s));
    }

    /* ---------- Typing effect (grapheme-safe for Tamil/Chinese) ---------- */
    const Typing = (() => {
        const el = document.getElementById('typed');
        const seg = (window.Intl && Intl.Segmenter) ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
        const split = s => seg ? Array.from(seg.segment(s), x => x.segment) : Array.from(s);
        let roles = [], ri = 0, ci = 0, deleting = false, timer = null;

        function tick() {
            if (!roles.length) return;
            const chars = split(roles[ri]);
            if (!deleting) {
                ci++;
                el.textContent = chars.slice(0, ci).join('');
                if (ci >= chars.length) { deleting = true; timer = setTimeout(tick, 1800); return; }
                timer = setTimeout(tick, 70);
            } else {
                ci--;
                el.textContent = chars.slice(0, ci).join('');
                if (ci <= 0) { deleting = false; ri = (ri + 1) % roles.length; timer = setTimeout(tick, 350); return; }
                timer = setTimeout(tick, 35);
            }
        }
        return {
            restart(newRoles) {
                clearTimeout(timer);
                roles = Array.isArray(newRoles) ? newRoles : [];
                ri = 0; ci = 0; deleting = false;
                if (el) { el.textContent = ''; tick(); }
            }
        };
    })();

    /* ---------- Fanned card deck ---------- */
    const Deck = (() => {
        const deck = $('#deck');
        const cards = $$('.deck-card', deck);
        const counter = $('#deckCounter');
        let active = 0;
        const pad = n => String(n).padStart(2, '0');

        function render() {
            cards.forEach((c, i) => {
                const d = i - active;
                const ad = Math.abs(d);
                c.style.setProperty('--d', d);
                c.style.setProperty('--ad', ad);
                c.style.zIndex = String(100 - ad);
                c.classList.toggle('is-active', d === 0);
                c.classList.toggle('is-hidden', ad > 3);
                c.setAttribute('aria-hidden', String(d !== 0));
                $$('a', c).forEach(a => a.tabIndex = d === 0 ? 0 : -1);
            });
            counter.textContent = `${pad(active + 1)} / ${pad(cards.length)}`;
        }
        function go(i) { active = (i + cards.length) % cards.length; render(); }

        cards.forEach((c, i) => {
            c.addEventListener('click', () => { if (i !== active) go(i); });
            // CRITICAL: project links open immediately without triggering card switching
            $$('a', c).forEach(a => a.addEventListener('click', e => e.stopPropagation()));
        });
        $('#deckPrev').addEventListener('click', () => go(active - 1));
        $('#deckNext').addEventListener('click', () => go(active + 1));
        deck.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
        });

        // Touch swipe
        let x0 = null;
        deck.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
        deck.addEventListener('touchend', e => {
            if (x0 === null) return;
            const dx = e.changedTouches[0].clientX - x0;
            if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
            x0 = null;
        });

        render();
        return {
            focus(id) {
                const i = cards.findIndex(c => c.dataset.id === id);
                if (i < 0) return;
                go(i);
                $('#project').scrollIntoView({ behavior: 'smooth', block: 'start' });
                const card = cards[i];
                card.classList.remove('flash');
                setTimeout(() => { card.classList.add('flash'); deck.focus({ preventScroll: true }); }, 700);
                setTimeout(() => card.classList.remove('flash'), 2000);
            }
        };
    })();

    /* ---------- Coursework progress bars ---------- */
    function initProgress() {
        const io = new IntersectionObserver(entries => entries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); }
        }), { threshold: 0.4 });
        $$('.progress').forEach(p => io.observe(p));
    }

    /* ---------- GitHub telemetry fallback ---------- */
    function initTelemetry() {
        let failed = 0;
        $$('.gh-stat').forEach(img => img.addEventListener('error', () => {
            img.closest('a').hidden = true;
            if (++failed === 2) $('.telemetry-fail').hidden = false;
        }));
    }

    /* ---------- Journey map (Leaflet) ---------- */
    const JourneyMap = (() => {
        const stops = [
            { name: 'SMK Ungku Aziz', loc: 'j1.loc', pop: 'j1.pop', ll: [3.7676, 100.9859] },
            { name: 'Kolej Matrikulasi Perak (KMPk)', loc: 'j2.loc', pop: 'j2.pop', ll: [4.4718, 101.1687] },
            { name: 'Universiti Teknologi Malaysia (UTM)', loc: 'j3.loc', pop: 'j3.pop', ll: [1.5586, 103.6380] }
        ];
        let map = null;
        const markers = [];
        const popupHTML = s => `<strong>${s.name}</strong><br><small>${t(s.loc)}</small><br>${t(s.pop)}`;

        function setActive(i) {
            $$('.tl-card').forEach(c => c.classList.toggle('active', Number(c.dataset.stop) === i));
        }
        function flyTo(i) {
            setActive(i);
            if (!map) return;
            map.flyTo(stops[i].ll, 11, { duration: 1.6 });
            map.once('moveend', () => markers[i].openPopup());
        }

        function addTileLayer(targetMap) {
            const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
            L.tileLayer(tileUrl, {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
            }).addTo(targetMap);
        }

        function init() {
            const cards = $$('.tl-card');
            cards.forEach(card => {
                const i = Number(card.dataset.stop);
                card.addEventListener('click', () => flyTo(i));
                card.addEventListener('keydown', e => {
                    if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); flyTo(i); }
                });
            });
            $$('[data-focus]').forEach(b => b.addEventListener('click', e => {
                e.stopPropagation();
                Deck.focus(b.dataset.focus);
            }));

            if (!window.L) { $('#map').hidden = true; $('.map-fail').hidden = false; return; }

            map = L.map('map', { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
            map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
            addTileLayer(map);

            L.polyline(stops.map(s => s.ll), { color: '#B7E4C7', weight: 2.5, opacity: 0.85, dashArray: '6 9' }).addTo(map);

            stops.forEach((s, i) => {
                const m = L.circleMarker(s.ll, {
                    radius: 9, color: '#B7E4C7', weight: 2, fillColor: '#52B788', fillOpacity: 0.95, className: 'glow-marker'
                }).addTo(map).bindPopup(popupHTML(s));
                m.on('click', () => setActive(i));
                markers.push(m);
            });

            map.fitBounds(L.latLngBounds(stops.map(s => s.ll)), { padding: [40, 40] });
            window.addEventListener('resize', () => map.invalidateSize());
            setTimeout(() => map.invalidateSize(), 400);
        }

        return {
            init,
            updatePopups() { markers.forEach((m, i) => m.setPopupContent(popupHTML(stops[i]))); }
        };
    })();

    /* ---------- CV generator (html2pdf.js with print fallback) ---------- */
    const CV = (() => {
        const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        const FILE = 'Muhammad_Azri_CV.pdf';

        function html() {
            const h2 = 'font-size:11.5pt;margin:12px 0 5px;padding-bottom:3px;border-bottom:1.2px solid #1b4332;color:#1b4332;text-transform:uppercase;letter-spacing:.06em;';
            const row = 'display:flex;justify-content:space-between;gap:12px;';
            const ul = 'margin:3px 0 0;padding-left:16px;';
            return `
<div style="width:720px;padding:6px 4px;font-family:Arial,Helvetica,sans-serif;font-size:9.6pt;line-height:1.42;color:#111;background:#fff;">
  <div style="text-align:center;">
    <div style="font-size:20pt;font-weight:700;letter-spacing:.02em;">MUHAMMAD AZRI</div>
    <div style="font-size:10.5pt;margin-top:2px;">Computer Science (Data Engineering) Undergraduate · MNRB Scholar</div>
    <div style="font-size:9pt;margin-top:4px;">Johor Bahru, Malaysia ·
      <a href="https://www.linkedin.com/in/muhammad-azri-224b6241a/" style="color:#111;">linkedin.com/in/muhammad-azri-224b6241a</a> ·
      <a href="https://github.com/azridalimi" style="color:#111;">github.com/azridalimi</a> ·
      <a href="https://www.youtube.com/@azritch" style="color:#111;">youtube.com/@azritch</a></div>
  </div>

  <div style="${h2}">Summary</div>
  <div>Data Engineering undergraduate at Universiti Teknologi Malaysia (UTM) and MNRB Scholar with a perfect 4.00 matriculation CGPA. Builds data pipelines, automation workflows and IoT prototypes, with national and international STEM recognition.</div>

  <div style="${h2}">Education</div>
  <div style="${row}"><b>Universiti Teknologi Malaysia (UTM), Skudai, Johor</b><span>2026 – Present</span></div>
  <div>Bachelor of Computer Science (Data Engineering) · MNRB Scholarship Fund recipient (MNRB Holdings Berhad)</div>
  <div style="font-size:9pt;color:#333;">Semester 1: Computer Systems &amp; Organization, Fundamental Programming Concepts, Discrete Structure, Introduction to Cloud Computing, Data Engineering Ecosystem</div>
  <div style="${row}margin-top:5px;"><b>Kolej Matrikulasi Perak (KMPk), Gopeng, Perak</b><span>2025 – 2026</span></div>
  <div>Computer Science Matriculation · CGPA 4.00 (both semesters) · Peer-Assisted Learning (PAL) Leader</div>
  <div style="margin-top:5px;"><b>SMK Ungku Aziz, Sabak Bernam, Selangor</b></div>
  <div>Sijil Pelajaran Malaysia (SPM) · Straight A · Computer Science stream under Yayasan Selangor patronage</div>

  <div style="${h2}">Key Projects</div>
  <div><b>HazeShield Indoor Farm</b> — Team Verdanex, GSC 2026</div>
  <ul style="${ul}"><li>Haze-resilient indoor farm using ESP32-S3 and a PMS5003 sensor to monitor PM2.5 and trigger HEPA filtration.</li></ul>
  <div style="margin-top:3px;"><b>AeroVision — AV-INOFARMING</b> — Team INOTECH, PPIPK 2025</div>
  <ul style="${ul}"><li>AI-integrated vertical aeroponic system with ESP32 and SCD40 CO₂ sensing; MyIPO copyright notification CRLY2026P00446.</li></ul>
  <div style="margin-top:3px;"><b>Perak Smart Attendance System (PSAS)</b> — KMPk solo database project</div>
  <ul style="${ul}"><li>Web attendance system built with PHP, MySQL and XAMPP, replacing paper registers with searchable records.</li></ul>
  <div style="margin-top:3px;"><b>GitHub Telemetry Pipeline</b></div>
  <ul style="${ul}"><li>Python + GitHub API + GitHub Actions workflow that refreshes profile analytics automatically every 6 hours.</li></ul>

  <div style="${h2}">Awards &amp; Recognition</div>
  <ul style="${ul}">
    <li>MYSO Special Award — AeroVision Smart Farm (International, 2026)</li>
    <li>National 3D Bridge Design Competition — automated drawbridge built with SolidWorks, AutoCAD, 3D printing, ESP32 and stepper motor (2025)</li>
    <li>MNRB Scholarship Fund recipient (2025) · CGPA 4.00 &amp; PAL Leader, Kolej Matrikulasi Perak (2025/2026)</li>
  </ul>

  <div style="${h2}">Technical Skills</div>
  <div><b>Programming:</b> Python, C++, PHP, SQL (MySQL), HTML, CSS, JavaScript</div>
  <div><b>Data &amp; Cloud:</b> Data pipelines, GitHub API, GitHub Actions, cloud computing fundamentals (AWS Academy), Excel dashboards</div>
  <div><b>IoT &amp; Hardware:</b> ESP32 / ESP32-S3, PMS5003, SCD40, stepper motors, sensor integration</div>
  <div><b>Design &amp; Tools:</b> SolidWorks, AutoCAD, 3D printing, Git, GitHub, XAMPP</div>
</div>`;
        }

        function loadLib() {
            if (window.html2pdf) return Promise.resolve();
            return new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = CDN;
                s.async = true;
                const timeout = setTimeout(() => reject(new Error('timeout')), 10000);
                s.onload = () => { clearTimeout(timeout); window.html2pdf ? resolve() : reject(new Error('missing')); };
                s.onerror = () => { clearTimeout(timeout); reject(new Error('blocked')); };
                document.head.appendChild(s);
            });
        }

        // Fallback: print the same CV from a hidden iframe (user can "Save as PDF")
        function printFallback() {
            const frame = document.createElement('iframe');
            frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
            document.body.appendChild(frame);
            const doc = frame.contentWindow.document;
            doc.open();
            doc.write(`<!DOCTYPE html><html><head><title>Muhammad_Azri_CV</title><style>@page{size:A4;margin:12mm}body{margin:0}</style></head><body>${html()}</body></html>`);
            doc.close();
            setTimeout(() => {
                frame.contentWindow.focus();
                frame.contentWindow.print();
                setTimeout(() => frame.remove(), 1500);
            }, 300);
        }

        async function download(btn) {
            const label = $('span', btn);
            btn.disabled = true;
            label.textContent = t('hero.cvBusy');
            try {
                await loadLib();
                const wrap = document.createElement('div');
                wrap.innerHTML = html();
                await window.html2pdf().set({
                    margin: [10, 10, 10, 10],
                    filename: FILE,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, backgroundColor: '#ffffff', useCORS: true },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                    enableLinks: true,
                    pagebreak: { mode: 'avoid-all' }
                }).from(wrap.firstElementChild).save();
            } catch (err) {
                printFallback();
            } finally {
                btn.disabled = false;
                label.textContent = t('hero.cv');
            }
        }

        return { init() { const b = $('#cvBtn'); b.addEventListener('click', () => download(b)); } };
    })();

    /* ---------- Scroll reveal ---------- */
    function initReveal() {
        const targets = $$('.section-head, .course-card, .talk-card, .metric, .award, .telemetry, .tl-card, .contact-card, .music-card, .logo-strip');
        targets.forEach(el => el.classList.add('reveal'));
        const io = new IntersectionObserver(entries => entries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        }), { threshold: 0.12 });
        targets.forEach(el => io.observe(el));
    }

    /* ---------- Spotify autoplay ---------- */
    function initSpotifyAutoplay() {
        const embed = $('#spotifyEmbed');
        if (!embed) return;

        const fallbackIframe = $('iframe', embed);
        const spotifyUrl = embed.dataset.spotifyUrl;
        const toggle = $('#musicToggle');
        if (!fallbackIframe || !spotifyUrl || !toggle) return;

        let controller;
        let isPlaying = false;
        const updateToggle = playing => {
            isPlaying = playing;
            const key = playing ? 'mu.pause' : 'mu.play';
            toggle.dataset.i18n = key;
            toggle.textContent = t(key);
            toggle.setAttribute('aria-pressed', String(playing));
        };

        toggle.addEventListener('click', () => {
            if (!controller) return;
            if (isPlaying) controller.pause();
            else controller.resume();
        });

        window.onSpotifyIframeApiReady = IFrameAPI => {
            IFrameAPI.createController(embed, {
                url: spotifyUrl,
                width: '100%',
                height: '352'
            }, embedController => {
                controller = embedController;
                toggle.disabled = false;
                controller.addListener('playback_update', event => {
                    updateToggle(!event.data.isPaused);
                });
                controller.addListener('ready', () => {
                    const player = $('.music-card iframe');
                    if (player) player.title = fallbackIframe.title;
                    controller.play();
                });
            });
        };

        const apiScript = document.createElement('script');
        apiScript.src = 'https://open.spotify.com/embed/iframe-api/v1';
        apiScript.async = true;
        apiScript.addEventListener('error', () => {
            console.error('Spotify iFrame API failed to load; the playlist embed remains available.');
        });
        document.head.appendChild(apiScript);
    }

    /* ---------- Boot ---------- */
    document.addEventListener('DOMContentLoaded', () => {
        initNav();
        initLangSwitch();
        initProgress();
        initTelemetry();
        JourneyMap.init();
        CV.init();
        initReveal();
        initSpotifyAutoplay();

        let saved = 'en';
        try { saved = localStorage.getItem(STORAGE_KEY) || 'en'; } catch (e) { /* ignore */ }
        applyLang(saved);
    });
})();
