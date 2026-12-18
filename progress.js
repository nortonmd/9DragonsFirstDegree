const STORAGE_KEY = "9dfd-progress";
const STAGES = [CURRICULUM.guest, ...CURRICULUM.belts];
const ITEMS = getAllItems();
const STRIPE_BELTS = BELT_ORDER.slice(0, -1);

function stageIndex(id) {
  return STAGES.findIndex((stage) => stage.id === id);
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
    const methods = item.techniques ?? item.methods ?? TRAINING_METHODS;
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
      .slice(0, STRIPES_PER_BELT[id])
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

  });
  if (recordedIndex > 1) currentIndex = Math.max(currentIndex, recordedIndex);
  if (currentIndex > 0) guestProgram.invited = true;
  // Older saves used the final stripe as the graduation record.
  const graduations = {};
  for (const id of STRIPE_BELTS) {
    if (stageIndex(id) >= currentIndex) continue;
    const entries = stripes[id];
    const legacy = entries.length === STRIPES_PER_BELT[id] || (id === "purple" && entries.length === 3);
    if (raw.graduations?.[id]) graduations[id] = raw.graduations[id];
    else if (legacy) graduations[id] = { ...entries.at(-1), combined: true };
  }
  return { guestProgram, checklist, stripes, graduations, currentBelt: STAGES[currentIndex].id,
    blackBeltDate: raw.blackBeltDate || graduations.purple?.date || null };

}

function loadState() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {});
  } catch {
    return normalizeState({});
  }
}

function createBackup({ currentBelt, guestProgram, stripes, graduations, blackBeltDate }) {
  const journal = { guestProgram, stripes, graduations };
  // Some early records only stored the Black Belt date on the student profile.
  if (blackBeltDate && blackBeltDate !== graduations.purple?.date) journal.blackBeltDate = blackBeltDate;
  return { currentBelt, journal };
}

function readBackup(raw) {
  const invalid = () => { throw new Error("Invalid progress file"); };
  const object = (value) => value && typeof value === "object" && !Array.isArray(value);
  const validEntry = (entry) => object(entry) &&
    (entry.date == null || typeof entry.date === "string") &&
    (entry.journal == null || typeof entry.journal === "string");

  if (!object(raw) || stageIndex(raw.currentBelt) < 0) invalid();
  const legacy = !("journal" in raw);
  const journal = legacy ? raw : raw.journal;
  if (legacy && !object(raw.checklist)) invalid();
  if (!object(journal) || !object(journal.stripes)) invalid();
  const { guestProgram, stripes, graduations, blackBeltDate } = journal;
  if (!legacy && (!object(graduations) || !object(guestProgram) ||
      guestProgram.invited !== (raw.currentBelt !== "guest"))) invalid();
  if (guestProgram != null && (!validEntry(guestProgram) ||
      (guestProgram.invitedDate != null && typeof guestProgram.invitedDate !== "string"))) invalid();
  if (blackBeltDate != null && typeof blackBeltDate !== "string") invalid();
  for (const id of STRIPE_BELTS) {
    const entries = stripes[id];
    if (legacy && entries == null) continue;
    if (!Array.isArray(entries) || entries.length > STRIPES_PER_BELT[id] || !entries.every(validEntry)) invalid();
    if (entries.length && stageIndex(id) > stageIndex(raw.currentBelt)) invalid();
    if (graduations?.[id] != null && (!validEntry(graduations[id]) ||
        stageIndex(id) >= stageIndex(raw.currentBelt))) invalid();
  }
  return normalizeState({ currentBelt: raw.currentBelt, guestProgram, stripes, graduations,
    blackBeltDate, checklist: legacy ? raw.checklist : undefined });
}
