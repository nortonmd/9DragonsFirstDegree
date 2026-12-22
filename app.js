const ICONS = {
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2m-3.5 10v2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
  book: '<path d="M12 6v15m0-15C9 4 6 4 3 5v14c3-1 6-1 9 2 3-3 6-3 9-2V5c-3-1-6-1-9 1Z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  guest: '<path d="M4 21V4h10v17M2 21h20m-8-12h6v12M8 12h2"/>',
  belt: '<path d="M3 8h18v5H3zM9 8l3-2 3 2m-6 5-2 6 5-2 5 2-2-6"/>',
};

const byId = (id) => document.getElementById(id);
const previewToggle = byId("preview-toggle");
const timeline = byId("timeline");
const panel = byId("stage-panel");
const dialog = byId("graduation-dialog");
const form = byId("graduation-form");
const dateInput = byId("graduation-date");
const feedbackInput = byId("graduation-feedback");

let state = loadState();
let selectedId = state.currentBelt;
const mobilePath = window.matchMedia("(max-width: 700px)");
let expanded = false;

function selectedNode() {
  return timeline.querySelector(`.stage-node[data-id="${selectedId}"]`);
}
let previewBelts = true;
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

function isFutureStage(id) {
  return stageIndex(id) > stageIndex(state.currentBelt);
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

function renderPreviewToggle() {
  previewToggle.textContent = previewBelts ? "Lock belts" : "Unlock belts";
  previewToggle.classList.toggle("is-active", previewBelts);
}

function resetProgress() {
  if (!window.confirm("Reset all saved progress and graduation notes in this browser? You’ll return to the start of the Guest Program.")) return;
  if (!saveState(normalizeState({}))) return;

  previewBelts = true;
  selectedId = state.currentBelt;
  render(true);
  announce("Progress reset. You’re back at the start of the Guest Program.");
}

function stripeGoal(id) {
  // Preserve graduations earned under the previous three-stripe Purple Belt curriculum.
  if (id === "purple" && state.currentBelt === "black" && state.stripes.purple.length === 3) return 3;
  return STRIPES_PER_BELT[id];
}

function transitionRecord(id) {
  if (id === "guest") {
    const guest = state.guestProgram;
    return guest.invited ? { date: guest.invitedDate, journal: guest.journal } : null;
  }
  return state.graduations[id] || null;
}

function readyToGraduate(id) {
  return id === "guest" || state.stripes[id]?.length === stripeGoal(id);
}

function logLabel(id) {
  return readyToGraduate(id) ? "Log graduation" : "Log Stripe Graduation";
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
      : `Current stage · ${stripeCount}/${stripeGoal(id)} stripes`;
    const hasGate = index < STAGES.length - 1;
    const gateIcon = status === "complete" ? "unlock" : "lock";
    const gateText = status === "current" ? logLabel(id) : status === "complete" ? "Graduation recorded" : "Graduation";
    const gateRecord = transitionRecord(id);
    const selection = mobilePath.matches
      ? `aria-expanded="${expanded && selectedId === id}"`
      : `aria-pressed="${selectedId === id}"`;
    return `<li class="timeline-step ${canPreview ? "preview" : status} ${hasGate ? "has-gate" : ""}">
      <button type="button" class="stage-node ${id}" data-action="select" data-id="${id}" aria-controls="stage-panel"
        ${selection} ${status === "current" ? 'aria-current="step"' : ""} ${status === "locked" && !canPreview ? "disabled" : ""}>
        <span class="node-circle">${icon(status === "complete" ? "check" : id === "guest" ? "guest" : "belt", 23)}</span>
        <span><strong>${name}</strong><small>${description}</small></span>
        ${mobilePath.matches && (status !== "locked" || canPreview)
          ? `<span class="node-arrow">${icon("chevron", 17)}</span>`
          : selectedId === id && !mobilePath.matches ? `<span class="node-arrow">${icon("arrow", 17)}</span>` : ""}
      </button>
      ${hasGate ? `<button type="button" class="gate" data-action="${status === "complete" ? "edit-transition" : "graduate"}"
        data-id="${id}" ${status === "locked" || (status === "complete" && !gateRecord) ? "disabled" : ""}
        aria-label="${transitionLabel(id)} · ${gateText}">
        <span class="gate-circle">${icon(gateIcon, 14)}</span><span>${gateText}</span>
      </button>` : ""}
    </li>`;
  }).join("");

  panel.hidden = mobilePath.matches && !expanded;
  if (mobilePath.matches) selectedNode().after(panel);
  else byId("training-path").append(panel);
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

function animalPortrait(animal) {
  return `<img src="images/hung-gar-${animal.toLowerCase()}.webp" alt="${animal}" width="320" height="320">`;
}

function renderIllustratedCategory(category) {
  const layout = category.id === "weapons" ? "weapon" : selectedId;
  const techniques = {
    "cross.weapons.nandao": {
      image: "nan-dao-sword-v2",
      alt: "Monk holding a ring-hilted Nan Dao angled down beside his right leg.",
    },
    "cross.weapons.fifthbrotherstaff": {
      image: "fifth-brother-staff",
      alt: "Monk in a right front bow stance with the staff extending upward from his left hip.",
    },
    "white.hunggar.poisonhands": {
      label: "Poison Hands", image: "poison-hands",
      alt: "Sheep shaving stance with the right palm facing down above the sash and the left fist palm up.",
    },
    "white.hunggar.ironbody": {
      label: "Iron Body", image: "iron-body",
      alt: "Horse stance with toes forward, forearms vertical and the backs of both fists facing forward.",
    },
  };
  const portraitsById = {
    "gold.hunggar.tiger": ["Tiger"],
    "purple.hunggar.crane": ["Crane"],
    "purple.hunggar.dragon": ["Dragon"],
    "gold.hunggar.leopard": ["Leopard"],
    "gold.hunggar.snake": ["Snake"],
    "gold.exotic.fiveanimal": ["Tiger", "Snake", "Crane", "Dragon", "Leopard"],
  };
  return `<div class="curriculum-category">
    <h4>${escapeHtml(category.name)}</h4>
    <ul class="belt-illustrations ${layout}-illustrations">
      ${category.items.map(({ id, name }) => {
        const technique = techniques[id];
        if (technique) {
          return `<li>${escapeHtml(technique.label ?? name)}
            <img class="stance" src="images/${technique.image}.png" alt="${technique.alt}">
          </li>`;
        }
        const portraits = portraitsById[id] ?? [];
        const label = portraits.length === 1 ? portraits[0] : name;
        return `<li>${escapeHtml(label)}
          <div class="animal-portraits">${portraits.map(animalPortrait).join("")}</div>
        </li>`;
      }).join("")}
    </ul>
  </div>`;
}

function renderCategory(category) {
  if (category.id === "weapons") return renderIllustratedCategory(category);
  if (category.id === "hunggar" && ["white", "gold", "purple"].includes(selectedId)) return renderIllustratedCategory(category);
  if (category.id === "fundamentals") {
    return category.items.map(({ name, techniques }) => `
      <details class="fundamental">
        <summary>${techniques.length} ${escapeHtml(name)}</summary>
        <ul class="topic-list">
          ${techniques.map((technique) => `<li>${escapeHtml(technique.name)}</li>`).join("")}
        </ul>
      </details>`).join("");
  }
  return `<div class="curriculum-category">
    <h4>${escapeHtml(category.name)}</h4>
    <ul class="topic-list">
      ${category.items.map((item) => `<li>${escapeHtml(item.name)}</li>`).join("")}
    </ul>
  </div>`;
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
      sectionCard("book", "What you’ll learn", `${stage.categories.map(renderCategory).join("")}
      <details class="fundamental">
        <summary>5 Elements</summary>
        <img class="element-cycle" src="images/five-elements.png" width="1030" height="1030"
          alt="Creation cycle: Wood feeds Fire, Fire creates Earth, Earth yields Metal, Metal produces Water, and Water nourishes Wood.">
      </details>
      <ul class="topic-list">
        <li>Training equipment: Rings, Wooden Man, and Body Opponent Bag (BOB)</li>
      </ul>`),
    ].join("");
  } else if (id === "black") {
    const date = dateText(state.blackBeltDate);
    const milestone = readOnly
      ? sectionCard("lock", "First Degree Black Belt", "<p>This milestone is reached after the final Purple Belt graduation.</p>")
      : sectionCard("check", "First Degree Black Belt achieved", `<p>${date
      ? `Graduated on ${escapeHtml(date)}.` : "You’ve reached the final milestone of this journey."}</p>
      <a class="text-link" href="#graduation-journal">View your graduation journal ${icon("arrow", 15)}</a>`);
    const preparation = sectionCard("belt", "Preparing for your Black Belt Graduation", `
      <ol class="topic-list">
        <li>Hung Gar form wearing 10 Iron Rings.</li>
        <li>Hung Gar form on the raised platform known as “The Sleeping Cow.”</li>
        <li>Balance Stance for 5 minutes on each leg.</li>
        <li>Horse Stance for 5 minutes.</li>
        <li>Sparring</li>
      </ol>`);
    const cognitiveExam = sectionCard("book", "Cognitive Exam",
      "<p>Write your paper on the 8 Principles of Success.</p>");
    content = milestone + preparation + cognitiveExam + sectionCard("book", readOnly ? "What you’ll have learned" : "What you’ve learned", `
      <ul class="topic-list">
        <li>5 Element Theory</li>
        <li>5 Hand attacks, Kicks, and Stances</li>
        <li>Hung Gar Tiger &amp; Crane Form</li>
        <li>2 Exotic Forms</li>
        <li>2 Weapon Forms</li>
        <li>8 Principles of Success</li>
      </ul>`);
  } else {
    const attendance = stage.attendance ?? "Check with your instructor for your class schedule.";
    content = [
      sectionCard("calendar", "Attendance", `<p>${escapeHtml(attendance)}</p>`),
      sectionCard("book", "What you’ll learn", `${stage.categories.map(renderCategory).join("")}
        <div class="shared-forms">
          ${sharedFormsForBelt(id).map(renderCategory).join("")}
        </div>`),
    ].join("");
  }
  panel.innerHTML = `<header class="stage-header">
      <div><span class="stage-label ${id}">${readOnly ? "Belt preview" : current ? "Current stage" : "Completed stage"}</span>
      <h2 id="stage-heading">${name}</h2></div>
      ${stripeCount === undefined ? "" : `<div class="stripe-status" aria-label="${stripeCount} of ${stripeGoal(id)} stripes">
        <div class="stripe-marks" aria-hidden="true">${Array.from({ length: stripeGoal(id) }, (_, index) =>
          `<i class="${index < stripeCount ? "earned" : ""}"></i>`).join("")}</div><small>${stripeCount}/${stripeGoal(id)} stripes</small>
      </div>`}
    </header>
    <div class="stage-cards">${content}</div>
    ${current && id !== "black" ? `<div class="stage-footer">
      <div><strong>Next step</strong><p>${id === "guest"
        ? "Record your invitation to unlock White Belt."
        : readyToGraduate(id)
          ? `Record your graduation to advance to ${STAGES[stageIndex(id) + 1].name}.`
          : `Record stripe ${stripeCount + 1} of ${stripeGoal(id)}.`}</p></div>
      <button class="button primary" type="button" data-action="graduate" data-id="${id}">${logLabel(id)} ${icon("arrow", 17)}</button>
    </div>` : ""}`;
}

function journalRecords() {
  const records = [];
  const guest = transitionRecord("guest");
  if (guest) records.push({ ...guest, id: "guest", title: "Guest Program → White Belt" });
  STRIPE_BELTS.forEach((id) => {
    const stage = STAGES[stageIndex(id)];
    const graduation = transitionRecord(id);
    state.stripes[id].forEach((entry, index) => {
      if (graduation?.combined && index === state.stripes[id].length - 1) return;
      records.push({ ...entry, id, index, title: `${stage.name} · Stripe ${index + 1}` });
    });
    if (graduation) records.push({ ...graduation, id, index: state.stripes[id].length,
      transition: true, title: `${stage.name} → ${STAGES[stageIndex(id) + 1].name}` });
  });
  return records.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) ||
    stageIndex(b.id) - stageIndex(a.id) || b.index - a.index);
}

function renderJournal() {
  const records = journalRecords();
  byId("journal-entries").innerHTML = records.length ? records.map((entry) => {
    const practiced = ITEMS.filter((item) => {
      const snapshot = entry.checklistSnapshot?.[item.id];
      const methods = item.techniques ?? item.methods ?? TRAINING_METHODS;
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
      <button class="button quiet" type="button" data-action="${entry.transition || entry.id === "guest" ? "edit-transition" : "edit"}" data-id="${entry.id}" data-index="${entry.index ?? ""}"
        aria-label="Edit ${entry.title}">Edit</button>
    </article>`;
  }).join("") : `<div class="journal-empty">${icon("book")}<p>No graduations recorded yet.</p></div>`;
}

function render(animate = false) {
  renderPreviewToggle();
  renderGuestAccess(state.guestProgram.invited);
  renderProgress();
  renderTimeline();
  renderStage(animate);
  renderJournal();
}

function openGraduation(button) {
  const { action, id } = button.dataset;
  const editing = action !== "graduate";
  const transition = editing ? action === "edit-transition" : readyToGraduate(id);
  const index = Number(button.dataset.index);
  const record = editing ? transition ? transitionRecord(id) : state.stripes[id]?.[index] : null;
  if (editing ? !record : id !== state.currentBelt || id === "black") return;

  dialogTrigger = button;
  graduationTarget = { id, index, editing, transition, count: state.stripes[id]?.length };
  const stage = STAGES[stageIndex(id)];
  const stripe = editing ? index + 1 : graduationTarget.count + 1;
  const kind = transition ? "graduation" : "stripe";
  byId("graduation-title").textContent = transition ? `${stage.name} graduation` : `${stage.name} · Stripe ${stripe}`;
  form.querySelector('label[for="graduation-date"]').textContent = transition ? "Graduation date" : "Stripe date";
  form.querySelector('[type="submit"]').textContent = `Save ${kind}`;
  byId("graduation-description").textContent = editing ? `Update your ${kind} record.`
    : transition ? `Save your graduation to unlock ${STAGES[stageIndex(id) + 1].name}.`
    : `Record stripe ${stripe} of ${stripeGoal(id)} for ${stage.name}.`;
  dateInput.value = record?.date || today();
  feedbackInput.value = record?.journal || "";
  byId("graduation-error").hidden = true;
  dialog.showModal();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { id, index, editing, transition, count } = graduationTarget;
  const record = { date: dateInput.value, journal: feedbackInput.value.trim() };
  const next = JSON.parse(JSON.stringify(state));
  if (!editing && (id !== next.currentBelt || count !== next.stripes[id]?.length)) {
    dialog.close();
    announce("Your progress has changed. Open the graduation form again.");
    return;
  }
  if (id === "guest") {
    next.guestProgram = { invited: true, invitedDate: record.date, journal: record.journal };
  } else if (transition) {
    next.graduations[id] = { ...next.graduations[id], ...record };
    if (next.graduations[id].combined) Object.assign(next.stripes[id].at(-1), record);
  } else if (editing) {
    if (!next.stripes[id]?.[index]) return;
    Object.assign(next.stripes[id][index], record);
  } else {
    next.stripes[id].push({ ...record, stripeNumber: count + 1 });
  }
  const promoted = !editing && transition;
  if (promoted) next.currentBelt = STAGES[stageIndex(id) + 1].id;
  if (id === "purple" && transition) next.blackBeltDate = record.date;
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
  const node = selectedNode();
  (promoted ? node : replacement || node).focus({ preventScroll: !promoted });
  announce(promoted ? `Graduation saved. ${STAGES[stageIndex(selectedId)].name} unlocked.` : transition ? "Graduation saved." : "Stripe saved.");
});

function exportProgress() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(createBackup(state), null, 2)], { type: "application/json" }));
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
    const restored = readBackup(JSON.parse(await file.text()));
    if (!window.confirm("Replace your current belt and journal with this backup?")) return;
    if (saveState(restored)) {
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
      renderPreviewToggle();
      if (!previewBelts && isFutureStage(selectedId)) selectedId = state.currentBelt;
      renderTimeline();
      renderStage();
      announce(previewBelts ? "All belts are available to preview." : "Belt access follows your recorded graduations.");
      break;
    case "reset-progress":
      resetProgress();
      break;
    case "select": {
      if (!previewBelts && isFutureStage(id)) return;
      const previousTop = button.getBoundingClientRect().top;
      if (mobilePath.matches) expanded = id !== selectedId || !expanded;
      selectedId = id;
      renderTimeline();
      renderStage(true);
      const node = selectedNode();
      node.focus({ preventScroll: true });
      // Closing an earlier belt can move the tapped medal above the viewport.
      if (mobilePath.matches && node.getBoundingClientRect().top < 0) {
        window.scrollBy({ top: node.getBoundingClientRect().top - Math.max(0, previousTop), behavior: "instant" });
      }
      break;
    }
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

mobilePath.addEventListener("change", renderTimeline);

window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  if (dialog.open) dialog.close();
  state = loadState();
  if (!previewBelts && isFutureStage(selectedId)) selectedId = state.currentBelt;
  render();
});

render(true);
