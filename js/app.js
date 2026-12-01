import { loadAds } from "./data.js";
import { renderScatterplot } from "./chart.js";

// Check page element ids and store as js variable
const chartContainer = document.querySelector("#chart");
const companyFilter = document.querySelector("#company-filter");
const companyFilterButton = document.querySelector("#company-filter-button");
const companyFilterLabel = document.querySelector("#company-filter-label");
const companyFilterMenu = document.querySelector("#company-filter-menu");
const companyOptions = document.querySelector("#company-options");
const categoryFilter = document.querySelector("#category-filter");
const categoryFilterButton = document.querySelector("#category-filter-button");
const categoryFilterLabel = document.querySelector("#category-filter-label");
const categoryFilterMenu = document.querySelector("#category-filter-menu");
const categoryOptions = document.querySelector("#category-options");
const videoLinkLabel = document.querySelector("#video-link-label");
const videoLinkDisplay = document.querySelector("#video-link-display");
const copyLinkButton = document.querySelector("#copy-link-button");
const openLinkButton = document.querySelector("#open-link-button");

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
  selectedCategories: new Set()
};

// Render chart
function render() {
  if (!state.ads.length) return;

  renderScatterplot(chartContainer, state.ads, {
    selectedCompanies: state.selectedCompanies,
    selectedCategories: state.selectedCategories,
    onDotClick: displayVideoLink
  });
}

// Display video link
function displayVideoLink(ad) {
  const videoUrl = String(ad.youtubeUrl ?? "").trim();
  const videoTitle = String(ad.title ?? "").trim() || ad.brand;
  const hasVideoUrl = videoUrl !== "";

  videoLinkLabel.textContent = `Video link: ${videoTitle}`;
  videoLinkDisplay.value = videoUrl;
  copyLinkButton.disabled = !hasVideoUrl;
  openLinkButton.disabled = !hasVideoUrl;
  copyLinkButton.textContent = "Copy link";
}

// Copy video link
let copyButtonTimeout;

async function copyVideoLink() {
  const videoUrl = videoLinkDisplay.value;
  if (!videoUrl) return;

  await navigator.clipboard.writeText(videoUrl);
  copyLinkButton.textContent = "Copied";
  window.clearTimeout(copyButtonTimeout);
  copyButtonTimeout = window.setTimeout(() => {
    copyLinkButton.textContent = "Copy link";
  }, 1500);
}

// Open video link
function openVideoLink() {
  const videoUrl = videoLinkDisplay.value;
  if (!videoUrl) return;

  window.open(videoUrl, "_blank", "noopener,noreferrer");
}

// Update filter label
function updateFilterLabel(label, selectedValues, singular, plural) {
  const selectedCount = selectedValues.size;

  label.textContent =
    selectedCount === 0
      ? `Select ${plural}`
      : `${selectedCount} ${selectedCount === 1 ? singular : plural} selected`;
}

// Build checkbox options
function buildCheckboxOptions(container, options, selectedValues, onChange) {
  const checkboxes = document.createDocumentFragment();

  options.forEach(({ value, label }) => {
    const option = document.createElement("label");
    option.className = "filter-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = value;
    checkbox.checked = selectedValues.has(value);
    checkbox.addEventListener("change", () => {
      onChange(value, checkbox.checked);
    });

    const optionLabel = document.createElement("span");
    optionLabel.textContent = label;
    option.append(checkbox, optionLabel);
    checkboxes.append(option);
  });

  container.replaceChildren(checkboxes);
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

  button.disabled = false;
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

// Set dropdown state
function setDropdownOpen(button, menu, isOpen) {
  button.classList.toggle("is-open", isOpen);
  menu.hidden = !isOpen;
}

// Toggle dropdown state
function toggleDropdown(button, menu, otherButton, otherMenu) {
  setDropdownOpen(otherButton, otherMenu, false);
  setDropdownOpen(button, menu, menu.hidden);
}

// Dropdown events
companyFilterButton.addEventListener("click", () => {
  toggleDropdown(
    companyFilterButton,
    companyFilterMenu,
    categoryFilterButton,
    categoryFilterMenu
  );
});

categoryFilterButton.addEventListener("click", () => {
  toggleDropdown(
    categoryFilterButton,
    categoryFilterMenu,
    companyFilterButton,
    companyFilterMenu
  );
});

// Close dropdowns on external clicks
document.addEventListener("click", (event) => {
  if (!companyFilter.contains(event.target)) {
    setDropdownOpen(companyFilterButton, companyFilterMenu, false);
  }

  if (!categoryFilter.contains(event.target)) {
    setDropdownOpen(categoryFilterButton, categoryFilterMenu, false);
  }
});

// Close dropdowns with esc
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  const companyMenuOpen = !companyFilterMenu.hidden;
  const categoryMenuOpen = !categoryFilterMenu.hidden;

  if (companyMenuOpen || categoryMenuOpen) {
    setDropdownOpen(companyFilterButton, companyFilterMenu, false);
    setDropdownOpen(categoryFilterButton, categoryFilterMenu, false);
    (companyMenuOpen ? companyFilterButton : categoryFilterButton).focus();
  }
});

// Video link actions
copyLinkButton.addEventListener("click", copyVideoLink);
openLinkButton.addEventListener("click", openVideoLink);

// Initialize page
async function initialize() {
  const dataUrl = new URL("../youtube.csv", import.meta.url);
  state.ads = await loadAds(dataUrl);
  buildFilterControls();
  render();
}

// Handle window resize
let resizeFrame;

window.addEventListener("resize", () => {
  window.cancelAnimationFrame(resizeFrame);
  resizeFrame = window.requestAnimationFrame(render);
});

initialize();







