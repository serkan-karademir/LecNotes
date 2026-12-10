(function () {
  const root = document.documentElement;
  const active = root.dataset.activePage || "index";
  const navLinks = document.querySelectorAll("[data-page]");
  navLinks.forEach((link) => {
    if (link.dataset.page === active) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });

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

  const storedTheme = savedTheme();
  if (storedTheme) {
    root.dataset.theme = storedTheme;
    saveTheme(storedTheme);
  } else {
    root.dataset.theme = "light";
  }

  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      saveTheme(next);
    });
    window.addEventListener("storage", (event) => {
      if (!["lecnotes-theme", "stat-lab-theme"].includes(event.key) || !event.newValue) return;
      root.dataset.theme = event.newValue;
    });
  }

  const menuToggle = document.getElementById("menu-toggle");
  if (menuToggle) {
    function setSidebar(open) {
      root.dataset.sidebar = open ? "open" : "closed";
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
      try {
        localStorage.setItem("lecnotes-sidebar-v2", open ? "open" : "closed");
      } catch (error) {}
    }
    setSidebar(root.dataset.sidebar === "open");
    menuToggle.addEventListener("click", () => {
      setSidebar(root.dataset.sidebar !== "open");
    });
  }

  const searchInput = document.getElementById("site-search");
  const resultsBox = document.getElementById("search-results");
  let indexPromise = null;

  function sitePrefix() {
    const path = window.location.pathname.replace(/\\/g, "/");
    return path.includes("/chapters/") ? "../" : "";
  }

  function loadIndex() {
    if (!indexPromise) {
      if (Array.isArray(window.LECNOTES_SEARCH_INDEX)) {
        indexPromise = Promise.resolve(window.LECNOTES_SEARCH_INDEX);
      } else {
        indexPromise = fetch(sitePrefix() + "search-index.json").then((response) => response.json());
      }
    }
    return indexPromise;
  }

  function scoreEntry(entry, terms) {
    const title = entry.title.toLowerCase();
    const text = entry.text.toLowerCase();
    const searchable = `${title} ${text}`;
    if (!terms.every((term) => searchable.includes(term))) return 0;
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 20;
      score += countOccurrences(text, term);
    }
    return score;
  }

  function countOccurrences(text, term) {
    let count = 0;
    let position = text.indexOf(term);
    while (position !== -1) {
      count += 1;
      position = text.indexOf(term, position + term.length);
    }
    return count;
  }

  function matchedSnippet(entry, terms) {
    const text = entry.text.replace(/\s+/g, " ").trim();
    const lower = text.toLowerCase();
    let position = -1;
    for (const term of terms) {
      const next = lower.indexOf(term);
      if (next !== -1 && (position === -1 || next < position)) position = next;
    }
    if (position === -1) return entry.snippet;
    const start = Math.max(0, position - 90);
    const end = Math.min(text.length, position + 210);
    return `${start > 0 ? "... " : ""}${text.slice(start, end)}${end < text.length ? " ..." : ""}`;
  }

  function renderResults(entries, terms) {
    const matches = entries
      .map((entry) => ({ entry, score: scoreEntry(entry, terms) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (!matches.length) {
      resultsBox.innerHTML = '<small>No matches found.</small>';
      resultsBox.hidden = false;
      return;
    }

    resultsBox.innerHTML = matches
      .map(({ entry }) => {
        const url = sitePrefix() + entry.url;
        return `<a href="${url}"><strong>${escapeHtml(entry.title)}</strong><small>${escapeHtml(matchedSnippet(entry, terms))}</small></a>`;
      })
      .join("");
    resultsBox.hidden = false;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  if (searchInput && resultsBox) {
    searchInput.addEventListener("input", async () => {
      const query = searchInput.value.trim().toLowerCase();
      if (query.length < 2) {
        resultsBox.hidden = true;
        return;
      }
      const terms = query.split(/\s+/).filter(Boolean);
      const entries = await loadIndex();
      renderResults(entries, terms);
    });

    document.addEventListener("click", (event) => {
      if (!resultsBox.contains(event.target) && event.target !== searchInput) {
        resultsBox.hidden = true;
      }
    });
  }
})();
