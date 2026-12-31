import { router } from "../../router";
import { images } from "../../pages/courseGallery/courseVariables";
import { viewCourseGallery } from "../../pages/courseGallery/courseGallery";
import {
  getNearbyCourses,
  getOpensForCourse,
  getSelectedVenuesTravelTime,
} from "../../pages/api";
import { formatDateToDMY, formatTravelTime } from "../../pages/dateFunctions";
import { getLoadingDiv } from "../../pages/loadingDiv";

document.addEventListener("DOMContentLoaded", () => {
  document.body.addEventListener("click", function (event) {
    if (event.target.closest(".cdModal")) {
      const button = event.target.closest(".cdModal");
      document.getElementById("my_modal_1").showModal();

      loadModalContent(button);
    }
  });
});

let modalRequest = 0;

async function loadModalContent(button) {
  const request = ++modalRequest;
  const dialog = document.getElementById("my_modal_1");
  const toShow = button.getAttribute("data-toShow");

  let header = "TBC";
  let content = "TBC";

  if (toShow == "top100") {
    header = `
    <span class="flex items-center gap-3">

      <span class="flex items-center justify-center
                  w-11 h-11 rounded-xl
                  bg-amber-50 border border-amber-200">
        <i class="fa-solid fa-trophy text-amber-500 text-xl"
          aria-hidden="true"></i>
      </span>

      Scotland's Top 100

    </span>
  `;

    content = `
    <div class="space-y-4">

      <p class="font-bold text-amber-700">
        Among Scotland's finest.
      </p>

      <p>
        This course features in multiple published rankings
        of Scotland's Top 100 golf courses.
      </p>

      <p>
        From world-renowned championship links to lesser-known
        gems, these courses represent some of the very best
        golf Scotland has to offer.
      </p>

    </div>
  `;
  } else if (toShow == "nineHoler") {
    header = "9 Holes";
    content = "This course only has 9 holes, or in some cases, even less!";
  } else if (toShow == "region") {
    header = "Region";

    const region = button.getAttribute("data-region");

    if (region == "fife") {
      content =
        'Fife is globally revered as the "Home of Golf" a title anchored by the historic town of St Andrews. For over 600 years, the game has evolved on these coastal links, with the Old Course serving as the sport\'s ultimate pilgrimage site. Beyond this iconic centerpiece, the "Kingdom" boasts a dense concentration of over 44 world-class courses, ranging from the rugged, cliffside beauty of Kingsbarns and Dumbarnie Links to the quirky charm of Crail and Elie.<br /><br />The region offers a diverse golfing landscape where traditional links meet lush inland parklands like Ladybank. Whether you are navigating the famous Swilcan Bridge or playing a hidden gem in the East Neuk, golf in Fife is more than just a sport; it is a deep immersion into the heritage, rules, and very soul of the game.';
    } else if (region == "angus") {
      content = `Angus, Scotland, is a premier golfing destination, offering a diverse collection of over 30 courses ranging from rugged coastal links to scenic inland parklands. At its heart lies the legendary Carnoustie Golf Links, widely regarded as "Golf’s Greatest Test." Its Championship Course has hosted The Open eight times and is notorious for the Barry Burn, which creates a dramatic finish on the closing holes.<br /><br />Beyond Carnoustie, the region boasts incredible heritage. Montrose Golf Links features the 1562 Course, the fifth oldest in the world, while Panmure Golf Club—where Ben Hogan famously practiced before his 1953 Open victory—offers a world-class heathland experience. Other notable gems include the historic Monifieth Medal, the sea-side Arbroath Golf Links, and the inland beauty of Forfar, the world's first course designed with 18 holes from its inception. Whether you are seeking championship challenges or hidden gems, Angus provides an authentic Scottish golfing experience steeped in history.`;
    }
  } else if (toShow == "category") {
    header = "Course Category";

    const category = button.getAttribute("data-category");

    if (category == "a") {
      content = `Category A - these are the heavyweights of the "Open Rota"—the elite selection of courses that have hosted the world's oldest major. This category is dominated by legends like the Old Course at St Andrews, Muirfield, Royal Troon, Carnoustie, and Turnberry (Ailsa). Playing here is a pilgrimage. These links are defined by their immense historical gravity, brutal bunkers, and the unpredictable coastal winds that have broken the world's best players. They are impeccably maintained, expensive to play, and offer a "bucket list" experience that transcends the sport itself.`;
    } else if (category == "b") {
      content = `Category B contains courses ranking roughly 20–50 are the "hidden" giants that often rival Category A in quality, if not in Open history. This tier includes the legendary Nairn, the stunning modern masterpiece Dundonald, and the quirky, brilliant Brora. You will also find St Andrews Jubilee and Panmure here. These courses are frequently rated among the world's best. They offer world-class layouts and breathtaking scenery but lack the "Major" hosting status, often making them slightly more accessible—though no less challenging or visually spectacular.`;
    } else if (category == "c") {
      content = `Ranking from 50–100, Category C represents the backbone of high-quality Scottish golf. It features storied names like Golspie, Irvine, and Gullane No. 2, alongside inland gems like Downfield or the Landsdown at Blairgowrie. These courses provide a premier experience with professional-grade conditioning but without the premium price tag of the top 20. They often possess more "character" and unique local quirks, offering a truer sense of the Scottish club atmosphere. For many regular visitors, Category C provides the best balance of value and championship-level play.`;
    } else if (category == "d") {
      content = `Category D encompasses hundreds of "hidden gems" and local municipal courses that represent the true soul of Scottish golf. From the nine-hole clifftop beauty of Anstruther to historic town links like Cullen or Reay, these are the courses where the locals play. They are affordable, welcoming, and often situated on naturally stunning land that hasn't been over-engineered. While they may lack the global fame of a St Andrews, they offer a fast-paced, authentic, and "raw" version of the game that is increasingly rare elsewhere in the world.`;
    }
  } else if (toShow == "courseType") {
    header = "Course Type";

    const courseType = button.getAttribute("data-courseType");

    if (courseType == "Links") {
      content = `Links golf is the game in its purest, most primordial form. Derived from the Scots word hlinc, it refers to the "link" of sandy, undulating land connecting the sea to arable farmland. These courses are defined by treeless landscapes, fescue grasses, and deep pot bunkers carved by coastal winds. Unlike the aerial "target golf" common in America, links play requires a ground-game strategy. Players must use the natural contours of the earth, often bumping and running the ball to account for firm turf and the unpredictable, whistling "haar" or gale-force winds.<br /><br />The challenge is organic; every hollow and ridge can deflect a perfectly struck shot, requiring immense creativity and patience. It is a raw battle against the elements, where the luck of the bounce is just as significant as the swing itself.`;
    } else if (courseType == "Inland") {
      content = `In Scotland, non-links golf—often referred to as inland golf—is primarily divided into three distinct styles: Parkland, Heathland, and Moorland.<br /><br />Parkland courses are lush, manicured, and framed by mature trees, resembling a grand estate or public park. They prize accuracy over power, requiring players to navigate narrow, tree-lined corridors and man-made water hazards. Heathland courses (like Blairgowrie) offer a "best of both worlds" experience; they are inland but feature the sandy soil, firm turf, and rugged gorse or purple heather typically associated with links. Finally, Moorland courses (such as the King's Course at Gleneagles) are situated on higher, peaty ground, offering dramatic elevation changes and sweeping vistas across the Scottish wilderness.<br /><br />Unlike the unpredictable bounces of the coast, inland courses reward high, soft shots and traditional "target" play, providing a more sheltered, serene encounter with the Scottish countryside.`;
    }
  } else if (toShow == "gallery") {
    const courseid = button.getAttribute("data-courseid");

    header = "Gallery";
    content = viewCourseGallery(courseid, images);
  } else if (toShow == "ralphRecommends") {
    const courseid = button.getAttribute("data-courseid");

    header = `
    <span class="flex items-center gap-3">

      <span class="flex items-center justify-center
                  w-11 h-11 rounded-xl
                  bg-sky-50 border border-sky-200">
        <i class="fa-solid fa-star text-sky-600 text-xl"
          aria-hidden="true"></i>
      </span>

      Ralph Recommends

    </span>
  `;

    content = `
      <div class="space-y-4">

        <p class="font-bold text-sky-700">
          Personally played. Personally recommended.
        </p>

        <p>
          Having played hundreds of golf courses across Scotland,
          these are the ones that have left a lasting impression
          on me.
        </p>

        <p>
          Whether it's the scenery, the layout, the welcome or
          simply the experience, they're courses I'd happily
          recommend to any golfer.
        </p>

        <p class="font-semibold italic text-slate-700">
          — Ralph
        </p>

      </div>
    `;
  } else if (toShow == "opens") {
    const courseid = button.getAttribute("data-courseid");

    document.getElementById("modalContent").innerHTML =
      "Please wait.... loading....";

    const opens = await getOpensForCourse(courseid);

    content = `
    <div class="flex flex-col items-center text-center py-8">

      <div class="flex items-center justify-center
                  w-16 h-16 rounded-full bg-slate-100 mb-4">
        <i class="fa-regular fa-calendar-xmark
                  text-2xl text-slate-400"
           aria-hidden="true"></i>
      </div>

      <h4 class="font-semibold text-slate-800">
        No upcoming opens
      </h4>

      <p class="app-copy mt-2">
        There are currently no open competitions
        listed for this course.
      </p>

    </div>
  `;

    if (opens.length > 0) {
      content = `
    <div class="mb-4 flex items-center gap-2">
      <span class="badge bg-sky-50 text-sky-700
                   border-sky-200 font-semibold">
        ${opens.length}
      </span>

      <span class="text-sm font-medium text-slate-500">
        ${opens.length === 1 ? "Competition" : "Competitions"} available
      </span>
    </div>

    <div class="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
  `;

      for (const open of opens) {
        const openName = getUrl(open);

        const [day, month, year] = formatDateToDMY(open.date).split("/");
        const date = new Date(Number(year), Number(month) - 1, Number(day));

        const monthName = date.toLocaleDateString("en-GB", {
          month: "short",
        });

        const fullDate = date.toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });

        content += `
      <div class="flex items-center gap-4
                  rounded-xl border border-slate-200
                  bg-white p-3
                  hover:bg-sky-50/50
                  hover:border-sky-200
                  transition-colors duration-200">

        <!-- Calendar date -->

        <div class="flex flex-col items-center justify-center
                    w-14 h-16 shrink-0
                    rounded-xl bg-sky-50
                    border border-sky-100">

          <span class="text-2xl font-bold leading-none text-sky-700">
            ${day}
          </span>

          <span class="mt-1 text-xs font-bold uppercase
                       tracking-wider text-sky-600">
            ${monthName}
          </span>

        </div>

        <!-- Competition details -->

        <div class="flex flex-col gap-1 min-w-0 flex-1">

          <div class="font-semibold text-slate-800
                      leading-tight text-sm md:text-base
                      [&_a]:hover:text-sky-600">
            ${openName}
          </div>

          <div class="text-xs md:text-sm text-slate-500">
            ${fullDate}
          </div>

        </div>

      </div>
    `;
      }

      content += `</div>`;
    }

    header = document.getElementById("modalHeader").innerHTML = `
      <span class="flex items-center gap-3">

        <span class="flex items-center justify-center
                    w-11 h-11 rounded-xl
                    bg-sky-50 border border-sky-200">
          <i class="fa-regular fa-calendar-days text-sky-600 text-xl"
            aria-hidden="true"></i>
        </span>

        Upcoming Opens

      </span>
    `;
  } else if (toShow === "nearbyCourses") {
    const { nearbyReturn, ...rest } = history.state ?? {};
    const courseId = button.dataset.courseid;
    const saved = nearbyReturn?.courseId === courseId ? nearbyReturn : null;
    if (saved) history.replaceState(rest, "");
    const body = dialog.querySelector("#modalContent");
    dialog.querySelector("#modalHeader").innerHTML = `
      <span class="flex items-center gap-3">
        <span class="flex items-center justify-center shrink-0 w-11 h-11 rounded-xl
                     bg-emerald-50 border border-emerald-200">
          <i class="fa-solid fa-location-dot text-emerald-600 text-xl" aria-hidden="true"></i>
        </span>
        Nearby Courses
      </span>`;
    body.innerHTML = `<p role="status" class="flex items-center gap-2">
      <span class="loading loading-spinner loading-sm text-sky-600"></span>
      Finding nearby courses…
    </p>`;

    try {
      const courses = await getNearbyCourses(button.dataset.courseid);
      if (request !== modalRequest || !dialog.open) return;
      renderNearbyCourses(dialog, body, courses, courseId, saved);
    } catch {
      if (request !== modalRequest || !dialog.open) return;
      body.innerHTML = `<p role="alert">We couldn’t load nearby courses.</p>
        <button type="button" class="btn btn-sm mt-3 rounded-xl">Try again</button>`;
      body.querySelector("button").onclick = () => loadModalContent(button);
    }
    return;
  } else if (toShow == "travelTime") {
    const courseid = button.getAttribute("data-courseid");

    header = `
  <span class="flex items-center gap-3">

    <span class="flex items-center justify-center
                 w-11 h-11 rounded-xl
                 bg-emerald-50 border border-emerald-200">
      <i class="fa-solid fa-car-side text-emerald-600 text-xl"
         aria-hidden="true"></i>
    </span>

    Travel Times

  </span>
`;

    const travelTime = Object.values(
      (await getSelectedVenuesTravelTime(courseid)) ?? {},
    );

    content = `
  <p class="app-copy mb-5">
    Estimated driving times to selected golf courses.
  </p>

  <div class="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
`;

    for (const venue of travelTime) {
      content += `
    <div class="flex items-center gap-3
                rounded-xl border border-slate-200
                bg-white p-3
                hover:bg-emerald-50/50
                hover:border-emerald-200
                transition-colors duration-200">

      <!-- Location icon -->

      <div class="flex items-center justify-center
                  w-11 h-11 shrink-0
                  rounded-xl bg-emerald-50
                  border border-emerald-100">

        <i class="fa-solid fa-location-dot
                  text-emerald-600 text-lg"
           aria-hidden="true"></i>

      </div>

      <!-- Course details -->

      <div class="flex flex-col gap-1 min-w-0 flex-1">

        <span class="font-semibold text-slate-800
                     leading-tight text-sm md:text-base">
          ${venue.name}
        </span>

        <span class="flex items-center gap-2
                     text-xs md:text-sm text-slate-500">

          <i class="fa-solid fa-road text-slate-400"
             aria-hidden="true"></i>

          ${venue.distance} miles

        </span>

      </div>

      <!-- Journey time -->

      <div class="flex items-center gap-1.5
                  shrink-0 rounded-lg
                  bg-emerald-50 border border-emerald-100
                  px-2.5 py-2
                  text-xs md:text-sm font-semibold
                  text-emerald-700">

        <i class="fa-regular fa-clock"
           aria-hidden="true"></i>

        ${formatTravelTime(venue.duration)}

      </div>

    </div>
  `;
    }

    if (travelTime.length === 0) {
      content += `
    <p class="app-copy py-6 text-center">
      No travel times are currently available.
    </p>
  `;
    }

    content += `
    </div>

    <div class="flex items-start gap-2 mt-5
                text-xs text-slate-400 leading-relaxed">

      <i class="fa-solid fa-circle-info mt-0.5"
        aria-hidden="true"></i>

      <span>
        Journey times are approximate and may vary depending
        on traffic and road conditions.
      </span>

    </div>
  `;
  }

  if (request !== modalRequest || !dialog.open || !dialog.isConnected) return;
  document.getElementById("modalHeader").innerHTML = header;
  document.getElementById("modalContent").innerHTML = content;
}

function getUrl(opens) {
  if (opens.openBookingSystem == "brs") {
    return `<a href="https://visitors.brsgolf.com/${opens.brsDomain}#/open-competitions/${opens.openid}/teesheet" target="_blank">${opens.name}</a>`;
  } else if (opens.openBookingSystem == "clubv1") {
    return `<a href="https://howdidido-whs.clubv1.com/hdidbooking/open?token=${opens.token}&cid=${opens.openid}" target="_blank">${opens.name}</a>`;
  }

  return opens.name;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function renderNearbyCourses(dialog, body, courses, courseId, saved) {
  if (!Array.isArray(courses)) throw new Error("Unexpected nearby courses");
  if (!courses.length) {
    body.textContent =
      "We don’t have nearby driving distances for this course yet.";
    return;
  }

  body.innerHTML = `
    <p class="text-sm text-slate-500 mb-4">Nearest by road · Estimated driving times</p>
    <ol class="space-y-2 max-h-[60vh] overflow-y-auto pr-1"></ol>`;
  const list = body.querySelector("ol");
  for (const course of courses) {
    const item = document.createElement("li");
    item.className =
      "flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5";
    item.innerHTML = `
      <div class="flex-1 min-w-[8rem]">
        <h4 class="text-sm md:text-base font-semibold leading-tight text-slate-800 break-words"></h4>
        <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:text-sm text-slate-500">
          <span class="inline-flex items-center gap-1.5">
            <i class="fa-solid fa-road text-slate-400" aria-hidden="true"></i>
            <span data-distance></span>
          </span>
          <span class="inline-flex items-center gap-1.5 text-emerald-700">
            <i class="fa-regular fa-clock" aria-hidden="true"></i>
            <span data-time></span>
          </span>
        </div>
      </div>
      <button type="button" class="btn btn-sm h-10 rounded-xl border-none bg-sky-600 hover:bg-sky-700 text-white shadow-sm">
        View Course
      </button>`;
    item.querySelector("h4").textContent = course.name;
    item.querySelector("[data-distance]").textContent = course.sameLocation
      ? "Same location"
      : course.distance === 0
        ? "Under 1 mile"
        : `${course.distance} ${course.distance === 1 ? "mile" : "miles"}`;
    const time = item.querySelector("[data-time]");
    if (course.sameLocation) time.parentElement.remove();
    else time.textContent = formatTravelTime(course.duration);

    const labels = document.createElement("div");
    labels.className =
      "flex w-full cursor-default flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.6875rem] sm:text-xs font-semibold";

    function addLabel(text, icon, colour) {
      const label = document.createElement("span");
      label.className = `inline-flex items-center gap-1 ${colour}`;
      const symbol = document.createElement("i");
      symbol.className = `fa-solid ${icon}`;
      symbol.setAttribute("aria-hidden", "true");
      label.append(symbol, text);
      labels.append(label);
    }

    const category = course.category?.trim();
    if (category) {
      addLabel(
        `Category ${category.toUpperCase()}`,
        "fa-layer-group text-emerald-700",
        "text-slate-600",
      );
    }
    if (Number(course.ralph_recommends) === 1) {
      addLabel("Ralph Recommends", "fa-star text-amber-500", "text-amber-800");
    }
    if (Number(course.played) === 1) {
      addLabel("Played", "fa-flag", "text-sky-800");
    }
    if (labels.childElementCount) item.append(labels);

    const view = item.querySelector("button");
    view.setAttribute("aria-label", `View Course – ${course.name}`);
    if (saved?.selectedId === course.id) {
      view.dataset.restoreFocus = "true";
    }
    view.onclick = () => {
      // Annotate the current entry without adding a separate modal history step.
      history.replaceState(
        {
          ...history.state,
          nearbyReturn: {
            courseId,
            selectedId: course.id,
            pageY: window.scrollY,
            scrollTop: list.scrollTop,
            boxScrollTop: body.closest(".modal-box")?.scrollTop ?? 0,
          },
        },
        "",
      );
      dialog.close();

      router.navigate(`/viewCourse/${encodeURIComponent(course.id)}`, {
        stateObj: { fromNearby: true },
      });
    };
    list.append(item);
  }

  if (saved) {
    list.scrollTop = saved.scrollTop;
    const box = body.closest(".modal-box");
    if (box) box.scrollTop = saved.boxScrollTop;
    list.querySelector("[data-restore-focus]")?.focus({ preventScroll: true });
  }
}
