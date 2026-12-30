export function buildCardRow(icon, titleText, subText, button) {
  let buttonHtml = "";

  if (button) {
    buttonHtml = `
    <div class="flex flex-col">${button}</div>
    `;
  }

  return `
  <div class="flex items-center justify-between p-3 space-x-3">
    <!-- Left side: icon + text -->
    <div class="flex items-center space-x-3 p-3">
      <!-- Icon -->
      <div class="flex-shrink-0">${icon}</div>
      <!-- Text Column -->
      <div class="flex flex-col">
        <span class="font-semibold text-gray-900">${titleText}</span>
        <span class="text-sm text-gray-600">${subText}</span>
      </div>
    </div>

    <!-- Right side: button -->
    ${buttonHtml}
  </div>
  `;
}

export function buildSideCardRow(icon, titleText, subText) {
  return `
  <div class="flex flex-1 items-center justify-between space-x-3">
    <!-- Left side: icon + text -->
    <div class="flex items-center space-x-3 p-1">
      <!-- Icon -->
      <div class="flex-shrink-0">${icon}</div>
      <!-- Text Column -->
      <div class="flex flex-col">
        <span class="font-semibold text-gray-900">${titleText}</span>
        <span class="text-sm text-gray-600">${subText}</span>
      </div>
    </div>
  </div>
  `;
}

export function buildSideCard(
  img,
  header,
  content,
  headerIcon,
  ralphRecommends,
) {
  let imgString = `<img src="/images/test1.jpg" alt="stock" class="h-full object-cover w-full block" />`;

  if (img) {
    imgString = `<img src="/images/${img}.jpg" alt="${img}" class="h-full object-cover w-full block" />`;
  }

  let headerIconString = "";

  if (headerIcon) {
    headerIconString = headerIcon;
  }

  let ralphRecommendsString = "";

  if (ralphRecommends == 1) {
    ralphRecommendsString = `
    <div class="absolute bottom-2 left-2 z-10 w-max h-fit inset-auto">
      <span class="badge badge-success border-none whitespace-nowrap">
        <i class="fa-solid fa-star"></i>Ralph Recommends
      </span>
    </div>
    `;
  }

  return `
  <div class="card card-side bg-base-100 shadow-sm mb-4 w-full h-full hidden md:flex">
    <figure class="w-1/3 relative h-full block">
      ${imgString}
      ${ralphRecommendsString}
    </figure>
    <div class="card-body w-2/3">
      <div class="flex justify-between items-center">
        <h5 class="card-title mb-2.5 text-gray-900">${header}</h5>
        ${headerIconString}
      </div>
      ${content}
    </div>
  </div>
  `;
}

export function buildCardMobile(
  img,
  header,
  content,
  headerIcon,
  ralphRecommends,
) {
  let ralphRecommendsString = "";

  if (ralphRecommends == 1) {
    ralphRecommendsString = `
    <div class="absolute bottom-2 left-2 z-10 w-max h-fit inset-auto">
      <span class="badge badge-success border-none whitespace-nowrap">
        <i class="fa-solid fa-star"></i>Ralph Recommends
      </span>
    </div>
    `;
  }

  let imgString = "";

  if (img) {
    imgString = `<figure class="relative"><img src="/images/${img}.jpg" alt="${img}" />${ralphRecommendsString}</figure>`;
  }

  let headerIconString = "";

  if (headerIcon) {
    headerIconString = headerIcon;
  }

  return `
  <div class="flex justify-center mb-6 block md:hidden">
    <div class="card w-full xl:max-w-7xl bg-base-100 border border-base-300 rounded-xl text-gray-900">
      ${imgString}
      <div class="card-body">
        <div class="flex justify-between items-center">
          <h5 class="card-title mb-2.5 text-gray-900">${header}</h5>
          ${headerIconString}
        </div>
        ${content}
      </div>
    </div>
  </div>
  `;
}

export function buildCard(
  img,
  header,
  content,
  id,
  additionalClass,
  badges,
  headerIcon,
  variant = "default",
  imageLocation = null,
) {
  let idToUse = "";
  let additionalClassToUse = "";
  let badgeString = "";
  let imgString = "";
  let headerString = "";
  let imageLocationString = "";

  const isCourse = variant === "course";
  const isHomeHero = isCourse && id === "homePage" && !!imageLocation;
  const headerIconString = headerIcon || "";

  if (badges) {
    badgeString = `
      <div class="flex flex-wrap gap-2 mb-2.5">
        ${badges}
      </div>
    `;
  }

  if (id && id !== "undefined") {
    idToUse = ` id="${id}"`;
  }

  if (additionalClass && additionalClass !== "undefined") {
    additionalClassToUse = ` ${additionalClass}`;
  }

  // Optional photograph location
  if (imageLocation) {
    imageLocationString = `
    <a href="/viewCourse/${imageLocation.courseId}"
      data-navigo
      class="flex items-center gap-2
        ${isHomeHero ? "max-md:absolute max-md:top-4 max-md:right-4 max-md:bg-black/55" : ""}
        w-fit shrink-0
        rounded-lg bg-black/35
        px-3 py-1.5
        text-xs md:text-sm
        font-medium text-white/90
        backdrop-blur-sm
        border border-white/15
        shadow-sm
        hover:bg-black/60
        hover:border-white/40
        hover:text-white
        hover:scale-105
        transition-all duration-200
        cursor-pointer">

      <i class="fa-solid fa-location-dot text-sky-300"
         aria-hidden="true"></i>

      ${imageLocation.location}

      <i class="fa-solid fa-chevron-right text-xs text-white/70"
         aria-hidden="true"></i>

    </a>
  `;
  }

  if (img) {
    const filename = /\.(jpg|jpeg|png|webp|svg|gif|avif)$/i.test(img)
      ? img
      : `${img}.jpg`;

    const imageAlt = (imageLocation?.location || header)
      .replace(/<[^>]*>/g, "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;");

    if (isCourse) {
      imgString = `
        <div class="relative overflow-hidden rounded-t-2xl">

          <!-- Course photograph -->

          <img
            src="/images/${filename}"
            alt="${imageAlt}"
            class="block w-full h-56 md:h-80 lg:h-96
              object-cover object-center"
          />

          <!-- Gradient overlay -->

          <div class="absolute inset-0
            bg-linear-to-t from-black/75
            via-black/10 to-transparent
            pointer-events-none">
          </div>

          <!-- Course name and photograph location -->

          <div class="absolute bottom-0 left-0 right-0
            ${isHomeHero ? "max-md:top-0 max-md:justify-end" : ""}
            p-5 md:p-8
            flex flex-col gap-3
            md:flex-row md:items-end md:justify-between">

            <h1 class="text-3xl md:text-4xl lg:text-5xl
              font-bold tracking-tight text-white
              drop-shadow-lg">
              ${header}
            </h1>

            ${imageLocationString}

          </div>

          <!-- Played indicator -->

          ${
            headerIconString
              ? `
                <div class="absolute top-4 right-4
                  md:top-6 md:right-6
                  bg-white/90 backdrop-blur-sm
                  rounded-full shadow-md p-3
                  flex items-center justify-center
                  hover:bg-white hover:scale-105
                  transition-all duration-200">
                  ${headerIconString}
                </div>
              `
              : ""
          }

        </div>
      `;
    } else {
      // Existing image behaviour for all other cards

      let size = "";

      if (filename === "PNG/03-full-compact.png") {
        size = "class='w-56 md:w-72 lg:w-80 h-auto'";
      }

      imgString = `
        <figure>
          <img src="/images/${filename}" alt="${img}" ${size}/>
        </figure>
      `;
    }
  }

  // Course profiles without a photograph

  if (isCourse && !img) {
    headerString = `
      <div class="flex justify-between items-center gap-4 mb-3">

        <h1 class="text-3xl md:text-4xl font-bold
          tracking-tight text-gray-900">
          ${header}
        </h1>

        ${headerIconString}

      </div>
    `;
  } else if (!isCourse) {
    // Existing header behaviour for all other cards

    headerString = `
      <div class="flex justify-between items-center">
        <h5 class="card-title mb-2.5 text-gray-900">
          ${header}
        </h5>
        ${headerIconString}
      </div>
    `;
  }

  const cardStyle = isCourse ? "rounded-2xl shadow-sm" : "rounded-xl";

  const bodyStyle = isCourse ? "card-body p-5 md:p-8" : "card-body";

  return `
    <div class="flex justify-center mb-6">

      <div${idToUse}
        class="card w-full xl:max-w-7xl bg-base-100
          border border-base-300 text-gray-900
          ${cardStyle}${additionalClassToUse}">

        ${imgString}

        <div class="${bodyStyle}">

          ${headerString}

          ${badgeString}

          ${content}

        </div>

      </div>

    </div>
  `;
}

export function getErrorMessage(id, message) {
  return `
  <div id='${id}' role="alert" class="alert alert-error hidden">
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    <span>${message}</span>
  </div>
  `;
}

export function getSuccessMessage(id, message) {
  return `
  <div id='${id}' role="alert" class="alert alert-success hidden">
    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    <span>${message}</span>
  </div>
  `;
}

export function getModal() {
  return `
    <dialog id="my_modal_1"
            class="modal backdrop-blur-sm"
            aria-labelledby="modalHeader">

      <div class="modal-box w-11/12 max-w-lg
                  rounded-2xl bg-white
                  shadow-2xl p-6 md:p-8">

        <!-- Header -->

        <div class="flex items-center justify-between gap-4 mb-5">

          <h3 id="modalHeader"
              class="text-xl md:text-2xl font-bold
                     tracking-tight text-slate-800">
          </h3>

          <form method="dialog">
            <button class="btn btn-sm btn-circle btn-ghost
                           text-slate-400 hover:text-slate-700"
                    aria-label="Close">
              <i class="fa-solid fa-xmark text-lg"
                 aria-hidden="true"></i>
            </button>
          </form>

        </div>

        <!-- Content -->

        <div id="modalContent"
             class="text-base leading-relaxed text-slate-600">
        </div>

        <!-- Footer -->

        <div class="modal-action mt-6">
          <form method="dialog">
            <button class="btn bg-sky-600 hover:bg-sky-700
                           border-none text-white rounded-xl
                           px-6 shadow-sm">
              Close
            </button>
          </form>
        </div>

      </div>

      <!-- Click outside to close -->

      <form method="dialog" class="modal-backdrop">
        <button>Close</button>
      </form>

    </dialog>
  `;
}

export function getTop100CourseSelect() {
  return `
  <div class="w-full">Top 100 Course:</div>
  <div class="w-full">
    <select id='top100Filter' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
      <option value='Yes'>Yes</option>
      <option value='No'>No</option>
    </select>
  </div>
  `;
}

export function get9HoleCourseSelect() {
  return `
  <div class="w-full">9 Hole Course:</div>
  <div class="w-full">
    <select id='nineHoleFilter' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
      <option value='Yes'>Yes</option>
      <option value='No'>No</option>
    </select>
  </div>
  `;
}

export function getRalphRecommendsSelect() {
  return `
  <div class="w-full">Ralph Recommends:</div>
  <div class="w-full">
    <select id='ralphRecommends' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
      <option value='Yes'>Yes</option>
      <option value='No'>No</option>
    </select>
  </div>
  `;
}

export function getLinksCourseSelect() {
  return `
  <div class="w-full">Links Courses:</div>
  <div class="w-full">
    <select id='linksCourses' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
      <option value='Yes'>Yes</option>
      <option value='No'>No</option>
    </select>
  </div>
  `;
}

export function getYouHavePlayedSelect() {
  return `
  <div class="w-full">You've Played:</div>
  <div class="w-full">
    <select id='played' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
      <option value='Yes'>Yes</option>
      <option value='No'>No</option>
    </select>
  </div>
  `;
}

export function getCourseCategorySelect() {
  return `
  <div class="w-full">Category:</div>
  <div class="w-full">
    <select id='mapCourseCategory' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
      <option value="a">A</option>
      <option value="b">B</option>
      <option value="c">C</option>
      <option value="d">D</option>
    </select>
  </div>
  `;
}

export function getRegionSelect() {
  return `
  <div class="w-full">Region:</div>
  <div class="w-full">
    <select id='mapRegionFilter' class="select w-full appearance-none bg-gray-50 text-gray-900">
      <option value='' selected>Select...</option>
    </select>
  </div>
  `;
}

export function getUseYourLocation(id) {
  return `
  <div class="w-full">Use Your Location:</div>
  <div class="w-full"><input id="${id}" type="checkbox" class="toggle toggle-primary" /></div>
  `;
}

export function getMilesSlider(id, classToUse) {
  return `
  <div id='${id}_1' class="w-full ${classToUse}">How Many Miles From You:</div>
  <div id='${id}_2' class="w-full ${classToUse}">
    <input id="openRange" type="range" min="20000" max="100000" value="0" class="range range-primary w-full" step="20000" />
    <div class="flex justify-between px-2.5 mt-2 text-sm">
      <span>|</span>
      <span>|</span>
      <span>|</span>
      <span>|</span>
      <span>|</span>
    </div>
    <div class="flex justify-between px-2.5 mt-2 text-sm">
      <span>20</span>
      <span>40</span>
      <span>60</span>
      <span>80</span>
      <span>100</span>
    </div>
  </div>
  `;
}

export function buildCourseProgress(
  name,
  played,
  total,
  percentage,
  type = null,
  id = null,
  isCurrentUser = false,
) {
  const filterAttributes = type
    ? `data-type="${type}" data-value="${id}" class="filterProgressMap"`
    : "";

  return `
    <div ${filterAttributes}>

      <div class="flex flex-col gap-1 mb-1
        sm:flex-row sm:justify-between sm:items-center">

        <span class="font-semibold flex items-center gap-2">
          ${name}

          ${
            isCurrentUser
              ? `<span class="bg-blue-100 text-blue-800
                  text-xs font-semibold px-2 py-0.5
                  rounded-full">
                  You
                </span>`
              : ""
          }
        </span>

        <span class="text-sm shrink-0">
          ${played}/${total} played

          <span class="font-bold ml-2">
            ${percentage}%
          </span>
        </span>

      </div>

      <progress
        class="progress ${
          Number(percentage) === 100 ? "progress-success" : "progress-info"
        } w-full"
        value="${percentage}"
        max="100"
        aria-label="${name} completion">
      </progress>

    </div>
  `;
}
