function htmlToText(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ") // remove styles
    .replace(/<script[\s\S]*?<\/script>/gi, " ") // remove scripts
    .replace(/<br\s*\/?>/gi, "\n") // preserve line breaks
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ") // remove remaining tags
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function parseYesBankTransaction(raw) {
  const text = raw.includes("<html") ? htmlToText(raw) : raw;

  const normalized = text.replace(/\s+/g, " ").trim();

  // Match main structure (same idea as Kotak)
  const match = normalized.match(
    /INR\s+([\d.]+)\s+has\s+been\s+spent\s+on\s+your\s+YES\s+BANK\s+Credit\s+Card.*?\s+at\s+(.+?)\s+on\s+(\d{2}-\d{2}-\d{4})/i
  );

  if (!match) return null;

  let [, amount, merchant, dateStr] = match;

  // Clean merchant (same philosophy as Kotak)
  merchant = merchant
    .replace(/^UPI[_\-\s]?/i, "")
    .trim();

  const [day, month, year] = dateStr.split("-");

  // Extract time separately (same as Kotak)

  const timeMatch = normalized.match(
    /\d{2}-\d{2}-\d{4}\s+at\s+(\d{2}:\d{2}:\d{2})\s*(am|pm)/i
  );

  let time = "00:00:00";

  if (timeMatch) {
    let [hours, minutes, seconds] = timeMatch[1].split(":").map(Number);
    const ampm = timeMatch[2].toLowerCase();

    if (ampm === "pm" && hours !== 12) hours += 12;
    if (ampm === "am" && hours === 12) hours = 0;

    time = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  const dateObj = new Date(`${year}-${month}-${day}T${time}+05:30`);

  if (isNaN(dateObj.getTime())) {
    console.log("❌ INVALID DATE:", { dateStr, time, normalized });
    return null;
  }
  return {
    amount: Number(amount),
    merchant,
    date: Math.floor(dateObj.getTime() / 1000),
    type: "Debit",
    source: "YES Bank Credit Card",
    rawText: normalized
  };
}

module.exports = { parseYesBankTransaction };
