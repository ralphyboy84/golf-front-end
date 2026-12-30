import { formatTravelTime } from "../dateFunctions";
import { bookingToday } from "./bookingDates";

function escape(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function price(value) {
  const amount = String(value ?? "")
    .trim()
    .replace(/^£\s*/, "");
  return /^\d+(\.\d+)?$/.test(amount) ? Number(amount) : null;
}

function pounds(value) {
  const amount = price(value);
  if (amount === null) return "Ask club";
  return "£" + amount.toFixed(Number.isInteger(amount) ? 0 : 2);
}

function metric(title, value) {
  return `<div class="min-w-0">
    <dt class="text-xs font-medium text-slate-600">${title}</dt>
    <dd class="mt-0.5 text-lg font-bold tabular-nums text-slate-900">${escape(value ?? "—")}</dd>
  </div>`;
}

function external(url, title, primary) {
  if (!/^https?:\/\//i.test(url ?? "")) return "";
  return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer"
    class="btn rounded-xl px-3 flex-auto sm:flex-none sm:px-5 ${
      primary
        ? "bg-sky-700 hover:bg-sky-800 text-white border-none"
        : "btn-outline border-slate-300 text-slate-700 hover:bg-slate-100"
    }">
    ${title}<i class="fa-solid fa-arrow-up-right-from-square text-xs" aria-hidden="true"></i>
  </a>`;
}

function conditions(forecast, drive) {
  const fields = [
    ["cloud", "Forecast", forecast?.generalForecast],
    ["umbrella", "Chance of rain", forecast?.chanceOfRain],
    [
      "temperature-half",
      "Daily high",
      String(forecast?.temperature ?? forecast?.tmeperature ?? "").replaceAll(
        "&deg;",
        "°",
      ),
    ],
    ["wind", "Wind", forecast?.wind],
    ["car", "Drive to course", drive ? formatTravelTime(drive) : null],
  ];
  const details = fields
    .filter(([, , v]) => v != null && v !== "")
    .map(
      ([icon, title, value]) => `
    <span class="inline-flex items-center gap-1.5" title="${title}">
      <i aria-hidden="true" class="fa-solid fa-${icon} text-sky-700"></i>
      <span class="sr-only">${title}: </span>${escape(value)}
    </span>`,
    )
    .join("");
  return details
    ? `<div class="flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600">${details}</div>`
    : "";
}

export function bookingResult(msg, id, course = {}, forecast, duration) {
  const available = msg.teeTimesAvailable === "Yes";
  const visitors =
    msg.onlineBooking === "No" && msg.visitorsAvailable === "Yes";
  const competition = !!(
    msg.competitionId ||
    msg.name ||
    msg.bookingOpen === "Yes" ||
    msg.bookingsOpenDate === "TBC"
  );
  const date = String(msg.bookingsOpenDate ?? "");
  const upcoming =
    date === "TBC" ||
    (date.split("/").reverse().join("-") > bookingToday() &&
      /^\d{2}\/\d{2}\/\d{4}$/.test(date));
  const status = available
    ? "Tee times available"
    : visitors
      ? "Contact club to book"
      : competition
        ? "Open competition"
        : Number(msg.BookingNotYet) === 1
          ? "Check with club"
          : "No tee times available";
  const drive = /^\d+:\d{2}:\d{2}$/.test(duration) ? duration : null;
  const seconds = drive
    ? drive.split(":").reduce((n, part) => n * 60 + Number(part), 0)
    : null;
  const played = Number(course.loggedIn) === 1 && Number(course.played) === 1;
  const photo = msg.image === "Yes";
  const name = escape(msg.courseName || course.name || id);
  const openDetails = competition
    ? `
    <div class="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950">
      <i class="fa-solid fa-trophy mr-1" aria-hidden="true"></i>
      <strong>${escape(msg.name || "Open competition")}</strong>
      ${price(msg.openGreenFee) !== null ? " · " + pounds(msg.openGreenFee) + " entry" : ""}
      ${msg.slotsAvailable != null ? " · " + escape(msg.slotsAvailable) + " slots" : ""}
      ${upcoming ? (date === "TBC" ? " · Opening date to be confirmed" : " · Booking opens " + escape(date)) : ""}
    </div>`
    : "";
  const booking =
    visitors || (!available && Number(msg.BookingNotYet) === 1)
      ? external(msg.bookingUrl, "Club website", true)
      : available
        ? external(msg.bookingUrl, "Book tee time", true)
        : "";
  const openLink =
    competition &&
    !upcoming &&
    msg.bookingOpen !== "No" &&
    (available || msg.bookingOpen === "Yes" || visitors)
      ? external(msg.openBookingUrl, "Book open", !booking)
      : "";

  const html = `
  <article class="overflow-hidden rounded-2xl border border-base-300 bg-white text-left shadow-sm
    ${photo ? "md:grid md:grid-cols-[29%_minmax(0,1fr)]" : ""} [overflow-wrap:anywhere]">
    ${
      photo
        ? `<figure class="relative h-32 md:h-auto md:min-h-32">
      <img class="absolute inset-0 h-full w-full object-cover" loading="lazy" alt=""
        src="/images/${encodeURIComponent(id)}.jpg">
    </figure>`
        : ""
    }
    <div class="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h5 class="text-xl font-bold tracking-tight text-slate-900">${name}</h5>
          ${
            played
              ? `<span class="inline-flex cursor-default items-center gap-1.5 text-xs font-semibold text-sky-800">
            <i class="fa-solid fa-flag" aria-hidden="true"></i>Played</span>`
              : ""
          }
          ${Number(course.ralph_recommends) === 1 ? '<span class="text-xs font-semibold text-amber-800"><i class="fa-solid fa-star text-amber-500" aria-hidden="true"></i> Ralph Recommends</span>' : ""}
        </div>
        <span data-availability class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold
          ${available ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}">
          <i aria-hidden="true" class="fa-solid ${available ? "fa-circle-check" : "fa-circle-info"}"></i>${status}
        </span>
      </div>
      ${
        available
          ? `<dl class="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 px-3 py-2.5 sm:px-4">
        ${metric("From", pounds(msg.cheapestPrice))}
        ${metric("First tee", msg.firstTime)}
        ${metric("Slots", msg.timesAvailable)}
      </dl>${conditions(forecast, drive)}`
          : ""
      }
      ${openDetails}
      <div class="mt-auto flex flex-wrap gap-2">
        <button type="button" data-courseid="${escape(id)}"
          class="viewCourseFromSearch btn btn-outline rounded-xl border-slate-300 text-slate-700 hover:bg-slate-100 px-3 sm:px-5 ${booking || openLink ? "flex-auto sm:flex-none" : ""}">View course</button>
        ${booking}${openLink}
      </div>
    </div>
  </article>`;
  return {
    html,
    okFlag: Number(available),
    cheapestPrice: price(msg.cheapestPrice),
    travelTime: seconds,
  };
}
