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
        scene.style.gridTemplateRows = "";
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

document.addEventListener("wheel", (event) => {
  if (reviewsViewport && reviewsViewport.contains(event.target)) return;
  event.preventDefault();
}, { passive: false });

document.addEventListener("touchmove", (event) => {
  if (reviewsViewport && reviewsViewport.contains(event.target)) return;
  event.preventDefault();
}, { passive: false });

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

// Reviews auto-scroll carousel — steps through each review, waits, then next
const reviewsViewport = document.querySelector(".reviews-viewport");
if (reviewsViewport) {
  const reviewsImages = reviewsViewport.querySelector(".reviews-images");
  const reviewItems = reviewsImages ? reviewsImages.querySelectorAll("img") : [];
  const WAIT_MS = 3000;
  let currentIndex = 0;
  let paused = false;
  let pauseUntil = 0;
  let pauseTimer;
  let dragging = false;
  let lastX = 0;
  let programmatic = false;

  function nearestIndex() {
    const scrollLeft = reviewsViewport.scrollLeft;
    let best = 0;
    let bestDist = Infinity;
    reviewItems.forEach((img, i) => {
      const d = Math.abs(img.offsetLeft - scrollLeft);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }

  function scrollToIndex(index) {
    if (!reviewItems[index]) return;
    currentIndex = index;
    const targetLeft = reviewItems[index].offsetLeft;
    programmatic = true;
    reviewsViewport.scrollTo({ left: targetLeft, behavior: "smooth" });
    setTimeout(() => { programmatic = false; }, 600);
  }

  function nextReview() {
    if (paused || dragging || programmatic) return;
    currentIndex = (currentIndex + 1) % reviewItems.length;
    scrollToIndex(currentIndex);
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
    pauseUntil = Date.now() + 4000;
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => {
      paused = false;
      startLoop();
    }, 4000);
  }

  reviewsViewport.addEventListener("wheel", pause, { passive: true });
  reviewsViewport.addEventListener("touchstart", pause, { passive: true });
  reviewsViewport.addEventListener("click", (event) => {
    pause();
    const img = event.target.closest("img");
    if (img && reviewItems.length) {
      reviewItems.forEach((i) => i.classList.remove("selected"));
      img.classList.add("selected");
      currentIndex = Array.from(reviewItems).indexOf(img);
    }
  });

  reviewsViewport.addEventListener("pointerdown", (event) => {
    pause();
    dragging = true;
    lastX = event.clientX;
  }, { passive: true });

  reviewsViewport.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const delta = lastX - event.clientX;
    lastX = event.clientX;
    reviewsViewport.scrollLeft += delta;
  }, { passive: true });

  reviewsViewport.addEventListener("pointerup", () => {
    dragging = false;
    currentIndex = nearestIndex();
  });
  reviewsViewport.addEventListener("pointercancel", () => {
    dragging = false;
    currentIndex = nearestIndex();
  });

  reviewsViewport.addEventListener("scroll", () => {
    if (paused || programmatic || dragging) return;
    const currentLeft = reviewItems[currentIndex]?.offsetLeft ?? 0;
    const manual = reviewsViewport.scrollLeft - currentLeft;
    if (Math.abs(manual) > 8) {
      pause();
    }
  }, { passive: true });

  reviewsViewport.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    reviewsViewport.focus({ preventScroll: true });
    const step = Math.min(reviewsViewport.clientWidth * 0.8, 320);
    reviewsViewport.scrollBy({
      left: event.key === "ArrowRight" ? step : -step,
      behavior: "smooth",
    });
    pause();
  });

  scrollToIndex(0);
  startLoop();
}
