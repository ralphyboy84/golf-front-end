import { bookingResult } from "./bookARound/bookingResult";
import { shiftDay } from "./bookARound/bookingDates";
import {
  getCourses,
  getRegions,
  getMapDistance,
  getWeather,
  getCourseAvailabilityForDate,
} from "../pages/api";
import { populateSelectOptionsForRegionFilter } from "../pages/selectBoxes";
import {
  buildCard,
  getErrorMessage,
} from "../pages/components";
import { coursesData } from "../pages/bookARound/bookARound";

export async function dayAvailability() {
  const app = document.getElementById("app");

  const alertMsg = getErrorMessage(
    "dayAvailabilityDateError",
    "You have not entered a date",
  );

  const noCourseAlertMsg = getErrorMessage(
    "noCourseSelectedError",
    "You have not selected a course",
  );

  const content = `
  <input type='hidden' id='days' value='1' />
  <p class="app-copy mb-4">Check for tee time availability at any course in Scotland.</p>
  <div class="grid grid-cols-2 gap-4 items-center w-full">
    <div class="w-full">Enter Date:</div>
    <div class="w-full"><input type='date' id='start' value='' class='input bg-gray-50 text-gray-900' /></div>
  </div>
  ${alertMsg}
  <div class="grid grid-cols-2 gap-4 items-center w-full mb-4">
    <div class="w-full">Regions:</div>
    <div class="w-full"><select id="regionFilter" class="select w-full appearance-none bg-gray-50 text-gray-900" aria-label="select"><option value=''>Select....</option></select></div>
    <div class="w-full">Courses:</div>
    <div class="w-full"><select id="clubsSelect" multiple class="select w-full appearance-none bg-gray-50 text-gray-900" aria-label="select"></select></div>
  </div>
  ${noCourseAlertMsg}
  <div class="card-actions justify-center">
    <a id="searchForAvailability" class="btn btn-primary">Search For Availability</a>
  </div>
  `;

  document.getElementById("app").innerHTML =
    buildCard("arbroath", "Day Availability", content) +
    `  <div id='resultsDiv' class='pt-4 grid grid-cols-1 xl:grid-cols-2 gap-6'></div>`;

  await getCoursesForDropDown();
  const data = await getRegions();
  populateSelectOptionsForRegionFilter(data, "regionFilter");
}

export async function updateCourseList() {
  var region = getSelectValues(document.getElementById("regionFilter"));

  let regionArray = [];

  for (let x in region) {
    regionArray.push(region[x]);
  }

  await getCoursesForDropDown(regionArray);
}

export async function getCoursesForDropDown(region) {
  const courseParams = {
    region,
  };
  const courses = await getCourses(courseParams);

  document.getElementById("clubsSelect").innerHTML = "";
  const select = document.getElementById("clubsSelect");

  // Loop through the object and add options
  for (const key in courses) {
    if (courses.hasOwnProperty(key)) {
      const option = document.createElement("option");
      option.value = key; // key as value
      option.textContent = courses[key].name; // display name
      option.setAttribute("data-courseId", courses[key].courseId || "");
      select.appendChild(option);
    }
  }
}

export function getSelectValues(select) {
  var result = [];
  var options = select && select.options;
  var opt;

  for (var i = 0, iLen = options.length; i < iLen; i++) {
    opt = options[i];

    if (
      opt.selected
      // &&
      // (opt.getAttribute("data-onlineBooking") == "Yes" ||
      //   opt.getAttribute("data-openBooking") == "Yes")
    ) {
      result.push(opt.value);
    }
  }

  return result;
}

export async function searchForAvailability() {
  var selectBoxValues = getSelectValues(document.getElementById("clubsSelect"));

  if (!selectBoxValues.length) {
    document.getElementById("resultsDiv").innerHTML =
      '<p class="app-copy">You have not selected any courses</p>';
    return;
  }

  const courseLimit = 5;

  if (selectBoxValues.length > courseLimit) {
    alert(
      `Sorry you can only search for a maximum of ${courseLimit} courses just now`,
    );
    return;
  }

  document.getElementById("resultsDiv").innerHTML = ``;

  createLoadingDivsForDayAvailabilitySearches(selectBoxValues);

  const tripStart = document.getElementById("start").value;

  let courseList = [];

  for (let x in selectBoxValues) {
    courseList.push(selectBoxValues[x].course);
  }

  const whereStaying = await getWhereStayingLatLong();
  const info = await getMapDistance(whereStaying, courseList);
  const weather = await getWeather(courseList);

  fetchAllResults2(selectBoxValues, tripStart, info, weather);
}

export function createLoadingDivsForDayAvailabilitySearches(selectBoxValues) {
  for (let x in selectBoxValues) {
    const parent = document.getElementById("resultsDiv");

    // 2. Create a new child div
    const child = document.createElement("div");
    child.id = selectBoxValues[x];
    child.classList.add("text-center");

    // 3. Set some content for the child
    child.innerHTML = `Please wait.... loading.....<span class="loading loading-ring loading-xl"></span>`;

    // 5. Append the child div to the parent div
    parent.appendChild(child);
  }
}

export async function getWhereStayingLatLong() {
  return;
  const params = new URLSearchParams({
    q: document.getElementById("staying").value,
    max: 10,
  });

  return await fetch("https://api.geodojo.net/locate/find?" + params)
    .then((response) => response.json())
    .then((data) => data.result[0].latlng);
}

export async function fetchAllResults2(
  selectBoxValues,
  tripStart,
  travelInfo,
  weather,
) {
  const allRequests = [];

  for (let x in selectBoxValues) {
    for (let y = 0; y < document.getElementById("days").value; y++) {
      const date = shiftDay(tripStart, y);
      const el = document.getElementById(selectBoxValues[x]);

      // Push the entire async process into an array
      const request = getCourseAvailabilityForDate(
        selectBoxValues[x],
        date,
      ).then((fetchPromise) => {
        if (!el?.isConnected) return;
        const id = selectBoxValues[x];
        const htmlObject = bookingResult(
          fetchPromise, id, coursesData?.[id], weather?.[id], travelInfo?.[id],
        );
        el.innerHTML = htmlObject.html;

        if (htmlObject.okFlag == 1) {
          el.setAttribute("data-teetimesavailable", "1");

          if (htmlObject.cheapestPrice != null) {
            el.setAttribute("data-cheapestprice", htmlObject.cheapestPrice);
          }

          if (htmlObject.travelTime != null) {
            el.setAttribute("data-traveltime", htmlObject.travelTime);
          }
        }

        el.classList.remove("text-center");
      });

      allRequests.push(request);
    }
  }

  // Wait for every single request in the array to complete
  await Promise.all(allRequests);
}

export function reorderResultsByTeeTimesAvailable() {
  const resultsDiv = document.getElementById("resultsDiv");

  // 1. Get all child divs as an Array (so we can use .sort())
  const children = Array.from(resultsDiv.children);

  // 2. Sort the array
  children.sort((a, b) => {
    // Get the data attributes (default to 0 if not set)
    const aAvailable = a.dataset.teetimesavailable === "1" ? 1 : 0;
    const bAvailable = b.dataset.teetimesavailable === "1" ? 1 : 0;

    // Sort descending: 1s come before 0s
    return bAvailable - aAvailable;
  });

  // 3. Re-append them back to the parent
  // This moves the existing DOM nodes into the new order
  children.forEach((child) => resultsDiv.appendChild(child));
}
