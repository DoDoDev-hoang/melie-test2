const scene = document.querySelector(".scene");
const homeSection = document.getElementById("home");

const HOME_ROWS = "25% 50% 25%";
const OTHER_ROWS = "10% 80% 10%";

function applyRows() {
  const active = document.querySelector(".scroll-section.is-active");
  scene.style.gridTemplateRows =
    active && active !== homeSection ? OTHER_ROWS : HOME_ROWS;
}

function goHome() {
  const home = document.getElementById("home");
  if (home) {
    home.scrollIntoView({ behavior: "auto", block: "start" });
  }
  window.scrollTo(0, 0);
}

function startAnimation() {
  scene.classList.remove("is-complete", "is-covering");
  scene.classList.add("is-first-opening");
  scene.classList.remove("is-opening");
  scene.style.display = "grid";
  applyRows();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      scene.classList.add("is-opening");

      window.setTimeout(() => {
        scene.classList.remove("is-first-opening");
        scene.classList.remove("is-covering");
        scene.classList.add("is-opening");
        applyRows();
      }, 2500);
    });
  });
}

requestAnimationFrame(startAnimation);

const menuLinks = document.querySelectorAll(".top-menu a");
const topMenu = document.querySelector(".top-menu");
const menuToggle = document.querySelector(".top-menu__toggle");

topMenu.classList.add("is-home");

menuToggle.addEventListener("click", () => {
  const isOpen = topMenu.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
});

function closeMenu() {
  topMenu.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
}

document.addEventListener("pointerdown", (event) => {
  if (topMenu.classList.contains("is-open") && !topMenu.contains(event.target)) {
    closeMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && topMenu.classList.contains("is-open")) {
    closeMenu();
    menuToggle.focus();
  }
});

menuLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    topMenu.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");

    const target = document.querySelector(link.getAttribute("href"));
    const href = link.getAttribute("href");
    scrollSections.forEach((section) => {
      section.classList.toggle("is-active", section.id === href.slice(1));
    });
    if (href === "#home") {
      goHome();
    } else {
      target?.scrollIntoView({ behavior: "smooth" });
    }
    applyRows();
    history.replaceState(null, "", href);
    requestAnimationFrame(() => applyRows());

    menuLinks.forEach((item) => item.removeAttribute("aria-current"));
    link.setAttribute("aria-current", "page");
  });
});

document.querySelectorAll(".copy-value").forEach((value) => {
  value.addEventListener("click", async () => {
    const text = value.dataset.copy;

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(value);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });
});

const scrollSections = document.querySelectorAll(".scroll-section");

let ready = false;

const sectionObserver = new IntersectionObserver(
  (entries) => {
    if (!ready) return;
    const visibleSection = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visibleSection) return;

    const scene = document.querySelector(".scene");
    const isHome = visibleSection.target.id === "home";
    scene.style.gridTemplateRows = isHome ? HOME_ROWS : OTHER_ROWS;

    topMenu.classList.toggle("is-home", isHome);

    menuLinks.forEach((link) => {
      link.removeAttribute("aria-current");
      if (link.getAttribute("href") === `#${visibleSection.target.id}`) {
        link.setAttribute("aria-current", "page");
      }
    });
  },
  { threshold: [0.35, 0.6, 0.85] },
);

scrollSections.forEach((section) => sectionObserver.observe(section));

applyRows();

if ("scrollRestoration" in history) history.scrollRestoration = "manual";

window.addEventListener("load", () => {
  history.replaceState(null, "", "#home");
  goHome();
  scene.style.gridTemplateRows = HOME_ROWS;
  applyRows();
  ready = true;
});

window.addEventListener("pageshow", () => {
  history.replaceState(null, "", "#home");
  goHome();
  scene.style.gridTemplateRows = HOME_ROWS;
  applyRows();
  ready = true;
});

const reviewsViewport = document.querySelector(".reviews-viewport");
const reviewsModeQuery = window.matchMedia("(max-width: 700px)");
let isHorizontal = !reviewsModeQuery.matches;

if (reviewsViewport) {
  const reviewsImages = reviewsViewport.querySelector(".reviews-images");
  const reviewItems = Array.from(reviewsImages ? reviewsImages.querySelectorAll("img") : []);
  const WAIT_MS = 3500;

  let currentIndex = 0;
  let paused = false;
  let pauseTimer;
  let dragging = false;
  let lastPos = 0;
  let programmatic = false;
  let scrollEndTimer;

  function applyMode() {
    const nextHorizontal = !reviewsModeQuery.matches;
    if (nextHorizontal === isHorizontal) return;
    isHorizontal = nextHorizontal;

    if (isHorizontal) {
      reviewsImages.style.flexDirection = "";
      reviewsImages.style.gap = "20px";
      reviewsImages.style.width = "max-content";
      reviewsImages.style.alignItems = "";
    } else {
      reviewsImages.style.flexDirection = "column";
      reviewsImages.style.gap = "0";
      reviewsImages.style.width = "100%";
      reviewsImages.style.alignItems = "stretch";
    }

    markActive(currentIndex);
    scrollToIndex(currentIndex);
  }

  reviewsModeQuery.addEventListener("change", applyMode);
  window.addEventListener("resize", applyMode);
  window.addEventListener("orientationchange", () => {
    setTimeout(applyMode, 150);
  });

  function imgContentTop(img) {
    const r = img.getBoundingClientRect();
    const v = reviewsViewport.getBoundingClientRect();
    return r.top - v.top + reviewsViewport.scrollTop;
  }

  function imgContentLeft(img) {
    const r = img.getBoundingClientRect();
    const v = reviewsViewport.getBoundingClientRect();
    return r.left - v.left + reviewsViewport.scrollLeft;
  }

  const scrollPos = () => (isHorizontal ? reviewsViewport.scrollLeft : reviewsViewport.scrollTop);
  const posOf = (img) => (isHorizontal ? imgContentLeft(img) : imgContentTop(img));

  function nearestIndex() {
    const pos = scrollPos();
    const center = pos + (isHorizontal ? reviewsViewport.clientWidth : reviewsViewport.clientHeight) / 2;
    let best = 0;
    let bestDist = Infinity;
    reviewItems.forEach((img, i) => {
      const p = posOf(img);
      const c = p + (isHorizontal ? img.offsetWidth : img.offsetHeight) / 2;
      const d = Math.abs(c - center);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }

  function markActive(index) {
    reviewItems.forEach((img, i) => img.classList.toggle("selected", i === index));
    currentIndex = index;
  }

  function scrollToIndex(index) {
    if (!reviewItems[index]) return;
    programmatic = true;
    const img = reviewItems[index];

    if (isHorizontal) {
      const delta = imgContentLeft(img) + img.offsetWidth / 2 - reviewsViewport.clientWidth / 2;
      reviewsViewport.scrollTo({ left: delta, behavior: "smooth" });
    } else {
      const delta = imgContentTop(img) + img.offsetHeight / 2 - reviewsViewport.clientHeight / 2;
      reviewsViewport.scrollTo({ top: delta, behavior: "smooth" });
    }

    markActive(index);
    setTimeout(() => { programmatic = false; }, 700);
  }

  function stepBy(step) {
    const delta = (isHorizontal ? reviewsViewport.clientWidth : reviewsViewport.clientHeight) * 0.30;
    reviewsViewport.scrollBy({
      left: isHorizontal ? (step > 0 ? delta : -delta) : 0,
      top: isHorizontal ? 0 : (step > 0 ? delta : -delta),
    });
  }

  function nextReview() {
    if (paused || dragging || programmatic) return;
    scrollToIndex((currentIndex + 1) % reviewItems.length);
    scheduleNext();
  }

  function scheduleNext() {
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(nextReview, WAIT_MS);
  }

  function startLoop() {
    scheduleNext();
  }

  function pause() {
    paused = true;
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => {
      paused = false;
      startLoop();
    }, 4000);
  }

  reviewsViewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    const dir = event.deltaY > 0 ? 1 : -1;
    stepBy(dir);
    pause();
  }, { passive: false });

  reviewsViewport.addEventListener("dragstart", (event) => event.preventDefault());
  reviewsViewport.addEventListener("touchstart", pause, { passive: true });

  reviewsViewport.addEventListener("pointerdown", (event) => {
    pause();
    if (event.pointerType !== "mouse") return;
    dragging = true;
    lastPos = isHorizontal ? event.clientX : event.clientY;
  }, { passive: true });

  reviewsViewport.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerType !== "mouse") return;
    const pos = isHorizontal ? event.clientX : event.clientY;
    const delta = lastPos - pos;
    lastPos = pos;
    if (isHorizontal) reviewsViewport.scrollLeft += delta;
    else reviewsViewport.scrollTop += delta;
  }, { passive: true });

  reviewsViewport.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") return;
    dragging = false;
  });
  reviewsViewport.addEventListener("pointercancel", (event) => {
    if (event.pointerType !== "mouse") return;
    dragging = false;
  });

  reviewsViewport.addEventListener("scroll", () => {
    clearTimeout(pauseTimer);
    clearTimeout(scrollEndTimer);
    scrollEndTimer = setTimeout(() => {
      const nearest = nearestIndex();
      if (nearest !== currentIndex) {
        currentIndex = nearest;
        markActive(nearest);
      }
      paused = false;
      scheduleNext();
    }, 300);
  }, { passive: true });

  reviewsViewport.addEventListener("keydown", (event) => {
    const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
    const back = event.key === "ArrowUp" || event.key === "ArrowLeft";
    if (!forward && !back) return;
    event.preventDefault();
    reviewsViewport.focus({ preventScroll: true });
    stepBy(forward ? 1 : -1);
    pause();
  });

  // Start autoscroll once images are ready so centering uses correct dimensions.
  let loadedCount = 0;
  let started = false;
  function startIfNeeded() {
    if (started) return;
    if (reviewItems.every((img) => img.complete) || loadedCount >= reviewItems.length) {
      started = true;
      scrollToIndex(0);
      startLoop();
    }
  }

  if (reviewItems.length > 0 && reviewItems.every((img) => img.complete)) {
    startIfNeeded();
  } else {
    reviewItems.forEach((img) => {
      img.addEventListener("load", () => {
        loadedCount++;
        startIfNeeded();
      }, { once: true });
    });
    // Fallback: start after a short delay if still incomplete
    setTimeout(() => startIfNeeded(), 1500);
  }

  // Restart/ensure autoscroll runs when the review section is visible
  if ("IntersectionObserver" in window) {
    const reviewsSection = document.getElementById("reviews");
    if (reviewsSection) {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              paused = false;
              startLoop();
            }
          });
        },
        { threshold: 0.2 },
      );
      sectionObserver.observe(reviewsSection);
    }
  }
}

