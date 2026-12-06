import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";
import { loadAds } from "./data.js";
import { renderScatterplot } from "./chart.js";

// Cache page elements
const chartContainer = d3.select("#chart");
const companyFilter = d3.select("#company-filter");
const companyFilterButton = d3.select("#company-filter-button");
const companyFilterLabel = d3.select("#company-filter-label");
const companyFilterMenu = d3.select("#company-filter-menu");
const companyOptions = d3.select("#company-options");
const categoryFilter = d3.select("#category-filter");
const categoryFilterButton = d3.select("#category-filter-button");
const categoryFilterLabel = d3.select("#category-filter-label");
const categoryFilterMenu = d3.select("#category-filter-menu");
const categoryOptions = d3.select("#category-options");
const selectedAdPanel = d3.select("#selected-ad-panel");
const selectedAdTitle = d3.select("#selected-ad-title");
const selectedAdCompany = d3.select("#selected-ad-company");
const selectedAdYear = d3.select("#selected-ad-year");
const selectedAdViews = d3.select("#selected-ad-views");
const selectedAdCategoryList = d3.select("#selected-ad-category-list");
const filterSelectedCompanyButton = d3.select("#filter-selected-company");
const filterSelectedCategoriesButton = d3.select(
  "#filter-selected-categories"
);
const videoLinkLabel = d3.select("#video-link-label");
const videoLinkDisplay = d3.select("#video-link-display");
const copyLinkButton = d3.select("#copy-link-button");
const openLinkButton = d3.select("#open-link-button");

// Define category options
const categoryDefinitions = [
  { value: "funny", label: "Funny" },
  { value: "show_product_quickly", label: "Show product quickly" },
  { value: "patriotic", label: "Patriotic" },
  { value: "celebrity", label: "Celebrity" },
  { value: "danger", label: "Danger" },
  { value: "animals", label: "Animals" },
  { value: "use_sex", label: "Use sex" }
];

// Store app state
const state = {
  ads: [],
  selectedCompanies: new Set(),
  selectedCategories: new Set(),
  selectedAd: null
};

// Format view counts
const formatViewCount = d3.format(",.0f");

// Render chart
function render() {
  if (!state.ads.length) return;

  renderScatterplot(chartContainer, state.ads, {
    selectedCompanies: state.selectedCompanies,
    selectedCategories: state.selectedCategories,
    selectedAdId: state.selectedAd?.id,
    onDotClick: selectAd
  });
}

// Get ad categories
function getAdCategories(ad) {
  return categoryDefinitions.filter(({ value }) => ad.categories?.[value]);
}

// Display selected ad
function selectAd(ad) {
  state.selectedAd = ad;
  displaySelectedAd(ad);
}

// Update selected ad panel
function displaySelectedAd(ad) {
  const categories = getAdCategories(ad);
  const videoUrl = String(ad.youtubeUrl ?? "").trim();
  const videoTitle = String(ad.title ?? "").trim() || ad.brand;
  const hasVideoUrl = videoUrl !== "";
  const categoryTags = categories.length
    ? categories
    : [{ value: "none", label: "No listed categories", isEmpty: true }];

  selectedAdPanel.property("hidden", false);
  selectedAdTitle.text(videoTitle);
  selectedAdCompany.text(ad.brand);
  selectedAdYear.text(ad.year);
  selectedAdViews.text(`${formatViewCount(ad.viewCount)} views`);

  selectedAdCategoryList
    .selectAll("span")
    .data(categoryTags, ({ value }) => value)
    .join("span")
    .attr("class", ({ isEmpty }) =>
      isEmpty ? "category-empty" : "category-tag"
    )
    .text(({ label }) => label);

  filterSelectedCompanyButton
    .text(`Filter by ${ad.brand}`)
    .property("disabled", false);

  filterSelectedCategoriesButton
    .text(
      categories.length
        ? `Filter by ${categories.map(({ label }) => label).join(", ")}`
        : "No categories to filter by"
    )
    .property("disabled", categories.length === 0);

  videoLinkLabel.text(`Video link: ${videoTitle}`);
  videoLinkDisplay.property("value", videoUrl);
  copyLinkButton.property("disabled", !hasVideoUrl).text("Copy link");
  openLinkButton.property("disabled", !hasVideoUrl);
}

// Copy video link
let copyButtonTimeout;

async function copyVideoLink() {
  const videoUrl = videoLinkDisplay.property("value");
  if (!videoUrl) return;

  await navigator.clipboard.writeText(videoUrl);
  copyLinkButton.text("Copied");

  window.clearTimeout(copyButtonTimeout);
  copyButtonTimeout = window.setTimeout(() => {
    copyLinkButton.text("Copy link");
  }, 1500);
}

// Open video link
function openVideoLink() {
  const videoUrl = videoLinkDisplay.property("value");
  if (!videoUrl) return;

  window.open(videoUrl, "_blank", "noopener,noreferrer");
}

// Update filter label
function updateFilterLabel(label, selectedValues, singular, plural) {
  const selectedCount = selectedValues.size;

  label.text(
    selectedCount === 0
      ? `Select ${plural}`
      : `${selectedCount} ${selectedCount === 1 ? singular : plural} selected`
  );
}

// Checkbox options
function buildCheckboxOptions(container, options, selectedValues, onChange) {
  const filterOptions = container
    .selectAll(".filter-option")
    .data(options, ({ value }) => value)
    .join((enter) => {
      const option = enter.append("label").attr("class", "filter-option");
      option.append("input").attr("type", "checkbox");
      option.append("span");
      return option;
    });

  filterOptions
    .select("input")
    .attr("value", ({ value }) => value)
    .property("checked", ({ value }) => selectedValues.has(value))
    .on("change", function (_, { value }) {
      onChange(value, this.checked);
    });

  filterOptions.select("span").text(({ label }) => label);
}

// Build filter options
function buildFilterOptions({
  button,
  label,
  container,
  options,
  selectedValues,
  singular,
  plural
}) {
  buildCheckboxOptions(container, options, selectedValues, (value, isSelected) => {
    if (isSelected) {
      selectedValues.add(value);
    } else {
      selectedValues.delete(value);
    }

    updateFilterLabel(label, selectedValues, singular, plural);
    render();
  });

  button.property("disabled", false);
  updateFilterLabel(label, selectedValues, singular, plural);
}

// Build filter controls
function buildFilterControls() {
  const companies = Array.from(
    new Set(state.ads.map(({ brand }) => brand))
  )
    .sort((a, b) => a.localeCompare(b))
    .map((company) => ({ value: company, label: company }));

  buildFilterOptions({
    button: companyFilterButton,
    label: companyFilterLabel,
    container: companyOptions,
    options: companies,
    selectedValues: state.selectedCompanies,
    singular: "company",
    plural: "companies"
  });

  buildFilterOptions({
    button: categoryFilterButton,
    label: categoryFilterLabel,
    container: categoryOptions,
    options: categoryDefinitions,
    selectedValues: state.selectedCategories,
    singular: "category",
    plural: "categories"
  });
}

// Sync filter controls
function syncFilterControls() {
  companyOptions
    .selectAll("input")
    .property("checked", ({ value }) => state.selectedCompanies.has(value));

  categoryOptions
    .selectAll("input")
    .property("checked", ({ value }) => state.selectedCategories.has(value));

  updateFilterLabel(
    companyFilterLabel,
    state.selectedCompanies,
    "company",
    "companies"
  );

  updateFilterLabel(
    categoryFilterLabel,
    state.selectedCategories,
    "category",
    "categories"
  );
}

// Clear filters
function clearFilters() {
  state.selectedCompanies.clear();
  state.selectedCategories.clear();
}

// Filter by selected company
function filterBySelectedCompany() {
  if (!state.selectedAd) return;

  clearFilters();
  state.selectedCompanies.add(state.selectedAd.brand);
  syncFilterControls();
  closeDropdowns();
  render();
}

// Filter by selected categories
function filterBySelectedCategories() {
  if (!state.selectedAd) return;

  const categories = getAdCategories(state.selectedAd);
  if (!categories.length) return;

  clearFilters();
  categories.forEach(({ value }) => state.selectedCategories.add(value));
  syncFilterControls();
  closeDropdowns();
  render();
}

// Set dropdown state
function setDropdownOpen(button, menu, isOpen) {
  button.classed("is-open", isOpen);
  menu.property("hidden", !isOpen);
}

// Close dropdowns
function closeDropdowns() {
  setDropdownOpen(companyFilterButton, companyFilterMenu, false);
  setDropdownOpen(categoryFilterButton, categoryFilterMenu, false);
}

// Toggle dropdown state
function toggleDropdown(button, menu, otherButton, otherMenu) {
  setDropdownOpen(otherButton, otherMenu, false);
  setDropdownOpen(button, menu, menu.property("hidden"));
}

// Dropdown events
companyFilterButton.on("click", () => {
  toggleDropdown(
    companyFilterButton,
    companyFilterMenu,
    categoryFilterButton,
    categoryFilterMenu
  );
});

categoryFilterButton.on("click", () => {
  toggleDropdown(
    categoryFilterButton,
    categoryFilterMenu,
    companyFilterButton,
    companyFilterMenu
  );
});

// Close dropdowns on click
d3.select(document).on("click", (event) => {
  if (!companyFilter.node().contains(event.target)) {
    setDropdownOpen(companyFilterButton, companyFilterMenu, false);
  }

  if (!categoryFilter.node().contains(event.target)) {
    setDropdownOpen(categoryFilterButton, categoryFilterMenu, false);
  }
});

// Close dropdowns on esc
d3.select(document).on("keydown", (event) => {
  if (event.key !== "Escape") return;

  const companyMenuOpen = !companyFilterMenu.property("hidden");
  const categoryMenuOpen = !categoryFilterMenu.property("hidden");

  if (companyMenuOpen || categoryMenuOpen) {
    closeDropdowns();
    (companyMenuOpen ? companyFilterButton : categoryFilterButton)
      .node()
      .focus();
  }
});

// Selected ad actions
filterSelectedCompanyButton.on("click", filterBySelectedCompany);
filterSelectedCategoriesButton.on("click", filterBySelectedCategories);
copyLinkButton.on("click", copyVideoLink);
openLinkButton.on("click", openVideoLink);

// Initialize page
async function initialize() {
  const dataUrl = new URL("../youtube.csv", import.meta.url);
  state.ads = await loadAds(dataUrl);
  buildFilterControls();
  render();
}

// Handle window resize
let resizeFrame;

d3.select(window).on("resize", () => {
  window.cancelAnimationFrame(resizeFrame);
  resizeFrame = window.requestAnimationFrame(render);
});

initialize();





