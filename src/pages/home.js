import { buildCard } from "../pages/components";
import { getCourses } from "../pages/api";

export function loadHome() {
  const content = `
    <div class="flex flex-col gap-4">

      <h2 class="text-2xl md:text-3xl font-bold tracking-tight">
        <span class="bg-gradient-to-r from-sky-600 to-purple-600 
                     bg-clip-text text-transparent">
          Find your next fairway.
        </span>
      </h2>

      <p class="app-copy">
        Explore Scotland's golf courses, find open competitions
        and track your golfing journey, all in one place.
      </p>

      <div class="flex flex-col sm:flex-row sm:flex-wrap gap-3 mt-2">

      <a id="homeExploreCourses"
        href="/courseDirectory"
        data-navigo
        class="btn bg-sky-600 hover:bg-sky-700 text-white
                border-none rounded-xl px-6 shadow-sm">
          <i class="fa-solid fa-flag" aria-hidden="true"></i>
          Explore Courses
      </a>

      <a id="homeFindOpens"
        href="/openSearcher"
        data-navigo
        class="btn btn-outline border-slate-300 text-slate-700
                hover:bg-slate-100 rounded-xl px-6">
          <i class="fa-regular fa-calendar" aria-hidden="true"></i>
          Find Open Competitions
      </a>

      <a id="homeTrackProgress"
        href="/yourInfo"
        data-navigo
        class="btn btn-outline border-slate-300 text-slate-700
                hover:bg-slate-100 rounded-xl px-6">

        <i class="fa-solid fa-chart-line" aria-hidden="true"></i>

        Track Your Progress
      </a>

      </div>

    </div>
  `;

  const homeImages = [
    {
      image: "carnoustie.jpg",
      location: "Carnoustie Golf Links",
      courseId: "carnoustie",
    },
    {
      image: "dornoch2.jpg",
      location: "Royal Dornoch",
      courseId: "royaldornoch",
    },
    {
      image: "crudenbay.jpg",
      location: "Cruden Bay",
      courseId: "crudenbay",
    },
    {
      image: "elie.jpg",
      location: "Elie",
      courseId: "elie",
    },
    {
      image: "kingsbarns2.jpg",
      location: "Kingsbarns",
      courseId: "kingsbarns",
    },
    {
      image: "panmure2.jpg",
      location: "Panmure",
      courseId: "panmure",
    },
    {
      image: "arbroath2.jpg",
      location: "Arbroath",
      courseId: "arbroath",
    },
    {
      image: "gleneagles2.jpg",
      location: "Gleneagles Queens",
      courseId: "gleneaglesqueens",
    },
    {
      image: "montrose2.jpg",
      location: "Montrose",
      courseId: "montrosegolflinks",
    },
    {
      image: "monifieth2.jpg",
      location: "Monifieth",
      courseId: "monifieth",
    },
  ];

  const selectedImage =
    homeImages[Math.floor(Math.random() * homeImages.length)];

  document.getElementById("app").innerHTML = buildCard(
    selectedImage.image,
    "Discover. Play. <span class='text-sky-300'>Explore.</span>",
    content,
    "homePage",
    false,
    false,
    false,
    "course",
    selectedImage,
  );

  // document.getElementById("app").innerHTML += `
  // <div id="map" class="card w-full xl:max-w-7xl mx-auto"></div>
  // `;
  // loadMap();
}

async function loadMap() {
  // 5. Initialize the map (Center it between your points)
  // Format: [Latitude, Longitude], Zoom Level
  var map = L.map("map").setView([57.3986, -4.05871], 5);

  // 6. Add the OpenStreetMap "Tiles" (The actual map imagery)
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const coursesData = await getCourses();
  const features = [];

  for (let x in coursesData) {
    const courseData = {
      type: "Feature",
      properties: {
        city: coursesData[x].name,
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

  const blueIcon = L.icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  });

  // 2. Add the GeoJSON layer to the map
  L.geoJSON(myData, {
    // This part creates the red balloon
    pointToLayer: function (feature, latlng) {
      return L.marker(latlng, { icon: blueIcon });
    },
    onEachFeature: function (feature, layer) {
      // This automatically creates a popup using the "city" property
      layer.bindPopup("Welcome to " + feature.properties.city);
    },
  }).addTo(map);

  setTimeout(() => {
    map.invalidateSize();
  }, 200);
}
