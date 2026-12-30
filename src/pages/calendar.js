import { Calendar } from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import {
  getAllOpensEndPoint,
  getRegions,
  getFullCourseList,
  getLoggedInUserInfo,
} from "./api";
import { populateSelectOptionsForRegionFilter } from "./selectBoxes";
import { getBrowserLocation } from "./mapping";
import { buildCard } from "./components";
import "./opens.css";

let calendar;
let source;
let cached;
const field = (id) => document.getElementById(id);

function filters(signedIn) {
  const select = (title, id, options = "") => `
    <label>${title}
      <select id="${id}" class="select w-full mt-1 font-normal rounded-xl">
        <option value="">Any</option>${options}
      </select>
    </label>`;
  const choices =
    '<option value="Yes">Yes</option><option value="No">No</option>';
  return `
    <details id="openFilters" class="group rounded-xl border border-slate-200 bg-slate-50">
      <summary class="flex cursor-pointer items-center gap-3 p-4 text-slate-800 font-semibold">
        <i class="fa-solid fa-sliders text-sky-700" aria-hidden="true"></i>
        Filter competitions
        <span id="appliedCount" class="text-xs text-sky-700"></span>
        <i class="fa-solid fa-chevron-down ml-auto text-xs group-open:rotate-180" aria-hidden="true"></i>
      </summary>
      <div id="innerFilterDiv" class="grid gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3 font-semibold">
        <label>Keyword
          <input type="search" id="keywordSearch" placeholder="Ladies, seniors, mixed…"
            class="input mt-1 w-full font-normal rounded-xl">
        </label>
        ${select("Course", "courseListSelect")}
        ${select("Region", "opensRegion")}
        ${select("Top 100 course", "top100Filter", choices)}
        ${signedIn ? select("Already played", "played", choices) : ""}
        <label class="flex items-center gap-3 self-center">
          <input id="useYourLocationForOpenFiltering" type="checkbox" class="toggle toggle-primary">
          Near me
        </label>
        <label id="showHowManyMilesDiv" class="hidden">
          Distance in miles
          <input id="openRange" type="range" min="20000" max="100000" value="20000"
            step="20000" class="range range-sm range-info mt-2 w-full">
          <span class="flex justify-between text-xs">${[20, 40, 60, 80, 100].map((n) => "<span>" + n + "</span>").join("")}</span>
        </label>
        <div class="col-span-full flex flex-wrap justify-end gap-2">
          <button type="button" class="btn btn-ghost rounded-xl" id="clearFilters">Clear filters</button>
          <button type="button" class="btn rounded-xl border-none bg-sky-700 hover:bg-sky-800 text-white" id="keyWordFilter">Apply filters</button>
        </div>
      </div>
    </details>`;
}

export async function openSearcher() {
  calendar?.destroy();
  calendar = null;
  source = getAllOpensEndPoint;
  cached = null;
  const app = field("app");
  app.innerHTML = '<p class="app-copy text-center">Loading competitions…</p>';
  const pending = app.firstElementChild;
  try {
    const [regions, courses, user] = await Promise.all([
      getRegions(),
      getFullCourseList(),
      getLoggedInUserInfo(),
    ]);
    if (!pending.isConnected) return;
    const content = `
      ${filters(user?.username)}
      <div id="opensNotice" role="status" class="text-sm text-slate-600"></div>
      <div id="calendar"></div>
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2 text-xs text-slate-600">
        <span><i class="fa-solid fa-circle text-emerald-600 mr-1" aria-hidden="true"></i>Available</span>
        <span><i class="fa-solid fa-circle text-amber-500 mr-1" aria-hidden="true"></i>Unavailable</span>
      </div>`;
    app.innerHTML = buildCard(
      "LochLomond",
      "Open Competitions",
      content,
      "opensPage",
      false,
      false,
      false,
      "course",
    );
    populateSelectOptionsForRegionFilter(regions, "opensRegion");
    for (const [id, course] of Object.entries(courses)) {
      field("courseListSelect").add(new Option(course.name, id));
    }
    field("keywordSearch").addEventListener("keydown", (event) => {
      if (event.key === "Enter") field("keyWordFilter").click();
    });
    initialiseCalendar();
  } catch (error) {
    if (pending.isConnected)
      pending.textContent =
        "Couldn’t load competitions. Please refresh the page.";
    else throw error;
  }
}

export function filterByKeyWord() {
  const near = field("useYourLocationForOpenFiltering");
  if (near.checked && !near.dataset.coords) return;
  const values = {
    keyword: field("keywordSearch").value.trim(),
    top100: field("top100Filter").value,
    regions: field("opensRegion").value,
    distance: near.checked ? field("openRange").value : "",
    latlon: near.checked ? near.dataset.coords : "",
    courses: field("courseListSelect").value,
    played: field("played")?.value || "",
  };
  const count = Object.entries(values).filter(
    ([key, value]) => key !== "latlon" && value,
  ).length;
  field("appliedCount").textContent = count ? count + " active" : "";
  field("openFilters").open = false;
  refreshCalendar(
    count
      ? getAllOpensEndPoint + "?" + new URLSearchParams(values)
      : getAllOpensEndPoint,
  );
}

export function clearFilters() {
  for (const input of field("innerFilterDiv").querySelectorAll(
    "select,input",
  )) {
    if (input.type === "checkbox") input.checked = false;
    else input.value = input.type === "range" ? input.min : "";
  }
  field("appliedCount").textContent = "";
  field("showHowManyMilesDiv").classList.add("hidden");
  field("keyWordFilter").disabled = false;
  delete field("useYourLocationForOpenFiltering").dataset.coords;
  field("opensNotice").textContent = "";
}

export async function useYourLocationSwitch() {
  const near = field("useYourLocationForOpenFiltering");
  const apply = field("keyWordFilter");
  const range = field("showHowManyMilesDiv");
  delete near.dataset.coords;
  range.classList.toggle("hidden", !near.checked);
  apply.disabled = near.checked;
  if (!near.checked) return;
  const location = await getBrowserLocation().catch(() => ({}));
  if (!near.isConnected || !near.checked) return;
  apply.disabled = false;
  if (location.lat != null && location.lon != null)
    near.dataset.coords = location.lat + "," + location.lon;
  else {
    near.checked = false;
    range.classList.add("hidden");
    field("opensNotice").textContent =
      "Location unavailable. Try filtering by region.";
  }
}

function initialiseCalendar() {
  const el = field("calendar");
  const notice = field("opensNotice");
  const small = window.matchMedia("(max-width: 699px)");
  let compact = small.matches;
  calendar = new Calendar(el, {
    plugins: [dayGridPlugin, listPlugin],
    initialView: compact ? "listMonth" : "dayGridMonth",
    firstDay: 1,
    locale: "en-GB",
    height: "auto",
    fixedWeekCount: false,
    dayMaxEvents: 2,
    headerToolbar: {
      left: "prev title next",
      center: "",
      right: "today dayGridMonth,listMonth",
    },
    buttonText: { today: "Today", month: "Month", list: "List" },
    views: {
      listMonth: {
        buttonText: "List",
        listDayFormat: { weekday: "long", day: "numeric", month: "short" },
        listDaySideFormat: false,
      },
    },
    noEventsContent: "No competitions found for this month.",
    windowResize() {
      if (compact === small.matches) return;
      compact = small.matches;
      calendar.changeView(compact ? "listMonth" : "dayGridMonth");
    },
    events(info, success, failure) {
      const url = source;
      if (!cached) {
        notice.textContent = "Loading competitions…";
        cached = fetch(url, { credentials: "include" }).then(
          async (response) => {
            if (!response.ok) throw new Error("Unable to load opens");
            const rows = await response.json();
            if (!Array.isArray(rows)) throw new Error("Invalid opens data");
            return rows;
          },
        );
      }
      const pending = cached;
      pending.then(
        (rows) => {
          if (cached === pending) notice.textContent = "";
          success(rows);
        },
        (error) => {
          if (cached === pending) {
            cached = null;
            notice.textContent =
              "Couldn’t load competitions. Refresh the page to retry.";
          }
          failure(error);
        },
      );
    },
    eventDidMount({ event, el }) {
      const state = event.extendedProps.availability;
      el.classList.add(
        state === "Yes"
          ? "open-yes"
          : state === "No"
            ? "open-no"
            : "open-other",
      );
      const text =
        event.title +
        (state === "Yes"
          ? " · Available"
          : state === "No"
            ? " · Unavailable"
            : "");
      el.title = text;
      const link = el.matches("a") ? el : el.querySelector("a");
      if (link) {
        link.setAttribute("aria-label", text);
        if (event.url) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
      }
    },
    eventClick(info) {
      if (!info.event.url) return;
      info.jsEvent.preventDefault();
      if (/^https?:\/\//i.test(info.event.url))
        window.open(info.event.url, "_blank", "noopener,noreferrer");
    },
  });
  calendar.render();
}

export function refreshCalendar(endPointToUse) {
  source = endPointToUse;
  cached = null;
  calendar?.refetchEvents();
}
