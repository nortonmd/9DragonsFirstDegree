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

const pageFooter = document.querySelector("main > footer") || document.createElement("footer");
if (!pageFooter.isConnected) document.querySelector("main").append(pageFooter);
const versionLabel = document.createElement("small");
versionLabel.className = "site-version";
versionLabel.textContent = `Version ${SITE_VERSION}`;
pageFooter.append(versionLabel);
