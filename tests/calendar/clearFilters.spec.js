import { describe, it, expect } from "vitest";
import { clearFilters } from "../../src/pages/calendar";

describe("clearFilters", () => {
  beforeEach(() => {
    // Set up a mock DOM before each test
    document.body.innerHTML = `
      <span id="appliedCount">2 active</span>
      <div id="opensNotice"></div>
      <div id="innerFilterDiv">
      <input id="keywordSearch" value="test keyword" />
      <select id="top100Filter">
        <option value="" selected>Select...</option>
        <option value="Yes">Yes</option>
        <option value="No">No</option>
      </select>
      <select id="opensRegion">
        <option value="" selected>Select...</option>
        <option value="north" selected>North</option>
      </select>
      <select id="courseListSelect">
        <option value="" selected>Select...</option>
        <option value="carnoustie" selected>Carnoustie</option>
      </select>
      <select id="played">
        <option value="" selected>Select...</option>
        <option value="Yes">Yes</option>
        <option value="No">No</option>
      </select>
      <input type="checkbox" id="useYourLocationForOpenFiltering" checked />
      <div id="showHowManyMilesDiv"><input id="openRange" type="range" min="20000" max="100000" value="80000"></div>
      <button id="keyWordFilter" disabled>Apply filters</button>
      </div>
    `;
  });

  it("should clear all input and select values", () => {
    clearFilters();
    expect(document.getElementById("keywordSearch").value).toBe("");
    expect(document.getElementById("top100Filter").value).toBe("");
    expect(document.getElementById("opensRegion").value).toBe("");
    expect(document.getElementById("courseListSelect").value).toBe("");
    expect(document.getElementById("played").value).toBe("");
  });

  it("resets filters when signed out and no played field exists", () => {
    document.getElementById("played").remove();
    clearFilters();
    expect(document.getElementById("openRange").value).toBe("20000");
    expect(document.getElementById("keyWordFilter").disabled).toBe(false);
    expect(document.getElementById("appliedCount").textContent).toBe("");
    expect(document.getElementById("opensRegion").value).toBe("");
  });

  it("should uncheck the checkbox", () => {
    clearFilters();
    expect(
      document.getElementById("useYourLocationForOpenFiltering").checked,
    ).toBe(false);
  });

  it('should hide the "showHowManyMilesDiv" element', () => {
    clearFilters();
    expect(
      document
        .getElementById("showHowManyMilesDiv")
        .classList.contains("hidden"),
    ).toBe(true);
  });
});
