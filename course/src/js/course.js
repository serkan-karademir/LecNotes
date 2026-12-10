const materials = window.COURSE_MATERIALS || [];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function initActiveNav() {
  const active = document.documentElement.dataset.activePage || "course";
  $$("[data-page]").forEach((link) => {
    if (link.dataset.page !== active) return;
    link.classList.add("is-active");
    link.setAttribute("aria-current", "page");
  });
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("lecnotes-theme", theme);
    localStorage.setItem("stat-lab-theme", theme);
    document.cookie = `lecnotes-theme=${theme}; path=/; max-age=31536000`;
  } catch (error) {
    // Theme persistence is optional.
  }
}

function initTheme() {
  const button = $("#theme-toggle");
  if (!button) return;
  button.addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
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

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderMaterials() {
  const root = $("#material-list");
  if (!root) return;
  const search = ($("#material-search")?.value || "").trim().toLowerCase();
  const active = $(".material-tabs button.is-active")?.dataset.filter || "all";
  const filtered = materials.filter((item) => {
    const matchesFilter = active === "all" || item.group === active;
    const haystack = `${item.title} ${item.kind} ${item.course} ${item.groupTitle}`.toLowerCase();
    return matchesFilter && (!search || haystack.includes(search));
  });

  if (!filtered.length) {
    root.innerHTML = '<p class="material-empty">No matching materials.</p>';
    return;
  }

  const groups = [];
  filtered.forEach((item) => {
    let group = groups.find((entry) => entry.key === item.groupTitle);
    if (!group) {
      group = { key: item.groupTitle, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  });

  root.innerHTML = groups.map((group) => {
    const workbookItems = group.items.filter((item) => item.kind === "xlsx");
    const recitationItems = group.items.filter((item) => item.kind !== "xlsx");
    const buckets = [
      { title: group.key === "Common Reference Files" ? "" : "Excel workbooks", items: workbookItems },
      { title: group.key === "Common Reference Files" ? "" : "Recitation materials", items: recitationItems }
    ].filter((bucket) => bucket.items.length);
    return `
      <section class="material-group">
        <h3>${escapeHtml(group.key)}</h3>
        ${buckets.map((bucket) => `
          ${bucket.title ? `<h4>${escapeHtml(bucket.title)}</h4>` : ""}
          <div class="material-grid">
            ${bucket.items.map((item) => `
              <a class="material-card" href="${escapeHtml(item.href)}">
                <strong>${escapeHtml(item.title)}</strong>
              </a>
            `).join("")}
          </div>
        `).join("")}
      </section>
    `;
  }).join("");
}

function initMaterials() {
  const search = $("#material-search");
  if (search) search.addEventListener("input", renderMaterials);
  $$(".material-tabs button").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".material-tabs button").forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      renderMaterials();
    });
  });
  renderMaterials();
}

initActiveNav();
initTheme();
initSidebar();
initMaterials();
