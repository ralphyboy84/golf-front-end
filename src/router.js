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
import { setSEO, resetSEO } from "./pages/seo.js";

export const router = new Navigo("/");

const pageSEO = {
  courseDirectory: {
    title: "Scottish Golf Course Directory | TeeTime Scotland",
    description:
      "Explore golf courses across Scotland. Discover green fees, scorecards, course ratings, course history and your next golfing destination.",
    path: "/courseDirectory",
  },

  openSearcher: {
    title: "Golf Open Competitions in Scotland | TeeTime Scotland",
    description:
      "Find upcoming golf open competitions across Scotland. Discover new courses, search competition dates and plan your next round.",
    path: "/openSearcher",
  },

  leaderBoard: {
    title: "Scottish Golf Course Leaderboard | TeeTime Scotland",
    description:
      "See how golfers are progressing through Scotland's golf courses and compare your golfing journey with others.",
    path: "/leaderBoard",
  },

  aboutMe: {
    title: "About TeeTime Scotland | Find Your Next Fairway",
    description:
      "Discover how TeeTime Scotland helps golfers explore Scottish golf courses, find open competitions and track their golfing journey.",
    path: "/aboutMe",
  },
};

function withSEO(seo, handler) {
  return (...args) => {
    if (seo) {
      console.log("Applying SEO:", seo);
      setSEO(seo);
    } else {
      console.log("Resetting SEO");
      resetSEO();
    }

    console.log("Document title:", document.title);

    return handler(...args);
  };
}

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
  router.on(path, withSEO(null, paused ? showBookingPause : handler));
}

router
  .on("/openSearcher", withSEO(pageSEO.openSearcher, openSearcher))
  .on("/aboutMe", withSEO(pageSEO.aboutMe, aboutMe))
  .on("/courseDirectory", withSEO(pageSEO.courseDirectory, courseDirectory))
  .on("/logIn", withSEO(null, logIn))
  .on("/logOut", withSEO(null, logOut))
  .on("/signUp", withSEO(null, signUp))
  .on("/yourInfo", withSEO(null, getYourInfo))
  .on("/wishlist", withSEO(null, showWishlist))
  .on(
    "/viewCourse/:courseid",
    withSEO(null, (match) => {
      viewCourse(match.data.courseid);
    }),
  )
  .on("/drone.html", withSEO(null, loadHome))
  .on("/leaderBoard", withSEO(pageSEO.leaderBoard, getLeaderBoard))
  .on("/", withSEO(null, loadHome))
  .notFound(
    withSEO(null, () => {
      document.getElementById("app").innerHTML = "<h1>404</h1>";
    }),
  );

export default router;
