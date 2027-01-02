import { getFullCourseList, wishlistRequest } from "./api";
import { buildCard, getErrorMessage } from "./components";
import { filterPanel, filterSelect, yesNo } from "./filterPanel";
import { capitalizeFirstChar } from "./selectBoxes";
import { router } from "../router";
import TomSelect from "tom-select";
import "tom-select/dist/css/tom-select.css";
import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import "./courseDirectory.css";

const PAGE = 12;
const button =
  "btn rounded-xl border-none bg-sky-700 hover:bg-sky-800 text-white";
const field = (id) => document.getElementById(id);
const yes = (value) => Number(value) === 1 || value === "Yes";
const quick = [
  ["recommended", "Yes", "fa-star text-amber-500", "Ralph Recommends"],
  ["top", "Yes", "fa-trophy text-amber-600", "Top 100"],
  ["category", "D", "fa-gem text-violet-600", "Hidden Gems"],
  ["played", "No", "fa-flag text-emerald-700", "Still to play"],
  ["wish", "Yes", "fa-heart text-rose-600", "My Wishlist"],
];

function layout(fields) {
  const filter = filterPanel({
    title: "Filter courses",
    id: "directoryFilters",
    count: "directoryCount",
    fields: "directoryFields",
    clear: "directoryClear",
    apply: "directoryApply",
    content: Object.entries(fields)
      .map(([key, [title, options]]) =>
        key === "name"
          ? `<label>${title}
              <input id="dir-name" type="search" placeholder="e.g. Carnoustie"
                enterkeyhint="search" class="input w-full mt-1 font-normal rounded-xl">
            </label>`
          : filterSelect(title, "dir-" + key, options),
      )
      .join(""),
  });
  return `
    <input type="hidden" id="days" value="1">
    <p class="app-copy">Use our course directory to view any golf course in Scotland.</p>
    <div class="flex flex-col sm:flex-row sm:items-end gap-3">
      <div class="min-w-0 flex-1">
        <label for="courseDirectoryListSelect" class="block font-semibold text-slate-800 mb-2">Find a course by name</label>
        <select id="courseDirectoryListSelect" class="w-full">
          <option value="">Search or select a course...</option>
        </select>
      </div>
      <button type="button" id="viewCourse" class="${button} h-11 px-6">View Course</button>
    </div>
    ${getErrorMessage("noCourseSelectedError", "You have not selected a course")}
    <div class="mt-3">${filter}</div>
    <div id="directoryQuick" class="flex flex-wrap gap-2 mt-1">
      ${quick
        .filter(([key]) => fields[key])
        .map(
          ([key, value, icon, title]) =>
            `<button type="button" data-key="${key}" data-value="${value}" aria-pressed="false">
          <i class="fa-solid ${icon}" aria-hidden="true"></i>${title}</button>`,
        )
        .join("")}
    </div>
    <div id="directoryNotice" role="status" class="text-sm text-slate-600"></div>
    <div class="flex flex-wrap items-center justify-between gap-3 mt-3 mb-2">
      <h2 class="font-bold text-lg text-slate-900" aria-live="polite" id="directoryTotal"></h2>
      <div id="directoryViews" role="group" aria-label="Course view" class="inline-flex overflow-hidden rounded-xl border border-slate-200">
        <button type="button" data-view="grid"><i class="fa-solid fa-table-cells-large" aria-hidden="true"></i>Grid</button>
        <button type="button" data-view="map"><i class="fa-solid fa-map" aria-hidden="true"></i>Map</button>
      </div>
    </div>
    <div id="directoryChips" class="flex flex-wrap gap-2 empty:hidden mb-2"></div>
    <div id="resultsDiv"></div>`;
}

function visitLink(course, visit) {
  const link = document.createElement("a");
  link.href = "/viewCourse/" + encodeURIComponent(course.id);
  link.className = button + " directory-visit w-full mt-auto";
  link.textContent = "View Course";
  link.setAttribute("aria-label", "View Course – " + course.name);
  link.onclick = (event) => {
    if (
      event.button ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    visit(course.id);
  };
  return link;
}

function courseCard(course, visit, compact = false) {
  const card = document.createElement("article");
  card.className = compact
    ? "w-44"
    : "flex flex-col rounded-2xl border border-slate-200 overflow-hidden shadow-sm bg-white";
  if (!compact) {
    const frame = document.createElement("div");
    frame.className = "relative aspect-[2/1] bg-sky-50";
    const image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.className = "absolute inset-0 w-full h-full object-cover";
    image.onerror = () => {
      image.onerror = null;
      image.src = "/images/test1.jpg";
    };
    image.src =
      course.image === "Yes"
        ? "/images/" + encodeURIComponent(course.id) + ".jpg"
        : "/images/test1.jpg";
    frame.append(image);
    if (course.wish === "Yes") {
      frame.insertAdjacentHTML(
        "beforeend",
        '<span class="absolute top-3 right-3 bg-white rounded-full px-2.5 py-1 text-xs text-rose-700 font-semibold"><i class="fa-solid fa-heart" aria-hidden="true"></i> On Wishlist</span>',
      );
    }
    card.append(frame);
  }
  const info = document.createElement("div");
  info.className = "flex flex-col flex-1 " + (compact ? "" : "p-4");
  info.innerHTML = `
    <h3 class="text-lg font-bold leading-tight tracking-tight text-slate-900 break-words"></h3>
    <div class="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
      <i class="fa-solid fa-location-dot text-emerald-700" aria-hidden="true"></i><span></span>
    </div>
    <div class="flex flex-wrap gap-2 my-3 text-xs font-semibold"></div>`;
  info.querySelector("h3").textContent = course.name;
  info.querySelector("span").textContent = [
    capitalizeFirstChar(course.region),
    course.type,
    course.category && "Category " + course.category,
  ]
    .filter(Boolean)
    .join(" · ");
  const labels = info.lastElementChild;
  function badge(icon, name, colour) {
    const item = document.createElement("span");
    item.className = "inline-flex items-center gap-1 " + colour;
    item.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i>`;
    item.append(name);
    labels.append(item);
  }
  if (course.recommended === "Yes")
    badge("fa-star text-amber-500", "Ralph Recommends", "text-amber-800");
  if (course.top === "Yes")
    badge("fa-trophy text-amber-500", "Top 100", "text-amber-800");
  if (course.nine === "Yes") badge("fa-flag", "9 holes", "text-emerald-700");
  if (course.played === "Yes") badge("fa-flag", "Played", "text-sky-800");
  if (compact && course.wish === "Yes")
    badge("fa-heart", "On Wishlist", "text-rose-700");
  info.append(visitLink(course, visit));
  card.append(info);
  return card;
}

function courseMap(container, courses, saved, visit) {
  const mapped = courses.filter((c) => c.point);
  if (mapped.length !== courses.length) {
    const notice = document.createElement("p");
    notice.className = "text-sm text-slate-600 mb-2";
    notice.textContent = `${mapped.length} of ${courses.length} courses have map locations. Grid shows every result.`;
    container.append(notice);
  }
  if (!mapped.length) return null;
  const canvas = document.createElement("div");
  canvas.id = "directoryMap";
  container.append(canvas);
  const map = L.map(canvas, { scrollWheelZoom: false, maxZoom: 19 });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  if (saved) map.setView(saved.center, saved.zoom);
  else
    map.fitBounds(
      mapped.map((c) => c.point),
      { padding: [28, 28], maxZoom: 13 },
    );
  const cluster = new MarkerClusterGroup({ showCoverageOnHover: false });
  cluster.addLayers(
    mapped.map((course) => {
      const icon = L.divIcon({
        className: "directory-pin" + (course.played === "Yes" ? " played" : ""),
        iconSize: [22, 22],
      });
      return L.marker(course.point, { title: course.name, icon }).bindPopup(
        () => courseCard(course, visit, true),
      );
    }),
  );
  map.addLayer(cluster);
  return map;
}

export async function courseDirectory() {
  const app = field("app");
  app.innerHTML =
    '<p class="app-copy text-center" role="status">Loading courses…</p>';
  const pending = app.firstElementChild;
  let data;

  try {
    data = await getFullCourseList();

    if (!data || !Object.keys(data).length)
      throw new Error("No courses returned");
  } catch (error) {
    console.error("Failed to load course directory:", error);

    if (!pending.isConnected) return;

    pending.innerHTML =
      'Couldn’t load the directory. <button class="btn btn-sm">Try again</button>';

    pending.querySelector("button").onclick = courseDirectory;
    return;
  }

  if (!pending.isConnected) return;
  const signedIn = Object.values(data).some((c) => yes(c.loggedIn));
  let wishlist = null;
  if (signedIn) {
    try {
      const response = await wishlistRequest();
      wishlist = new Set(response.courses.map((c) => c.id));
    } catch {
      /* Leave the public directory usable if the wishlist is offline. */
    }
  }
  if (!pending.isConnected) return;

  const flag = (value) => (yes(value) ? "Yes" : "No");
  const courses = Object.entries(data)
    .map(([id, club]) => {
      const lat = Number(club.location?.lat),
        lon = Number(club.location?.lon);
      return {
        id,
        name: club.name,
        region: club.region || "",
        image: club.image,
        point:
          Number.isFinite(lat) &&
          lat !== 0 &&
          Math.abs(lat) <= 90 &&
          Number.isFinite(lon) &&
          Math.abs(lon) <= 180 &&
          club.location?.lon != null &&
          club.location.lon !== ""
            ? [lat, lon]
            : null,
        type:
          club.coursetype === "links"
            ? "Links"
            : club.coursetype === "nonlinks"
              ? "Inland"
              : "",
        category: (club.category || "").trim().toUpperCase(),
        recommended: flag(club.ralph_recommends),
        top: flag(club.top100),
        nine: flag(club.nineHoler),
        played: signedIn ? flag(club.played) : "",
        wish: wishlist ? flag(wishlist.has(id)) : "",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en-GB"));

  const fields = {
    name: ["Course name contains"],
    region: ["Region", ""],
    type: ["Course type", "<option>Links</option><option>Inland</option>"],
    category: [
      "Category",
      ["A", "B", "C", "D"]
        .map((c) => `<option value="${c}">Category ${c}</option>`)
        .join(""),
    ],
    recommended: ["Ralph Recommends", yesNo],
    top: ["Top 100 course", yesNo],
    nine: ["9-hole course", yesNo],
    ...(signedIn ? { played: ["Already played", yesNo] } : {}),
    ...(wishlist ? { wish: ["On my wishlist", yesNo] } : {}),
  };
  app.innerHTML = buildCard(
    "dornoch2",
    "Course Directory",
    layout(fields),
    "courseDirectoryHeader",
    false,
    false,
    false,
    "course",
  );
  const root = field("courseDirectoryHeader");
  if (signedIn && !wishlist)
    field("directoryNotice").textContent =
      "Wishlist unavailable. Other filters still work.";
  const region = field("dir-region");
  for (const value of [
    ...new Set(courses.map((c) => c.region).filter(Boolean)),
  ].sort()) {
    region.add(new Option(capitalizeFirstChar(value), value));
  }

  const restored = history.state?.directory;
  const keys = Object.keys(fields);
  const state = {
    filters: {},
    view: restored?.view === "map" ? "map" : "grid",
    limit: restored?.limit || PAGE,
  };
  const input = (key) => field("dir-" + key);
  for (const key of keys) {
    input(key).value = restored?.filters?.[key] || "";
    if (input(key).value) state.filters[key] = input(key).value;
    else input(key).value = "";
  }

  const select = field("courseDirectoryListSelect");
  for (const course of courses) select.add(new Option(course.name, course.id));
  const search = new TomSelect(select, {
    create: false,
    maxOptions: null,
    maxItems: 1,
    openOnFocus: true,
    highlight: true,
    placeholder: "Search or select a course...",
    searchField: ["text"],
    plugins: ["dropdown_input", "clear_button"],
    render: {
      no_results: () =>
        '<div class="p-3 text-slate-600">No courses found</div>',
    },
    onChange(value) {
      history.replaceState(
        { ...history.state, selectedDirectoryCourse: value },
        "",
      );
      field("noCourseSelectedError")?.classList.add("hidden");
    },
  });
  const previous = history.state?.selectedDirectoryCourse;
  if (previous && Object.hasOwn(search.options, previous))
    search.setValue(previous, true);
  let map;
  const panel = field("directoryFilters");
  const results = field("resultsDiv");
  function remember() {
    const center = map?.getCenter();
    const position = center
      ? { center: [center.lat, center.lng], zoom: map.getZoom() }
      : null;
    history.replaceState(
      {
        ...history.state,
        directory: {
          ...state,
          position,
          pageY: window.scrollY,
          open: panel.open,
        },
      },
      "",
    );
  }
  function visit(id) {
    remember();
    router.navigate("/viewCourse/" + encodeURIComponent(id));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  field("viewCourse").onclick = (event) => {
    if (!select.value) return; // The existing listener handles empty selections.
    event.stopPropagation();
    visit(select.value);
  };

  function draw(position) {
    map?.remove();
    map = null;
    results.replaceChildren();
    const entries = Object.entries(state.filters);
    const matches = courses.filter((c) =>
      entries.every(([key, value]) =>
        key === "name"
          ? c.name.toLowerCase().includes(value.toLowerCase())
          : c[key] === value,
      ),
    );
    field("directoryTotal").textContent =
      matches.length + (matches.length === 1 ? " course" : " courses");
    field("directoryCount").textContent = entries.length
      ? entries.length + " active"
      : "";
    for (const el of root.querySelectorAll("[data-key]")) {
      el.setAttribute(
        "aria-pressed",
        String(state.filters[el.dataset.key] === el.dataset.value),
      );
    }
    for (const el of root.querySelectorAll("[data-view]")) {
      el.setAttribute("aria-pressed", String(state.view === el.dataset.view));
    }
    const chips = field("directoryChips");
    chips.replaceChildren();
    for (const [key, value] of entries) {
      const chip = document.createElement("button");
      chip.className =
        "inline-flex items-center gap-2 bg-sky-50 rounded-lg px-3 py-2 text-xs font-semibold text-sky-800";
      const label =
        key === "name"
          ? value
          : Array.from(input(key).options).find(
              (option) => option.value === value,
            )?.text;
      chip.classList.add("max-w-full", "break-all");
      chip.textContent = `${fields[key][0]} · ${label} ×`;
      chip.setAttribute("aria-label", "Remove filter " + fields[key][0]);
      chip.onclick = () => apply({ ...state.filters, [key]: "" });
      chips.append(chip);
    }
    if (entries.length) {
      const clear = document.createElement("button");
      clear.className = "text-sm text-sky-800 underline px-2";
      clear.textContent = "Clear all";
      clear.onclick = clearAll;
      chips.append(clear);
    }
    if (!matches.length) {
      results.innerHTML =
        '<p class="app-copy py-6 text-center">No courses match these filters. Remove a filter or clear them to see more courses.</p>';
    } else if (state.view === "map") {
      map = courseMap(results, matches, position, visit);
    } else {
      const grid = document.createElement("div");
      grid.className = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
      results.append(grid);
      const more = document.createElement("button");
      more.className =
        "btn btn-outline rounded-xl border-slate-300 text-slate-700 mx-auto flex mt-5";
      function append() {
        const end = Math.min(state.limit, matches.length);
        for (const course of matches.slice(grid.childElementCount, end))
          grid.append(courseCard(course, visit));
        more.textContent = `Show more courses (${matches.length - end} left)`;
        if (end === matches.length) more.remove();
      }
      more.onclick = () => {
        state.limit += PAGE;
        append();
      };
      results.append(more);
      append();
    }
  }
  function apply(values) {
    state.filters = {};
    for (const key of keys) {
      input(key).value =
        key === "name" ? (values[key] || "").trim() : values[key] || "";
      if (input(key).value) state.filters[key] = input(key).value;
    }
    state.limit = PAGE;
    panel.open = false;
    draw();
  }
  function clearAll() {
    apply({});
  }
  field("directoryApply").onclick = () =>
    apply(Object.fromEntries(keys.map((key) => [key, input(key).value])));
  input("name").onkeydown = (event) => {
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      field("directoryApply").click();
    }
  };
  field("directoryClear").onclick = clearAll;
  field("directoryQuick").onclick = (event) => {
    const el = event.target.closest("[data-key]");
    if (!el) return;
    const { key, value } = el.dataset;
    apply({
      ...state.filters,
      [key]: state.filters[key] === value ? "" : value,
    });
  };
  field("directoryViews").onclick = (event) => {
    const el = event.target.closest("[data-view]");
    if (!el || state.view === el.dataset.view) return;
    state.view = el.dataset.view;
    draw();
  };
  panel.open = !!restored?.open;
  draw(restored?.position);
  window.scrollTo({ top: restored?.pageY || 0, behavior: "instant" });
  const cleanup = new MutationObserver(() => {
    if (root.isConnected) return;
    cleanup.disconnect();
    map?.remove();
    search.destroy();
  });
  cleanup.observe(app, { childList: true });
}
