(function () {
  "use strict";

  /* ── Helpers ───────────────────────────────────────────────── */
  var $ = function (sel, s) { return (s || document).querySelector(sel); };
  var $$ = function (sel, s) { return Array.from((s || document).querySelectorAll(sel)); };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ── Scroll anchor with offset ─────────────────────────────── */
  function setupSmoothScroll() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var navH = 80;
      window.scrollTo({
        top: el.getBoundingClientRect().top + scrollY - navH,
        behavior: reduced ? "auto" : "smooth"
      });
    });
  }

  /* ── Nav scroll behaviour ──────────────────────────────────── */
  function initNav() {
    var nav = $("#nav");
    if (!nav) return;
    function onScroll() {
      nav.classList.toggle("is-scrolled", scrollY > 60);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var toggle = $(".nav-toggle");
    var mobile = $("#nav-mobile");
    if (!toggle || !mobile) return;
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", !open);
      if (!open) {
        mobile.removeAttribute("hidden");
      } else {
        mobile.setAttribute("hidden", "");
      }
    });
    mobile.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        mobile.setAttribute("hidden", "");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ── Scroll reveal ─────────────────────────────────────────── */
  function initReveals() {
    var els = $$(".reveal");
    if (!els.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = parseInt(el.dataset.delay || "0", 10);
        setTimeout(function () {
          el.classList.add("is-visible");
        }, delay);
        io.unobserve(el);
      });
    }, { threshold: 0.04, rootMargin: "0px 0px -2% 0px" });

    els.forEach(function (el) { io.observe(el); });

    /* 6s safety net */
    setTimeout(function () {
      $$(".reveal:not(.is-visible)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  /* ── Count-up animation ────────────────────────────────────── */
  function initCounters() {
    var counters = $$("[data-count]");
    if (!counters.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseInt(el.dataset.count, 10);
        var start = 0;
        var duration = reduced ? 0 : 1400;
        var startTime = null;

        function step(ts) {
          if (!startTime) startTime = ts;
          var progress = Math.min((ts - startTime) / duration, 1);
          var ease = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(ease * target);
          if (progress < 1) requestAnimationFrame(step);
          else el.textContent = target;
        }

        if (reduced) {
          el.textContent = target;
        } else {
          requestAnimationFrame(step);
        }
        io.unobserve(el);
      });
    }, { threshold: 0.3 });

    counters.forEach(function (el) { io.observe(el); });
  }

  /* ── WhatsApp float ────────────────────────────────────────── */
  function initWAFloat() {
    var btn = $("#wa-float");
    if (!btn) return;
    setTimeout(function () {
      btn.classList.add("is-shown");
    }, 2500);

    /* pulse after 5s idle */
    var pulsed = false;
    setTimeout(function () {
      if (!pulsed) {
        pulsed = true;
        btn.classList.add("wa-pulse");
        setTimeout(function () { btn.classList.remove("wa-pulse"); }, 700);
      }
    }, 5000);
  }

  /* ── Booking calendar simulation ───────────────────────────── */
  function initBookingCalendar() {
    var daysGrid = $("#booking-days");
    var slotsEl = $("#booking-slots");
    var formWrap = $("#booking-form-wrap");
    var successEl = $("#booking-success");
    var monthLabel = $("#booking-month-label");
    if (!daysGrid) return;

    var now = new Date();
    var year = now.getFullYear();
    var month = now.getMonth();
    var today = now.getDate();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var firstDay = (new Date(year, month, 1).getDay() + 6) % 7; /* Mon=0 */

    var MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio",
                  "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
    if (monthLabel) monthLabel.textContent = MONTHS[month] + " " + year;

    /* blocked weekend-ish days */
    var blocked = [];
    for (var d = 1; d <= daysInMonth; d++) {
      var dow = new Date(year, month, d).getDay(); /* 0=Sun, 6=Sat */
      if (dow === 0 || dow === 6) blocked.push(d);
    }

    var html = "";
    for (var i = 0; i < firstDay; i++) {
      html += '<span class="booking-day booking-day--empty" aria-hidden="true"></span>';
    }
    for (var d2 = 1; d2 <= daysInMonth; d2++) {
      var isPast = d2 < today;
      var isBlocked = blocked.indexOf(d2) !== -1;
      var isToday = d2 === today;
      var cls = "booking-day";
      if (isPast || isBlocked) { cls += " booking-day--off"; }
      else { cls += " booking-day--avail"; }
      if (isToday) cls += " booking-day--today";
      var label = isPast || isBlocked
        ? d2 + " (no disponible)"
        : d2 + " de " + MONTHS[month];
      var disabled = (isPast || isBlocked) ? "disabled" : "";
      var role = (isPast || isBlocked) ? "" : 'role="gridcell" tabindex="0"';
      html += '<button class="' + cls + '" ' + disabled + ' aria-label="' + label + '" data-day="' + d2 + '">' + d2 + "</button>";
    }
    daysGrid.innerHTML = html;

    /* Select a day */
    daysGrid.addEventListener("click", function (e) {
      var btn = e.target.closest(".booking-day--avail:not([disabled])");
      if (!btn) return;
      $$(".booking-day--selected", daysGrid).forEach(function (el) {
        el.classList.remove("booking-day--selected");
      });
      btn.classList.add("booking-day--selected");
      if (slotsEl) slotsEl.removeAttribute("hidden");
      if (formWrap) formWrap.removeAttribute("hidden");
      if (slotsEl) {
        slotsEl.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
      }
    });

    /* Select a slot */
    if (slotsEl) {
      slotsEl.addEventListener("click", function (e) {
        var slot = e.target.closest(".slot:not([disabled])");
        if (!slot) return;
        $$(".slot--selected", slotsEl).forEach(function (el) {
          el.classList.remove("slot--selected");
        });
        slot.classList.add("slot--selected");
      });
      slotsEl.setAttribute("hidden", "");
    }
    if (formWrap) formWrap.setAttribute("hidden", "");

    /* Submit */
    var form = $("#booking-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        setTimeout(function () {
          if (formWrap) formWrap.setAttribute("hidden", "");
          if (slotsEl) slotsEl.setAttribute("hidden", "");
          if (successEl) successEl.removeAttribute("hidden");
        }, 900);
      });
    }
  }

  /* ── GSAP scroll-triggered parallax on hero ─────────────────── */
  function initHeroParallax() {
    if (reduced) return;
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    var heroImg = $(".hero-bg img");
    if (!heroImg) return;
    gsap.to(heroImg, {
      yPercent: 18,
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: 0.8
      }
    });
  }

  /* ── GSAP stagger on esp cards ──────────────────────────────── */
  function initCardAnimations() {
    if (reduced || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    var cards = $$(".esp-card");
    if (!cards.length) return;
    gsap.from(cards, {
      opacity: 0,
      y: 40,
      stagger: 0.08,
      duration: 0.7,
      ease: "power2.out",
      scrollTrigger: {
        trigger: ".esp-grid",
        start: "top 80%",
        once: true
      },
      onComplete: function () {
        cards.forEach(function (c) { c.style.opacity = "1"; c.style.transform = "none"; });
      }
    });
  }

  /* ── Lazy map load on click ─────────────────────────────────── */
  function initMapLazy() {
    var btn = $("#map-load-btn");
    var placeholder = $("#map-placeholder");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var wrap = btn.closest(".ubic-map");
      if (!wrap) return;
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.google.com/maps?q=Hospital+Menonita+de+Caguas,+Carr+172,+Caguas,+PR+00726&output=embed";
      iframe.title = "Mapa — Hospital Menonita de Caguas";
      iframe.setAttribute("allowfullscreen", "");
      iframe.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
      iframe.style.cssText = "width:100%;height:400px;border:0;display:block;";
      if (placeholder) placeholder.remove();
      btn.remove();
      wrap.appendChild(iframe);
    });
  }

  /* ── Boot ──────────────────────────────────────────────────── */
  function boot() {
    safe(setupSmoothScroll, "setupSmoothScroll");
    safe(initNav, "initNav");
    safe(initReveals, "initReveals");
    safe(initCounters, "initCounters");
    safe(initWAFloat, "initWAFloat");
    safe(initBookingCalendar, "initBookingCalendar");
    safe(initMapLazy, "initMapLazy");

    if (window.gsap && window.ScrollTrigger) {
      try { gsap.registerPlugin(ScrollTrigger); } catch (_) {}
      safe(initHeroParallax, "initHeroParallax");
    }

    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();
