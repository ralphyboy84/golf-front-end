import { getFullCourseList } from "../pages/api";
import { buildCard, getErrorMessage } from "../pages/components";
import TomSelect from "tom-select";
import "tom-select/dist/css/tom-select.css";

export async function courseDirectory() {
  const courses = await getFullCourseList();

  const noCourseAlertMsg = getErrorMessage(
    "noCourseSelectedError",
    "You have not selected a course",
  );

  const content = `
    <input type="hidden" id="days" value="1" />

    <p class="app-copy mb-4">
      Use our course directory to view any golf course in Scotland.
    </p>

    <div class="w-full mb-4">
      <label for="courseDirectoryListSelect" class="block mb-2 font-semibold">
        Courses:
      </label>

      <select id="courseDirectoryListSelect" class="w-full">
        <option value="">Search or select a course...</option>
      </select>
    </div>

    ${noCourseAlertMsg}

    <div class="card-actions justify-center">
      <a id="viewCourse" class="btn btn-primary">View Course</a>
    </div>
  `;

  document.getElementById("app").innerHTML =
    buildCard(
      "dornoch2",
      "Course Directory",
      content,
      "courseDirectoryHeader",
      false,
      false,
      false,
      "course",
    ) + `<div id="resultsDiv" class="pt-4"></div>`;

  const select = document.getElementById("courseDirectoryListSelect");

  Object.entries(courses).forEach(([key, club]) => {
    const option = document.createElement("option");

    option.value = key;
    option.textContent = club.name;

    option.dataset.lat = club.location.lat;
    option.dataset.lon = club.location.lon;

    select.appendChild(option);
  });

  // Initialise searchable dropdown
  const courseSelect = new TomSelect(select, {
    create: false,
    maxOptions: null,
    maxItems: 1,
    openOnFocus: true,
    highlight: true,
    placeholder: "Search or select a course...",
    searchField: ["text"],
    sortField: {
      field: "text",
      direction: "asc",
    },
    plugins: ["dropdown_input", "clear_button"],
    render: {
      no_results: function () {
        return `
          <div class="p-3 text-gray-500">
            No courses found
          </div>
        `;
      },
    },
    onChange: function (value) {
      history.replaceState(
        {
          ...history.state,
          selectedDirectoryCourse: value,
        },
        "",
      );
    },
  });

  const previousCourse = history.state?.selectedDirectoryCourse;

  if (previousCourse && courseSelect.options[previousCourse]) {
    courseSelect.setValue(previousCourse, true);
  }
}
