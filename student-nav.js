const guestCompletedElements = document.querySelectorAll("[data-guest-completed]");
const guestIncompleteElements = document.querySelectorAll("[data-guest-incomplete]");

function renderGuestAccess(guestCompleted) {
  guestCompletedElements.forEach((element) => { element.hidden = !guestCompleted; });
  guestIncompleteElements.forEach((element) => { element.hidden = guestCompleted; });
}

function refreshGuestAccess() {
  renderGuestAccess(loadState().guestProgram.invited);
}

refreshGuestAccess();
window.addEventListener("pageshow", refreshGuestAccess);
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) refreshGuestAccess();
});
