import { getGreenFees } from "./api";
import { renderGreenFees } from "./greenFees";
import "./greenFeeButton.css";

const pounds = new Intl.NumberFormat("en-GB", {
  style: "currency", currency: "GBP", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function greenFeeLabel(rows) {
  const regular = rows.filter(f =>
    f.rate_type === "standard" && f.eligibility === "visitor" &&
    Number(f.min_players ?? 1) <= 1 &&
    /^(summer|annual|main|high|peak|year.round|all year)/i.test(f.season?.trim() || "") &&
    f.price != null && Number.isFinite(Number(f.price))
  );
  const holes = regular.some(f => Number(f.holes) === 18) ? 18 : 9;
  const rates = regular.filter(f => Number(f.holes) === holes);
  if (!rates.length) return "Green Fees";

  const low = Math.min(...rates.map(f => Number(f.price)));
  const high = Math.max(...rates.map(f => Number(f.price_max ?? f.price)));
  const amount = rates.some(f => Number(f.price_from))
    ? "from " + pounds.format(low)
    : pounds.format(low) + (high > low ? "–" + pounds.format(high) : "");
  return "Green Fees · " + amount + (holes === 9 ? " (9 holes)" : "");
}

const scottishEligibility = new Set([
  "scottish_club_member",
  "scottish_resident",
  "scottish_resident_and_club_member",
]);

function isScottishRate(row) {
  return scottishEligibility.has(row.eligibility);
}

function openFees(rows, courseName, highlightScottish = false) {
  const dialog = document.getElementById("my_modal_1");
  const title = dialog.querySelector("#modalHeader");
  const content = dialog.querySelector("#modalContent");
  title.textContent = courseName || "Green Fees";
  renderGreenFees(content, rows, highlightScottish ? isScottishRate : null);

  // One note can apply to both the main and shoulder rates.
  const seen = new Set();
  for (const note of content.querySelectorAll(".gf-meta")) {
    if (seen.has(note.textContent)) note.remove();
    else seen.add(note.textContent);
  }

  dialog.classList.add("tts-fee-dialog");
  dialog.addEventListener("close", () => {
    dialog.classList.remove("tts-fee-dialog");
  }, { once: true });
  dialog.showModal();
  dialog.querySelector(".modal-box").scrollTop = 0;
}

export async function wireGreenFeeButton(button, courseId, courseName) {
  if (!button) return;
  try {
    const rows = await getGreenFees(courseId);
    if (!button.isConnected || !Array.isArray(rows) || !rows.length) return;
    button.querySelector("span").textContent = greenFeeLabel(rows);
    button.addEventListener("click", () => openFees(rows, courseName));
    button.hidden = false;

    const badge = document.getElementById("scottishGolfRate");
    if (badge && rows.some(isScottishRate)) {
      badge.addEventListener("click", () => openFees(rows, courseName, true));
      badge.hidden = false;
    }
  } catch (error) {
    console.warn("Green fees unavailable", error);
  }
}
