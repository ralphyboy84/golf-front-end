import { buildCard, buildCourseProgress } from "../../pages/components";
import {
  getLeaderBoardAPI,
  getUserCoursesComparison,
  getLoggedInUserInfo,
} from "../../pages/api";
import { router } from "../../router";

let viewer;
let comparisonRequest = 0;

document.addEventListener("DOMContentLoaded", () => {
  document.body.addEventListener("click", function (event) {
    if (event.target.closest(".leaderBoardModal")) {
      const row = event.target.closest(".leaderBoardModal");
      const userid = row.getAttribute("data-userid");
      document.getElementById("my_modal_1").showModal();

      loadLeaderBoardModalContent(userid);
    }
  });
});

export async function getLeaderBoard() {
  const [result, info] = await Promise.all([
    getLeaderBoardAPI(),
    getLoggedInUserInfo(),
  ]);

  viewer = info?.username;

  let content = "";

  if (result?.length > 0) {
    content = `
      <h3 class="text-lg font-bold mb-4">
        Scottish Course Leaderboard
      </h3>

      <div class="space-y-4">
    `;

    result.forEach((player, index) => {
      const rank = index + 1;

      const percentage =
        Number(player.totalCourses) > 0
          ? ((player.Total / player.totalCourses) * 100).toFixed(2)
          : "0.00";

      const isCurrentUser =
        !!info?.username &&
        info.username.toLowerCase() === player.userid.toLowerCase();

      const bgColor = isCurrentUser
        ? "bg-blue-50 border-blue-200"
        : "border-transparent";

      const medals = [
        "bg-amber-100 text-amber-800",
        "bg-slate-200 text-slate-700",
        "bg-orange-100 text-orange-800",
      ];

      const rankColor = medals[index] ?? "bg-gray-100 text-gray-600";

      const username = String(player.userid)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll('"', "&quot;");

      content += `
        <div class="relative flex items-center gap-4
          rounded-xl p-3 border
          hover:bg-blue-50
          transition-colors duration-200
          ${bgColor}">

          <!-- Ranking -->

          <div class="flex items-center justify-center
            w-9 h-9 rounded-full
            font-bold text-sm shrink-0
            ${rankColor}">

            ${rank}

          </div>

          <!-- Shared progress component -->

          <div class="flex-1 min-w-0 [overflow-wrap:anywhere]">

            ${buildCourseProgress(
              username,
              player.Total,
              player.totalCourses,
              percentage,
              null,
              null,
              isCurrentUser,
            )}

          </div>

          <!-- View course comparison -->

          <i class="fa-solid fa-chevron-right
            text-gray-400 text-sm"
            aria-hidden="true">
          </i>

          <button
            type="button"
            class="leaderBoardModal absolute inset-0
              rounded-xl cursor-pointer"
            data-userid="${username}"
            aria-label="Compare courses with ${username}"
            aria-haspopup="dialog">
          </button>

        </div>
      `;
    });

    content += `</div>`;
  } else {
    content =
      '<p class="app-copy">There is no leaderboard available currently</p>';
  }

  content += `
  <dialog id="my_modal_1"
    class="modal"
    aria-labelledby="modalHeader">

    <div class="modal-box flex flex-col
      max-h-[85dvh] overflow-hidden p-5">

      <!-- Header -->

      <div class="flex items-center justify-between
        gap-3 mb-4">

        <h3 id="modalHeader"
          class="text-lg font-bold [overflow-wrap:anywhere]">
        </h3>

        <form method="dialog">
          <button
            class="btn btn-sm btn-circle btn-ghost"
            aria-label="Close">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </form>

      </div>

      <!-- Content -->

      <div id="modalContent"
        class="flex flex-col min-h-0">
      </div>

    </div>

  </dialog>
`;

  const app = document.getElementById("app");

  app.innerHTML = buildCard(
    "trumpnew",
    "Leaderboard",
    content,
    "leaderBoardDiv",
    false,
    false,
    false,
    "course",
  );

  // Restore leaderboard comparison after viewing a course
  const { leaderboardReturn: saved, ...remainingState } = history.state ?? {};

  if (saved) {
    history.replaceState(remainingState, "");

    document.getElementById("my_modal_1").showModal();

    await loadLeaderBoardModalContent(saved.userid, saved);
  }
}

async function loadLeaderBoardModalContent(userid, saved = {}) {
  const request = ++comparisonRequest;

  const body = document.getElementById("modalContent");
  const header = document.getElementById("modalHeader");

  const own = !!viewer && viewer.toLowerCase() === userid.toLowerCase();
  const compare = viewer && !own;

  header.textContent = own ? "Your courses" : `Courses played by ${userid}`;

  body.innerHTML = `
    <div class="flex justify-center py-8">
      <span class="loading loading-spinner
        loading-lg text-info">
      </span>
    </div>
  `;

  try {
    const courses = await getUserCoursesComparison(userid);

    if (request !== comparisonRequest) return;

    if (!courses?.length) {
      body.textContent = "No courses recorded yet.";
      return;
    }

    const played = (course) => Number(course.played) === 1;

    const shared = courses.filter(played).length;
    const total = courses.length;

    const percentage = ((shared / total) * 100).toFixed(2);

    body.innerHTML = `

      <!-- Shared progress component -->

      ${
        compare
          ? buildCourseProgress("Courses in common", shared, total, percentage)
          : ""
      }

      <!-- Course count and filters -->

      <div class="my-3 flex items-center
        justify-between gap-2">

        <span id="courseCount"
          class="text-sm text-slate-600"
          role="status">
        </span>

        ${
          compare
            ? `
              <select
                id="courseComparisonFilter"
                class="select select-sm w-40"
                aria-label="Filter courses">

                <option value="all">
                  All courses
                </option>

                <option value="both">
                  Played by both
                </option>

                <option value="new">
                  New to you
                </option>

              </select>
            `
            : ""
        }

      </div>

      <!-- Scrollable course list -->

      <ul id="comparisonCourseList"
        class="min-h-0 overflow-y-auto
          divide-y divide-slate-200
          border-t border-slate-200">
      </ul>
    `;

    const list = document.getElementById("comparisonCourseList");

    const filter = document.getElementById("courseComparisonFilter");

    const count = document.getElementById("courseCount");

    function renderCourses() {
      const filteredCourses = courses.filter((course) => {
        if (filter?.value === "both") {
          return played(course);
        }

        if (filter?.value === "new") {
          return !played(course);
        }

        return true;
      });

      count.textContent =
        `${filteredCourses.length} ` +
        (filteredCourses.length === 1 ? "course" : "courses");

      list.replaceChildren();

      filteredCourses.forEach((course) => {
        const row = document.createElement("li");

        row.className = `
    flex items-center justify-between
    gap-3 py-3 pr-2 text-sm
  `;

        // Course details

        const details = document.createElement("div");

        details.className = `
    flex flex-col items-start
    gap-1 min-w-0
  `;

        const name = document.createElement("span");

        name.className = `
    font-semibold [overflow-wrap:anywhere]
  `;

        name.textContent = course.name;

        details.append(name);

        // Comparison badge

        if (compare) {
          const badge = document.createElement("span");

          const badgeColour = played(course)
            ? "bg-emerald-50 text-emerald-800"
            : "bg-sky-50 text-sky-800";

          badge.className = `
      rounded-full px-2 py-1
      text-xs font-medium
      ${badgeColour}
    `;

          badge.textContent = played(course) ? "Both played" : "New to you";

          details.append(badge);
        }

        row.append(details);

        // View course button

        const button = document.createElement("button");

        button.type = "button";

        button.className = `
    btn btn-sm btn-outline btn-primary
    shrink-0
  `;

        button.innerHTML = `
    View course
    <i class="fa-solid fa-chevron-right text-xs"></i>
  `;

        button.addEventListener("click", () => {
          history.replaceState(
            {
              ...history.state,
              leaderboardReturn: {
                userid,
                filter: filter?.value ?? "all",
                scrollTop: list.scrollTop,
              },
            },
            "",
          );

          document.getElementById("my_modal_1").close();

          router.navigate(`/viewCourse/${encodeURIComponent(course.courseid)}`);
        });

        row.append(button);
        list.append(row);
      });

      list.scrollTop = 0;
    }

    filter?.addEventListener("change", renderCourses);

    // Restore previous filter
    if (filter && saved.filter) {
      filter.value = saved.filter;
    }

    renderCourses();

    // Restore previous scroll position
    list.scrollTop = saved.scrollTop ?? 0;
  } catch (error) {
    if (request === comparisonRequest) {
      body.textContent = "Unable to load courses. Please try again.";
    }
  }
}
