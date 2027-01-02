export async function getFullCourseList() {
  const res = await fetch(`${import.meta.env.VITE_API_URL}api/getCourses.php`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch courses");
  return res.json();
}

export async function getListOfPotentialCourses(
  lat,
  lon,
  courseTypeOption,
  courseQualityOption,
  travelDistanceOption,
) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getCourses.php?lat=${lat}&lon=${lon}&courseTypeOption=${courseTypeOption}&courseQualityOption=${courseQualityOption}&travelDistanceOption=${travelDistanceOption}&onlineBooking=Yes`,
  ).then((res) => res.json());
}

export function getCourseAvailabilityForDate(club, date, opens) {
  return fetch(
    `${import.meta.env.VITE_API_URL}api/getCourseAvailabilityForDate.php?club=${club}&date=${date}&opens=${opens}`,
    {
      credentials: "include",
    },
  ).then((res) => res.json());
}

export const getAllOpensEndPoint = `${import.meta.env.VITE_API_URL}api/getAllOpens.php`;

export async function getRegions() {
  return await fetch(`${import.meta.env.VITE_API_URL}api/getRegions.php`).then(
    (res) => res.json(),
  );
}

export async function getCourses({
  region,
  top100,
  nineHoles,
  category,
  links,
  ralphRecommends,
  played,
  onlineBooking,
  courseList,
  travelDistanceOption,
  lat,
  lon,
} = {}) {
  // Create an object of just the defined values
  const allParams = {
    region,
    top100,
    nineHoles,
    category,
    links,
    ralphRecommends,
    played,
    onlineBooking,
    courseList,
    travelDistanceOption,
    lat,
    lon,
  };

  const searchParams = new URLSearchParams();

  Object.entries(allParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, value);
    }
  });

  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getCourses.php?${searchParams.toString()}`,
    {
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function getMapDistance(whereStaying, courseList) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/map/getDistance.php?from=${whereStaying}&to=${courseList}`,
  ).then((res) => res.json());
}

export async function getWeather(courseList) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/weather/getWeather.php?to=${courseList}&date=${document.getElementById("start").value}`,
  ).then((res) => res.json());
}

export async function getCourse(courseId) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getCourses.php?courseId=${courseId}`,
    {
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function getOpensForCourse(clubid) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getOpensForCourse.php?clubid=${clubid}`,
  ).then((res) => res.json());
}

export async function createUser(username, password) {
  const formData = new FormData();
  formData.append("username", username);
  formData.append("password", password);

  return await fetch(`${import.meta.env.VITE_API_URL}api/createUser.php`, {
    method: "POST",
    body: formData,
    credentials: "include",
  }).then((res) => res.json());
}

export async function logInUser(username, password) {
  const formData = new FormData();
  formData.append("username", username);
  formData.append("password", password);

  return await fetch(`${import.meta.env.VITE_API_URL}api/logInUser.php`, {
    method: "POST",
    body: formData,
    credentials: "include",
  }).then((res) => res.json());
}

export async function getLoggedInUserInfo() {
  return await fetch(`${import.meta.env.VITE_API_URL}api/getLoggedInUser.php`, {
    credentials: "include",
  }).then((res) => res.json());
}

export async function markCourseAsPlayedAPI(courseid) {
  const formData = new FormData();
  formData.append("courseid", courseid);

  return await fetch(
    `${import.meta.env.VITE_API_URL}api/markCourseAsPlayed.php`,
    {
      method: "POST",
      body: formData,
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function markCourseAsNotPlayedAPI(courseid) {
  const formData = new FormData();
  formData.append("courseid", courseid);

  return await fetch(
    `${import.meta.env.VITE_API_URL}api/markCourseAsNotPlayed.php`,
    {
      method: "POST",
      body: formData,
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function getLeaderBoardAPI() {
  return await fetch(`${import.meta.env.VITE_API_URL}api/getLeaderBoard.php`, {
    credentials: "include",
  }).then((res) => res.json());
}

export async function logOutUserAPI() {
  return await fetch(`${import.meta.env.VITE_API_URL}api/logOutUser.php`, {
    credentials: "include",
  }).then((res) => res.json());
}

export async function getUserCoursesComparison(username) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getUserCoursesComparison.php?username=${username}`,
    {
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function getNearbyCourses(courseid) {
  const response = await fetch(
    `${import.meta.env.VITE_API_URL}api/getNearbyCourses.php?courseid=${encodeURIComponent(courseid)}`,
    { credentials: "include" },
  );
  if (!response.ok) throw new Error("Could not load nearby courses");
  return response.json();
}

export async function getSelectedVenuesTravelTime(courseid) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getSelectedVenuesTravelTime.php?courseid=${courseid}`,
    {
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function getCoursesUserHasPlayed(username) {
  return await fetch(
    `${import.meta.env.VITE_API_URL}api/getUserCourses.php?username=${username}`,
    {
      credentials: "include",
    },
  ).then((res) => res.json());
}

export async function getScorecardHoles(scorecardIds) {
  const ids = [...new Set(scorecardIds)].join(",");

  const res = await fetch(
    `${import.meta.env.VITE_API_URL}api/scorecardHoles.php?ids=${ids}`,
  );

  if (!res.ok) throw new Error("Failed to fetch scorecard holes");

  return res.json();
}

export async function getGreenFees(courseid) {
  const base = (import.meta.env.VITE_API_URL || "/").replace(/\/+$/, "");
  const api = base.endsWith("/api") ? base : base + "/api";
  const params = new URLSearchParams({ courseid });
  const res = await fetch(`${api}/getGreenFees.php?${params}`);

  if (!res.ok) throw new Error(`Green fees HTTP ${res.status}`);
  return res.json();
}

export async function wishlistRequest(courseid, action, token) {
  const url = new URL("api/wishlist.php", new URL(import.meta.env.VITE_API_URL || "/", location.origin));
  const options = { credentials: "include", cache: "no-store" };
  if (action) {
    options.method = "POST";
    options.headers = { "X-Wishlist-Token": token };
    options.body = new URLSearchParams({ courseid, action });
  } else if (courseid) {
    url.searchParams.set("courseid", courseid);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    const error = new Error("Wishlist unavailable");
    error.status = response.status;
    throw error;
  }
  return response.json();
}
