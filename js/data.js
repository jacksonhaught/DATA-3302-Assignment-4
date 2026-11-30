import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";

// Parse numeric values
function parseNumber(value) {
  const text = String(value ?? "").trim();
  return text === "" || text === "NA" ? NaN : Number(text);
}

// Parse category flags
function parseBoolean(value) {
  return String(value ?? "").trim().toLowerCase() === "true";
}

// Clean advertisement data
function cleanAds(rawAds) {
  const seen = new Set();
  const ads = [];

  for (const row of rawAds) {
    const key = JSON.stringify(row);

    if (seen.has(key)) continue;
    seen.add(key);

    const year = parseNumber(row.year);
    if (!Number.isInteger(year)) continue;

    const rawBrand = String(row.brand ?? "").trim();
    // Normalize brand name
    const brand = rawBrand === "Hynudai" ? "Hyundai" : rawBrand || "Unknown";

    ads.push({
      year,
      viewCount: parseNumber(row.view_count),
      brand,
      categories: {
        funny: parseBoolean(row.funny),
        show_product_quickly: parseBoolean(row.show_product_quickly),
        patriotic: parseBoolean(row.patriotic),
        celebrity: parseBoolean(row.celebrity),
        danger: parseBoolean(row.danger),
        animals: parseBoolean(row.animals),
        use_sex: parseBoolean(row.use_sex)
      },
      id: String(row.id ?? "").trim(),
      youtubeUrl: String(row.youtube_url ?? "").trim(),
      title: String(row.title ?? "").trim()
    });
  }

  return ads;
}

// Load CSV data
export async function loadAds(url) {
  return cleanAds(await d3.csv(url));
}
