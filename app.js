const themeButton = document.querySelector(".theme-button");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
let selectedTheme;
let activeThemeTransition;

function savedTheme() {
  try {
    return localStorage.getItem("metrowave-theme");
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.firstElementChild.className = dark ? "icon icon-sun" : "icon icon-moon";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1a1424" : "#fbf8ff";
}

function changeTheme(theme, animate = true) {
  if (theme === selectedTheme) return;
  selectedTheme = theme;

  activeThemeTransition?.skipTransition();
  if (!animate || reducedMotion.matches || typeof document.startViewTransition !== "function") {
    if (animate && !reducedMotion.matches) root.classList.add("theme-fade");
    applyTheme(theme);
    return;
  }

  const button = themeButton.getBoundingClientRect();
  const x = button.left + button.width / 2;
  const y = button.top + button.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  root.style.setProperty("--theme-origin", `${x}px ${y}px`);
  root.style.setProperty("--theme-radius", `${Math.ceil(radius)}px`);
  root.classList.add("theme-reveal");

  const transition = document.startViewTransition(() => {
    if (theme === selectedTheme) applyTheme(theme);
  });
  activeThemeTransition = transition;
  // A newer choice can skip this transition before its animation starts.
  transition.ready.catch(() => {});

  const clearTransition = () => {
    if (activeThemeTransition !== transition) return;
    activeThemeTransition = null;
    root.classList.remove("theme-reveal");
  };
  transition.finished.then(clearTransition, clearTransition);
}

function preferredTheme() {
  const saved = savedTheme();
  if (saved === "light" || saved === "dark") return saved;
  return systemTheme.matches ? "dark" : "light";
}

themeButton.addEventListener("click", () => {
  const theme = selectedTheme === "dark" ? "light" : "dark";
  changeTheme(theme);
  try {
    localStorage.setItem("metrowave-theme", theme);
  } catch {
    // The current document still reflects the user's choice when storage is unavailable.
  }
});
systemTheme.addEventListener("change", () => changeTheme(preferredTheme()));
changeTheme(preferredTheme(), false);
themeButton.hidden = false;

const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector("#site-nav");
const mobileLayout = matchMedia("(max-width: 760px)");

function setMenu(open, restoreFocus = false) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menuButton.firstElementChild.className = open ? "icon icon-x" : "icon icon-menu";
  if (restoreFocus) menuButton.focus();
}

menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") === "false"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") setMenu(false, true);
});
document.addEventListener("click", (event) => {
  if (!navigation.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
});
mobileLayout.addEventListener("change", () => setMenu(false));
menuButton.hidden = false;

const navLinks = [...navigation.querySelectorAll("a")];

function markCurrentLink() {
  for (const link of navLinks) {
    if (link.hash === location.hash) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

navigation.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  if (mobileLayout.matches) {
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
  setMenu(false);
});
window.addEventListener("hashchange", markCurrentLink);
markCurrentLink();

const sourceChangeDelay = 3000;

function startSourceCycle(target, canAdvance, advance) {
  let inView = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (!inView || reducedMotion.matches || document.hidden || !canAdvance()) return;
    timer = setTimeout(() => {
      advance();
      schedule();
    }, sourceChangeDelay);
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .35;
    schedule();
  }, { threshold: .35 });
  observer.observe(target);
  reducedMotion.addEventListener("change", schedule);
  document.addEventListener("visibilitychange", schedule);
  return schedule;
}

const sources = {
  soundcloud: { name: "SoundCloud", detail: "Explore the built-in catalog", icon: "soundcloud" },
  youtube: { name: "YouTube Music", detail: "Search for songs and play them", icon: "youtubemusic" },
  spotify: { name: "Spotify", detail: "Bring your library along", icon: "spotify" },
};
const art = document.querySelector(".hero-art");
const recordButton = art.querySelector(".vinyl-label");

recordButton.addEventListener("click", () => {
  const paused = art.dataset.recordMotion === "playing";
  art.dataset.recordMotion = paused ? "paused" : "playing";
  const action = paused ? "Resume record animation" : "Pause record animation";
  recordButton.setAttribute("aria-label", action);
  recordButton.title = action;
});

function updateRecordButton() {
  recordButton.disabled = reducedMotion.matches;
  if (reducedMotion.matches) recordButton.setAttribute("aria-hidden", "true");
  else recordButton.removeAttribute("aria-hidden");
}

art.dataset.recordMotion = "playing";
reducedMotion.addEventListener("change", updateRecordButton);
updateRecordButton();

const artText = art.querySelector(".art-player-text");
const artTitle = artText.querySelector("strong");
const artDetail = artText.querySelector("span");
const artIcon = art.querySelector(".art-source .icon");
const picker = art.querySelector(".source-picker");
const sourceButtons = [...picker.querySelectorAll("button")];
let activeArtSource = 0;
let artSourceSelectedManually = false;

function showArtSource(index) {
  activeArtSource = index;
  const button = sourceButtons[index];
  const key = button.dataset.source;
  const source = sources[key];

  for (const option of sourceButtons) option.setAttribute("aria-pressed", String(option === button));
  art.dataset.source = key;
  artTitle.textContent = source.name;
  artDetail.textContent = source.detail;
  artIcon.className = "icon icon-" + source.icon;
}

const scheduleArtSourceChange = startSourceCycle(
  art,
  () => !artSourceSelectedManually,
  () => showArtSource((activeArtSource + 1) % sourceButtons.length),
);

picker.addEventListener("click", (event) => {
  const index = sourceButtons.indexOf(event.target.closest("button"));
  if (index === -1) return;
  artSourceSelectedManually = true;
  artText.setAttribute("aria-live", "polite");
  if (activeArtSource !== index) showArtSource(index);
  scheduleArtSourceChange();
});
picker.hidden = false;

const carouselLayout = matchMedia("(max-width: 760px), (pointer: coarse) and (hover: none) and (max-height: 540px)");
const sourceCards = document.querySelector("#source-cards");
const cards = [...sourceCards.querySelectorAll(".source-card")];
const carouselControls = document.querySelector(".source-carousel-controls");
const carouselOptions = [...carouselControls.querySelectorAll("[data-slide]")];
let activeSource = 0;
let carouselPaused = false;

function showSource(index) {
  activeSource = index;
  cards.forEach((card, position) => {
    card.toggleAttribute("data-active", position === index);
    if (position === index) card.removeAttribute("aria-hidden");
    else card.setAttribute("aria-hidden", "true");
    carouselOptions[position].setAttribute("aria-pressed", String(position === index));
  });
}

const scheduleSourceChange = startSourceCycle(
  sourceCards,
  () => carouselLayout.matches && !carouselPaused,
  () => showSource((activeSource + 1) % cards.length),
);

function updateCarouselLayout() {
  const useCarousel = carouselLayout.matches;
  sourceCards.toggleAttribute("data-carousel", useCarousel);
  carouselControls.hidden = !useCarousel;
  if (useCarousel) showSource(activeSource);
  else cards.forEach((card) => card.removeAttribute("aria-hidden"));
  scheduleSourceChange();
}

carouselControls.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  carouselPaused = true;
  showSource(Number(button.dataset.slide));
  scheduleSourceChange();
});

carouselLayout.addEventListener("change", updateCarouselLayout);
updateCarouselLayout();
