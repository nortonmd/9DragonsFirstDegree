const STORAGE_KEY = "9dfd-progress";
const STAGES = [{ id: "guest", name: "Guest Program", categories: [] }, ...CURRICULUM.belts];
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
