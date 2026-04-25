/* ── Shine Arts Wall Bill Manager – Frontend ──────────────── */

const API = "";
let TOKEN = localStorage.getItem("wrm_token") || "";
let USER  = JSON.parse(localStorage.getItem("wrm_user") || "null");
let rates = { low: 13, high: 16 };
let allWalls = [];
let currentPage = 1;
const PAGE_SIZE = 15;
let editingUserId = null;

// ── Auth guard ───────────────────────────────────────────────
if (!TOKEN && !location.pathname.includes("login")) {
  location.href = "/login.html";
}

function authHeaders() {
  return { "Content-Type": "application/json", "Authorization": `Bearer ${TOKEN}` };
}

// Global fetch wrapper — catches 401 (expired/invalid token) on every API call
async function apiFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401) {
    localStorage.removeItem("wrm_token");
    localStorage.removeItem("wrm_user");
    toast("Session expired. Please log in again.", "error");
    setTimeout(() => { location.href = "/login.html"; }, 1500);
    throw new Error("Session expired");
  }
  return res;
}

// ── Toast ────────────────────────────────────────────────────
function toast(msg, type = "success") {
  const w = document.getElementById("toast-wrap");
  const d = document.createElement("div");
  d.className = `toast ${type}`;
  d.textContent = msg;
  w.appendChild(d);
  setTimeout(() => d.remove(), 3500);
}

// ── Navigation ───────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
  const pg = document.getElementById("page-" + name);
  if (pg) pg.classList.add("active");
  document.querySelectorAll(`.nav-link[data-page="${name}"]`).forEach(l => l.classList.add("active"));
  document.getElementById("topbar-title").textContent =
    { dashboard: "Dashboard", walls: "All Walls", add: "Add Wall", users: "Users", reports: "Reports", settings: "Settings" }[name] || name;

  if (name === "dashboard") loadDashboard();
  if (name === "walls")     loadWalls();
  if (name === "users")     loadUsers();
  if (name === "settings")  loadSettings();
  if (name === "add" && !document.getElementById("edit-id").value) resetForm();
}

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", e => {
    e.preventDefault();
    const pg = link.dataset.page;
    showPage(pg);
    document.getElementById("sidebar").classList.remove("open");
  });
});

document.querySelectorAll(".nav-link-inline").forEach(link => {
  link.addEventListener("click", e => { e.preventDefault(); showPage(link.dataset.page); });
});

document.getElementById("hamburger").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("wrm_token"); localStorage.removeItem("wrm_user");
  location.href = "/login.html";
});

// ── Role UI ──────────────────────────────────────────────────
function applyRoleUI() {
  if (!USER) return;
  const isAdmin = USER.role === "admin";
  document.querySelectorAll(".admin-only").forEach(el => {
    el.style.display = isAdmin ? "" : "none";
  });
  // Non-admin users can only see the Add Wall page
  if (!isAdmin) {
    document.querySelectorAll(".nav-link").forEach(el => {
      if (el.dataset.page !== "add") el.style.display = "none";
    });
  }
  const rb = document.getElementById("role-badge");
  rb.textContent = USER.role;
  rb.className   = `role-badge ${USER.role}`;
  const av = document.getElementById("avatar");
  av.textContent = (USER.name || "SA").slice(0,2).toUpperCase();
  const su = document.getElementById("sidebar-user");
  su.innerHTML = `<div class="su-name">${USER.name}</div><div class="su-role">${USER.role}</div>`;
}
applyRoleUI();

// ── Dashboard ────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const [statsRes, wallsRes] = await Promise.all([
      apiFetch(`${API}/api/walls/stats`, { headers: authHeaders() }),
      apiFetch(`${API}/api/walls?limit=6`, { headers: authHeaders() }),
    ]);
    const stats = await statsRes.json();
    const wallsData = await wallsRes.json();

    if (stats.success) {
      rates = stats.data.rates || { low: 13, high: 16 };
      document.getElementById("stat-total").textContent    = stats.data.total;
      document.getElementById("stat-revenue").textContent  = `₹${(stats.data.totalAmount||0).toLocaleString("en-IN")}`;
      document.getElementById("stat-rent").textContent     = `₹${(stats.data.totalRent||0).toLocaleString("en-IN")}`;
      document.getElementById("stat-low-rate").textContent = `₹${rates.low}`;
      document.getElementById("stat-high-rate").textContent= `₹${rates.high}`;
    }

    if (wallsData.success) {
      const tbody = document.getElementById("dashboard-tbody");
      const recent = wallsData.data.slice(0,6);
      tbody.innerHTML = recent.length ? recent.map(w => `
        <tr>
          <td><strong>#${w.site_no}</strong></td>
          <td>${w.owner_name}</td>
          <td>${w.location}</td>
          <td>${w.total_sqft?.toFixed(2) || 0}</td>
          <td><strong>₹${(w.amount||0).toLocaleString("en-IN")}</strong></td>
          <td>${w.date}</td>
        </tr>`).join("") : `<tr><td colspan="6" class="loading">No walls yet</td></tr>`;
    }
  } catch (e) { toast("Failed to load dashboard", "error"); }
}

// ── Walls List ───────────────────────────────────────────────
async function loadWalls(filters = {}) {
  const tbody = document.getElementById("walls-tbody");
  tbody.innerHTML = `<tr><td colspan="12" class="loading">Loading…</td></tr>`;
  try {
    const params = new URLSearchParams(filters).toString();
    const res  = await apiFetch(`${API}/api/walls${params ? "?"+params : ""}`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    allWalls = data.data;
    renderWallsPage(1);
  } catch (e) { toast("Failed to load walls: " + e.message, "error"); }
}

function renderWallsPage(page) {
  currentPage = page;
  const start = (page - 1) * PAGE_SIZE;
  const slice = allWalls.slice(start, start + PAGE_SIZE);
  const tbody = document.getElementById("walls-tbody");
  const isAdmin = USER?.role === "admin";

  tbody.innerHTML = slice.length ? slice.map(w => `
    <tr>
      <td><strong>#${w.site_no}</strong></td>
      <td>
        ${w.image
          ? `<img src="${w.image.startsWith('http') ? w.image : '/uploads/'+w.image}" class="wall-img" onclick="openImgModal('${w.image.startsWith('http') ? w.image : '/uploads/'+w.image}','Site #${w.site_no}')" />`
          : `<div class="wall-img-placeholder">🧱</div>`}
      </td>
      <td>
        <div style="font-weight:600">${w.owner_name}</div>
        <div style="font-size:11px;color:var(--muted)">${w.owner_phone}</div>
      </td>
      <td style="font-size:12px;">${w.owner_phone}</td>
      <td style="max-width:180px;font-size:12px;">${w.location}</td>
      <td>${w.date}</td>
      <td style="color:var(--low);font-weight:600">${(w.low_wall_sqft||0).toFixed(2)}</td>
      <td style="color:var(--high);font-weight:600">${(w.high_wall_sqft||0).toFixed(2)}</td>
      <td><strong>${(w.total_sqft||0).toFixed(2)}</strong></td>
      <td><strong style="color:var(--blue)">₹${(w.amount||0).toLocaleString("en-IN")}</strong></td>
      <td><strong style="color:#e05c97">₹${(w.rent_given||0).toLocaleString("en-IN")}</strong></td>
      <td>
        <button class="btn-icon" onclick="editWall('${w.id}')" title="Edit">✏️</button>
        ${isAdmin ? `<button class="btn-icon" onclick="deleteWall('${w.id}')" title="Delete">🗑️</button>` : ""}
      </td>
    </tr>`).join("") : `<tr><td colspan="12" class="loading">No walls found</td></tr>`;

  renderPagination(allWalls.length, page);
}

function renderPagination(total, current) {
  const pages = Math.ceil(total / PAGE_SIZE);
  const pg = document.getElementById("pagination");
  if (pages <= 1) { pg.innerHTML = ""; return; }
  let html = "";
  for (let i = 1; i <= pages; i++) {
    html += `<button class="page-btn${i===current?" active":""}" onclick="renderWallsPage(${i})">${i}</button>`;
  }
  pg.innerHTML = html;
}

// Filters
document.getElementById("apply-filters").addEventListener("click", () => {
  const filters = {};
  const owner    = document.getElementById("f-owner").value.trim();
  const location = document.getElementById("f-location").value.trim();
  const site     = document.getElementById("f-siteno").value.trim();
  const start    = document.getElementById("f-start").value;
  const end      = document.getElementById("f-end").value;
  if (owner)    filters.owner_name  = owner;
  if (location) filters.location    = location;
  if (site)     filters.site_no     = site;
  if (start)    filters.startDate   = start;
  if (end)      filters.endDate     = end;
  loadWalls(filters);
});

document.getElementById("clear-filters").addEventListener("click", () => {
  ["f-owner","f-location","f-siteno","f-start","f-end"].forEach(id => document.getElementById(id).value = "");
  loadWalls();
});

document.getElementById("download-btn")?.addEventListener("click", () => downloadReport({}));

// ── Image Modal ───────────────────────────────────────────────
window.openImgModal = function(src, title) {
  document.getElementById("img-modal-img").src   = src;
  document.getElementById("img-modal-title").textContent = title;
  document.getElementById("img-modal").classList.add("open");
};
document.getElementById("img-modal-close").addEventListener("click", () =>
  document.getElementById("img-modal").classList.remove("open"));
document.getElementById("img-modal").addEventListener("click", e => {
  if (e.target === e.currentTarget) e.currentTarget.classList.remove("open");
});

// ── Measurements ─────────────────────────────────────────────
let measurements = [];

function addMeasRow(isLess = false) {
  const idx = measurements.length;
  measurements.push({ type: isLess ? "less" : "normal", width: "", height: "", sq_ft: 0, wall_side: isLess ? "low" : "low" });
  renderMeasTable();
}

function renderMeasTable() {
  const tbody = document.getElementById("meas-tbody");
  tbody.innerHTML = measurements.map((m, i) => {
    const isLess = m.type === "less";
    return `
    <tr style="${isLess ? "background:#fff0f0;" : ""}">
      <td>${i+1}</td>
      <td><span style="font-weight:700;color:${isLess?"var(--red)":"var(--navy)"}">${isLess?"LESS":"Row"}</span></td>
      <td><input type="number" min="0" step="0.5" value="${m.width}" onchange="updateMeas(${i},'width',this.value)" placeholder="Width" /></td>
      <td><input type="number" min="0" step="0.5" value="${m.height}" onchange="updateMeas(${i},'height',this.value)" placeholder="Height" /></td>
      <td><strong style="color:${isLess?"var(--red)":"var(--navy)"}">${isLess ? "-" : ""}${Math.abs(m.sq_ft).toFixed(2)}</strong></td>
      <td>
        <select onchange="updateMeas(${i},'wall_side',this.value)" >
          <option value="low"    ${m.wall_side==="low"    ?"selected":""}>Low</option>
          <option value="high"   ${m.wall_side==="high"   ?"selected":""}>High</option>
        </select>
      </td>
      <td><button class="btn btn-danger btn-sm" onclick="removeMeas(${i})">✕</button></td>
    </tr>`;
  }).join("");
  updateTotals();
}

window.updateMeas = function(i, field, value) {
  measurements[i][field] = value;
  const w = parseFloat(measurements[i].width)  || 0;
  const h = parseFloat(measurements[i].height) || 0;
  measurements[i].sq_ft = measurements[i].type === "less" ? -(w * h) : (w * h);
  renderMeasTable();
};

window.removeMeas = function(i) {
  measurements.splice(i, 1);
  renderMeasTable();
};

function updateTotals() {
  let low = 0, high = 0;
  for (const m of measurements) {
    const s = m.sq_ft || 0;
    if (m.wall_side === "low") low  += s;
    else if (m.wall_side === "high") high += s;
  }
  const total  = low + high;
  document.getElementById("tot-low").textContent    = low.toFixed(2);
  document.getElementById("tot-high").textContent   = high.toFixed(2);
  document.getElementById("tot-total").textContent  = total.toFixed(2);
}

document.getElementById("add-meas-row") .addEventListener("click", () => addMeasRow(false));
document.getElementById("add-less-row") .addEventListener("click", () => addMeasRow(true));

// ── Save Wall ─────────────────────────────────────────────────
document.getElementById("save-wall-btn").addEventListener("click", saveWall);

async function saveWall() {
  const editId = document.getElementById("edit-id").value;
  const fd = new FormData();
  fd.append("site_no",          document.getElementById("fw-site_no").value);
  fd.append("date",             document.getElementById("fw-date").value);
  fd.append("owner_name",       document.getElementById("fw-owner_name").value);
  fd.append("owner_phone",      document.getElementById("fw-owner_phone").value);
  fd.append("owner_address",    document.getElementById("fw-owner_address").value);
  fd.append("location",         document.getElementById("fw-location").value);
  fd.append("ad_company_name",  document.getElementById("fw-ad_company_name").value);
  fd.append("rent_given",       document.getElementById("fw-rent_given").value || 0);
  fd.append("measurements",  JSON.stringify(measurements));
  const imgFile = document.getElementById("fw-image").files[0];
  if (imgFile) fd.append("image", imgFile);

  const url    = editId ? `${API}/api/walls/${editId}` : `${API}/api/walls`;
  const method = editId ? "PUT" : "POST";
  try {
    const res  = await apiFetch(url, { method, headers: { "Authorization": `Bearer ${TOKEN}` }, body: fd });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    toast(editId ? "Wall updated!" : "Wall added!", "success");
    resetForm();
    const isAdmin = USER?.role === "admin";
    showPage(isAdmin ? "walls" : "add");
  } catch (e) { toast("Error: " + e.message, "error"); }
}

function resetForm() {
  document.getElementById("wall-form").reset();
  document.getElementById("edit-id").value = "";
  document.getElementById("form-page-title").textContent = "Add New Wall";
  document.getElementById("cancel-edit-btn").style.display = "none";
  measurements = [];
  renderMeasTable();
}

document.getElementById("cancel-edit-btn").addEventListener("click", () => {
  resetForm(); showPage("walls");
});

// ── Edit Wall ─────────────────────────────────────────────────
window.editWall = async function(id) {
  try {
    const res  = await apiFetch(`${API}/api/walls`, { headers: authHeaders() });
    const data = await res.json();
    const wall = data.data.find(w => w.id === id);
    if (!wall) { toast("Wall not found", "error"); return; }

    document.getElementById("edit-id").value          = wall.id;
    document.getElementById("fw-site_no").value       = wall.site_no;
    document.getElementById("fw-date").value          = wall.date;
    document.getElementById("fw-owner_name").value    = wall.owner_name;
    document.getElementById("fw-owner_phone").value   = wall.owner_phone;
    document.getElementById("fw-owner_address").value = wall.owner_address;
    document.getElementById("fw-location").value      = wall.location;
    document.getElementById("fw-ad_company_name").value = wall.ad_company_name || "";
    document.getElementById("fw-rent_given").value      = wall.rent_given || 0;
    measurements = (wall.measurements || []).map(m => ({ ...m }));
    renderMeasTable();

    document.getElementById("form-page-title").textContent = `Edit Site #${wall.site_no}`;
    document.getElementById("cancel-edit-btn").style.display = "";
    showPage("add");
  } catch (e) { toast("Failed to load wall", "error"); }
};

// ── Delete Wall ───────────────────────────────────────────────
window.deleteWall = async function(id) {
  if (!confirm("Delete this wall record? This cannot be undone.")) return;
  try {
    const res  = await apiFetch(`${API}/api/walls/${id}`, { method: "DELETE", headers: authHeaders() });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    toast("Wall deleted", "success");
    loadWalls();
  } catch (e) { toast("Delete failed: " + e.message, "error"); }
};

// ── Users ─────────────────────────────────────────────────────
async function loadUsers() {
  try {
    const res  = await apiFetch(`${API}/api/users`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    const tbody = document.getElementById("users-tbody");
    tbody.innerHTML = data.data.map(u => `
      <tr>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge ${u.role}">${u.role}</span></td>
        <td><span style="color:${u.isActive?"var(--green)":"var(--red)"}">${u.isActive?"Active":"Inactive"}</span></td>
        <td>
          <button class="btn-icon" onclick="openUserModal('${u._id}','${u.name}','${u.email}','${u.role}')">✏️</button>
          <button class="btn-icon" onclick="toggleUser('${u._id}',${u.isActive})">${u.isActive?"🔒":"🔓"}</button>
        </td>
      </tr>`).join("");
  } catch (e) { toast("Failed to load users", "error"); }
}

document.getElementById("add-user-btn")?.addEventListener("click", () => openUserModal());

window.openUserModal = function(id, name, email, role) {
  editingUserId = id || null;
  document.getElementById("user-modal-title").textContent = id ? "Edit User" : "Add User";
  document.getElementById("um-name").value     = name  || "";
  document.getElementById("um-email").value    = email || "";
  document.getElementById("um-password").value = "";
  document.getElementById("um-role").value     = role  || "user";
  document.getElementById("user-modal").classList.add("open");
};

document.getElementById("user-modal-close") .addEventListener("click", closeUserModal);
document.getElementById("cancel-user-btn")  .addEventListener("click", closeUserModal);
function closeUserModal() { document.getElementById("user-modal").classList.remove("open"); }

document.getElementById("save-user-btn").addEventListener("click", async () => {
  const body = {
    name:     document.getElementById("um-name").value,
    email:    document.getElementById("um-email").value,
    role:     document.getElementById("um-role").value,
    password: document.getElementById("um-password").value,
  };
  try {
    const url    = editingUserId ? `${API}/api/users/${editingUserId}` : `${API}/api/users`;
    const method = editingUserId ? "PUT" : "POST";
    const res    = await apiFetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
    const data   = await res.json();
    if (!data.success) throw new Error(data.error);
    toast(editingUserId ? "User updated" : "User added", "success");
    closeUserModal(); loadUsers();
  } catch (e) { toast("Error: " + e.message, "error"); }
});

window.toggleUser = async function(id, current) {
  try {
    const res  = await apiFetch(`${API}/api/users/${id}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ isActive: !current }) });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    toast("User status updated", "success"); loadUsers();
  } catch (e) { toast("Error: " + e.message, "error"); }
};

// ── Reports ───────────────────────────────────────────────────
document.getElementById("rpt-full-btn") .addEventListener("click", () => downloadReport({}));
document.getElementById("rpt-date-btn") .addEventListener("click", () => {
  const start = document.getElementById("rpt-start").value;
  const end   = document.getElementById("rpt-end").value;
  downloadReport({ startDate: start, endDate: end });
});

async function downloadReport(filters) {
  const params = new URLSearchParams({ ...filters, token: TOKEN }).toString();
  window.open(`${API}/api/walls/download?${params}`, "_blank");
}

// ── Settings ──────────────────────────────────────────────────
async function loadSettings() {
  try {
    const res  = await apiFetch(`${API}/api/walls/rates`, { headers: authHeaders() });
    const data = await res.json();
    if (data.success) {
      document.getElementById("set-low-rate").value  = data.data.low;
      document.getElementById("set-high-rate").value = data.data.high;
      rates = data.data;
    }
  } catch (e) { toast("Failed to load settings", "error"); }
}

document.getElementById("save-rates-btn")?.addEventListener("click", async () => {
  const low  = parseFloat(document.getElementById("set-low-rate").value);
  const high = parseFloat(document.getElementById("set-high-rate").value);
  if (!low || !high) { toast("Enter valid rates", "error"); return; }
  try {
    const res  = await apiFetch(`${API}/api/walls/rates`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ low, high }) });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    rates = { low, high };
    toast("Rates saved and all amounts recalculated!", "success");
  } catch (e) { toast("Error: " + e.message, "error"); }
});

// ── Init ──────────────────────────────────────────────────────
async function init() {
  try {
    const res  = await apiFetch(`${API}/api/walls/rates`, { headers: authHeaders() });
    const data = await res.json();
    if (data.success) rates = data.data;
  } catch {}
  // Admin lands on dashboard; regular users land directly on Add Wall
  if (USER && USER.role === "admin") {
    loadDashboard();
  } else {
    showPage("add");
  }
}
init();
