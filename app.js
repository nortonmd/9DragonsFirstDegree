const STORAGE_KEY = "9dfd-progress";
const STAGES = [{ id: "guest", name: "Guest Program", categories: [] }, ...CURRICULUM.belts];
const ITEMS = getAllItems();
const STRIPE_BELTS = BELT_ORDER.slice(0, -1);

const ICONS = {
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2m-3.5 10v2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
  book: '<path d="M12 6v15m0-15C9 4 6 4 3 5v14c3-1 6-1 9 2 3-3 6-3 9-2V5c-3-1-6-1-9 1Z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  guest: '<path d="M4 21V4h10v17M2 21h20m-8-12h6v12M8 12h2"/>',
  belt: '<path d="M3 8h18v5H3zM9 8l3-2 3 2m-6 5-2 6 5-2 5 2-2-6"/>',
};

const byId = (id) => document.getElementById(id);
const timeline = byId("timeline");
const panel = byId("stage-panel");
const dialog = byId("graduation-dialog");
const form = byId("graduation-form");
const dateInput = byId("graduation-date");
const feedbackInput = byId("graduation-feedback");

let state = loadState();
let selectedId = state.currentBelt;
let previewBelts = false;
let graduationTarget;
let dialogTrigger;
let noticeTimeout;

function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function dateText(date) {
  if (!date) return "";
  const parsed = new Date(date + "T12:00:00");
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(parsed);
}

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function stageIndex(id) {
  return STAGES.findIndex((stage) => stage.id === id);
}

function isFutureStage(id) {
  return stageIndex(id) > stageIndex(state.currentBelt);
}

function isPracticed(item, method, entry) {
  if (typeof entry?.[method.id] === "boolean") return entry[method.id];
  // Older saves and graduation snapshots used the default methods for both weapon forms.
  return item.methods === WEAPON_FORM_PRACTICE &&
    TRAINING_METHODS.some(({ id }) => entry?.[id] === true);
}

function normalizeState(raw) {
  const checklist = Object.fromEntries(ITEMS.map((item) => {
    const entry = raw.checklist?.[item.id];
    const methods = item.methods ?? TRAINING_METHODS;
    const normalized = Object.fromEntries(methods.map((method) => [
      method.id, isPracticed(item, method, entry),
    ]));
    // Keep earlier general practice without assigning it to a specific technique.
    for (const { id } of item.legacyMethods ?? []) {
      if (entry?.[id] === true) normalized[id] = true;
    }
    return [item.id, normalized];
  }));
  const stripes = Object.fromEntries(STRIPE_BELTS.map((id) => {
    const entries = raw.stripes?.[id];
    return [id, Array.isArray(entries) ? entries
      .filter((entry) => entry && typeof entry === "object")
      .slice(0, STRIPES_PER_BELT)
      .map((entry, index) => ({ ...entry, stripeNumber: index + 1 })) : []];
  }));
  const guestProgram = { invited: false, invitedDate: null, journal: "", ...raw.guestProgram };
  const recordedIndex = stageIndex(raw.currentBelt);
  const whiteProgress = Object.values(checklist).some((methods) => Object.values(methods).some(Boolean));
  // In older saves White was the default even before the guest invitation.
  const reachedWhite = guestProgram.invited || whiteProgress || stripes.white.length || recordedIndex > 1;
  let currentIndex = reachedWhite ? 1 : 0;
  STRIPE_BELTS.forEach((id) => {
    const index = stageIndex(id);
    if (stripes[id].length) currentIndex = Math.max(currentIndex, index);
    if (stripes[id].length === STRIPES_PER_BELT) currentIndex = Math.max(currentIndex, index + 1);
  });
  if (recordedIndex > 1) currentIndex = Math.max(currentIndex, recordedIndex);
  if (currentIndex > 0) guestProgram.invited = true;
  return { guestProgram, checklist, stripes, currentBelt: STAGES[currentIndex].id,
    blackBeltDate: raw.blackBeltDate || stripes.purple[STRIPES_PER_BELT - 1]?.date || null };
}

function loadState() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {});
  } catch {
    return normalizeState({});
  }
}

function saveState(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    state = next;
    return true;
  } catch {
    announce("Progress could not be saved in this browser.");
    return false;
  }
}

function announce(message) {
  const notice = byId("notice");
  clearTimeout(noticeTimeout);
  notice.textContent = message;
  noticeTimeout = setTimeout(() => { notice.textContent = ""; }, 6000);
}

function transitionRecord(id) {
  if (id === "guest") {
    const guest = state.guestProgram;
    return guest.invited ? { date: guest.invitedDate, journal: guest.journal } : null;
  }
  return state.stripes[id]?.[STRIPES_PER_BELT - 1] || null;
}

function transitionLabel(id) {
  return id === "guest" ? "Guest graduation" : `${STAGES[stageIndex(id)].name} graduation`;
}

function renderTimeline() {
  const currentIndex = stageIndex(state.currentBelt);
  timeline.innerHTML = STAGES.map((stage, index) => {
    const { id, name } = stage;
    const status = index < currentIndex ? "complete" : index === currentIndex ? "current" : "locked";
    const canPreview = status === "locked" && previewBelts;
    const stripeCount = state.stripes[id]?.length;
    const description = canPreview ? "Preview available" : status === "locked" ? "Locked" : status === "complete" ? "Completed"
      : stripeCount === undefined ? (id === "black" ? "First Degree achieved" : "Current stage")
      : `Current stage · ${stripeCount}/${STRIPES_PER_BELT} stripes`;
    const hasGate = index < STAGES.length - 1;
    const gateIcon = status === "complete" ? "unlock" : "lock";
    const gateText = status === "current" ? "Log graduation" : status === "complete" ? "Graduation recorded" : "Graduation";
    const gateRecord = transitionRecord(id);
    return `<li class="timeline-step ${canPreview ? "preview" : status} ${hasGate ? "has-gate" : ""}">
      <button type="button" class="stage-node ${id}" data-action="select" data-id="${id}" aria-controls="stage-panel"
        aria-pressed="${selectedId === id}" ${status === "current" ? 'aria-current="step"' : ""} ${status === "locked" && !canPreview ? "disabled" : ""}>
        <span class="node-circle">${icon(status === "complete" ? "check" : id === "guest" ? "guest" : "belt", 23)}</span>
        <span><strong>${name}</strong><small>${description}</small></span>
        ${selectedId === id ? `<span class="node-arrow">${icon("arrow", 17)}</span>` : ""}
      </button>
      ${hasGate ? `<button type="button" class="gate" data-action="${status === "complete" ? "edit-transition" : "graduate"}"
        data-id="${id}" ${status === "locked" || (status === "complete" && !gateRecord) ? "disabled" : ""}
        aria-label="${transitionLabel(id)} · ${gateText}">
        <span class="gate-circle">${icon(gateIcon, 14)}</span><span>${gateText}</span>
      </button>` : ""}
    </li>`;
  }).join("");
}

function renderProgress() {
  const current = STAGES[stageIndex(state.currentBelt)];
  const cleared = stageIndex(current.id);
  byId("current-stage").textContent = current.name;
  byId("journey-meter").value = cleared;
  byId("journey-count").textContent = `${cleared} of ${STAGES.length - 1} belt milestones reached`;
}

function sectionCard(symbol, title, content) {
  return `<section class="detail-card">
    <span class="card-icon">${icon(symbol)}</span>
    <div class="card-body"><h3>${title}</h3>${content}</div>
  </section>`;
}

function renderCategory(category, readOnly) {
  return `<div class="curriculum-category">
    <h4>${escapeHtml(category.name)}</h4>
    ${category.items.map((item) => `<fieldset class="practice-item" ${readOnly ? "disabled" : ""}>
      <legend>${escapeHtml(item.name)}</legend>
      <div class="practice-options">
        ${(item.methods ?? TRAINING_METHODS).map((method) => `<label>
          <input type="checkbox" data-item="${item.id}" data-method="${method.id}" ${state.checklist[item.id][method.id] ? "checked" : ""}>
          <span>${method.name}</span>
        </label>`).join("")}
      </div>
    </fieldset>`).join("")}
  </div>`;
}

function renderPracticeCount(stage) {
  const items = stage.categories.flatMap((category) => category.items);
  let completed = 0;
  let total = 0;
  for (const item of items) {
    for (const { id } of item.methods ?? TRAINING_METHODS) {
      total += 1;
      if (state.checklist[item.id][id]) completed += 1;
    }
  }
  return `${completed} of ${total} belt practice checks complete`;
}

function renderStage(animate = false) {
  const stage = STAGES[stageIndex(selectedId)];
  const { id, name } = stage;
  const current = id === state.currentBelt;
  const readOnly = isFutureStage(id);
  const stripeCount = state.stripes[id]?.length;
  panel.classList.toggle("reveal", animate);
  let content;
  if (id === "guest") {
    content = [
      sectionCard("calendar", "Attendance", "<p>Come two nights a week and stay for class.</p>"),
      sectionCard("book", "What you’ll learn", `<ul class="topic-list">
        <li>Basic punching techniques</li><li>Basic kicks</li><li>Training equipment: rings, Wooden Man, and Body Opponent Bag (BOB)</li>
      </ul>`),
      sectionCard("compass", "Important concepts", "<p>Five Elements</p>"),
    ].join("");
  } else if (id === "black") {
    const date = dateText(state.blackBeltDate);
    content = readOnly
      ? sectionCard("lock", "First Degree Black Belt", "<p>This milestone is reached after the final Purple Belt graduation.</p>")
      : sectionCard("check", "First Degree Black Belt achieved", `<p>${date
      ? `Graduated on ${escapeHtml(date)}.` : "You’ve reached the final milestone of this journey."}</p>
      <a class="text-link" href="#graduation-journal">View your graduation journal ${icon("arrow", 15)}</a>`);
  } else {
    const attendance = id === "white" ? "Come as often as you like to beginner classes."
      : "Check with your instructor for your class schedule.";
    const sharedForms = CURRICULUM.crossCutting;
    const preview = id === "white"
      ? '<p class="curriculum-note">You may also be introduced to Five Animal Combination. Its practice checklist is under Gold Belt.</p>' : "";
    content = [
      sectionCard("calendar", "Attendance", `<p>${attendance}</p>`),
      sectionCard("book", "What you’ll learn", `<p id="practice-count">${renderPracticeCount(stage)}</p>
        ${stage.categories.map((category) => renderCategory(category, readOnly)).join("")}${preview}
        <details class="shared-forms"><summary>${sharedForms.name}</summary>
          <p>Shared across White, Gold, and Purple Belt.</p>${renderCategory({ name: "Shared forms", items: sharedForms.items }, readOnly)}
        </details>`),
      sectionCard("compass", "Important concepts", id === "white"
        ? "<p>Track each fundamental fist and kick individually. Use Air, BOB, and Wooden Man for items that list those practice methods.</p>"
        : "<p>Track your belt curriculum practice in the air, on BOB, and on the Wooden Man.</p>"),
    ].join("");
  }
  panel.innerHTML = `<header class="stage-header">
      <div><span class="stage-label ${id}">${readOnly ? "Belt preview" : current ? "Current stage" : "Completed stage"}</span>
      <h2 id="stage-heading">${name}</h2></div>
      ${stripeCount === undefined ? "" : `<div class="stripe-status" aria-label="${stripeCount} of ${STRIPES_PER_BELT} stripes">
        <div class="stripe-marks" aria-hidden="true">${Array.from({ length: STRIPES_PER_BELT }, (_, index) =>
          `<i class="${index < stripeCount ? "earned" : ""}"></i>`).join("")}</div><small>${stripeCount}/${STRIPES_PER_BELT} stripes</small>
      </div>`}
    </header>
    <div class="stage-cards">${content}</div>
    ${current && id !== "black" ? `<div class="stage-footer">
      <div><strong>Next graduation</strong><p>${id === "guest"
        ? "Record your invitation to unlock White Belt."
        : stripeCount + 1 === STRIPES_PER_BELT
          ? `Stripe ${STRIPES_PER_BELT} unlocks ${STAGES[stageIndex(id) + 1].name}.`
          : `Record stripe ${stripeCount + 1} of ${STRIPES_PER_BELT}.`}</p></div>
      <button class="button primary" type="button" data-action="graduate" data-id="${id}">Log graduation ${icon("arrow", 17)}</button>
    </div>` : ""}`;
}

function journalRecords() {
  const records = [];
  const guest = transitionRecord("guest");
  if (guest) records.push({ ...guest, id: "guest", title: "Guest Program → White Belt" });
  STRIPE_BELTS.forEach((id) => {
    state.stripes[id].forEach((entry, index) => {
      const stage = STAGES[stageIndex(id)];
      const promoted = index === STRIPES_PER_BELT - 1;
      records.push({ ...entry, id, index, title: promoted
        ? `${stage.name} → ${STAGES[stageIndex(id) + 1].name}`
        : `${stage.name} · Stripe ${index + 1}` });
    });
  });
  return records.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) ||
    stageIndex(b.id) - stageIndex(a.id) || b.index - a.index);
}

function renderJournal() {
  const records = journalRecords();
  byId("journal-entries").innerHTML = records.length ? records.map((entry) => {
    const practiced = ITEMS.filter((item) => {
      const snapshot = entry.checklistSnapshot?.[item.id];
      const methods = item.methods ?? TRAINING_METHODS;
      return methods.some((method) => isPracticed(item, method, snapshot)) ||
        item.legacyMethods?.some(({ id }) => snapshot?.[id] === true);
    });
    return `<article class="journal-entry">
      <span class="card-icon">${icon("check")}</span>
      <div><h3>${entry.title}</h3><p class="record-date">${escapeHtml(dateText(entry.date) || "No date recorded")}</p>
        ${entry.journal ? `<p class="record-notes">${escapeHtml(entry.journal)}</p>` : ""}
        ${practiced.length ? `<details><summary>Practice at graduation</summary>
          <ul>${practiced.map((item) => `<li>${escapeHtml(item.name)}</li>`).join("")}</ul>
        </details>` : ""}
      </div>
      <button class="button quiet" type="button" data-action="edit" data-id="${entry.id}" data-index="${entry.index ?? ""}"
        aria-label="Edit ${entry.title} graduation">Edit</button>
    </article>`;
  }).join("") : `<div class="journal-empty">${icon("book")}<p>No graduations recorded yet.</p></div>`;
}

function render(animate = false) {
  renderProgress();
  renderTimeline();
  renderStage(animate);
  renderJournal();
}

function openGraduation(button) {
  const { action, id } = button.dataset;
  const editing = action !== "graduate";
  const index = action === "edit-transition" ? STRIPES_PER_BELT - 1 : Number(button.dataset.index);
  const record = editing ? id === "guest" ? transitionRecord(id) : state.stripes[id]?.[index] : null;
  if (editing ? !record : id !== state.currentBelt || id === "black") return;

  dialogTrigger = button;
  graduationTarget = { id, index, editing, count: state.stripes[id]?.length };
  const stage = STAGES[stageIndex(id)];
  const stripe = editing ? index + 1 : graduationTarget.count + 1;
  const advances = id === "guest" || stripe === STRIPES_PER_BELT;
  byId("graduation-title").textContent = id === "guest" ? "Guest Program graduation" : `${stage.name} · Stripe ${stripe}`;
  byId("graduation-description").textContent = editing ? "Update your graduation record."
    : advances ? `Save your graduation to unlock ${STAGES[stageIndex(id) + 1].name}.`
    : `Record stripe ${stripe} of ${STRIPES_PER_BELT} for ${stage.name}.`;
  dateInput.value = record?.date || today();
  feedbackInput.value = record?.journal || "";
  byId("graduation-error").hidden = true;
  dialog.showModal();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { id, index, editing, count } = graduationTarget;
  const record = { date: dateInput.value, journal: feedbackInput.value.trim() };
  const next = JSON.parse(JSON.stringify(state));
  if (!editing && (id !== next.currentBelt || count !== next.stripes[id]?.length)) {
    dialog.close();
    announce("Your progress has changed. Open the graduation form again.");
    return;
  }
  if (id === "guest") {
    next.guestProgram = { invited: true, invitedDate: record.date, journal: record.journal };
  } else if (editing) {
    if (!next.stripes[id]?.[index]) return;
    Object.assign(next.stripes[id][index], record);
  } else {
    next.stripes[id].push({ ...record, stripeNumber: count + 1, checklistSnapshot: next.checklist });
  }
  const promoted = !editing && (id === "guest" || count + 1 === STRIPES_PER_BELT);
  if (promoted) next.currentBelt = STAGES[stageIndex(id) + 1].id;
  if (id === "purple" && (editing ? index === STRIPES_PER_BELT - 1 : promoted)) next.blackBeltDate = record.date;
  if (!saveState(next)) {
    byId("graduation-error").hidden = false;
    return;
  }

  const focusAfterSave = dialogTrigger;
  dialog.close();
  if (promoted) selectedId = state.currentBelt;
  render(promoted);
  const { action, index: recordIndex } = focusAfterSave.dataset;
  const replacement = [...document.querySelectorAll(`[data-action="${action}"]`)].find((button) =>
    button.dataset.id === id && button.dataset.index === recordIndex && !button.disabled);
  const node = timeline.querySelector('[aria-pressed="true"]');
  (promoted ? node : replacement || node).focus({ preventScroll: !promoted });
  announce(promoted ? `Graduation saved. ${STAGES[stageIndex(selectedId)].name} unlocked.` : "Graduation saved.");
});

function exportProgress() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `black-belt-progress-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId("import-input").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    if (!raw || !STAGES.some(({ id }) => id === raw.currentBelt) ||
        !raw.checklist || typeof raw.checklist !== "object" ||
        !raw.stripes || typeof raw.stripes !== "object") throw new Error("Invalid progress file");
    if (!window.confirm("Replace the progress saved in this browser with this backup?")) return;
    if (saveState(normalizeState(raw))) {
      selectedId = state.currentBelt;
      render(true);
      announce("Progress imported.");
    }
  } catch {
    announce("Choose a valid Black Belt Journey progress backup.");
  }
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  switch (action) {
    case "toggle-preview":
      previewBelts = !previewBelts;
      button.textContent = previewBelts ? "Lock belts" : "Unlock belts";
      button.classList.toggle("is-active", previewBelts);
      if (!previewBelts && isFutureStage(selectedId)) selectedId = state.currentBelt;
      renderTimeline();
      renderStage();
      announce(previewBelts ? "All belts are available to preview." : "Belt access follows your recorded graduations.");
      break;
    case "select":
      if (!previewBelts && isFutureStage(id)) return;
      selectedId = id;
      renderTimeline();
      renderStage(true);
      timeline.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 700px)").matches) {
        panel.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
      break;
    case "graduate":
    case "edit":
    case "edit-transition":
      openGraduation(button);
      break;
    case "cancel":
      dialog.close();
      break;
    case "export":
      exportProgress();
      break;
    case "import":
      byId("import-input").click();
      break;
  }
});

panel.addEventListener("change", (event) => {
  const input = event.target;
  const { item, method } = input.dataset;
  if (!item || !method || isFutureStage(selectedId)) return;
  const next = { ...state, checklist: {
    ...state.checklist, [item]: { ...state.checklist[item], [method]: input.checked },
  } };
  if (saveState(next)) {
    byId("practice-count").textContent = renderPracticeCount(STAGES[stageIndex(selectedId)]);
  } else {
    input.checked = !input.checked;
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  if (dialog.open) dialog.close();
  state = loadState();
  if (!previewBelts && isFutureStage(selectedId)) selectedId = state.currentBelt;
  render();
});

render(true);
