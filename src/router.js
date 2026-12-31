import Navigo from "navigo";

import {
  tripPage,
  setDate,
  whereStaying,
  linksOrNoLinks,
  courseCategory,
  lastQuestion,
  tripLength,
} from "./pages/trip.js";

import { buildFullTripSummary } from "./pages/buildFullTripSummary.js";
import { buildTrip } from "./pages/tripBuilder.js";
import { reBuildTrip } from "./pages/reBuildTrip.js";
import { openSearcher } from "./pages/calendar.js";
import { aboutMe } from "./pages/aboutMe.js";
import { loadHome } from "./pages/home.js";
import { dayAvailability } from "./pages/dayAvailability.js";
import {
  bookARound,
  getFilteredCoursesForBookingARound,
  checkBookingForCourses,
} from "./pages/bookARound/bookARound.js";
import { courseDirectory } from "./pages/courseDirectory.js";
import { viewCourse } from "./pages/viewCourse.js";
import { showWishlist } from "./pages/wishlist.js";
import {
  previousTrips,
  viewTrip,
} from "./pages/previousTrips/previousTrips.js";
import { setOpenCompetitions } from "./pages/tripBuilder/opens.js";
import { logIn } from "./pages/logIn/logIn.js";
import { logOut } from "./pages/logOut/logOut.js";
import { signUp } from "./pages/signUp/signUp.js";
import { getYourInfo } from "./pages/yourInfo/yourInfo.js";
import { getLeaderBoard } from "./pages/leaderBoard/leaderBoard.js";

export const router = new Navigo("/");

// Set to false and rebuild when BRS is available again.
const pauseBookingsOnLive = true;
const paused = import.meta.env.PROD && pauseBookingsOnLive;

if (paused) {
  document
    .querySelectorAll("[data-brs-feature]")
    .forEach((item) => item.remove());
}

function showBookingPause() {
  document.getElementById("app").innerHTML = `
    <section class="bg-white rounded-2xl shadow-sm p-6 md:p-8">
      <h1 class="text-2xl font-bold mb-3">Booking and trip planning are temporarily unavailable</h1>
      <p class="app-copy">You can still explore courses and find open competitions across Scotland.</p>
      <div class="flex flex-wrap gap-3 mt-5">
        <a href="/courseDirectory" data-navigo class="btn rounded-xl bg-sky-700 text-white">Explore Courses</a>
        <a href="/openSearcher" data-navigo class="btn btn-outline rounded-xl">Find Open Competitions</a>
      </div>
    </section>`;
}

// Guard bookmarked URLs as well as the navigation menu.
const bookingRoutes = [
  ["/trip", tripPage],
  ["/tripDate", setDate],
  ["/tripLength", tripLength],
  ["/whereStaying", whereStaying],
  ["/linksOrNoLinks", linksOrNoLinks],
  ["/courseCategory", courseCategory],
  ["/lastQuestion", lastQuestion],
  ["/tripBuilder", buildTrip],
  ["/reBuildTrip", reBuildTrip],
  ["/fullSummaryButton", buildFullTripSummary],
  ["/dayAvailability", dayAvailability],
  ["/bookARound", bookARound],
  ["/previousTrips", previousTrips],
  ["/openCompetitions", setOpenCompetitions],
  [
    "/viewTrip/:tripId",
    (match) => {
      viewTrip(match.data.tripId);
    },
  ],
  [
    "/filterCoursesForBookingARound",
    (match) => {
      getFilteredCoursesForBookingARound(match.params);
    },
  ],
  [
    "/checkBookingForCourses",
    (match) => {
      checkBookingForCourses(match.params);
    },
  ],
];

for (const [path, handler] of bookingRoutes) {
  router.on(path, paused ? showBookingPause : handler);
}

router
  .on("/openSearcher", openSearcher)
  .on("/aboutMe", aboutMe)
  .on("/courseDirectory", courseDirectory)
  .on("/logIn", logIn)
  .on("/logOut", logOut)
  .on("/signUp", signUp)
  .on("/yourInfo", getYourInfo)
  .on("/wishlist", showWishlist)
  .on("/viewCourse/:courseid", (match) => {
    viewCourse(match.data.courseid);
  })
  .on("/drone.html", loadHome)
  .on("/leaderBoard", getLeaderBoard)
  .on("/", loadHome)
  .notFound(() => {
    document.getElementById("app").innerHTML = "<h1>404</h1>";
  });

export default router;
