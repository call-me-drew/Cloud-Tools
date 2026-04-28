const STORAGE_KEY = "cloud-tools-modules";

const defaultModules = [
  {
    id: crypto.randomUUID(),
    name: "SSH Gateway",
    type: "shell",
    url: "https://internal.example.com/ssh",
  },
  {
    id: crypto.randomUUID(),
    name: "DHCP Monitor (WIP)",
    type: "link",
    url: "https://internal.example.com/dhcp-monitor",
  },
  {
    id: crypto.randomUUID(),
    name: "Log Lookup",
    type: "logging",
    url: "https://internal.example.com/logs",
  },
  {
    id: crypto.randomUUID(),
    name: "Python Runner",
    type: "script",
    url: "https://internal.example.com/scripts/python",
  },
];

const state = {
  modules: loadModules(),
  selectedType: "all",
  query: "",
};

const grid = document.getElementById("dashboard-grid");
const template = document.getElementById("module-card-template");
const searchInput = document.getElementById("search");
const typeFilters = document.getElementById("type-filters");
const form = document.getElementById("module-form");
const moduleList = document.getElementById("module-list");
const panel = document.getElementById("editor-panel");
const toggleButton = document.getElementById("toggle-editor");

toggleButton.addEventListener("click", () => {
  const isHidden = panel.classList.toggle("hidden");
  panel.setAttribute("aria-hidden", String(isHidden));
  toggleButton.setAttribute("aria-expanded", String(!isHidden));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  state.modules.unshift({
    id: crypto.randomUUID(),
    name: data.get("name")?.toString().trim(),
    url: data.get("url")?.toString().trim(),
    type: data.get("type")?.toString() || "link",
  });

  saveAndRender();
  form.reset();
});

searchInput.addEventListener("input", (event) => {
  state.query = event.target.value.toLowerCase().trim();
  renderCards();
});

function loadModules() {
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (!cached) return defaultModules;
    const parsed = JSON.parse(cached);
    return Array.isArray(parsed) && parsed.length ? parsed : defaultModules;
  } catch {
    return defaultModules;
  }
}

function saveModules() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.modules));
}

function saveAndRender() {
  saveModules();
  renderFilters();
  renderCards();
  renderModuleList();
}

function renderFilters() {
  const types = ["all", ...new Set(state.modules.map((mod) => mod.type))];
  typeFilters.innerHTML = "";

  types.forEach((type) => {
    const button = document.createElement("button");
    button.className = `filter-pill ${state.selectedType === type ? "active" : ""}`;
    button.type = "button";
    button.textContent = type;
    button.addEventListener("click", () => {
      state.selectedType = type;
      renderFilters();
      renderCards();
    });
    typeFilters.appendChild(button);
  });
}

function renderCards() {
  const modules = state.modules.filter((mod) => {
    const typeMatch = state.selectedType === "all" || mod.type === state.selectedType;
    const text = `${mod.name} ${mod.type}`.toLowerCase();
    const queryMatch = !state.query || text.includes(state.query);
    return typeMatch && queryMatch;
  });

  grid.innerHTML = "";

  modules.forEach((mod) => {
    const clone = template.content.cloneNode(true);
    clone.querySelector(".chip").textContent = mod.type;
    clone.querySelector("h3").textContent = mod.name;
    clone.querySelector(".module-link").textContent = mod.url;
    const link = clone.querySelector(".open-link");
    link.href = mod.url;
    link.setAttribute("aria-label", `Open ${mod.name}`);
    grid.appendChild(clone);
  });
}

function renderModuleList() {
  moduleList.innerHTML = "";
  state.modules.forEach((mod, index) => {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = `${mod.name} · ${mod.type}`;

    const controls = document.createElement("div");
    controls.className = "stack";

    const up = buildControl("↑", () => moveModule(index, -1), index === 0);
    const down = buildControl("↓", () => moveModule(index, 1), index === state.modules.length - 1);
    const remove = buildControl("Remove", () => {
      state.modules = state.modules.filter((item) => item.id !== mod.id);
      saveAndRender();
    });

    controls.append(up, down, remove);
    li.append(text, controls);
    moduleList.appendChild(li);
  });
}

function buildControl(label, handler, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener("click", handler);
  return button;
}

function moveModule(index, direction) {
  const destination = index + direction;
  const modules = [...state.modules];
  [modules[index], modules[destination]] = [modules[destination], modules[index]];
  state.modules = modules;
  saveAndRender();
}

saveAndRender();
