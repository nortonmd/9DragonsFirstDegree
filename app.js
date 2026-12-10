const STORAGE_KEY = "9dfd-progress";

let state = null;

function defaultState() {
  const checklist = {};
  getAllItems().forEach((item) => {
    checklist[item.id] = { air: false, bob: false, woodenMan: false };
  });
  return {
    guestProgram: { invited: false, invitedDate: null },
    currentBelt: "white",
    checklist,
    stripes: { white: [], gold: [], purple: [] },
    blackBeltDate: null,
  };
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultState();
  try {
    const parsed = JSON.parse(raw);
    // Backfill any checklist items that didn't exist when this was last saved.
    const fresh = defaultState();
    parsed.checklist = { ...fresh.checklist, ...(parsed.checklist || {}) };
    parsed.stripes = { ...fresh.stripes, ...(parsed.stripes || {}) };
    parsed.guestProgram = { ...fresh.guestProgram, ...(parsed.guestProgram || {}) };
    return parsed;
  } catch (e) {
    console.error("Could not parse saved progress, starting fresh.", e);
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function beltIndex(beltId) {
  return BELT_ORDER.indexOf(beltId);
}

function isBeltReached(beltId) {
  return beltIndex(beltId) <= beltIndex(state.currentBelt);
}

function itemProgress(itemId) {
  const entry = state.checklist[itemId];
  if (!entry) return 0;
  const done = TRAINING_METHODS.filter((m) => entry[m.id]).length;
  return done / TRAINING_METHODS.length;
}

function percent(done, total) {
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}

function beltProgressPercent(beltId) {
  const items = getItemsForBelt(beltId);
  if (items.length === 0) return 100;
  const totalSub = items.length * TRAINING_METHODS.length;
  let doneSub = 0;
  items.forEach((item) => {
    const entry = state.checklist[item.id];
    if (!entry) return;
    doneSub += TRAINING_METHODS.filter((m) => entry[m.id]).length;
  });
  return percent(doneSub, totalSub);
}

function overallProgressPercent() {
  const items = getAllItems();
  const totalSub = items.length * TRAINING_METHODS.length;
  let doneSub = 0;
  items.forEach((item) => {
    const entry = state.checklist[item.id];
    if (!entry) return;
    doneSub += TRAINING_METHODS.filter((m) => entry[m.id]).length;
  });
  return percent(doneSub, totalSub);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str == null ? "" : str;
  return div.innerHTML;
}

function renderMethodCheckboxes(itemId) {
  const entry = state.checklist[itemId] || { air: false, bob: false, woodenMan: false };
  return TRAINING_METHODS.map((m) => {
    const checked = entry[m.id] ? "checked" : "";
    return `
      <label class="method-check">
        <input type="checkbox" data-action="toggle-method" data-item="${itemId}" data-method="${m.id}" ${checked} />
        <span>${m.name}</span>
      </label>`;
  }).join("");
}

function renderItemRow(item) {
  const prog = Math.round(itemProgress(item.id) * 100);
  return `
    <li class="curriculum-item">
      <div class="item-row">
        <span class="item-name">${escapeHtml(item.name)}</span>
        <span class="item-progress">${prog}%</span>
      </div>
      <div class="method-list">${renderMethodCheckboxes(item.id)}</div>
    </li>`;
}

function renderCategory(category) {
  return `
    <div class="category">
      <h4>${escapeHtml(category.name)}</h4>
      <ul class="item-list">
        ${category.items.map((item) => renderItemRow({ ...item })).join("")}
      </ul>
    </div>`;
}

function renderStripeDots(beltId) {
  const stripes = state.stripes[beltId] || [];
  let dots = "";
  for (let i = 0; i < STRIPES_PER_BELT; i++) {
    dots += `<span class="stripe-dot ${i < stripes.length ? "filled" : ""}"></span>`;
  }
  return dots;
}

function renderBeltSection(belt) {
  const reached = isBeltReached(belt.id);
  const isCurrent = state.currentBelt === belt.id;
  const stripes = state.stripes[belt.id] || [];

  if (!reached) {
    return `
      <section class="belt-section locked" data-belt="${belt.id}">
        <h3>${escapeHtml(belt.name)} <span class="lock">🔒 Locked</span></h3>
        <p class="muted">Reach this belt by graduating from the previous one.</p>
      </section>`;
  }

  if (belt.id === "black") {
    return `
      <section class="belt-section current" data-belt="black">
        <h3>🥋 Black Belt</h3>
        <p class="celebrate">First Degree Black Belt achieved${
          state.blackBeltDate ? ` on ${escapeHtml(state.blackBeltDate)}` : ""
        }! Congratulations.</p>
      </section>`;
  }

  const progressPct = beltProgressPercent(belt.id);
  const canLog = isCurrent && stripes.length < STRIPES_PER_BELT;

  return `
    <section class="belt-section ${isCurrent ? "current" : "complete"}" data-belt="${belt.id}">
      <div class="belt-header">
        <h3>${escapeHtml(belt.name)} ${isCurrent ? "" : "✅"}</h3>
        <div class="stripes">${renderStripeDots(belt.id)}</div>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${progressPct}%"></div></div>
      <p class="muted">${progressPct}% of this belt's curriculum checked off</p>
      ${belt.categories.map(renderCategory).join("")}
      ${
        canLog
          ? `<button class="btn" data-action="open-graduation" data-belt="${belt.id}">Log a Graduation (Stripe ${
              stripes.length + 1
            } of ${STRIPES_PER_BELT})</button>`
          : ""
      }
    </section>`;
}

function renderCrossCutting() {
  const cc = CURRICULUM.crossCutting;
  return `
    <section class="belt-section cross-cutting">
      <h3>${escapeHtml(cc.name)}</h3>
      <p class="muted">${escapeHtml(cc.note)}</p>
      ${renderCategory({ id: "cross", name: "", items: cc.items })}
    </section>`;
}

function renderGuestProgram() {
  if (state.guestProgram.invited) {
    return `
      <section class="belt-section guest done">
        <h3>Guest Program ✅</h3>
        <p class="muted">Invited to the Black Belt Program${
          state.guestProgram.invitedDate ? ` on ${escapeHtml(state.guestProgram.invitedDate)}` : ""
        }.</p>
      </section>`;
  }
  return `
    <section class="belt-section guest">
      <h3>Guest Program</h3>
      <p class="muted">Attending up to 2 classes/week to see if the academy is a fit.</p>
      <button class="btn" data-action="mark-invited">Mark as Invited to Black Belt Program</button>
    </section>`;
}

function renderHistory() {
  const records = [];
  Object.keys(state.stripes).forEach((beltId) => {
    (state.stripes[beltId] || []).forEach((rec) => {
      records.push({ ...rec, beltId });
    });
  });
  records.sort((a, b) => (a.date < b.date ? 1 : -1));

  if (records.length === 0) {
    return `<section class="history"><h3>Journal / Graduation History</h3><p class="muted">No graduations logged yet.</p></section>`;
  }

  const rows = records
    .map((rec, idx) => {
      const belt = getBeltById(rec.beltId);
      const snapshotId = `snapshot-${rec.beltId}-${rec.stripeNumber}-${idx}`;
      const checkedNames = Object.keys(rec.checklistSnapshot || {})
        .filter((id) => {
          const e = rec.checklistSnapshot[id];
          return e && (e.air || e.bob || e.woodenMan);
        })
        .map((id) => {
          const item = getAllItems().find((i) => i.id === id);
          return item ? item.name : id;
        });

      return `
        <div class="history-entry">
          <div class="history-head" data-action="toggle-snapshot" data-target="${snapshotId}">
            <strong>${escapeHtml(belt ? belt.name : rec.beltId)}</strong> — Stripe ${rec.stripeNumber} —
            <span class="history-date">${escapeHtml(rec.date)}</span>
          </div>
          <p class="journal-text">${escapeHtml(rec.journal) || "<em>(no journal entry)</em>"}</p>
          <div class="snapshot" id="${snapshotId}" hidden>
            <em>Checklist snapshot (${checkedNames.length} items with progress):</em>
            <ul>${checkedNames.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul>
          </div>
        </div>`;
    })
    .join("");

  return `<section class="history"><h3>Journal / Graduation History</h3>${rows}</section>`;
}

function render() {
  const app = document.getElementById("app");
  const overall = overallProgressPercent();
  const currentBelt = getBeltById(state.currentBelt);

  app.innerHTML = `
    <header class="app-header">
      <h1>My Black Belt Journey</h1>
      <div class="status-line">
        <span class="badge belt-${state.currentBelt}">${escapeHtml(currentBelt.name)}</span>
        <span class="overall-progress">Overall progress: ${overall}%</span>
      </div>
      <div class="progress-bar overall"><div class="progress-fill" style="width:${overall}%"></div></div>
      <div class="io-buttons">
        <button class="btn small" data-action="export">Export Progress (.json)</button>
        <label class="btn small file-label">
          Import Progress (.json)
          <input type="file" accept="application/json" id="import-input" hidden />
        </label>
      </div>
    </header>

    <main>
      ${renderGuestProgram()}
      ${CURRICULUM.belts.map(renderBeltSection).join("")}
      ${renderCrossCutting()}
      ${renderHistory()}
    </main>

    <div id="graduation-modal" class="modal" hidden>
      <div class="modal-content">
        <h3 id="graduation-modal-title">Log a Graduation</h3>
        <label>
          Date
          <input type="date" id="graduation-date" />
        </label>
        <label>
          Journal entry — how did it go?
          <textarea id="graduation-journal" rows="5" placeholder="Reflect on how this graduation went..."></textarea>
        </label>
        <div class="modal-actions">
          <button class="btn" data-action="submit-graduation">Save</button>
          <button class="btn secondary" data-action="close-graduation">Cancel</button>
        </div>
      </div>
    </div>
  `;

  const importInput = document.getElementById("import-input");
  if (importInput) {
    importInput.addEventListener("change", handleImportFile);
  }
}

let graduationTargetBelt = null;

function openGraduationModal(beltId) {
  graduationTargetBelt = beltId;
  const modal = document.getElementById("graduation-modal");
  const title = document.getElementById("graduation-modal-title");
  const belt = getBeltById(beltId);
  const stripeNum = (state.stripes[beltId] || []).length + 1;
  title.textContent = `Log a Graduation — ${belt.name} (Stripe ${stripeNum} of ${STRIPES_PER_BELT})`;
  document.getElementById("graduation-date").value = new Date().toISOString().slice(0, 10);
  document.getElementById("graduation-journal").value = "";
  modal.hidden = false;
}

function closeGraduationModal() {
  graduationTargetBelt = null;
  document.getElementById("graduation-modal").hidden = true;
}

function submitGraduation() {
  if (!graduationTargetBelt) return;
  const beltId = graduationTargetBelt;
  const date = document.getElementById("graduation-date").value || new Date().toISOString().slice(0, 10);
  const journal = document.getElementById("graduation-journal").value.trim();

  const stripeNumber = (state.stripes[beltId] || []).length + 1;
  const record = {
    stripeNumber,
    date,
    journal,
    checklistSnapshot: JSON.parse(JSON.stringify(state.checklist)),
  };
  state.stripes[beltId] = [...(state.stripes[beltId] || []), record];

  if (stripeNumber >= STRIPES_PER_BELT) {
    const nextIndex = beltIndex(beltId) + 1;
    const nextBelt = BELT_ORDER[nextIndex];
    if (nextBelt) {
      state.currentBelt = nextBelt;
      if (nextBelt === "black") {
        state.blackBeltDate = date;
      }
    }
  }

  saveState();
  closeGraduationModal();
  render();
}

function handleExport() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `black-belt-progress-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleImportFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!confirm("Importing will overwrite your current progress in this browser. Continue?")) {
    e.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const fresh = defaultState();
      state = {
        ...fresh,
        ...parsed,
        checklist: { ...fresh.checklist, ...(parsed.checklist || {}) },
        stripes: { ...fresh.stripes, ...(parsed.stripes || {}) },
        guestProgram: { ...fresh.guestProgram, ...(parsed.guestProgram || {}) },
      };
      saveState();
      render();
    } catch (err) {
      alert("That file could not be read as valid progress JSON.");
      console.error(err);
    }
  };
  reader.readAsText(file);
}

function handleAppClick(e) {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "mark-invited") {
    state.guestProgram.invited = true;
    state.guestProgram.invitedDate = new Date().toISOString().slice(0, 10);
    saveState();
    render();
  } else if (action === "open-graduation") {
    openGraduationModal(target.dataset.belt);
  } else if (action === "close-graduation") {
    closeGraduationModal();
  } else if (action === "submit-graduation") {
    submitGraduation();
  } else if (action === "export") {
    handleExport();
  } else if (action === "toggle-snapshot") {
    const el = document.getElementById(target.dataset.target);
    if (el) el.hidden = !el.hidden;
  }
}

function handleAppChange(e) {
  const target = e.target.closest('[data-action="toggle-method"]');
  if (!target) return;
  const itemId = target.dataset.item;
  const method = target.dataset.method;
  if (!state.checklist[itemId]) {
    state.checklist[itemId] = { air: false, bob: false, woodenMan: false };
  }
  state.checklist[itemId][method] = target.checked;
  saveState();
  render();
}

function init() {
  state = loadState();
  render();
  document.getElementById("app").addEventListener("click", handleAppClick);
  document.getElementById("app").addEventListener("change", handleAppChange);
}

document.addEventListener("DOMContentLoaded", init);
