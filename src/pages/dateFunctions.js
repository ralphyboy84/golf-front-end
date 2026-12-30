export function formatDateToDMY(dateStr) {
  // Ensure the input is a string in YYYY-MM-DD format
  const [year, month, day] = dateStr.split("-");

  // Return in dd/mm/yyyy format
  return `${day}/${month}/${year}`;
}

export function formatDateToYMD(dateStr) {
  // Ensure the input is a string in YYYY-MM-DD format
  const [day, month, year] = dateStr.split("/");

  // Return in dd/mm/yyyy format
  return `${year}-${month}-${day}`;
}

export function checkForPastDate(dateStr) {
  const targetDate = new Date(dateStr);
  targetDate.setHours(0, 0, 0, 0);

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  if (targetDate < now) {
    return true;
  }
}

export function formatTravelTime(duration) {
  if (!duration) return "N/A";

  const [hours, minutes, seconds] = duration.split(":").map(Number);

  if (hours === 0 && minutes === 0 && seconds >= 0 && seconds < 60) {
    return "Under 1 min";
  }

  const totalMinutes = Math.round(hours * 60 + minutes + seconds / 60);

  if (!Number.isFinite(totalMinutes)) return "N/A";

  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (hrs === 0) {
    return `${mins} min${mins === 1 ? "" : "s"}`;
  }

  if (mins === 0) {
    return `${hrs} hr${hrs === 1 ? "" : "s"}`;
  }

  return `${hrs} hr${hrs === 1 ? "" : "s"} ${mins} min${mins === 1 ? "" : "s"}`;
}
