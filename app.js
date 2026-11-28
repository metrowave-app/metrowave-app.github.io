const themeButton = document.querySelector(".theme-button");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");

function savedTheme() {
  try {
    return localStorage.getItem("metrowave-theme");
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.firstElementChild.className = dark ? "icon icon-sun" : "icon icon-moon";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1a1424" : "#fbf8ff";
}

function applyPreferredTheme() {
  const saved = savedTheme();
  applyTheme(saved === "light" || saved === "dark" ? saved : systemTheme.matches ? "dark" : "light");
}

themeButton.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  try {
    localStorage.setItem("metrowave-theme", theme);
  } catch {
    // The current document still reflects the user's choice when storage is unavailable.
  }
});
systemTheme.addEventListener("change", applyPreferredTheme);
applyPreferredTheme();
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

const sources = {
  soundcloud: { name: "SoundCloud", detail: "Explore the built-in catalog", icon: "soundcloud" },
  youtube: { name: "YouTube Music", detail: "Search for songs and play them", icon: "youtubemusic" },
  spotify: { name: "Spotify", detail: "Bring your library along", icon: "spotify" },
};
const art = document.querySelector(".hero-art");
const vinyl = art.querySelector(".vinyl");
const artTitle = art.querySelector(".art-player-text strong");
const artDetail = art.querySelector(".art-player-text span");
const artIcon = art.querySelector(".art-source .icon");
const picker = art.querySelector(".source-picker");
const sourceButtons = [...picker.querySelectorAll("button")];

picker.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.getAttribute("aria-pressed") === "true") return;
  const key = button.dataset.source;
  const source = sources[key];

  for (const option of sourceButtons) option.setAttribute("aria-pressed", String(option === button));
  art.dataset.source = key;
  artTitle.textContent = source.name;
  artDetail.textContent = source.detail;
  artIcon.className = "icon icon-" + source.icon;

  vinyl.classList.remove("vinyl-twist");
  requestAnimationFrame(() => requestAnimationFrame(() => vinyl.classList.add("vinyl-twist")));
});
picker.hidden = false;
