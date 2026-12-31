import { buildCard } from "./components";
import { wishlistRequest } from "./api";
import { router } from "../router";

const primary =
  "btn rounded-xl bg-sky-600 hover:bg-sky-700 border-none text-white shadow-sm";

function message(error) {
  if (error.status === 401) return "Please log in to use your wishlist.";
  if (error.status === 403)
    return "Your session changed. Refresh the page and try again.";
  return "We couldn’t update your wishlist. Please try again.";
}

export async function wireWishlistButton(id) {
  const button = document.getElementById("wishlistToggle");
  const feedback = document.getElementById("wishlistFeedback");
  if (!button || !feedback) return;
  let saved, token;

  function render() {
    button.innerHTML = saved
      ? '<i class="fa-solid fa-heart text-rose-600" aria-hidden="true"></i> On Wishlist'
      : '<i class="fa-regular fa-heart text-rose-600" aria-hidden="true"></i> Add to Wishlist';
    button.setAttribute("aria-pressed", String(saved));
    button.title = saved ? "Remove from wishlist" : "Add to wishlist";
    button.disabled = false;
  }

  button.disabled = true;
  feedback.textContent = "";
  try {
    ({ saved, token } = await wishlistRequest(id));
    render();
  } catch (error) {
    feedback.textContent =
      error.status === 401
        ? message(error)
        : "Couldn’t load your saved status.";
    button.textContent = "Retry wishlist";
    button.disabled = false;
    button.onclick = () => wireWishlistButton(id);
    return;
  }

  button.onclick = async () => {
    button.disabled = true;
    feedback.textContent = "";
    try {
      const result = await wishlistRequest(
        id,
        saved ? "remove" : "save",
        token,
      );
      saved = result.saved;
      feedback.textContent = saved ? "Saved. " : "Removed. ";
      const link = document.createElement("a");
      link.className = "text-sky-700 underline underline-offset-2";
      link.href = "/wishlist";
      link.setAttribute("data-navigo", "");
      link.textContent = "View wishlist";
      feedback.append(link);
      router.updatePageLinks();
    } catch (error) {
      feedback.textContent = message(error);
    } finally {
      render();
    }
  };
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
});

function openLabel(open) {
  return (
    dateFormat.format(new Date(open.date + "T12:00:00Z")) + " · " + open.name
  );
}

function openEntry(open) {
  const label = openLabel(open);
  if (!/^https?:\/\//i.test(open.url ?? "")) {
    return document.createTextNode(label);
  }

  const link = document.createElement("a");
  link.href = open.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className =
    "block py-1 font-semibold text-sky-800 underline underline-offset-4 hover:text-sky-950";
  link.textContent = label;
  const icon = document.createElement("i");
  icon.className = "fa-solid fa-arrow-up-right-from-square ml-2 text-xs";
  icon.setAttribute("aria-hidden", "true");
  link.append(icon);
  link.setAttribute("aria-label", label + " (opens in a new tab)");
  return link;
}

function courseRow(course, remove) {
  const row = document.createElement("article");
  row.className =
    "flex flex-col sm:flex-row overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";
  row.innerHTML = `
    <div class="relative h-36 sm:h-auto sm:w-56 shrink-0 bg-sky-50">
      <img class="absolute inset-0 h-full w-full object-cover" loading="lazy" alt="">
    </div>
    <div class="flex-1 min-w-0 p-4 md:p-5">
      <div class="flex gap-2 items-start justify-between">
        <div class="min-w-0">
          <h2 class="font-bold tracking-tight text-xl text-slate-900 break-words"></h2>
          <div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 items-center text-sm font-medium text-slate-600">
            <span class="capitalize"><i class="fa-solid fa-location-dot text-emerald-700" aria-hidden="true"></i> <span data-region></span></span>
            <span data-category></span>
            ${course.recommended ? '<span class="text-amber-800 text-xs font-semibold"><i class="fa-solid fa-star text-amber-500" aria-hidden="true"></i> Ralph Recommends</span>' : ""}
          </div>
        </div>
        <button type="button" class="btn btn-circle btn-ghost text-rose-600 bg-rose-50 shrink-0" title="Remove from wishlist">
          <i class="fa-solid fa-heart text-lg" aria-hidden="true"></i>
        </button>
      </div>
      <div data-opens class="my-4 text-sm"></div>
      <a class="${primary} w-full sm:w-auto" data-view-course>View Course
        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
    </div>`;
  const img = row.querySelector("img");
  img.onerror = () => {
    img.onerror = null;
    img.src = "/images/test1.jpg";
  };
  img.src = course.image
    ? `/images/${encodeURIComponent(course.id)}.jpg`
    : "/images/test1.jpg";
  row.querySelector("h2").textContent = course.name;
  row.querySelector("[data-region]").textContent = course.region;
  const category = row.querySelector("[data-category]");
  if (course.category)
    category.textContent = "Category " + course.category.toUpperCase();
  else category.remove();
  const link = row.querySelector("[data-view-course]");
  link.href = "/viewCourse/" + encodeURIComponent(course.id);
  link.setAttribute("aria-label", "View Course – " + course.name);
  link.onclick = (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const expanded = [
      ...document.querySelectorAll("#wishPanel details[open]"),
    ].map((details) => details.dataset.courseId);
    history.replaceState(
      {
        ...history.state,
        wishlistReturn: {
          pageY: window.scrollY,
          expanded,
          courseId: course.id,
        },
      },
      "",
    );
    router.navigate(link.pathname, { stateObj: { fromWishlist: true } });
  };
  link.dataset.courseId = course.id;
  const button = row.querySelector("button");
  button.setAttribute("aria-label", "Remove " + course.name + " from wishlist");
  button.onclick = () => remove(course, button);
  const opens = row.querySelector("[data-opens]");
  if (course.opens.length) {
    opens.classList.add("bg-sky-50", "rounded-xl", "p-3", "text-sky-900");
    opens.innerHTML = `<div class="font-semibold text-xs text-sky-700 mb-1">
      <i class="fa-regular fa-calendar-days mr-1" aria-hidden="true"></i> Next open</div>`;
    opens.append(openEntry(course.opens[0]));
    if (course.opens.length > 1) {
      const more = document.createElement("details");
      more.dataset.courseId = course.id;
      more.innerHTML = `<summary class="mt-2 cursor-pointer font-semibold text-sky-700">
        ${course.opens.length - 1} more ${course.opens.length === 2 ? "open" : "opens"}
      </summary>`;
      for (const open of course.opens.slice(1)) {
        const entry = document.createElement("p");
        entry.className = "mt-2";
        entry.append(openEntry(open));
        more.append(entry);
      }
      opens.append(more);
    }
  } else {
    opens.classList.add("text-slate-500");
    opens.textContent = "No upcoming opens listed";
  }
  return row;
}

export async function showWishlist() {
  const app = document.getElementById("app");
  app.innerHTML = buildCard(
    "forbesofkingennie",
    "My Wishlist",
    `
    <div id="wishPanel">
      <div data-feedback role="status" class="text-sm text-slate-700"></div>
      <div data-list class="space-y-4"><p class="app-copy">Loading your wishlist…</p></div>
    </div>`,
    "wishPage",
    false,
    false,
    false,
    "course",
  );
  const { wishlistReturn, ...rest } = history.state ?? {};
  if (wishlistReturn) history.replaceState(rest, "");
  else window.scrollTo({ top: 0, behavior: "instant" });
  const panel = app.querySelector("#wishPanel");
  const feedback = panel.querySelector("[data-feedback]");
  const list = panel.querySelector("[data-list]");
  let courses, token;

  function render() {
    list.replaceChildren();
    if (!courses.length) {
      list.innerHTML = `<div class="py-8 text-center">
        <i class="fa-regular fa-heart text-3xl text-rose-500" aria-hidden="true"></i>
        <h2 class="text-xl font-bold mt-3">Where would you love to play?</h2>
        <p class="app-copy my-4">Select Add to Wishlist on a course page to save it here.</p>
        <a href="/courseDirectory" data-navigo class="${primary}">Explore Courses</a></div>`;
    } else {
      const count = document.createElement("p");
      count.className = "app-copy";
      count.textContent = `${courses.length} saved ${courses.length === 1 ? "course" : "courses"} · Upcoming opens first`;
      list.append(count, ...courses.map((course) => courseRow(course, remove)));
    }
    router.updatePageLinks();
  }

  async function remove(course, button) {
    button.disabled = true;
    try {
      await wishlistRequest(course.id, "remove", token);
      courses = courses.filter((item) => item !== course);
      if (!panel.isConnected) return;
      render();
      feedback.textContent = course.name + " removed. ";
      const undo = document.createElement("button");
      undo.className = "font-semibold underline text-sky-700 mb-4";
      undo.textContent = "Undo";
      undo.onclick = async () => {
        undo.disabled = true;
        try {
          await wishlistRequest(course.id, "save", token);
          if (panel.isConnected) await showWishlist();
        } catch (error) {
          feedback.textContent = message(error);
        }
      };
      feedback.append(undo);
      undo.focus();
    } catch (error) {
      feedback.textContent = message(error);
      button.disabled = false;
      feedback.scrollIntoView({ block: "nearest" });
    }
  }

  try {
    ({ courses, token } = await wishlistRequest());
    if (!panel.isConnected) return;
    render();
    if (wishlistReturn) {
      for (const details of list.querySelectorAll("details")) {
        details.open = wishlistReturn.expanded.includes(
          details.dataset.courseId,
        );
      }
      const previous = [...list.querySelectorAll("[data-view-course]")].find(
        (link) => link.dataset.courseId === wishlistReturn.courseId,
      );
      previous?.focus({ preventScroll: true });
      window.scrollTo({ top: wishlistReturn.pageY, behavior: "instant" });
    }
  } catch (error) {
    if (!panel.isConnected) return;
    if (error.status === 401) {
      list.innerHTML = `<p class="app-copy">Log in to see your saved courses.</p>
        <a class="${primary}" data-navigo href="/logIn">Log In</a>`;
      router.updatePageLinks();
    } else {
      list.innerHTML = `<p class="app-copy">We couldn’t load your wishlist.</p>
        <button class="${primary}" type="button">Try again</button>`;
      list.querySelector("button").onclick = showWishlist;
    }
  }
}
