import { expect, it } from "vitest";
import { bookingResult } from "../../src/pages/bookARound/bookingResult";

const msg = {
  courseName: "Alyth",
  teeTimesAvailable: "Yes",
  cheapestPrice: "35.00",
  firstTime: "10:28",
  timesAvailable: 23,
  bookingUrl: "https://example.org/book",
};

function render(response, course) {
  const el = document.createElement("div");
  el.innerHTML = bookingResult(response, "alyth", course).html;
  return el;
}

it("shows a read-only flag only for a logged-in golfer who has played", () => {
  const el = render(msg, { loggedIn: "1", played: "1" });
  const icon = el.querySelector(".fa-flag");
  expect(icon.parentElement.textContent.trim()).toBe("Played");
  expect(
    icon.closest(
      "a,button,[role=button],[tabindex],.playedCourse,.notPlayedCourse,.cursor-pointer",
    ),
  ).toBeNull();
  for (const course of [
    { loggedIn: 0, played: 1 },
    { loggedIn: 1, played: 0 },
    {},
  ]) {
    expect(render(msg, course).querySelector(".fa-flag")).toBeNull();
  }
});

it("shows a single card without a stock photo and preserves numeric sorting", () => {
  const result = bookingResult(msg, "alyth", {}, {}, "01:02:03");
  expect(result.travelTime).toBe(3723);
  expect(result.cheapestPrice).toBe(35);
  const el = render(msg);
  expect(el.querySelectorAll("article")).toHaveLength(1);
  expect(el.querySelector("img")).toBeNull();
  expect(el.querySelector("a").href).toBe(msg.bookingUrl);
});

it("keeps course details accessible when there are no tee times", () => {
  const el = render({ ...msg, teeTimesAvailable: "No" });
  expect(el.querySelector("a")).toBeNull();
  expect(el.querySelector(".viewCourseFromSearch").dataset.courseid).toBe(
    "alyth",
  );
});

it("distinguishes a competition from a regular booking", () => {
  const el = render({
    ...msg,
    name: "Club Open",
    openGreenFee: "£14.50",
    openBookingUrl: "https://example.org/open",
  });
  expect(el.textContent).toContain("£14.50 entry");
  expect(el.querySelectorAll("a")).toHaveLength(2);
});

it("keeps the club website link for visitor enquiries", () => {
  expect(
    render({
      ...msg,
      teeTimesAvailable: "No",
      onlineBooking: "No",
      visitorsAvailable: "Yes",
    }).querySelector("a").textContent,
  ).toContain("Club website");
});
