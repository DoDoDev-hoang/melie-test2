const scene = document.querySelector(".scene");

function startAnimation() {
  scene.classList.remove("is-complete", "is-covering");
  scene.classList.add("is-first-opening");
  scene.classList.remove("is-opening");
  scene.style.display = "grid";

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
    const scene = document.querySelector(".scene");
    scene.style.gridTemplateRows =
      link.getAttribute("href") === "#home"
        ? "25% 50% 25%"
        : "10% 80% 10%";
    target?.scrollIntoView({ behavior: "smooth" });
    history.replaceState(null, "", link.getAttribute("href"));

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

document.addEventListener("wheel", (event) => event.preventDefault(), {
  passive: false,
});

document.addEventListener("touchmove", (event) => event.preventDefault(), {
  passive: false,
});

const sectionObserver = new IntersectionObserver(
  (entries) => {
    const visibleSection = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visibleSection) return;

    const scene = document.querySelector(".scene");
    const isHome = visibleSection.target.id === "home";
    scene.style.gridTemplateRows = isHome
      ? "25% 50% 25%"
      : "10% 80% 10%";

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

const reviewsTrack = document.querySelector(".reviews-track");
const reviewCards = document.querySelectorAll(".review-card");

if (reviewsTrack && reviewCards.length > 1) {
  let reviewIndex = 0;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (!reducedMotion) {
    window.setInterval(() => {
      reviewIndex = (reviewIndex + 1) % reviewCards.length;
      reviewsTrack.style.transform = `translateX(-${reviewIndex * 100}%)`;
    }, 5500);
  }
}
