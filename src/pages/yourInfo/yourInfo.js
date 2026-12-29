import {
  getLoggedInUserInfo,
  getCourses,
  getRegions,
  getCoursesUserHasPlayed,
} from "../../pages/api";
import {
  buildCard,
  getErrorMessage,
  getTop100CourseSelect,
  get9HoleCourseSelect,
  getRalphRecommendsSelect,
  getLinksCourseSelect,
  getYouHavePlayedSelect,
  getCourseCategorySelect,
  getRegionSelect,
} from "../../pages/components";
import { populateSelectOptionsForRegionFilter } from "../../pages/selectBoxes";
import { MarkerClusterGroup } from "leaflet.markercluster";
import { router } from "../../router";

export async function getYourInfo() {
  const info = await getLoggedInUserInfo();

  const app = document.getElementById("app");

  if (info.username) {
    let content = `
    <div class="grid grid-cols-1 gap-4 items-center w-full mb-4">
      <div class="w-full">Username: ${info.username}</div>
    </div>
    `;

    const coursesUserHasPlayed = await getCoursesUserHasPlayed(info.username);
    const allCourses = await getCourses();

    if (coursesUserHasPlayed) {
      const numberOfCoursesPlayed = Object.keys(coursesUserHasPlayed).length;
      const totalNumberOfCourses = Object.keys(allCourses).length;
      const percentage = (numberOfCoursesPlayed / totalNumberOfCourses) * 100;
      const percentageToUse = Math.round(percentage, 2);

      content += buildCourseProgress(
        "National",
        numberOfCoursesPlayed,
        totalNumberOfCourses,
        percentageToUse,
      );

      content += `
      <div id="regionalProgressDiv" class="mt-4"></div>
      <div id="display9HoleProgress" class="mt-4"></div>
      <div id="displayLinksCourseProgress" class="mt-4"></div>
      <div id="displayRalphRecommendsProgress" class="mt-4"></div>
      `;
    }

    app.innerHTML = buildCard(
      "crailbalcomie",
      "Your Info",
      content,
      "yourInfoDiv",
      false,
      false,
      false,
      "course",
    );

    const regionStats = getPlayedPercentageByRegion(
      allCourses,
      coursesUserHasPlayed,
    );

    const nineHoleStats = getPlayedPercentageBy9Holes(
      allCourses,
      coursesUserHasPlayed,
    );

    const linksCourseStats = getPlayedPercentageByLinksNoLinks(
      allCourses,
      coursesUserHasPlayed,
    );

    const ralphRecommends = getPlayedPercentageByRalphRecommends(
      allCourses,
      coursesUserHasPlayed,
    );

    displayRegionalProgress(regionStats);
    display9HoleProgress(nineHoleStats);
    displayLinksCourseProgress(linksCourseStats);
    displayRalphRecommendsProgress(ralphRecommends);

    const data = await getRegions();

    const noCriteriaEntered = getErrorMessage(
      "noCriteriaEntered",
      "You have not entered any filter to criteria",
    );

    app.innerHTML += `
    <details id="openFilters" class="collapse bg-base-100 border-base-300 border mb-4">
    <summary class="collapse-title font-semibold">Show Mapping Filters</summary>
      <div class="collapse-content text-md">
        <div class="grid grid-cols-2 gap-4 items-center w-full mb-4">
          ${getTop100CourseSelect()}
          ${get9HoleCourseSelect()}
          ${getRalphRecommendsSelect()}
          ${getLinksCourseSelect()}
          ${getYouHavePlayedSelect()}
          ${getCourseCategorySelect()}
          ${getRegionSelect()}
        </div>
        ${noCriteriaEntered}
        <div class="flex text-center justify-center gap-3 mt-3">
          <a data-navigo class="btn btn-primary" id="clearMapFilter">Clear Filters</a>
          <a data-navigo class="btn btn-primary" id="mapFilter">Apply Filters</a>
        </div>
      </div>
    </details>
    <div id="map"></div>
    `;

    populateSelectOptionsForRegionFilter(data, "mapRegionFilter");
    loadUserMap();
  } else {
    app.innerHTML += `
    Woops. Something has gone wrong here
    `;
  }
}

async function loadUserMap() {
  const savedState = history.state?.mapState;

  activeMapFilters = savedState?.filters ?? {};

  if (savedState) {
    restoreMapFilters(activeMapFilters);

    document.getElementById("openFilters").open = savedState.filtersOpen;
  }

  const coursesData = Object.keys(activeMapFilters).length
    ? await getCourses(activeMapFilters)
    : await getCourses();

  loadCourseData(coursesData, savedState);
}

export async function clearFiltersForMap() {
  map.remove();
  activeMapFilters = {};

  history.replaceState(
    {
      ...history.state,
      mapState: null,
    },
    "",
    window.location.href,
  );
  loadUserMap();

  document.getElementById("top100Filter").value = "";
  document.getElementById("mapRegionFilter").value = "";
  document.getElementById("nineHoleFilter").value = "";
  document.getElementById("ralphRecommends").value = "";
  document.getElementById("linksCourses").value = "";
  document.getElementById("mapCourseCategory").value = "";
  document.getElementById("played").value = "";
}

var map;
let activeMapFilters = {};

export async function filterMap() {
  const top100 = document.getElementById("top100Filter").value;
  const region = document.getElementById("mapRegionFilter").value;
  const nineHoles = document.getElementById("nineHoleFilter").value;
  const ralphRecommends = document.getElementById("ralphRecommends").value;
  const linksCourses = document.getElementById("linksCourses").value;
  const courseCategory = document.getElementById("mapCourseCategory").value;
  const played = document.getElementById("played").value;

  if (
    !top100 &&
    !region &&
    !nineHoles &&
    !ralphRecommends &&
    !linksCourses &&
    !courseCategory &&
    !played
  ) {
    document.getElementById("noCriteriaEntered").classList.remove("hidden");
    return;
  }

  document.getElementById("noCriteriaEntered").classList.add("hidden");

  map.remove();

  const mapDiv = document.getElementById("map");
  mapDiv.innerHTML = "";

  const courseParams = {
    region,
    top100,
    nineHoles,
    category: courseCategory,
    links: linksCourses,
    ralphRecommends,
    played,
  };

  activeMapFilters = courseParams;
  const coursesData = await getCourses(courseParams);
  loadCourseData(coursesData);
}

export async function filterMapFromProgress(area, value) {
  map.remove();

  const mapDiv = document.getElementById("map");
  mapDiv.innerHTML = "";

  const courseParams = {
    [area]: value,
  };

  activeMapFilters = courseParams;
  const coursesData = await getCourses(courseParams);
  loadCourseData(coursesData);
}

export function loadCourseData(coursesData, savedState = null) {
  // 5. Initialize the map (Center it between your points)
  // Format: [Latitude, Longitude], Zoom Level
  const center = savedState
    ? [savedState.lat, savedState.lng]
    : [57.3986, -4.05871];

  const zoom = savedState?.zoom ?? 5;

  map = L.map("map").setView(center, zoom);

  // 6. Add the OpenStreetMap "Tiles" (The actual map imagery)
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const features = [];

  for (let x in coursesData) {
    const courseData = {
      type: "Feature",
      id: x,
      properties: {
        hasPlayed: coursesData[x].played ?? 0,
      },
      geometry: {
        type: "Point",
        coordinates: [
          Number(coursesData[x].location.lon),
          Number(coursesData[x].location.lat),
        ],
      },
    };

    features.push(courseData);
  }

  // 1. Your data (could be fetched from an external .json file too)
  var myData = {
    type: "FeatureCollection",
    features,
  };

  const redIcon = L.icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  });

  const blueIcon = L.icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  });

  // 2. Add the GeoJSON layer to the map
  const markers = new MarkerClusterGroup({
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    spiderfyOnMaxZoom: true,
    maxClusterRadius: 50,

    iconCreateFunction: function (cluster) {
      const children = cluster.getAllChildMarkers();
      const total = children.length;

      const played = children.filter(
        (marker) => Number(marker.feature?.properties?.hasPlayed) === 1,
      ).length;

      const percentage = (played / total) * 100;

      return L.divIcon({
        html: `
        <div class="course-cluster"
          style="background: conic-gradient(
            #3182ce ${percentage}%,
            #dc4545 ${percentage}%
          );">
          <div class="course-cluster-inner">
            ${played}/${total}
          </div>
        </div>
      `,
        className: "custom-course-cluster",
        iconSize: [48, 48],
        iconAnchor: [24, 24],
      });
    },
  });

  const courseLayer = L.geoJSON(myData, {
    pointToLayer: function (feature, latlng) {
      if (Number(feature.properties.hasPlayed) === 1) {
        return L.marker(latlng, { icon: blueIcon });
      } else {
        return L.marker(latlng, { icon: redIcon });
      }
    },
    onEachFeature: function (feature, layer) {
      layer.bindPopup(
        () => buildCoursePopup(feature.id, coursesData[feature.id]),
        {
          minWidth: 170,
          maxWidth: 230,
          offset: [0, -38],
        },
      );
    },
  });

  markers.addLayer(courseLayer);
  map.addLayer(markers);

  setTimeout(() => {
    map.invalidateSize();

    if (savedState) {
      window.scrollTo({
        top: savedState.scrollPosition,
        behavior: "instant",
      });

      if (savedState.courseId != null) {
        const selectedMarker = courseLayer
          .getLayers()
          .find(
            (layer) => String(layer.feature.id) === String(savedState.courseId),
          );

        if (selectedMarker) {
          markers.zoomToShowLayer(selectedMarker, () => {
            selectedMarker.openPopup();
          });
        }
      }
    }
  }, 200);
}

export function getPlayedPercentageBy9Holes(allCourses, playedCourses) {
  const playedIds = new Set(playedCourses.map((course) => course.id));

  let total = 0;
  let played = 0;

  Object.entries(allCourses).forEach(([id, course]) => {
    if (Number(course.nineHoler) === 1) {
      total++;

      if (playedIds.has(id)) {
        played++;
      }
    }
  });

  return {
    total,
    played,
    remaining: total - played,
    percentage: total ? Math.round((played / total) * 100) : 0,
  };
}

export function getPlayedPercentageByLinksNoLinks(allCourses, playedCourses) {
  const playedIds = new Set(playedCourses.map((course) => course.id));

  let total = 0;
  let played = 0;

  Object.entries(allCourses).forEach(([id, course]) => {
    if (String(course.coursetype) === "links") {
      total++;

      if (playedIds.has(id)) {
        played++;
      }
    }
  });

  return {
    total,
    played,
    remaining: total - played,
    percentage: total ? Math.round((played / total) * 100) : 0,
  };
}

export function getPlayedPercentageByRalphRecommends(
  allCourses,
  playedCourses,
) {
  const playedIds = new Set(playedCourses.map((course) => course.id));

  let total = 0;
  let played = 0;

  Object.entries(allCourses).forEach(([id, course]) => {
    if (Number(course.ralph_recommends) === 1) {
      total++;

      if (playedIds.has(id)) {
        played++;
      }
    }
  });

  return {
    total,
    played,
    remaining: total - played,
    percentage: total ? Math.round((played / total) * 100) : 0,
  };
}

export function getPlayedPercentageByRegion(allCourses, playedCourses) {
  const regions = {};

  const playedIds = new Set(playedCourses.map((course) => course.id));

  Object.entries(allCourses).forEach(([id, course]) => {
    const region = course.region;

    if (!regions[region]) {
      regions[region] = {
        total: 0,
        played: 0,
        remaining: 0,
        percentage: 0,
      };
    }

    regions[region].total++;

    if (playedIds.has(id)) {
      regions[region].played++;
    }
  });

  Object.values(regions).forEach((region) => {
    region.remaining = region.total - region.played;
    region.percentage = Math.round((region.played / region.total) * 100);
  });

  return regions;
}

export function displayRegionalProgress(regionStats) {
  const container = document.getElementById("regionalProgressDiv");

  const sortedRegions = Object.entries(regionStats).sort(
    (a, b) => b[1].percentage - a[1].percentage,
  );

  const regionNames = {
    eastlothian: "East Lothian",
    argyllbute: "Argyll & Bute",
  };

  container.innerHTML = `
        <h3 class="text-lg font-bold mb-4">
            Your Regional Progress
        </h3>

        <div class="space-y-4">
            ${sortedRegions
              .map(([region, stats]) => {
                const name =
                  regionNames[region] ??
                  region.charAt(0).toUpperCase() + region.slice(1);

                return buildCourseProgress(
                  name,
                  stats.played,
                  stats.total,
                  stats.percentage,
                  "region",
                  region,
                );
              })
              .join("")}
        </div>
    `;
}

export function display9HoleProgress(stats) {
  const container = document.getElementById("display9HoleProgress");

  container.innerHTML = `
    <h3 class="text-lg font-bold mb-4">
      Your 9 Hole Course Progress
    </h3>

    ${buildCourseProgress(
      "Scotland",
      stats.played,
      stats.total,
      stats.percentage,
      "nineHoles",
      "Yes",
    )}
  `;
}

export function displayRalphRecommendsProgress(stats) {
  const container = document.getElementById("displayRalphRecommendsProgress");

  container.innerHTML = `
    <h3 class="text-lg font-bold mb-4">
      Your Ralph Recommends Progress
    </h3>

    ${buildCourseProgress(
      "Scotland",
      stats.played,
      stats.total,
      stats.percentage,
      "ralphRecommends",
      "Yes",
    )}
  `;
}

export function displayLinksCourseProgress(stats) {
  const container = document.getElementById("displayLinksCourseProgress");

  container.innerHTML = `
    <h3 class="text-lg font-bold mb-4">
      Your Links Course Progress
    </h3>

    ${buildCourseProgress(
      "Scotland",
      stats.played,
      stats.total,
      stats.percentage,
      "links",
      "Yes",
    )}
  `;
}

function buildCourseProgress(name, played, total, percentage, type, id) {
  return `
      <div data-type='${type}' data-value='${id}' class='filterProgressMap'>
          <div class="flex justify-between items-center mb-1">
              <span class="font-semibold">
                  ${name}
              </span>

              <span class="text-sm">
                  ${played}/${total} played
                  <span class="font-bold ml-2">
                      ${percentage}%
                  </span>
              </span>
          </div>

          <progress
              class="progress ${
                percentage === 100 ? "progress-success" : "progress-info"
              } w-full"
              value="${percentage}"
              max="100"
              aria-label="${name} completion">
          </progress>
      </div>
  `;
}

export function buildCoursePopup(id, course) {
  const popup = document.createElement("div");

  // Course name
  const title = document.createElement("button");

  title.type = "button";
  title.className =
    "block w-full py-2 pr-2 text-left text-base font-bold leading-tight text-blue-800 underline underline-offset-2 cursor-pointer";

  title.textContent = course.name;

  title.addEventListener("click", () => {
    saveMapState(id);
    router.navigate(`/viewCourse/${encodeURIComponent(id)}`);
  });

  // Course details
  const details = document.createElement("div");

  details.className = "text-sm text-slate-600 capitalize";

  const holes = {
    0: "18 Holes",
    1: "9 Holes",
  }[course.nineHoler];

  details.textContent = [
    course.region,
    course.coursetype === "links" ? "Links" : "",
    holes,
  ]
    .filter(Boolean)
    .join(" · ");

  // Played status
  const status = document.createElement("div");
  const played = Number(course.played) === 1;

  status.className = played
    ? "mt-2 font-semibold text-blue-700"
    : "mt-2 font-semibold text-red-700";

  status.textContent = played ? "✓ Played" : "Not Played";

  popup.append(title, details, status);

  // Top 100 badge
  if (Number(course.top100) === 1) {
    const badge = document.createElement("span");

    badge.className = "ml-3 text-amber-800";
    badge.textContent = "★ Top 100";

    status.append(badge);
  }

  return popup;
}

function saveMapState(courseId) {
  const center = map.getCenter();

  const mapState = {
    lat: center.lat,
    lng: center.lng,
    zoom: map.getZoom(),
    filters: activeMapFilters,
    filtersOpen: document.getElementById("openFilters").open,
    scrollPosition: window.scrollY,
    courseId,
  };

  history.replaceState(
    {
      ...history.state,
      mapState,
    },
    "",
    window.location.href,
  );
}

function restoreMapFilters(filters) {
  const filterMapping = {
    top100: "top100Filter",
    region: "mapRegionFilter",
    nineHoles: "nineHoleFilter",
    ralphRecommends: "ralphRecommends",
    links: "linksCourses",
    category: "mapCourseCategory",
    played: "played",
  };

  Object.entries(filterMapping).forEach(([key, elementId]) => {
    document.getElementById(elementId).value = filters[key] ?? "";
  });
}
