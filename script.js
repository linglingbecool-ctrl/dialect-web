const dataset = window.DIALECT_DATA || { meta: {}, entries: [] };
const entries = dataset.entries.map((entry, index) => ({
  ...entry,
  id: index + 1,
  phrase: entry.phrase || "",
  notes: entry.notes || "",
  ph: entry.ph || "",
}));

const state = {
  query: "",
  status: "all",
  initial: "",
  page: 1,
  pageSize: 36,
  selectedId: entries[0]?.id || null,
};

const els = {
  search: document.querySelector("#searchInput"),
  rows: document.querySelector("#entryRows"),
  empty: document.querySelector("#emptyState"),
  totalCount: document.querySelector("#totalCount"),
  resultCount: document.querySelector("#resultCount"),
  emptyPhCount: document.querySelector("#emptyPhCount"),
  initialCount: document.querySelector("#initialCount"),
  initialGrid: document.querySelector("#initialGrid"),
  clearInitial: document.querySelector("#clearInitial"),
  viewTitle: document.querySelector("#viewTitle"),
  prev: document.querySelector("#prevPage"),
  next: document.querySelector("#nextPage"),
  pageInfo: document.querySelector("#pageInfo"),
  detail: document.querySelector("#detailBody"),
  exportButton: document.querySelector("#exportButton"),
  statusButtons: document.querySelectorAll("[data-status]"),
};

const collator = new Intl.Collator("zh-Hans-CN");
const initials = [...new Set(entries.map((entry) => entry.phrase.slice(0, 1)).filter(Boolean))]
  .sort(collator.compare);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function highlight(value) {
  const safe = escapeHtml(value || "");
  if (!state.query) return safe;
  const escaped = state.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(escaped, "gi"), (match) => `<mark>${match}</mark>`);
}

function filteredEntries() {
  const q = state.query.trim().toLowerCase();
  return entries.filter((entry) => {
    const statusMatch =
      state.status === "all" ||
      (state.status === "empty" && !entry.ph) ||
      (state.status === "filled" && entry.ph);
    const initialMatch = !state.initial || entry.phrase.startsWith(state.initial);
    const queryMatch =
      !q ||
      entry.phrase.toLowerCase().includes(q) ||
      entry.notes.toLowerCase().includes(q) ||
      entry.ph.toLowerCase().includes(q);
    return statusMatch && initialMatch && queryMatch;
  });
}

function renderInitials() {
  els.initialGrid.innerHTML = initials.map((char) => (
    `<button type="button" data-initial="${escapeHtml(char)}" class="${state.initial === char ? "is-active" : ""}">${escapeHtml(char)}</button>`
  )).join("");
}

function renderStats(list) {
  els.totalCount.textContent = entries.length.toLocaleString("zh-CN");
  els.resultCount.textContent = list.length.toLocaleString("zh-CN");
  els.emptyPhCount.textContent = entries.filter((entry) => !entry.ph).length.toLocaleString("zh-CN");
  els.initialCount.textContent = initials.length.toLocaleString("zh-CN");
}

function renderRows(list) {
  const pageCount = Math.max(1, Math.ceil(list.length / state.pageSize));
  state.page = Math.min(state.page, pageCount);
  const start = (state.page - 1) * state.pageSize;
  const pageRows = list.slice(start, start + state.pageSize);
  els.empty.hidden = pageRows.length > 0;
  els.rows.innerHTML = pageRows.map((entry) => `
    <tr data-id="${entry.id}" class="${entry.id === state.selectedId ? "is-selected" : ""}">
      <td><span class="row-number">${entry._row_index}</span></td>
      <td><span class="phrase">${highlight(entry.phrase)}</span></td>
      <td><div class="notes">${highlight(entry.notes)}</div></td>
      <td>${entry.ph ? highlight(entry.ph) : '<span class="missing">未录入</span>'}</td>
    </tr>
  `).join("");
  els.prev.disabled = state.page <= 1;
  els.next.disabled = state.page >= pageCount;
  els.pageInfo.textContent = `第 ${state.page} / ${pageCount} 页`;
}

function renderDetail(list) {
  const selected = entries.find((entry) => entry.id === state.selectedId) || list[0] || entries[0];
  if (!selected) {
    els.detail.innerHTML = "";
    return;
  }
  state.selectedId = selected.id;
  els.detail.innerHTML = `
    <div class="detail-char">${escapeHtml(selected.phrase)}</div>
    <div class="detail-card">
      <span>词例与说明</span>
      <p>${highlight(selected.notes)}</p>
    </div>
    <div class="detail-card">
      <span>读音</span>
      <p>${selected.ph ? highlight(selected.ph) : '<span class="missing">未录入</span>'}</p>
    </div>
    <div class="detail-card">
      <span>原表行号</span>
      <p>${selected._row_index}</p>
    </div>
  `;
}

function renderTitle(list) {
  const bits = [];
  if (state.initial) bits.push(`首字“${state.initial}”`);
  if (state.status === "empty") bits.push("待读音");
  if (state.status === "filled") bits.push("已录入");
  if (state.query) bits.push(`检索“${state.query}”`);
  els.viewTitle.textContent = bits.length ? bits.join(" · ") : "全部条目";
  document.title = `${els.viewTitle.textContent} - 方言调查字表`;
}

function render() {
  const list = filteredEntries();
  if (!list.some((entry) => entry.id === state.selectedId)) {
    state.selectedId = list[0]?.id || null;
  }
  renderInitials();
  renderStats(list);
  renderTitle(list);
  renderRows(list);
  renderDetail(list);
}

function downloadCurrentResults() {
  const rows = filteredEntries();
  const header = ["row_index", "phrase", "notes", "ph"];
  const csv = [header.join(",")].concat(rows.map((entry) => header.map((key) => {
    const value = key === "row_index" ? entry._row_index : entry[key];
    return `"${String(value || "").replaceAll('"', '""')}"`;
  }).join(","))).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "方言调查字表_当前结果.csv";
  link.click();
  URL.revokeObjectURL(url);
}

els.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  state.page = 1;
  render();
});

els.statusButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.status = button.dataset.status;
    state.page = 1;
    els.statusButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    render();
  });
});

els.initialGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-initial]");
  if (!button) return;
  state.initial = button.dataset.initial === state.initial ? "" : button.dataset.initial;
  state.page = 1;
  render();
});

els.clearInitial.addEventListener("click", () => {
  state.initial = "";
  state.page = 1;
  render();
});

els.rows.addEventListener("click", (event) => {
  const row = event.target.closest("[data-id]");
  if (!row) return;
  state.selectedId = Number(row.dataset.id);
  render();
});

els.prev.addEventListener("click", () => {
  state.page = Math.max(1, state.page - 1);
  render();
});

els.next.addEventListener("click", () => {
  state.page += 1;
  render();
});

els.exportButton.addEventListener("click", downloadCurrentResults);

render();
