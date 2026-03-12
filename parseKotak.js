const crypto = require("crypto");

function htmlToText(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function parseKotakTransaction(raw) {
  const text = raw.includes("<html") ? htmlToText(raw) : raw;

  // normalize spacing (important for HTML emails)
  const normalized = text.replace(/\s+/g, " ").trim();

  // Format: "INR 80 spent at UPI-xxx-MERCHANT on 12/03/26 at 14:18:43"
  const match = normalized.match(
    /INR\s+([\d.]+)\s+spent\s+at\s+(?:UPI-[\d-]+-)?(.+?)\s+on\s+(\d{2}\/\d{2}\/\d{2})/i
  );

  if (!match) return null;

  const [, amount, merchant, dateStr] = match;

  const [day, month, year] = dateStr.split("/");

  const timeMatch = normalized.match(/at\s+(\d{2}:\d{2}:\d{2})/i);

  const dateObj = new Date(
    `20${year}-${month}-${day}T${timeMatch?.[1] ?? "00:00:00"}`
  );

  return {
    amount: Number(amount),
    merchant: merchant.trim(),
    date: Math.floor(dateObj.getTime() / 1000),
    type: "Debit",
    source: "Kotak Credit Card",
    rawText: normalized
  };
}

module.exports = { parseKotakTransaction };
