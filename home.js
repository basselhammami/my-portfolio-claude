/* ==========================================================================
   Home — scroll effects
   · the pinned photo zooms in while you read the résumé
   · the timeline lights up one step at a time
   · the work section scrolls sideways while you scroll down
   ========================================================================== */

(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.matchMedia("(max-width: 860px)");

  var yearNow = String(new Date().getFullYear());
  document.querySelectorAll("#h-year, .h-year-copy").forEach(function (el) {
    el.textContent = yearNow;
  });

  var intro = document.querySelector(".h-intro");
  var figure = document.querySelector(".h-figure");
  var hero = document.querySelector(".h-hero");
  var timeline = document.querySelector(".h-timeline");
  var steps = Array.prototype.slice.call(document.querySelectorAll(".h-step"));
  var work = document.querySelector(".h-work");
  var track = document.querySelector(".h-work-track");
  var bar = document.querySelector(".h-work-progress");
  var hint = document.querySelector(".h-work-hint");
  var cue = document.querySelector(".h-scroll");

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  /* ── Sideways scroll: the work section is made as tall as the track is wide ── */
  var travel = 0;
  function sizeWork() {
    if (!work || !track) return;
    if (narrow.matches) {
      work.style.height = "";
      track.style.transform = "";
      travel = 0;
      return;
    }
    travel = Math.max(0, track.scrollWidth - window.innerWidth);
    work.style.height = window.innerHeight + travel + "px";
  }

  /* ── One frame of scroll-driven updates ── */
  var ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight;

    // The "Scroll" cue goes away as soon as you start scrolling
    if (cue) cue.classList.toggle("is-gone", window.scrollY > 10);
    // the bar gets a background as soon as the page moves
    document.body.classList.toggle("is-scrolled", window.scrollY > 10);

    // Photo: 0 while the hero is on screen, 1 once the résumé is under way
    if (intro && figure && hero) {
      var heroH = hero.offsetHeight;
      var y = -intro.getBoundingClientRect().top;
      var p = clamp((y - heroH * 0.08) / (heroH * 0.7), 0, 1);
      // ease out so the zoom settles softly
      p = 1 - Math.pow(1 - p, 2);
      figure.style.setProperty("--p", p.toFixed(4));
      intro.style.setProperty("--p", p.toFixed(4));
    }

    // Timeline rail fill
    if (timeline) {
      var r = timeline.getBoundingClientRect();
      var fill = clamp((vh * 0.55 - r.top) / r.height, 0, 1);
      timeline.style.setProperty("--fill", fill.toFixed(4));
    }

    // Timeline steps light up once they reach the middle of the screen
    if (!reduced) {
      steps.forEach(function (s) {
        s.classList.toggle("is-on", s.getBoundingClientRect().top < vh * 0.6);
      });
    }

    // Bar turns light while it sits over the dark work section
    if (work) {
      var wb = work.getBoundingClientRect();
      document.body.classList.toggle("is-dark-bar", wb.top < 60 && wb.bottom > 60);
    }

    // Sideways track
    if (work && track && travel > 0) {
      var wr = work.getBoundingClientRect();
      var t = clamp(-wr.top / travel, 0, 1);
      track.style.transform = "translate3d(" + (-t * travel).toFixed(1) + "px,0,0)";
      if (bar) bar.style.setProperty("--w", t.toFixed(4));
      if (hint) hint.style.opacity = t > 0.92 ? "0" : "";
    }
  }
  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(frame);
    }
  }

  if (reduced) {
    steps.forEach(function (s) {
      s.classList.add("is-on");
    });
  }

  /* ── Generic fade-up ── */
  var risers = document.querySelectorAll("[data-rise]");
  if ("IntersectionObserver" in window && !reduced) {
    var riseIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            riseIO.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    risers.forEach(function (el) {
      riseIO.observe(el);
    });
  } else {
    risers.forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  // In the sideways section, panels off to the right are "below the fold"
  // for the observer only once the track moves; reveal them as they slide in.
  if (track && "IntersectionObserver" in window && !reduced) {
    var sideIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.querySelectorAll("[data-rise]").forEach(function (el) {
              el.classList.add("is-in");
            });
          }
        });
      },
      { threshold: 0.15 }
    );
    track.querySelectorAll(".h-panel").forEach(function (p) {
      sideIO.observe(p);
    });
  }

  /* ── Keyboard: tabbing into an off-screen panel scrolls it into view ── */
  if (track && work) {
    track.addEventListener("focusin", function (e) {
      if (narrow.matches || travel <= 0) return;
      var panel = e.target.closest(".h-panel");
      if (!panel) return;
      var x = clamp(panel.offsetLeft - (window.innerWidth - panel.offsetWidth) / 2, 0, travel);
      var top = work.getBoundingClientRect().top + window.pageYOffset + x;
      window.scrollTo({ top: top, behavior: reduced ? "auto" : "smooth" });
    });
  }

  /* ── Hovering the portrait sharpens the dots into the real photo ── */
  var figImg = document.querySelector(".h-figure-img");
  if (figure && figImg && window.matchMedia("(hover: hover)").matches) {
    var sharp = false;
    document.addEventListener(
      "mousemove",
      function (e) {
        var r = figImg.getBoundingClientRect();
        // the person fills roughly the middle of the square photo
        var inside =
          e.clientX > r.left + r.width * 0.2 &&
          e.clientX < r.right - r.width * 0.2 &&
          e.clientY > r.top + r.height * 0.05 &&
          e.clientY < Math.min(r.bottom, window.innerHeight) &&
          !(work && work.getBoundingClientRect().top < e.clientY);
        if (inside !== sharp) {
          sharp = inside;
          figure.classList.toggle("is-sharp", sharp);
        }
      },
      { passive: true }
    );
    document.addEventListener("mouseleave", function () {
      sharp = false;
      figure.classList.remove("is-sharp");
    });
  }

  function onResize() {
    sizeWork();
    frame();
  }

  sizeWork();
  frame();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  if (narrow.addEventListener) narrow.addEventListener("change", onResize);
  // images and fonts change the track width once they load
  window.addEventListener("load", onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
})();
