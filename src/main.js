// Get the router
import router from "./router.js";
import "./pages/eventListeners";
import "./pages/courseDirectory/cdModal.js";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

import { getLoggedInUserInfo } from "./pages/api";
import { setLoginInfoOnUserButton } from "./pages/logIn/logIn.js";
import { getLogOutButtons } from "./pages/logOut/logOut.js";

/* Resolve current route on page load */
router.resolve();

const loggedIn = await getLoggedInUserInfo();

if (loggedIn.username) {
  setLoginInfoOnUserButton();
} else {
  getLogOutButtons();
}

function highlightActiveNavigation() {
  const currentPath = window.location.pathname;

  document.querySelectorAll(".navigation-menu a").forEach((link) => {
    const linkPath = link.getAttribute("href");

    const isActive =
      linkPath === currentPath ||
      (linkPath === "/courseDirectory" &&
        currentPath.startsWith("/viewCourse/"));

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

highlightActiveNavigation();

document.querySelectorAll(".navbar .dropdown").forEach((dropdown) => {
  dropdown.addEventListener("focusin", highlightActiveNavigation);
  dropdown.addEventListener("pointerdown", highlightActiveNavigation);
});

window.addEventListener("popstate", highlightActiveNavigation);

document.querySelectorAll(".navigation-menu a").forEach((link) => {
  link.addEventListener("click", () => {
    const dropdown = link.closest(".dropdown");

    if (dropdown.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  });
});
