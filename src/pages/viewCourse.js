import { getCourse, getScorecardHoles } from "../pages/api";
import { buildCard, getSuccessMessage, getModal } from "../pages/components";
import { wireGreenFeeButton } from "./greenFeeButton";
import { capitalizeFirstChar } from "../../src/pages/selectBoxes";
import { wireWishlistButton } from "./wishlist";
import { setSEO } from "./seo.js";
import TomSelect from "tom-select";
import "tom-select/dist/css/tom-select.css";

let profileRequest = 0;

export async function viewCourse(courseId) {
  const request = ++profileRequest;
  const courseInfo = await getCourse(courseId);
  if (request !== profileRequest) return;

  const firstKey = Object.keys(courseInfo)[0];
  const club = courseInfo[firstKey];

  const coursePath = `/viewCourse/${encodeURIComponent(firstKey)}`;

  if (window.location.pathname !== coursePath) return;

  const hasScorecards = (club.scorecards ?? []).length > 0;

  setSEO({
    title: `${club.name} – ${
      hasScorecards ? "Scorecard & Course Guide" : "Golf Course Guide"
    } | TeeTime Scotland`,

    description: `Explore ${club.name} in Scotland. Discover ${
      hasScorecards ? "scorecards, course ratings, " : ""
    }course information, history and visitor details.`,

    path: coursePath,

    image:
      club.image === "Yes" ? `/images/${firstKey}.jpg` : "/images/panmure.jpg",
  });

  const coursePlayedAlert = getSuccessMessage(
    "coursePlayedAlert",
    "You have played this course",
  );

  const courseNotPlayedAlert = getSuccessMessage(
    "courseNotPlayedAlert",
    "You have not played this course",
  );

  let content = "";

  const scorecards = club.scorecards ?? [];

  content += `
  ${coursePlayedAlert}
  ${courseNotPlayedAlert}
  ${buildCourseActions(club, firstKey)}

  <div class="grid grid-cols-1 ${
    scorecards.length ? "lg:grid-cols-5" : ""
  } gap-8 mb-8 items-start">

    <div class="${scorecards.length ? "lg:col-span-3" : ""} order-2 lg:order-1">
      <h5 class="card-title mb-4 text-gray-900">
        About the course
      </h5>

      <p class="app-copy">
        ${nl2br(club.description ?? "")}
      </p>
    </div>

    ${
      scorecards.length
        ? `
          <div class="lg:col-span-2 order-1 lg:order-2">
            <div id="scorecardContainer">
              ${buildScorecard(scorecards)}
            </div>
          </div>
        `
        : ""
    }

  </div>
`;

  content += buildCourseMedia(club);

  const top100 = formatTop100(club.top100);
  const courseType = formatCourseType(club.coursetype);
  const region = buildRegion(club.region);
  const category = buildCategory(club.category);
  let ralph_recommends = "";

  if (club.ralph_recommends == 1) {
    ralph_recommends = `
    <span
      id="ralphRecommends"
      class="inline-flex items-center gap-2 px-3 py-1.5
        rounded-full bg-sky-50 text-sky-800
        border border-sky-200 text-sm font-semibold
        cursor-pointer hover:bg-sky-100
        transition-colors cdModal"
      data-toShow="ralphRecommends"
      data-courseid="${firstKey}"
    >
      <i class="fa-solid fa-star text-sky-600"></i>
      Ralph Recommends
    </span>
  `;
  }

  const imageToUse = club.image === "Yes" ? firstKey : "";
  let played = "";

  if (club.loggedIn == 1) {
    let coursePlayedClass = "hidden";
    let courseNotPlayedClass = "hidden";

    if (club.played == 1) {
      coursePlayedClass = "";
    } else {
      courseNotPlayedClass = "";
    }

    played = `
    <img src='/images/golf-field-bw.png' style='height:24px;width:24px' title='You have not played this course' class='cursor-pointer playedCourse ${courseNotPlayedClass}' id='playedCourse_${firstKey}' data-courseid=${firstKey} />
    <img src='/images/golf-field-color.png' style='height:24px;width:24px' title='You have played this course!' class='cursor-pointer notPlayedCourse ${coursePlayedClass}' id='notPlayedCourse_${firstKey}' data-courseid=${firstKey} />
    `;
  }

  let nineHoler = "";

  if (club.nineHoler == 1) {
    nineHoler = `
    <span
      class="inline-flex items-center gap-2 px-3 py-1.5
        rounded-full bg-slate-100 text-slate-700
        text-sm font-medium cursor-pointer
        hover:bg-slate-200 transition-colors cdModal"
      data-toShow="nineHoler"
    >
      <i class="fa-solid fa-flag text-emerald-700"></i>
      9 Holes
    </span>
  `;
  }

  let card = buildCard(
    imageToUse,
    club.name,
    content,
    firstKey + "_div",
    "",
    ralph_recommends +
      top100 +
      region +
      courseType +
      category +
      nineHoler +
      `<button type="button" id="scottishGolfRate" hidden
          aria-haspopup="dialog" aria-controls="my_modal_1">
          <svg viewBox="0 0 30 18" width="20" height="12" aria-hidden="true" focusable="false">
            <rect width="30" height="18" fill="#0065bd"/>
            <path d="M0 0L30 18M30 0L0 18" stroke="white" stroke-width="3.6"/>
          </svg>
          Scottish Golf Rate
        </button>`,
    played,
    "course",
  );

  card += getModal();

  document.getElementById("app").innerHTML = card;
  if (Number(club.loggedIn) === 1) wireWishlistButton(firstKey);

  wireGreenFeeButton(
    document.getElementById("courseGreenFees"),
    firstKey,
    club.name,
  );
  const scorecardContainer = document.getElementById("scorecardContainer");

  if (scorecardContainer) {
    wireFullScorecard(scorecardContainer, scorecards, club.name);
    scorecardContainer.addEventListener("click", (event) => {
      const button = event.target.closest(".teeSelector");

      if (!button) return;

      const selectedIndex = Number(button.dataset.teeIndex);

      scorecardContainer.innerHTML = buildScorecard(scorecards, selectedIndex);

      scorecardContainer
        .querySelector(`[data-tee-index="${selectedIndex}"]`)
        ?.focus({ preventScroll: true });
    });
  }

  // Reopen the list only on the profile we left via View Course.
  const { nearbyReturn, fromNearby, fromWishlist, ...rest } =
    history.state ?? {};

  if (nearbyReturn?.courseId === firstKey) {
    window.scrollTo({
      top: nearbyReturn.pageY ?? 0,
      behavior: "instant",
    });

    const trigger = document.querySelector(
      '#app [data-toshow="nearbyCourses"]',
    );

    trigger?.focus({ preventScroll: true });
    trigger?.click();
  } else if (fromNearby || fromWishlist) {
    history.replaceState(rest, "");

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }

  // Process Instagram reels
  if (club.instagram_reel) {
    window.instgrm?.Embeds.process();
  }
}

function nl2br(str) {
  return str.replace(/(\r\n|\r|\n)/g, "<br>");
}

function formatCourseType(type) {
  const cType = type === "links" ? "Links" : "Inland";

  return `
    <span
      class="inline-flex items-center gap-2 px-3 py-1.5
        rounded-full bg-slate-100 text-slate-700
        text-sm font-medium cursor-pointer
        hover:bg-slate-200 transition-colors cdModal"
      data-toShow="courseType"
      data-courseType="${cType}"
    >
      <i class="fa-solid fa-golf-ball-tee text-emerald-700"></i>
      ${cType} Course
    </span>
  `;
}

function formatTop100(top100) {
  if (top100 != 1) return "";

  return `
    <span
      class="inline-flex items-center gap-2 px-3 py-1.5
        rounded-full bg-amber-50 text-amber-800
        border border-amber-200 text-sm font-semibold
        cursor-pointer hover:bg-amber-100
        transition-colors cdModal"
      data-toShow="top100"
    >
      <i class="fa-solid fa-trophy text-amber-500"></i>
      Top 100
    </span>
  `;
}

function buildRegion(region) {
  if (!region) return "";

  return `
    <span
      class="inline-flex items-center gap-2 px-3 py-1.5
        rounded-full bg-slate-100 text-slate-700
        text-sm font-medium cursor-pointer
        hover:bg-slate-200 transition-colors cdModal"
      data-toShow="region"
      data-region="${region}"
    >
      <i class="fa-solid fa-location-dot text-emerald-700"></i>
      ${capitalizeFirstChar(region)}
    </span>
  `;
}

function buildCategory(category) {
  if (!category) return "";

  return `
    <span
      class="inline-flex items-center gap-2 px-3 py-1.5
        rounded-full bg-slate-100 text-slate-700
        text-sm font-medium cursor-pointer
        hover:bg-slate-200 transition-colors cdModal"
      data-toShow="category"
      data-category="${category}"
    >
      <i class="fa-solid fa-layer-group text-emerald-700"></i>
      Category ${category.toUpperCase()}
    </span>
  `;
}

function buildOnlineBooking(club) {
  if (club.onlineBooking !== "Yes" || !club.bookingLink) {
    return "";
  }

  const bookingLink = club.bookingLink.replace(
    "SearchSlots.aspx",
    "SearchClubDay.aspx",
  );

  return `
    <a
      href="${bookingLink}"
      target="_blank"
      rel="noopener noreferrer"
      class="btn bg-emerald-700 hover:bg-emerald-800
        text-white border-0 rounded-xl shadow-sm gap-2"
    >
      <i class="fa-solid fa-calendar-check"></i>
      Book a tee time
    </a>
  `;
}

function buildScorecard(scorecards, selectedIndex = 0) {
  const card = scorecards[selectedIndex];

  if (!card) return "";

  const teeButtons = scorecards
    .map((tee, index) => {
      const selected = index === selectedIndex;

      const colour = String(tee.teeColour ?? "").replace(/^#/, "");
      const teeColour = /^[a-fA-F0-9]{6}$/.test(colour)
        ? `#${colour}`
        : "#cccccc";

      const gender =
        tee.gender === "M"
          ? "Men"
          : ["F", "W"].includes(tee.gender)
            ? "Women"
            : "";

      return `
        <button
          type="button"
          data-tee-index="${index}"
          aria-pressed="${selected}"
          class="teeSelector flex items-center gap-3
            rounded-xl border-2 p-3 text-left
            cursor-pointer transition-all duration-200
            ${
              selected
                ? "border-emerald-700 bg-emerald-50"
                : "border-gray-200 bg-white hover:border-emerald-400"
            }"
        >
          <span
            class="w-5 h-5 rounded-full border border-gray-300
              shadow-sm shrink-0"
            style="background-color: ${teeColour};"
          ></span>

          <div>
            <div class="font-semibold text-gray-800">
              ${escapeScorecardText(tee.teeName)}
            </div>

            <div class="text-xs text-gray-500">
              ${gender} · ${Number(tee.holeCount)} holes
            </div>
          </div>

          ${
            selected
              ? `
                <i class="fa-solid fa-check
                  text-emerald-700 ml-auto"></i>
              `
              : ""
          }
        </button>
      `;
    })
    .join("");

  const holeTypes = [
    {
      par: 3,
      count: Number(card.par3s),
      colour: "bg-sky-500",
    },
    {
      par: 4,
      count: Number(card.par4s),
      colour: "bg-emerald-600",
    },
    {
      par: 5,
      count: Number(card.par5s),
      colour: "bg-amber-400",
    },
    {
      par: 6,
      count: Number(card.par6s),
      colour: "bg-purple-500",
    },
  ].filter((hole) => hole.count > 0);

  const holeBar = holeTypes
    .map(
      (hole) => `
        <div
          class="${hole.colour} h-full"
          style="width: ${(hole.count / card.holeCount) * 100}%"
        ></div>
      `,
    )
    .join("");

  const holeBreakdown = holeTypes
    .map(
      (hole) => `
        <div class="text-center flex-1">
          <div class="flex items-center justify-center gap-2 mb-1">
            <span class="w-2.5 h-2.5 rounded-full
              ${hole.colour}"></span>

            <span class="text-sm text-gray-500">
              Par ${hole.par}
            </span>
          </div>

          <div class="text-2xl font-bold text-gray-800">
            ${hole.count}
          </div>
        </div>
      `,
    )
    .join("");

  const formatNumber = (value, decimals = 0) =>
    Number(value) > 0
      ? Number(value).toLocaleString("en-GB", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : "—";

  return `
    <div class="bg-white border border-gray-200
      rounded-2xl shadow-sm p-5">

      <div class="flex items-center justify-between mb-5">

        <h5 class="text-lg font-bold text-gray-900">
          Course Information
        </h5>

        <i class="fa-solid fa-golf-ball-tee
          text-emerald-700 text-xl"></i>

      </div>

      <!-- Tee selection -->

      <div class="grid grid-cols-2 gap-2 mb-6">
        ${teeButtons}
      </div>

      <!-- Course statistics -->

      <div class="grid grid-cols-2 gap-3 mb-6"
        aria-live="polite">

        <div class="bg-gray-50 rounded-xl p-4">
          <div class="text-sm text-gray-500 mb-1">
            Course Length
          </div>

          <div class="text-2xl font-bold text-gray-900">
            ${formatNumber(card.yards)}
            <span class="text-sm font-normal text-gray-500">
              yds
            </span>
          </div>
        </div>

        <div class="bg-gray-50 rounded-xl p-4">
          <div class="text-sm text-gray-500 mb-1">
            Par
          </div>

          <div class="text-2xl font-bold text-gray-900">
            ${formatNumber(card.par)}
          </div>
        </div>

        <div class="bg-gray-50 rounded-xl p-4">
          <div class="text-sm text-gray-500 mb-1">
            Course Rating
          </div>

          <div class="text-2xl font-bold text-gray-900">
            ${formatNumber(card.courseRating, 1)}
          </div>
        </div>

        <div class="bg-gray-50 rounded-xl p-4">
          <div class="text-sm text-gray-500 mb-1">
            Slope Rating
          </div>

          <div class="text-2xl font-bold text-gray-900">
            ${formatNumber(card.slopeRating)}
          </div>
        </div>

      </div>

      <!-- Hole composition -->

      ${
        holeTypes.length
          ? `
            <div class="border-t border-gray-100 pt-5">

              <h6 class="font-semibold text-gray-800 mb-4">
                Hole Breakdown
              </h6>

              <div class="flex w-full h-3 rounded-full
                overflow-hidden mb-4">
                ${holeBar}
              </div>

              <div class="flex justify-between">
                ${holeBreakdown}
              </div>

            </div>
          `
          : ""
      }

      ${
        card.scorecardId
          ? `
        <button type="button" data-full-card="${selectedIndex}" aria-haspopup="dialog"
          class="btn mt-5 w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white border-0">
          <i class="fa-solid fa-table" aria-hidden="true"></i> View full scorecard
        </button>`
          : ""
      }

      <div class="text-xs text-gray-400 mt-5 text-center">
        Scorecard data from Scottish Golf
      </div>

    </div>
  `;
}

function escapeScorecardText(value) {
  const element = document.createElement("span");
  element.textContent = value ?? "";
  return element.innerHTML;
}

function buildCourseActions(club, firstKey) {
  const buttonClass = `
    btn btn-outline border-gray-200
    bg-white text-gray-700 rounded-xl
    hover:bg-gray-100 hover:text-gray-900
    hover:border-gray-300 gap-2
  `;

  const booking = buildOnlineBooking(club);

  let opens = "";

  if (club.opens == 1) {
    opens = `
      <button
        type="button"
        id="viewOpensBadge"
        class="${buttonClass} cdModal"
        data-toShow="opens"
        data-courseid="${firstKey}"
      >
        <i class="fa-solid fa-trophy text-emerald-700"></i>
        Open Competitions
      </button>
    `;
  } else if (club.openBookingLink) {
    opens = `
      <a
        href="${club.openBookingLink}"
        target="_blank"
        rel="noopener noreferrer"
        class="${buttonClass}"
      >
        <i class="fa-solid fa-trophy text-emerald-700"></i>
        Open Competitions
      </a>
    `;
  }

  const gallery =
    club.image === "Yes"
      ? `
        <button
          type="button"
          id="viewCourseGallery"
          class="${buttonClass} cdModal"
          data-toShow="gallery"
          data-courseid="${firstKey}"
        >
          <i class="fa-solid fa-images text-emerald-700"></i>
          Gallery
        </button>
      `
      : "";

  const website = club.website
    ? `
      <a
        href="${club.website}"
        target="_blank"
        rel="noopener noreferrer"
        class="${buttonClass}"
      >
        <i class="fa-solid fa-globe text-emerald-700"></i>
        Website
      </a>
    `
    : "";

  const travelTime = `
    <button
      type="button"
      class="${buttonClass} cdModal"
      data-toShow="travelTime"
      data-courseid="${firstKey}"
    >
      <i class="fa-solid fa-car text-emerald-700"></i>
      Travel Time
    </button>
  `;

  return `
    <div class="flex flex-wrap gap-3 py-5
      border-b border-gray-100 mb-6">
      <button type="button" id="courseGreenFees" hidden
        aria-haspopup="dialog" aria-controls="my_modal_1"
        class="btn rounded-xl gap-2 border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100">
        <i class="fa-solid fa-money-bill-wave" aria-hidden="true"></i>
        <span>Green Fees</span>
      </button>
      ${booking}
      ${opens}
      ${gallery}
      ${travelTime}
      <button type="button" class="${buttonClass} cdModal"
              data-toShow="nearbyCourses" data-courseid="${firstKey}"
              aria-haspopup="dialog">
        <i class="fa-solid fa-location-dot text-emerald-700" aria-hidden="true"></i>
        Nearby Courses
      </button>

      ${website}
      ${
        Number(club.loggedIn) === 1
          ? `
        <button type="button" id="wishlistToggle" class="${buttonClass}" disabled>
          <i class="fa-regular fa-heart text-rose-600" aria-hidden="true"></i>
          Wishlist
        </button>
        <span id="wishlistFeedback" role="status" class="self-center text-sm text-slate-600"></span>
      `
          : ""
      }
    </div>
  `;
}

function buildCourseMedia(club) {
  const lat = Number(club.location?.lat);
  const lon = Number(club.location?.lon);

  const hasMap = Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0;

  const hasYoutube = !!club.youtube;
  const hasReel = !!club.instagram_reel;
  const hasSocial = club.facebook || club.instagram;

  const hasMapAndVideo = hasMap && hasYoutube;

  const map = hasMap
    ? `
      <div class="min-w-0">

        <div class="flex items-center justify-between
          gap-2 mb-4 min-h-7">

          <h5 class="flex items-center gap-2
            text-lg font-bold text-gray-900">

            <i class="fa-solid fa-location-dot
              text-emerald-700"></i>

            Course Location

          </h5>

          <a
            href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2
              text-sm font-semibold text-emerald-700
              hover:underline"
          >
            Directions
            <i class="fa-solid fa-arrow-up-right-from-square
              text-xs"></i>
          </a>

        </div>

        <div class="w-full overflow-hidden rounded-2xl
          border border-gray-200 shadow-sm
          ${hasYoutube || hasReel ? "aspect-video" : "h-64 md:h-80"}">

          <iframe 
            id='map' 
            src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d3167.487838230765!2d${lon}!3d${lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1sen!2suk!4v1772042690652!5m2!1sen!2suk" 
            title="Course location" class="block w-full h-full border-0" 
            allowfullscreen="" 
            loading="lazy" 
            referrerpolicy="no-referrer-when-downgrade"
          ></iframe>

        </div>

      </div>
    `
    : "";

  const youtube = hasYoutube
    ? `
      <div class="min-w-0">

        <div class="flex items-center justify-between
          gap-2 mb-4 min-h-7">

          <h5 class="flex items-center gap-2
            text-lg font-bold text-gray-900">

            <i class="fa-brands fa-youtube
              text-red-600"></i>

            Course Video

          </h5>

        </div>

        <div class="w-full aspect-video overflow-hidden
          rounded-2xl border border-gray-200
          shadow-sm bg-black">

          <iframe
            src="${club.youtube}"
            title="Course video"
            class="block w-full h-full border-0"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write;
              encrypted-media; gyroscope; picture-in-picture;
              web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen
          ></iframe>

        </div>

      </div>
    `
    : "";

  const reel = hasReel
    ? `
      <div class="min-w-0">

        <div class="flex items-center gap-2 mb-4 min-h-7">

          <h5 class="flex items-center gap-2
            text-lg font-bold text-gray-900">

            <i class="fa-brands fa-instagram
              text-pink-600"></i>

            Every Hole in 60 Seconds

          </h5>

        </div>

        <div class="w-full max-w-sm mx-auto
          overflow-hidden rounded-2xl">

          <blockquote
            class="instagram-media"
            data-instgrm-permalink="${club.instagram_reel}"
            data-instgrm-version="14">
          </blockquote>

        </div>

      </div>
    `
    : "";

  const facebook = club.facebook
    ? `
      <a
        href="https://www.facebook.com/${club.facebook}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 px-4 py-2.5
          rounded-xl bg-blue-50 text-blue-700
          font-semibold text-sm hover:bg-blue-100
          transition-colors"
      >
        <i class="fa-brands fa-facebook text-lg"></i>
        Facebook
        <i class="fa-solid fa-arrow-up-right-from-square
          text-xs"></i>
      </a>
    `
    : "";

  const instagram = club.instagram
    ? `
      <a
        href="https://www.instagram.com/${club.instagram}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 px-4 py-2.5
          rounded-xl bg-pink-50 text-pink-700
          font-semibold text-sm hover:bg-pink-100
          transition-colors"
      >
        <i class="fa-brands fa-instagram text-lg"></i>
        Instagram
        <i class="fa-solid fa-arrow-up-right-from-square
          text-xs"></i>
      </a>
    `
    : "";

  let mediaContent = "";

  if (hasReel && (hasMap || hasYoutube)) {
    // Portrait Instagram reel alongside the other media

    mediaContent = `
      <div class="grid grid-cols-1 lg:grid-cols-5
        gap-8 items-start">

        <div class="lg:col-span-3 space-y-8">
          ${map}
          ${youtube}
        </div>

        <div class="lg:col-span-2">
          ${reel}
        </div>

      </div>
    `;
  } else if (hasReel) {
    mediaContent = reel;
  } else {
    // Standard map and YouTube layout

    mediaContent = `
      <div class="grid grid-cols-1 gap-8
        ${hasMapAndVideo ? "lg:grid-cols-2" : ""}">

        ${map}
        ${youtube}

      </div>
    `;
  }

  return `
    ${
      hasMap || hasYoutube || hasReel
        ? `
          <section class="border-t border-gray-200
            pt-8 mb-8">

            ${mediaContent}

          </section>
        `
        : ""
    }

    ${
      hasSocial
        ? `
          <section class="bg-gray-50 rounded-2xl p-5
            flex flex-col sm:flex-row sm:items-center
            justify-between gap-4">

            <div>
              <h5 class="font-bold text-gray-900">
                Follow the club
              </h5>

              <p class="app-copy mt-1">
                Keep up with the latest news and course updates.
              </p>
            </div>

            <div class="flex flex-wrap gap-3">
              ${facebook}
              ${instagram}
            </div>

          </section>
        `
        : ""
    }
  `;
}

function scorecardRows(card, holes) {
  if (!Array.isArray(holes) || !holes.length) {
    return '<p class="app-copy py-6">No hole data available for these tees.</p>';
  }
  const esc = escapeScorecardText;
  const valid = (n) => Number.isInteger(Number(n)) && Number(n) > 0;
  const format = (n) => (valid(n) ? Number(n).toLocaleString("en-GB") : "—");
  const start = Number(holes[0].number);
  const complete =
    holes.length === Number(card.holeCount) &&
    (start === 1 || (start === 10 && holes.length === 9)) &&
    holes.every((h, i) => Number(h.number) === start + i) &&
    (card.layoutCode !== "FULL" || holes.length === 18);
  const total = (rows, key) =>
    rows.every((h) => valid(h[key]))
      ? format(rows.reduce((n, h) => n + Number(h[key]), 0))
      : "—";
  const subtotal = (rows, label, final = false) => `
    <tr class="${final ? "bg-emerald-800 text-white" : "bg-emerald-50 text-emerald-900"} font-bold">
      <th scope="row" class="text-left">${label}</th>
      <td>${total(rows, "yards")}</td><td>${total(rows, "par")}</td><td>—</td>
    </tr>`;
  const split = complete && holes.length === 18;
  const body = holes
    .map(
      (h, i) => `
    <tr class="border-b border-gray-100">
      <th scope="row" class="text-left">
        <span class="inline-block w-6 text-emerald-800">${format(h.number)}</span>
        <span class="font-normal text-gray-600">${esc(h.name || "")}</span>
      </th>
      <td>${format(h.yards)}</td><td class="font-semibold">${format(h.par)}</td>
      <td class="text-gray-500">${format(h.si)}</td>
    </tr>
    ${split && i === 8 ? subtotal(holes.slice(0, 9), "Out") : ""}
    ${split && i === 17 ? subtotal(holes.slice(9), "In") : ""}
  `,
    )
    .join("");
  return `
    ${complete ? "" : '<p class="mb-3 text-amber-800">Check hole count or numbering. Totals hidden.</p>'}
    <table class="table table-sm w-full text-right tabular-nums">
      <thead class="text-gray-600 bg-gray-100"><tr>
        <th scope="col" class="text-left">Hole</th><th scope="col">Yards</th>
        <th scope="col">Par</th><th scope="col"><abbr title="Stroke index">SI</abbr></th>
      </tr></thead>
      <tbody>${body}</tbody>
      ${complete ? `<tfoot class="text-sm">${subtotal(holes, "Total", true)}</tfoot>` : ""}
    </table>`;
}

function wireFullScorecard(container, cards, courseName) {
  const dialog = document.createElement("dialog");
  dialog.className = "modal";
  dialog.setAttribute("aria-labelledby", "fullCardTitle");
  dialog.innerHTML = `
    <div class="modal-box w-11/12 max-w-2xl p-0 flex flex-col bg-white text-gray-900">
      <div class="p-4 border-b border-gray-200">
        <div class="flex items-center justify-between gap-3">
          <h2 id="fullCardTitle" class="text-xl font-bold">${escapeScorecardText(courseName)} · Scorecard</h2>
          <form method="dialog"><button class="btn btn-circle btn-sm" aria-label="Close scorecard">✕</button></form>
        </div>
        <div class="relative mt-3">

<div class="mt-3">
  <select
    id="scorecardTeeSelect"
    aria-label="Choose tees"
    class="w-full"
  >
    ${cards
      .map((c, i) => {
        const gender =
          { M: "Men", F: "Women", W: "Women" }[c.gender] || c.gender;

        const label = [
          c.teeName,
          gender,
          c.layoutCode !== "FULL" && c.layoutCode,
          c.holeCount + " holes",
          c.yards && Number(c.yards).toLocaleString("en-GB") + " yds",
        ]
          .filter(Boolean)
          .join(" · ");

        return `
        <option value="${i}">
          ${escapeScorecardText(label)}
        </option>
      `;
      })
      .join("")}
  </select>
</div>

        </div>
      </div>
      <div class="overflow-auto min-h-0 p-3" aria-live="polite" data-results></div>
      <div class="p-3 text-xs text-center text-gray-500">SI = Stroke index · Scottish Golf</div>
    </div>
    <form method="dialog" class="modal-backdrop"><button aria-label="Dismiss scorecard">Close</button></form>`;
  document.getElementById("app").append(dialog);
  const select = dialog.querySelector("select");

  function renderTeeOption(data, escape) {
    const card = cards[Number(data.value)];

    const colour = String(card.teeColour ?? "").replace(/^#/, "");

    const teeColour = /^[a-fA-F0-9]{6}$/.test(colour)
      ? `#${colour}`
      : "#cccccc";

    return `
    <div class="flex items-center gap-3">

      <span
        class="w-5 h-5 rounded-full border border-gray-300
          shadow-sm shrink-0"
        style="background-color: ${teeColour};"
      ></span>

      <span class="text-sm font-medium text-gray-900">
        ${escape(data.text)}
      </span>

    </div>
  `;
  }

  const teeSelect = new TomSelect(select, {
    create: false,
    maxItems: 1,
    controlInput: null,
    searchField: [],
    hideSelected: false,
    closeAfterSelect: true,

    render: {
      option: renderTeeOption,
      item: renderTeeOption,
    },
  });

  const teeColourIndicator = dialog.querySelector("#selectedTeeColour");

  function updateTeeColour() {
    const card = cards[Number(select.value)];

    const colour = String(card.teeColour ?? "").replace(/^#/, "");

    teeColourIndicator.style.backgroundColor = /^[a-fA-F0-9]{6}$/.test(colour)
      ? `#${colour}`
      : "#cccccc";
  }
  const results = dialog.querySelector("[data-results]");
  let data;
  let loading = false;
  function render() {
    const card = cards[Number(select.value)];
    results.innerHTML = scorecardRows(card, data[card.scorecardId]);
    results.scrollTop = 0;
  }
  async function load() {
    if (loading) return;
    if (data) return render();

    loading = true;
    results.textContent = "Loading scorecards…";

    try {
      const scorecardIds = cards.map((card) => card.scorecardId);

      data = await getScorecardHoles(scorecardIds);

      render();
    } catch (error) {
      data = undefined;

      console.error(error);

      results.innerHTML = `
      <p>Could not load the scorecard.</p>
      <button type="button" class="btn btn-sm mt-3">
        Try again
      </button>
    `;

      results.querySelector("button").addEventListener("click", load);
    } finally {
      loading = false;
    }
  }
  teeSelect.on("change", () => {
    if (data) render();
  });
  container.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-full-card]");
    if (!trigger) return;
    dialog.showModal();
    teeSelect.setValue(trigger.dataset.fullCard, true);
    load();
  });
}
