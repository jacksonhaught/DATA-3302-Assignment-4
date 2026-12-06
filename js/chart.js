import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm";

// Chart settings
const chartHeight = 600;
const minViewCount = 500;
const yDomain = [1, 1_000_000_000];
const margin = {
  top: 80,
  right: 35,
  bottom: 70,
  left: 85
};
const jitterStrength = 0.3;
const dotRadius = 4;
const majorLogTicks = d3.range(10).map((power) => 10 ** power);
const majorLogTickSet = new Set(majorLogTicks);
const formatAxisTick = d3.format(",");
const formatYear = d3.format("d");
const chartInstructions =
  "Scroll or pinch to zoom. Drag to pan. Click a dot to display its details.";

// Wrap SVG text
function appendWrappedText(
  layer,
  { x, y, width, text, fontSize, lineHeight, fill }
) {
  const textElement = layer
    .append("text")
    .attr("x", x)
    .attr("y", y)
    .attr("font-size", fontSize)
    .attr("fill", fill);

  const words = text.split(/\s+/);
  let line = [];
  let lineCount = 1;
  let tspan = textElement.append("tspan").attr("x", x).attr("y", y);

  words.forEach((word) => {
    line.push(word);
    tspan.text(line.join(" "));

    if (tspan.node().getComputedTextLength() > width && line.length > 1) {
      line.pop();
      tspan.text(line.join(" "));
      line = [word];
      lineCount += 1;

      tspan = textElement
        .append("tspan")
        .attr("x", x)
        .attr("y", y + (lineCount - 1) * lineHeight)
        .text(word);
    }
  });
}

// Render scatterplot
export function renderScatterplot(
  container,
  ads,
  { selectedCompanies, selectedCategories, selectedAdId, onDotClick }
) {
  const chartWidth = Math.max(
    760,
    Math.floor(container.node().clientWidth || 960)
  );
  const plotWidth = chartWidth - margin.left - margin.right;

  // Build chart scales
  const yearLevels = Array.from(new Set(ads.map(({ year }) => year))).sort(
    d3.ascending
  );
  const [firstYear, lastYear] = d3.extent(yearLevels);

  const x = d3
    .scaleLinear()
    .domain([firstYear - 0.5, lastYear + 0.5])
    .range([margin.left, chartWidth - margin.right]);

  const y = d3
    .scaleLog()
    .domain(yDomain)
    .range([chartHeight - margin.bottom, margin.top]);

  // Filter scatterplot data
  const scatterData = ads.filter(
    ({ viewCount }) => Number.isFinite(viewCount) && viewCount >= minViewCount
  );

  const hasCompanySelection = selectedCompanies.size > 0;
  const hasCategorySelection = selectedCategories.size > 0;

  const matchesCompany = (ad) =>
    !hasCompanySelection || selectedCompanies.has(ad.brand);

  const matchesCategory = (ad) =>
    !hasCategorySelection ||
    Array.from(selectedCategories).every(
      (category) => ad.categories?.[category]
    );

  const isHighlighted = (ad) => matchesCompany(ad) && matchesCategory(ad);
  const isSelected = (ad) => ad.id === selectedAdId;

  // Generate jitter offsets
  const random = d3.randomLcg(42);
  const yearSpacing = Math.abs(x(firstYear + 1) - x(firstYear));

  const jitterOffsets = new Map(
    scatterData.map((ad) => [
      ad,
      (random() - 0.5) * yearSpacing * jitterStrength
    ])
  );

  // Clear chart container
  container.selectAll("*").remove();

  // Create SVG layers
  const svg = container
    .append("svg")
    .attr("width", chartWidth)
    .attr("height", chartHeight)
    .attr("viewBox", `0 0 ${chartWidth} ${chartHeight}`)
    .style("touch-action", "none");

  const clipId = "scatterplot-clip";
  const plotBounds = [
    [margin.left, margin.top],
    [chartWidth - margin.right, chartHeight - margin.bottom]
  ];

  svg
    .append("defs")
    .append("clipPath")
    .attr("id", clipId)
    .append("rect")
    .attr("x", margin.left)
    .attr("y", margin.top)
    .attr("width", plotWidth)
    .attr("height", chartHeight - margin.top - margin.bottom);

  const titleLayer = svg.append("g").attr("class", "title-layer");
  const gridLayer = svg.append("g").attr("class", "grid-layer");
  const dotsLayer = svg
    .append("g")
    .attr("class", "dots-layer")
    .attr("clip-path", `url(#${clipId})`);
  const xAxisLayer = svg.append("g").attr("class", "x-axis");
  const yAxisLayer = svg.append("g").attr("class", "y-axis");
  const axisLabelLayer = svg.append("g").attr("class", "axis-label-layer");

  // Render chart labels
  titleLayer
    .append("text")
    .attr("x", margin.left)
    .attr("y", 25)
    .attr("font-size", 20)
    .attr("font-weight", "bold")
    .text("Observed YouTube Views for Individual Ads by Super Bowl Year");

  appendWrappedText(titleLayer, {
    x: margin.left,
    y: 48,
    width: chartWidth - margin.left - margin.right,
    text: chartInstructions,
    fontSize: 13,
    lineHeight: 18,
    fill: "#4B5563"
  });

  // Create scatterplot dots
  const dots = dotsLayer
    .selectAll("circle")
    .data(scatterData, (ad) => ad.id)
    .join("circle")
    .attr("fill", (ad) => (isSelected(ad) ? "#F59E0B" : "#1D4ED8"))
    .attr("stroke", (ad) => (isSelected(ad) ? "#92400E" : "none"))
    .attr("stroke-width", (ad) => (isSelected(ad) ? 1.5 : 0))
    .attr("opacity", (ad) =>
      isSelected(ad) || isHighlighted(ad) ? 1 : 0.2
    )
    .attr("cursor", "pointer")
    .sort(
      (a, b) =>
        Number(isSelected(a) || isHighlighted(a)) -
        Number(isSelected(b) || isHighlighted(b))
    );

  dots.on("click", (_, ad) => {
    dots
      .attr("fill", (candidate) =>
        candidate.id === ad.id ? "#F59E0B" : "#1D4ED8"
      )
      .attr("stroke", (candidate) =>
        candidate.id === ad.id ? "#92400E" : "none"
      )
      .attr("stroke-width", (candidate) => (candidate.id === ad.id ? 1.5 : 0))
      .attr("opacity", (candidate) =>
        candidate.id === ad.id || isHighlighted(candidate) ? 1 : 0.2
      );

    onDotClick(ad);
  });

  // Update zoomed chart
  function updateZoom(transform) {
    const zoomedX = transform.rescaleX(x);
    const zoomedY = transform.rescaleY(y);

    const [firstVisibleYear, lastVisibleYear] = zoomedX
      .domain()
      .sort(d3.ascending);

    const visibleYears = yearLevels.filter(
      (year) =>
        year >= Math.ceil(firstVisibleYear) &&
        year <= Math.floor(lastVisibleYear)
    );

    const [minimumViewCount, maximumViewCount] = zoomedY
      .domain()
      .sort(d3.ascending);

    // Preserve boundary ticks
    const boundaryTolerance = 1e-9;
    const visibleMajorTicks = majorLogTicks.filter(
      (tick) =>
        tick >= minimumViewCount / (1 + boundaryTolerance) &&
        tick <= maximumViewCount * (1 + boundaryTolerance)
    );

    const yAxisTicks =
      visibleMajorTicks.length >= 2 ? visibleMajorTicks : zoomedY.ticks(5);

    const grid = gridLayer
      .attr("transform", `translate(${margin.left}, 0)`)
      .call(
        d3
          .axisLeft(zoomedY)
          .tickValues(zoomedY.ticks(100))
          .tickSize(-plotWidth)
          .tickFormat("")
      );

    grid.select(".domain").remove();

    grid
      .selectAll(".tick line")
      .attr("stroke", (tick) =>
        majorLogTickSet.has(tick) ? "#E5E7EB" : "#F3F4F6"
      )
      .attr("stroke-width", 1);

    xAxisLayer
      .attr("transform", `translate(0, ${chartHeight - margin.bottom})`)
      .call(
        d3
          .axisBottom(zoomedX)
          .tickValues(visibleYears)
          .tickFormat(formatYear)
          .tickSizeOuter(0)
      );

    yAxisLayer
      .attr("transform", `translate(${margin.left}, 0)`)
      .call(
        d3
          .axisLeft(zoomedY)
          .tickValues(yAxisTicks)
          .tickFormat(formatAxisTick)
      );

    dots
      .attr("cx", (ad) =>
        transform.applyX(x(ad.year) + jitterOffsets.get(ad))
      )
      .attr("cy", (ad) => transform.applyY(y(ad.viewCount)))
      .attr("r", dotRadius);
  }

  // Configure zoom behavior
  const zoom = d3
    .zoom()
    .scaleExtent([1, 5])
    .extent(plotBounds)
    .translateExtent(plotBounds)
    .on("zoom", (event) => updateZoom(event.transform));

  svg.call(zoom);
  updateZoom(d3.zoomIdentity);

  // Add y axis label
  axisLabelLayer
    .append("text")
    .attr("transform", `translate(20, ${chartHeight / 2}) rotate(-90)`)
    .attr("text-anchor", "middle")
    .attr("font-size", 12)
    .text("Observed YouTube views (log scale)");
}




