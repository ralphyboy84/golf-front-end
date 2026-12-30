// The booking day belongs to the course, even if the golfer is abroad.
const scottishDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function bookingToday(now = new Date()) {
  return scottishDate.format(now);
}

export function bookable(date, today = bookingToday()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) return false;
  const day = new Date(date + "T00:00:00Z");
  return (
    Number.isFinite(day.valueOf()) && day.toISOString().slice(0, 10) === date
  );
}

export function shiftDay(date, offset) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

function label(date, options) {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    ...options,
  });
}

export function bookingDateBar(selected, today = bookingToday()) {
  // Keep the selected day centred unless the window would cross a limit.
  function windowStart(radius) {
    const first = shiftDay(selected, -radius);
    const lastStart = shiftDay("9999-12-31", -2 * radius);
    if (first < today) return today;
    return first > lastStart ? lastStart : first;
  }
  const start = windowStart(2);
  const shortStart = windowStart(1);
  const shortEnd = shiftDay(shortStart, 2);
  const full = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const tiles = Array.from({ length: 5 }, (_, i) => {
    const date = shiftDay(start, i);
    const active = date === selected;
    const outside = date < shortStart || date > shortEnd;
    const day = date === today ? "Today" : label(date, { weekday: "short" });
    return `
      <button type="button" data-date="${date}"
        aria-label="${label(date, full)}" aria-pressed="${active}"
        class="refreshDate ${outside ? "hidden sm:flex" : "flex"}
          flex-col items-center justify-center rounded-xl min-h-16 cursor-pointer
          transition-colors focus-visible:outline-2 focus-visible:outline-sky-700
          ${
            active
              ? "bg-sky-700 text-white shadow-sm"
              : "bg-slate-50 text-slate-700 hover:bg-sky-100"
          }">
        <span class="text-xs font-medium">${day}</span>
        <span class="mt-0.5 text-sm sm:text-base font-bold whitespace-nowrap">
          ${label(date, { day: "numeric", month: "short" })}
        </span>
      </button>`;
  }).join("");

  function arrow(step, direction) {
    const date = shiftDay(selected, step);
    const disabled = date < today || !bookable(date, today);
    return `<button type="button" aria-label="${step < 0 ? "Previous" : "Next"} day"
      class="refreshDate btn btn-ghost rounded-full h-11 w-full px-0 text-sky-700 disabled:bg-transparent disabled:text-slate-300"
      ${disabled ? "disabled" : 'data-date="' + date + '"'}>
      <i class="fa-solid fa-chevron-${direction}" aria-hidden="true"></i>
    </button>`;
  }

  return `
    <section id="bookingDates" aria-label="Tee time dates"
      class="mb-4 rounded-2xl border border-base-300 bg-white p-3 sm:p-5 shadow-sm">
      <div class="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900">Tee time availability</h2>
          <p class="text-sm text-slate-600">${label(selected, full)}</p>
        </div>
        <label class="relative flex shrink-0 items-center justify-center gap-2
          rounded-xl bg-sky-50 text-sky-800 size-11 sm:w-auto sm:px-4
          text-sm font-semibold focus-within:ring-2 focus-within:ring-sky-700">
          <i class="fa-regular fa-calendar" aria-hidden="true"></i>
          <span class="hidden sm:inline">Change date</span>
          <input type="date" id="bookingPicker" aria-label="Change date"
            min="${today}" max="9999-12-31" value="${selected}"
            class="absolute inset-0 size-full cursor-pointer opacity-0">
        </label>
      </div>
      <div class="grid grid-cols-[2rem_repeat(3,minmax(0,1fr))_2rem]
        sm:grid-cols-[2.75rem_repeat(5,minmax(0,1fr))_2.75rem] items-center gap-1 sm:gap-2">
        ${arrow(-1, "left")}${tiles}${arrow(1, "right")}
      </div>
    </section>`;
}
