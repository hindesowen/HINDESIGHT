/* ==========================================================================
   HINDESIGHT — Interactive Media & Navigation Engine
   - Brief red preloader waiting for hero media readiness
   - Fullscreen #a90017 menu with focus trapping & Escape handling
   - Home 3-film HLS + cinematic still reel with 3-bar progress & swipe
   - Footer Stay Connected subscription handler
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. HLS Helper (Squarespace playlist.m3u8 via hls.js or native Safari HLS)
     ------------------------------------------------------------------------ */
  function attachHlsVideo(videoEl, src, onReady) {
    if (!videoEl || !src) return null;

    var fired = false;
    function markReady() {
      if (fired) return;
      fired = true;
      if (typeof onReady === "function") onReady();
    }

    videoEl.addEventListener("canplay", markReady, { once: true });
    videoEl.addEventListener("loadeddata", markReady, { once: true });

    if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      videoEl.src = src;
      videoEl.load();
      return null;
    }

    if (window.Hls && window.Hls.isSupported()) {
      var hls = new window.Hls({
        enableWorker: true,
        startLevel: -1,
        capLevelToPlayerSize: true
      });
      hls.loadSource(src);
      hls.attachMedia(videoEl);
      hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
        markReady();
      });
      return hls;
    }

    return null;
  }

  /* ------------------------------------------------------------------------
     2. Brief Red Loading Screen (#preloader)
     ------------------------------------------------------------------------ */
  function initPreloader(mediaReadyPromise) {
    var preloader = document.getElementById("preloader");
    if (!preloader) return;

    document.body.classList.add("is-loading");

    var minDelay = new Promise(function (resolve) {
      setTimeout(resolve, 1350);
    });
    var maxCap = new Promise(function (resolve) {
      setTimeout(resolve, 3400);
    });

    var readyGate = mediaReadyPromise
      ? Promise.race([Promise.all([minDelay, mediaReadyPromise]), maxCap])
      : minDelay;

    readyGate.then(function () {
      preloader.classList.add("is-leaving");
      document.body.classList.remove("is-loading");
      setTimeout(function () {
        preloader.classList.add("is-done");
        preloader.setAttribute("aria-hidden", "true");
      }, 780);
    });
  }

  /* ------------------------------------------------------------------------
     3. Fullscreen #a90017 Menu Overlay
     ------------------------------------------------------------------------ */
  function initMenu() {
    var toggle = document.getElementById("menu-toggle");
    var overlay = document.getElementById("nav-overlay");
    var closeBtn = document.getElementById("nav-close");
    if (!toggle || !overlay) return;

    var navLinks = Array.prototype.slice.call(overlay.querySelectorAll(".nav-link"));
    var isOpen = false;

    function openMenu() {
      if (isOpen) return;
      isOpen = true;
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("nav-open");
      setTimeout(function () {
        if (closeBtn) closeBtn.focus();
      }, 250);
    }

    function closeMenu() {
      if (!isOpen) return;
      isOpen = false;
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
      toggle.focus();
    }

    toggle.addEventListener("click", openMenu);
    if (closeBtn) closeBtn.addEventListener("click", closeMenu);

    document.addEventListener("keydown", function (e) {
      if (!isOpen) return;
      if (e.key === "Escape") {
        closeMenu();
        return;
      }
      if (e.key === "Tab") {
        var focusables = [closeBtn].concat(navLinks).filter(Boolean);
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Smooth red curtain transition when navigating between pages
    var curtain = document.getElementById("page-curtain");
    navLinks.forEach(function (link) {
      link.addEventListener("click", function (e) {
        var href = link.getAttribute("href");
        if (!href || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (link.classList.contains("is-current")) {
          e.preventDefault();
          closeMenu();
          return;
        }
        if (curtain) {
          e.preventDefault();
          curtain.classList.add("is-active");
          setTimeout(function () {
            window.location.href = href;
          }, 360);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Home Page Hero Video Slider + 3 Progress Bars
     ------------------------------------------------------------------------ */
  function initHomeHero() {
    var hero = document.getElementById("hero-section");
    if (!hero) return null;

    var slides = Array.prototype.slice.call(hero.querySelectorAll(".hero-slide"));
    var barBtns = Array.prototype.slice.call(hero.querySelectorAll(".hero-bar-btn"));
    var barFills = Array.prototype.slice.call(hero.querySelectorAll(".hero-bar-fill"));
    var titleLink = document.getElementById("hero-title-link");
    var titleEl = document.getElementById("hero-title");

    var SLIDE_DURATION = 11000;
    var current = 0;
    var slideStart = performance.now();
    var rafId = null;
    var firstReadyPromise = null;

    slides.forEach(function (slide, idx) {
      var video = slide.querySelector("video[data-hls]");
      if (video) {
        var src = video.getAttribute("data-hls");
        var readyPromise = new Promise(function (resolve) {
          attachHlsVideo(video, src, resolve);
          video.addEventListener("playing", function () {
            slide.classList.add("video-playing");
            resolve();
          });
        });
        if (idx === 0) {
          firstReadyPromise = readyPromise;
        }
      }

      // Multi-still Ken Burns sequence (for A Proper Picture)
      var stillFrames = Array.prototype.slice.call(slide.querySelectorAll(".hero-still-frame"));
      if (stillFrames.length > 1) {
        var sfIdx = 0;
        setInterval(function () {
          if (!slide.classList.contains("is-active")) return;
          stillFrames[sfIdx].classList.remove("is-visible");
          sfIdx = (sfIdx + 1) % stillFrames.length;
          stillFrames[sfIdx].classList.add("is-visible");
        }, 3800);
      }
    });

    if (!firstReadyPromise) {
      firstReadyPromise = Promise.resolve();
    }

    function playSlideMedia(idx) {
      slides.forEach(function (slide, i) {
        var video = slide.querySelector("video");
        if (!video) return;
        if (i === idx) {
          var p = video.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } else {
          video.pause();
        }
      });
    }

    function updateCaption(slide) {
      var title = slide.getAttribute("data-title") || "";
      var href = slide.getAttribute("data-href") || "./films/";
      if (titleEl) titleEl.textContent = title;
      if (titleLink) titleLink.setAttribute("href", href);
    }

    function goTo(index) {
      var next = (index + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        var active = i === next;
        s.classList.toggle("is-active", active);
        s.setAttribute("aria-hidden", active ? "false" : "true");
      });
      barBtns.forEach(function (b, i) {
        b.setAttribute("aria-current", i === next ? "true" : "false");
      });
      barFills.forEach(function (fill) {
        fill.style.transform = "scaleX(0)";
      });
      current = next;
      slideStart = performance.now();
      updateCaption(slides[current]);
      playSlideMedia(current);
    }

    function tickProgress(now) {
      var elapsed = now - slideStart;
      var pct = Math.min(1, elapsed / SLIDE_DURATION);
      if (barFills[current]) {
        barFills[current].style.transform = "scaleX(" + pct.toFixed(4) + ")";
      }
      if (elapsed >= SLIDE_DURATION) {
        goTo(current + 1);
      }
      rafId = requestAnimationFrame(tickProgress);
    }

    barBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        goTo(idx);
      });
    });

    // Touch swipe on mobile
    var touchX = null;
    hero.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length === 1) {
          touchX = e.touches[0].clientX;
        }
      },
      { passive: true }
    );
    hero.addEventListener(
      "touchend",
      function (e) {
        if (touchX === null || !e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 48) {
          goTo(dx < 0 ? current + 1 : current - 1);
        }
      },
      { passive: true }
    );

    goTo(0);
    rafId = requestAnimationFrame(tickProgress);

    window.addEventListener("beforeunload", function () {
      if (rafId) cancelAnimationFrame(rafId);
    });

    return firstReadyPromise;
  }

  /* ------------------------------------------------------------------------
     5. Footer Newsletter Subscribe Form
     ------------------------------------------------------------------------ */
  function initFooterSubscribe() {
    var form = document.getElementById("footer-subscribe-form");
    if (!form) return;
    var input = form.querySelector('input[type="email"]');
    var msg = document.getElementById("footer-form-msg");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var val = input ? input.value.trim() : "";
      if (!val || val.indexOf("@") === -1) {
        if (msg) msg.textContent = "Please enter a valid email address.";
        return;
      }
      if (msg) {
        msg.textContent = "Thank you for subscribing — we'll be in touch soon.";
      }
      if (input) input.value = "";
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    var heroReady = initHomeHero();
    initPreloader(heroReady);
    initMenu();
    initFooterSubscribe();
  });
})();
