import { $ } from "./core.js";

function savedTheme() {
  try {
    return localStorage.getItem("lecnotes-theme") || localStorage.getItem("stat-lab-theme");
  } catch (error) {
    return "";
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("lecnotes-theme", theme);
    localStorage.setItem("stat-lab-theme", theme);
  } catch (error) {}
  document.cookie = `lecnotes-theme=${theme};path=/;max-age=31536000;samesite=lax`;
}

export function initTheme() {
  initActiveNav();
  initSidebar();
  const saved = savedTheme();
  if (saved) {
    document.documentElement.dataset.theme = saved;
    saveTheme(saved);
  } else {
    document.documentElement.dataset.theme = "light";
  }
  const button = $("#theme-toggle");
  if (!button) return;
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    saveTheme(next);
    document.dispatchEvent(new Event("lab-theme-change"));
  });
  window.addEventListener("storage", (event) => {
    if (!["lecnotes-theme", "stat-lab-theme"].includes(event.key) || !event.newValue) return;
    document.documentElement.dataset.theme = event.newValue;
    document.dispatchEvent(new Event("lab-theme-change"));
  });
}

function initActiveNav() {
  const active = document.documentElement.dataset.activePage || "lab";
  document.querySelectorAll("[data-page]").forEach((link) => {
    if (link.dataset.page !== active) return;
    link.classList.add("is-active");
    link.setAttribute("aria-current", "page");
  });
}

function initSidebar() {
  const root = document.documentElement;
  const button = $("#menu-toggle");
  if (!button) return;
  function setSidebar(open) {
    root.dataset.sidebar = open ? "open" : "closed";
    button.setAttribute("aria-expanded", open ? "true" : "false");
    try {
      localStorage.setItem("lecnotes-sidebar-v2", open ? "open" : "closed");
    } catch (error) {
      // Sidebar persistence is optional.
    }
  }
  setSidebar(root.dataset.sidebar === "open");
  button.addEventListener("click", () => {
    setSidebar(root.dataset.sidebar !== "open");
  });
}
