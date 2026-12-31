import { buildCard } from "./components";
import { getFullCourseList } from "./api";

function ralphAge(today = new Date()) {
  const [day, month, year] = today
    .toLocaleDateString("en-GB", { timeZone: "Europe/London" })
    .split("/")
    .map(Number);
  const beforeBirthday = month < 6 || (month === 6 && day < 27);
  return year - 1984 - (beforeBirthday ? 1 : 0);
}

export function aboutMe() {
  const app = document.getElementById("app");
  const content = `
    <article class="grid md:grid-cols-[minmax(0,1fr)_30%] gap-6 lg:gap-10 items-start">
      <figure class="md:col-start-2 md:row-start-1 flex flex-col items-center gap-3">
        <div class="relative grid place-items-center overflow-hidden rounded-full md:rounded-2xl w-32 aspect-square md:w-full md:aspect-[4/5] bg-gradient-to-br from-sky-100 via-sky-50 to-violet-100 ring-1 ring-sky-100">
          <span class="text-sky-800 text-4xl md:text-6xl font-bold tracking-tight" aria-hidden="true">RW</span>
        </div>
        <figcaption class="text-sm text-slate-600 font-medium">
          <i class="fa-solid fa-location-dot text-sky-600 mr-1" aria-hidden="true"></i>
          Carnoustie, Scotland
        </figcaption>
      </figure>

      <div class="flex flex-col gap-4 md:row-start-1 md:col-start-1">
        <h2 class="text-2xl md:text-3xl font-bold tracking-tight">
          <span class="bg-gradient-to-r from-sky-600 to-purple-600 bg-clip-text text-transparent">Hi, I’m Ralph.</span>
        </h2>
        <p class="app-copy">I’m a ${ralphAge()}-year-old golfer from Carnoustie, on the east coast of Scotland.</p>
        <p class="app-copy">I spent much of my youth caddying on the links at Carnoustie. You get to know someone pretty well in four hours on a golf course, and over the years I met thousands of golfers from all over the world.</p>
        <p class="app-copy">I didn’t realise it at the time, but those walks round Carnoustie planted the seed for TeeTime Scotland.</p>

        <h2 class="text-xl md:text-2xl font-bold tracking-tight text-slate-900 mt-2">Where are you playing tomorrow?</h2>
        <p class="app-copy">We’re rightly proud to call Scotland the Home of Golf. Mind you, when I see some of the green fees these days, I do wonder if we’re in danger of becoming the home of rich man’s golf.</p>
        <p class="app-copy">I’d be the last person to put you off playing Carnoustie. But if you’ve come all this way, I’d love you to know what else is just up the road. You might find a wee nine-holer you can squeeze in before tea, or an open competition that gets you onto a course you thought was out of reach.</p>
        <p class="app-copy">That’s why I built TeeTime Scotland. I wanted to make it easier to work out where to play, how to book and what else is nearby, without spending half your evening jumping from one club website to the next.</p>
      </div>
    </article>

    <aside data-booking hidden class="mt-4 rounded-2xl border border-sky-100 bg-sky-50 p-5 md:p-6">
      <h2 class="font-bold text-sky-800 text-lg mb-1">Did you know?</h2>
      <p class="app-copy"></p>
    </aside>
    <div class="flex flex-col sm:flex-row sm:flex-wrap gap-3 mt-4">
      <a href="/courseDirectory" data-navigo class="btn bg-sky-600 hover:bg-sky-700 text-white border-none rounded-xl px-6 shadow-sm">
        <i class="fa-solid fa-flag" aria-hidden="true"></i>Explore Courses
      </a>
      <a href="/openSearcher" data-navigo class="btn btn-outline border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl px-6">
        <i class="fa-regular fa-calendar" aria-hidden="true"></i>Find Open Competitions
      </a>
    </div>`;

  app.innerHTML = buildCard(
    "carnoustie",
    "About Me",
    content,
    "aboutMePage",
    false,
    false,
    false,
    "course",
    { location: "Carnoustie Golf Links", courseId: "carnoustie" },
  );
  window.scrollTo({ top: 0, behavior: "instant" });
  const root = document.getElementById("aboutMePage");
  const photo = new Image();
  photo.alt = "Ralph Wardlaw";
  photo.className =
    "absolute inset-0 h-full w-full object-cover object-[center_30%]";
  photo.onload = () => root.querySelector("figure div").replaceChildren(photo);
  photo.src = "/images/ralph.jpg";
  loadStats(root);
}

async function loadStats(root) {
  try {
    const courses = Object.entries(await getFullCourseList()).filter(
      ([, course]) => course.onlineBooking === "Yes",
    );
    if (!root.isConnected || !courses.length) return;

    // Multi-course clubs share a clubId. Zero means no club ID was assigned.
    const clubs = new Set(
      courses.map(([id, course]) => {
        const clubId = String(course.clubId ?? "").trim();
        return clubId && clubId !== "0" ? clubId : `course-${id}`;
      }),
    );

    const box = root.querySelector("[data-booking]");
    box.querySelector("p").textContent =
      `${clubs.size} clubs in the TeeTime Scotland directory offer online booking across ${courses.length} courses.`;
    box.hidden = false;
  } catch {
    // The biography and age are still available offline.
  }
}
