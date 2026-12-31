// Shared by Open Competitions and Course Directory. Callers provide static markup.
export const yesNo =
  '<option value="Yes">Yes</option><option value="No">No</option>';

export function filterSelect(title, id, options = "") {
  return `
    <label>${title}
      <select id="${id}" class="select w-full mt-1 font-normal rounded-xl">
        <option value="">Any</option>${options}
      </select>
    </label>`;
}

export function filterPanel({
  title,
  id,
  count,
  fields,
  clear,
  apply,
  content,
}) {
  return `
    <details id="${id}" class="group rounded-xl border border-slate-200 bg-slate-50">
      <summary class="flex cursor-pointer items-center gap-3 p-4 text-slate-800 font-semibold">
        <i class="fa-solid fa-sliders text-sky-700" aria-hidden="true"></i>
        ${title}
        <span id="${count}" class="text-xs text-sky-700"></span>
        <i class="fa-solid fa-chevron-down ml-auto text-xs group-open:rotate-180" aria-hidden="true"></i>
      </summary>
      <div id="${fields}" class="grid gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3 font-semibold">
        ${content}
        <div class="col-span-full flex flex-wrap justify-end gap-2">
          <button type="button" class="btn btn-ghost rounded-xl" id="${clear}">Clear filters</button>
          <button type="button" class="btn rounded-xl border-none bg-sky-700 hover:bg-sky-800 text-white" id="${apply}">Apply filters</button>
        </div>
      </div>
    </details>`;
}
