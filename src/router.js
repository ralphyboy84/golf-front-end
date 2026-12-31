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
import { previousTrips } from "./pages/previousTrips/previousTrips.js";
import { setOpenCompetitions } from "./pages/tripBuilder/opens.js";
import { logIn } from "./pages/logIn/logIn.js";
import { logOut } from "./pages/logOut/logOut.js";
import { signUp } from "./pages/signUp/signUp.js";
import { getYourInfo } from "./pages/yourInfo/yourInfo.js";
import { getLeaderBoard } from "./pages/leaderBoard/leaderBoard.js";

export const router = new Navigo("/");

router
  .on("/trip", tripPage)
  .on("/tripDate", setDate)
  .on("/tripLength", tripLength)
  .on("/whereStaying", whereStaying)
  .on("/linksOrNoLinks", linksOrNoLinks)
  .on("/courseCategory", courseCategory)
  .on("/lastQuestion", lastQuestion)
  .on("/tripBuilder", buildTrip)
  .on("/reBuildTrip", reBuildTrip)
  .on("/fullSummaryButton", buildFullTripSummary)
  .on("/openSearcher", openSearcher)
  .on("/dayAvailability", dayAvailability)
  .on("/bookARound", bookARound)
  .on("/aboutMe", aboutMe)
  .on("/courseDirectory", courseDirectory)
  .on("/previousTrips", previousTrips)
  .on("/openCompetitions", setOpenCompetitions)
  .on("/logIn", logIn)
  .on("/logOut", logOut)
  .on("/signUp", signUp)
  .on("/yourInfo", getYourInfo)
  .on("/wishlist", showWishlist)
  .on("/viewTrip/:tripId", (match) => {
    viewTrip(match.data.tripId);
  })
  .on("/filterCoursesForBookingARound", (match) => {
    getFilteredCoursesForBookingARound(match.params);
  })
  .on("/checkBookingForCourses", (match) => {
    checkBookingForCourses(match.params);
  })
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
