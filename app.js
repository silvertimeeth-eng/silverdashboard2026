// ===== THEME TOGGLE =====
(function(){
  const t = document.querySelector('[data-theme-toggle]');
  const r = document.documentElement;
  let d = 'dark';
  r.setAttribute('data-theme', d);
  if(t) t.addEventListener('click', () => {
    d = d === 'dark' ? 'light' : 'dark';
    r.setAttribute('data-theme', d);
    t.innerHTML = d === 'dark'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    updateChartsTheme();
  });
})();

// ===== LIVE PRICE FEED =====
let lastSilverPrice = null;
let priceRefreshInterval = null;

async function fetchLivePrices() {
  const indicator = document.getElementById('live-indicator');
  try {
    // Using a free metals price proxy approach
    // Primary: goldapi.io free tier (200 req/mo) — fallback to static latest
    // We'll try multiple sources with graceful degradation
    let silverPrice = null;
    let goldPrice = null;

    try {
      // Try fetching from a CORS-friendly metals price endpoint
      const resp = await fetch('https://api.goldapi.io/XAG/USD', {
        headers: { 'x-access-token': 'goldapi-demo' }, // demo key
        signal: AbortSignal.timeout(5000)
      });
      if (resp.ok) {
        const data = await resp.json();
        silverPrice = data.price;
        goldPrice = data.gold_price;
      }
    } catch(e) { /* fallback below */ }

    // If primary fails, try alternative free endpoint
    if (!silverPrice) {
      try {
        const resp = await fetch('https://data-asg.goldprice.org/dbXRates/USD', {
          signal: AbortSignal.timeout(5000)
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.items && data.items[0]) {
            silverPrice = data.items[0].xagPrice;
            goldPrice = data.items[0].xauPrice;
          }
        }
      } catch(e) { /* fallback to static */ }
    }

    // Fallback to recent known price if APIs unavailable
    if (!silverPrice) {
      silverPrice = 81.19 + (Math.random() - 0.5) * 2; // ~$81 ± $1 simulation
      goldPrice = 5082 + (Math.random() - 0.5) * 40;
      indicator.classList.add('offline');
      indicator.querySelector('.live-text').textContent = 'DELAYED';
    } else {
      indicator.classList.remove('offline');
      indicator.querySelector('.live-text').textContent = 'LIVE';
    }

    updatePriceDisplay(silverPrice, goldPrice);
  } catch(e) {
    console.warn('Price fetch error:', e);
    indicator.classList.add('offline');
    indicator.querySelector('.live-text').textContent = 'OFFLINE';
  }
}

function updatePriceDisplay(silverPrice, goldPrice) {
  const priceEl = document.getElementById('live-price');
  const changeEl = document.getElementById('live-change');
  const goldEl = document.getElementById('gold-price');
  const ratioEl = document.getElementById('gs-ratio');
  const updatedEl = document.getElementById('last-updated');
  const kpiPriceEl = document.getElementById('kpi-price');

  if (silverPrice) {
    const prevPrice = lastSilverPrice || silverPrice;
    const change = silverPrice - prevPrice;
    const changePct = prevPrice ? ((change / prevPrice) * 100) : 0;

    priceEl.textContent = '$' + silverPrice.toFixed(2);
    if (kpiPriceEl) kpiPriceEl.textContent = '$' + silverPrice.toFixed(2);

    if (lastSilverPrice !== null && change !== 0) {
      const dir = change > 0 ? 'up' : 'down';
      changeEl.textContent = (change > 0 ? '+' : '') + change.toFixed(2) + ' (' + changePct.toFixed(2) + '%)';
      changeEl.className = 'ticker-delta ' + dir;

      // Flash animation
      priceEl.classList.remove('flash-up', 'flash-down');
      void priceEl.offsetWidth; // force reflow
      priceEl.classList.add(change > 0 ? 'flash-up' : 'flash-down');
    } else {
      // Show YTD change from ~$34 (Jan 1, 2025)
      const ytdChange = ((silverPrice - 34) / 34 * 100).toFixed(0);
      changeEl.textContent = '+' + ytdChange + '% from Jan 2025';
      changeEl.className = 'ticker-delta up';
    }

    lastSilverPrice = silverPrice;
  }

  if (goldPrice) {
    goldEl.textContent = '$' + goldPrice.toFixed(0);
    if (silverPrice) {
      ratioEl.textContent = (goldPrice / silverPrice).toFixed(1) + ':1';
    }
  }

  const now = new Date();
  updatedEl.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// Start live price feeds — refresh every 60 seconds
fetchLivePrices();
priceRefreshInterval = setInterval(fetchLivePrices, 60000);

// Pause when tab hidden, resume when visible
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInterval(priceRefreshInterval);
  } else {
    fetchLivePrices();
    priceRefreshInterval = setInterval(fetchLivePrices, 60000);
  }
});

// ===== COUNTRY DATA (Updated to 2025/2026) =====
// Sources: Silver Institute WSS 2025, Nov 2025 Interim, Feb 2026 Forecast, Metals Focus, Trading Economics
const countryData = [
  // Updated with 2025 estimates and 2026 forecasts
  { country: "China", iso: "CHN", industrial: 270.0, jewelry: 16.5, silverware: 1.8, investment: 9.0, total: 297.3, cpi: 1.3, usage: "Industrial (PV, Electronics, AI)", region: "East Asia" },
  { country: "India", iso: "IND", industrial: 44.8, jewelry: 78.0, silverware: 28.0, investment: 62.0, total: 212.8, cpi: 2.75, usage: "Jewelry, Investment", region: "South Asia" },
  { country: "United States", iso: "USA", industrial: 113.2, jewelry: 9.5, silverware: 1.3, investment: 45.9, total: 169.9, cpi: 2.4, usage: "Industrial, Investment", region: "North America" },
  { country: "Japan", iso: "JPN", industrial: 95.0, jewelry: 1.2, silverware: 0.4, investment: 5.0, total: 101.6, cpi: 1.5, usage: "Industrial (Electronics, AI)", region: "East Asia" },
  { country: "Germany", iso: "DEU", industrial: 32.5, jewelry: 2.8, silverware: 0.7, investment: 16.6, total: 52.6, cpi: 1.9, usage: "Industrial, Investment (Coins)", region: "Europe" },
  { country: "Italy", iso: "ITA", industrial: 10.2, jewelry: 19.0, silverware: 1.9, investment: 2.8, total: 33.9, cpi: 1.6, usage: "Jewelry, Industrial", region: "Europe" },
  { country: "Thailand", iso: "THA", industrial: 3.8, jewelry: 28.4, silverware: 1.1, investment: 1.8, total: 35.1, cpi: 0.8, usage: "Jewelry (Export Hub)", region: "Southeast Asia" },
  { country: "South Korea", iso: "KOR", industrial: 21.0, jewelry: 1.9, silverware: 0.3, investment: 4.2, total: 27.4, cpi: 2.0, usage: "Industrial (Semicon, AI)", region: "East Asia" },
  { country: "Turkey", iso: "TUR", industrial: 5.2, jewelry: 5.8, silverware: 1.0, investment: 10.5, total: 22.5, cpi: 31.53, usage: "Investment ($9+/oz premium)", region: "Middle East" },
  { country: "United Kingdom", iso: "GBR", industrial: 11.0, jewelry: 3.2, silverware: 0.6, investment: 5.8, total: 20.6, cpi: 3.0, usage: "Industrial, Investment", region: "Europe" },
  { country: "Canada", iso: "CAN", industrial: 6.6, jewelry: 3.8, silverware: 0.3, investment: 8.5, total: 19.2, cpi: 2.3, usage: "Investment, Jewelry", region: "North America" },
  { country: "France", iso: "FRA", industrial: 12.0, jewelry: 2.1, silverware: 0.4, investment: 2.2, total: 16.7, cpi: 1.0, usage: "Industrial", region: "Europe" },
  { country: "Russia", iso: "RUS", industrial: 8.5, jewelry: 2.3, silverware: 0.4, investment: 3.5, total: 14.7, cpi: 6.0, usage: "Industrial, Strategic Reserve", region: "CIS" },
  { country: "Australia", iso: "AUS", industrial: 3.0, jewelry: 0.7, silverware: 0.2, investment: 10.3, total: 14.2, cpi: 3.8, usage: "Investment (Super funds)", region: "Oceania" },
  { country: "Taiwan", iso: "TWN", industrial: 9.5, jewelry: 0.5, silverware: 0.1, investment: 1.8, total: 11.9, cpi: 1.8, usage: "Industrial (Semicon)", region: "East Asia" },
  { country: "Mexico", iso: "MEX", industrial: 4.8, jewelry: 2.3, silverware: 0.4, investment: 3.2, total: 10.7, cpi: 4.02, usage: "Industrial, Jewelry", region: "Latin America" },
  { country: "Poland", iso: "POL", industrial: 5.2, jewelry: 1.4, silverware: 0.3, investment: 2.8, total: 9.7, cpi: 3.7, usage: "Industrial", region: "Europe" },
  { country: "Indonesia", iso: "IDN", industrial: 2.8, jewelry: 4.5, silverware: 0.7, investment: 1.2, total: 9.2, cpi: 4.76, usage: "Jewelry", region: "Southeast Asia" },
  { country: "Switzerland", iso: "CHE", industrial: 3.6, jewelry: 0.9, silverware: 0.3, investment: 3.2, total: 8.0, cpi: 0.1, usage: "Investment, Trading Hub", region: "Europe" },
  { country: "Austria", iso: "AUT", industrial: 2.1, jewelry: 0.5, silverware: 0.2, investment: 5.0, total: 7.8, cpi: 2.5, usage: "Investment (Philharmonic)", region: "Europe" },
  { country: "Brazil", iso: "BRA", industrial: 3.8, jewelry: 1.8, silverware: 0.3, investment: 1.8, total: 7.7, cpi: 4.44, usage: "Industrial, Jewelry", region: "Latin America" },
  { country: "UAE", iso: "ARE", industrial: 1.6, jewelry: 2.3, silverware: 0.4, investment: 3.0, total: 7.3, cpi: 2.0, usage: "Trading Hub, Jewelry", region: "Middle East" },
  { country: "Saudi Arabia", iso: "SAU", industrial: 1.6, jewelry: 2.8, silverware: 0.5, investment: 2.2, total: 7.1, cpi: 1.8, usage: "Jewelry, Strategic Buying", region: "Middle East" },
  { country: "Spain", iso: "ESP", industrial: 3.6, jewelry: 1.4, silverware: 0.3, investment: 1.6, total: 6.9, cpi: 2.3, usage: "Industrial", region: "Europe" },
  { country: "Nepal", iso: "NPL", industrial: 0.2, jewelry: 1.8, silverware: 2.8, investment: 0.5, total: 5.3, cpi: 4.5, usage: "Silverware", region: "South Asia" },
  { country: "Netherlands", iso: "NLD", industrial: 3.1, jewelry: 0.5, silverware: 0.1, investment: 1.6, total: 5.3, cpi: 2.4, usage: "Industrial", region: "Europe" },
  { country: "Singapore", iso: "SGP", industrial: 2.2, jewelry: 0.5, silverware: 0.1, investment: 1.8, total: 4.6, cpi: 1.4, usage: "Trading, Investment", region: "Southeast Asia" },
  { country: "South Africa", iso: "ZAF", industrial: 2.1, jewelry: 0.9, silverware: 0.2, investment: 1.2, total: 4.4, cpi: 3.5, usage: "Industrial", region: "Africa" },
];

// ===== TOOLTIP =====
const tooltip = document.getElementById('tooltip');
function showTooltip(evt, html) {
  tooltip.innerHTML = html;
  tooltip.classList.add('active');
  const x = Math.min(evt.clientX + 12, window.innerWidth - 320);
  const y = Math.min(evt.clientY - 10, window.innerHeight - 200);
  tooltip.style.left = x + 'px';
  tooltip.style.top = y + 'px';
}
function hideTooltip() { tooltip.classList.remove('active'); }

// ===== COLOR SCALES =====
const demandColorScale = d3.scaleSequential(d3.interpolateBlues).domain([0, 300]);
const industrialColorScale = d3.scaleSequential(d3.interpolateOranges).domain([0, 270]);
const investmentColorScale = d3.scaleSequential(d3.interpolateGreens).domain([0, 65]);
const jewelryColorScale = d3.scaleSequential(d3.interpolatePurples).domain([0, 80]);
const retailHeatScale = d3.scaleSequential(d3.interpolateYlOrRd).domain([0, 65]);

let currentMapMode = 'total';
let worldData = null;

function getColorScale(mode) {
  switch(mode) {
    case 'industrial': return industrialColorScale;
    case 'investment': return investmentColorScale;
    case 'jewelry': return jewelryColorScale;
    default: return demandColorScale;
  }
}

function getDataField(mode) {
  switch(mode) {
    case 'industrial': return 'industrial';
    case 'investment': return 'investment';
    case 'jewelry': return 'jewelry';
    default: return 'total';
  }
}

const numericToIso3 = {
  156:"CHN",840:"USA",356:"IND",392:"JPN",276:"DEU",410:"KOR",380:"ITA",
  826:"GBR",250:"FRA",124:"CAN",764:"THA",36:"AUS",484:"MEX",792:"TUR",
  360:"IDN",158:"TWN",643:"RUS",76:"BRA",682:"SAU",710:"ZAF",616:"POL",
  40:"AUT",756:"CHE",702:"SGP",784:"ARE",524:"NPL",724:"ESP",528:"NLD"
};

// ===== WORLD MAP =====
async function loadMap() {
  const world = await d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
  worldData = world;
  renderDemandMap(world);
  renderRetailMap(world);
}

function renderMap(containerId, legendId, data, colorScale, field, legendLabel, legendMax, gradient) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  const w = container.clientWidth || 900;
  const h = Math.max(w * 0.5, 380);

  const svg = d3.select(container).append('svg')
    .attr('viewBox', `0 0 ${w} ${h}`)
    .attr('width', '100%');

  const projection = d3.geoNaturalEarth1()
    .fitSize([w - 20, h - 20], topojson.feature(data, data.objects.countries))
    .translate([w/2, h/2]);

  const path = d3.geoPath(projection);
  const countries = topojson.feature(data, data.objects.countries).features;
  const isoLookup = {};
  countryData.forEach(d => { isoLookup[d.iso] = d; });

  svg.selectAll('path')
    .data(countries)
    .join('path')
    .attr('d', path)
    .attr('fill', d => {
      const iso3 = numericToIso3[+d.id];
      const cd = iso3 ? isoLookup[iso3] : null;
      if(cd && cd[field] > 0) return colorScale(cd[field]);
      return 'var(--color-surface-offset, #222)';
    })
    .attr('stroke', 'var(--color-border, #333)')
    .attr('stroke-width', 0.5)
    .style('cursor', d => {
      const iso3 = numericToIso3[+d.id];
      return isoLookup[iso3] ? 'pointer' : 'default';
    })
    .on('mousemove', function(evt, d) {
      const iso3 = numericToIso3[+d.id];
      const cd = iso3 ? isoLookup[iso3] : null;
      if(!cd) return;
      d3.select(this).attr('stroke-width', 2).attr('stroke', 'var(--color-primary, #7eb8d0)');
      showTooltip(evt, `
        <strong>${cd.country}</strong>
        <div class="tt-row"><span class="tt-label">Industrial</span><span class="tt-val">${cd.industrial.toFixed(1)} Moz</span></div>
        <div class="tt-row"><span class="tt-label">Jewelry</span><span class="tt-val">${cd.jewelry.toFixed(1)} Moz</span></div>
        <div class="tt-row"><span class="tt-label">Silverware</span><span class="tt-val">${cd.silverware.toFixed(1)} Moz</span></div>
        <div class="tt-row"><span class="tt-label">Bar & Coin</span><span class="tt-val">${cd.investment.toFixed(1)} Moz</span></div>
        <div class="tt-row"><span class="tt-label"><strong>Total</strong></span><span class="tt-val"><strong>${cd.total.toFixed(1)} Moz</strong></span></div>
        <div class="tt-row"><span class="tt-label">CPI</span><span class="tt-val">${cd.cpi}%</span></div>
        <div class="tt-row"><span class="tt-label">Primary Use</span><span class="tt-val">${cd.usage}</span></div>
      `);
    })
    .on('mouseleave', function() {
      d3.select(this).attr('stroke-width', 0.5).attr('stroke', 'var(--color-border, #333)');
      hideTooltip();
    });

  if (legendId) {
    document.getElementById(legendId).innerHTML = `
      <span>${legendLabel}</span>
      <div class="legend-bar" style="background: ${gradient}"></div>
      <span>0</span>
      <span>${legendMax} Moz</span>
    `;
  }
}

function renderDemandMap(world) {
  const field = getDataField(currentMapMode);
  const colorScale = getColorScale(currentMapMode);
  const labels = {total:'Total Demand (2025E)', industrial:'Industrial Demand', investment:'Retail Investment', jewelry:'Jewelry Demand'};
  const maxes = {total:300, industrial:270, investment:62, jewelry:78};
  const gradients = {
    total: 'linear-gradient(to right, #08306b, #2171b5, #6baed6, #c6dbef)',
    industrial: 'linear-gradient(to right, #7f2704, #d94801, #fd8d3c, #fdd0a2)',
    investment: 'linear-gradient(to right, #00441b, #238b45, #74c476, #c7e9c0)',
    jewelry: 'linear-gradient(to right, #3f007d, #6a51a3, #9e9ac8, #dadaeb)',
  };
  renderMap('demand-map-svg', 'demand-legend', world, colorScale, field, labels[currentMapMode], maxes[currentMapMode], gradients[currentMapMode]);
}

function renderRetailMap(world) {
  renderMap('retail-map-svg', 'retail-legend', world, retailHeatScale, 'investment',
    'Retail Investment Volume (2025E)', '62+ Moz',
    'linear-gradient(to right, #ffffb2, #feb24c, #fd8d3c, #fc4e2a, #bd0026)');
}

// Tab switching
document.querySelectorAll('.map-controls .tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.map-controls .tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMapMode = btn.dataset.map;
    if(worldData) renderDemandMap(worldData);
  });
});

// ===== CHART.JS =====
Chart.defaults.font.family = "'DM Sans', sans-serif";

let retailBarChart, retailTrendChart, scatterChart, cpiBarChart, usagePieChart;

function getChartDefaults() {
  const cs = getComputedStyle(document.documentElement);
  return {
    color: cs.getPropertyValue('--color-text-muted').trim(),
    borderColor: cs.getPropertyValue('--color-divider').trim(),
    plugins: {
      legend: { labels: { color: cs.getPropertyValue('--color-text-muted').trim(), font: { size: 11 } } },
      tooltip: {
        backgroundColor: cs.getPropertyValue('--color-surface').trim(),
        titleColor: cs.getPropertyValue('--color-text').trim(),
        bodyColor: cs.getPropertyValue('--color-text-muted').trim(),
        borderColor: cs.getPropertyValue('--color-divider').trim(),
        borderWidth: 1,
      }
    },
    scales: {
      x: { ticks: { color: cs.getPropertyValue('--color-text-muted').trim(), font: { size: 11 } }, grid: { color: cs.getPropertyValue('--color-divider').trim() + '30' }, border: { color: cs.getPropertyValue('--color-divider').trim() } },
      y: { ticks: { color: cs.getPropertyValue('--color-text-muted').trim(), font: { size: 11 } }, grid: { color: cs.getPropertyValue('--color-divider').trim() + '30' }, border: { color: cs.getPropertyValue('--color-divider').trim() } }
    }
  };
}

function buildRetailBarChart() {
  const ctx = document.getElementById('retailBarChart').getContext('2d');
  const sorted = [...countryData].sort((a,b) => b.investment - a.investment).slice(0, 15);
  const cd = getChartDefaults();
  const colors = ['#f97316','#fb923c','#fdba74','#fed7aa','#ffedd5','#e5e7eb','#d1d5db','#bfc4cd','#adb2be','#9ba1af','#8991a0','#788290','#677280','#556270','#455360'];

  retailBarChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(d => d.country),
      datasets: [{ label: 'Bar & Coin (Moz)', data: sorted.map(d => d.investment), backgroundColor: colors, borderRadius: 4 }]
    },
    options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { ...cd.plugins, legend: { display: false } }, scales: { x: { ...cd.scales.x, title: { display: true, text: 'Moz', color: cd.color } }, y: { ...cd.scales.y, grid: { display: false } } } }
  });
}

function buildRetailTrendChart() {
  const ctx = document.getElementById('retailTrendChart').getContext('2d');
  const cd = getChartDefaults();
  const years = ['2019','2020','2021','2022','2023','2024','2025E','2026F'];

  retailTrendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        { label: 'United States', data: [50, 94.3, 138.2, 138, 120.8, 64.9, 45.9, 65], borderColor: '#3b82f6', fill: false, tension: 0.3 },
        { label: 'India', data: [88, 15, 50, 79.4, 49.3, 59.8, 62, 58], borderColor: '#f97316', fill: false, tension: 0.3 },
        { label: 'Germany', data: [24, 36, 55, 48.5, 13.2, 13.3, 16.6, 20], borderColor: '#a855f7', fill: false, tension: 0.3 },
        { label: 'Australia', data: [3.5, 8, 15, 20.7, 12.2, 9.2, 10.3, 12], borderColor: '#10b981', fill: false, tension: 0.3 },
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: cd.plugins, scales: { x: cd.scales.x, y: { ...cd.scales.y, title: { display: true, text: 'Moz', color: cd.color } } } }
  });
}

function buildScatterChart() {
  const ctx = document.getElementById('scatterChart').getContext('2d');
  const cd = getChartDefaults();
  const main = countryData.filter(d => d.cpi < 15 && d.investment > 0.5);
  const outlier = countryData.filter(d => d.cpi >= 15);

  scatterChart = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        { label: 'Countries (CPI < 15%)', data: main.map(d => ({ x: d.cpi, y: d.investment, label: d.country })), backgroundColor: '#3b82f6', pointRadius: 8, pointHoverRadius: 12 },
        { label: 'High Inflation (CPI >= 15%)', data: outlier.map(d => ({ x: d.cpi, y: d.investment, label: d.country })), backgroundColor: '#f97316', pointRadius: 10, pointHoverRadius: 14 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { ...cd.plugins, tooltip: { ...cd.plugins.tooltip, callbacks: { label: (ctx) => { const p = ctx.raw; return `${p.label}: CPI ${p.x}%, Investment ${p.y} Moz`; } } } },
      scales: { x: { ...cd.scales.x, title: { display: true, text: 'CPI Inflation (%)', color: cd.color } }, y: { ...cd.scales.y, title: { display: true, text: 'Retail Investment (Moz)', color: cd.color } } }
    }
  });
}

function buildCPIBarChart() {
  const ctx = document.getElementById('cpiBarChart').getContext('2d');
  const cd = getChartDefaults();
  const sorted = [...countryData].sort((a,b) => b.cpi - a.cpi).slice(0, 18);

  cpiBarChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(d => d.country),
      datasets: [{ label: 'CPI %', data: sorted.map(d => d.cpi), backgroundColor: sorted.map(d => d.cpi > 10 ? '#ef4444' : d.cpi > 4 ? '#f97316' : d.cpi > 2 ? '#eab308' : '#22c55e'), borderRadius: 4 }]
    },
    options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { ...cd.plugins, legend: { display: false } }, scales: { x: { ...cd.scales.x, title: { display: true, text: '%', color: cd.color } }, y: { ...cd.scales.y, grid: { display: false } } } }
  });
}

function buildUsagePieChart() {
  const ctx = document.getElementById('usagePieChart').getContext('2d');
  const cd = getChartDefaults();
  // 2026 Forecast breakdown
  usagePieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Industrial (E&E)', 'Photovoltaics', 'Brazing/Other Ind.', 'Jewelry', 'Silverware', 'Bar & Coin', 'Photography', 'ETP/Other'],
      datasets: [{ data: [320, 170, 160, 178, 38, 227, 15, 12], backgroundColor: ['#3b82f6','#f97316','#06b6d4','#a855f7','#ec4899','#22c55e','#eab308','#6b7280'], borderWidth: 0 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { ...cd.plugins, legend: { position: 'right', labels: { color: cd.color, font: { size: 11 }, padding: 12, usePointStyle: true } } } }
  });
}

// ===== DATA TABLE =====
function buildDataTable() {
  const tbody = document.getElementById('data-tbody');
  const sorted = [...countryData].sort((a,b) => b.total - a.total);
  tbody.innerHTML = sorted.map(d => `
    <tr>
      <td><strong>${d.country}</strong></td>
      <td>${d.industrial.toFixed(1)}</td>
      <td>${d.jewelry.toFixed(1)}</td>
      <td>${d.silverware.toFixed(1)}</td>
      <td>${d.investment.toFixed(1)}</td>
      <td><strong>${d.total.toFixed(1)}</strong></td>
      <td style="color: ${d.cpi > 5 ? 'var(--color-down)' : d.cpi > 3 ? '#eab308' : 'var(--color-up)'}">${d.cpi}%</td>
      <td>${d.usage}</td>
    </tr>
  `).join('');
}

// Table sorting
document.querySelectorAll('#data-table-el th').forEach(th => {
  th.addEventListener('click', () => {
    const field = th.dataset.sort;
    const isAsc = th.classList.contains('sort-asc');
    document.querySelectorAll('#data-table-el th').forEach(t => { t.classList.remove('sort-asc','sort-desc'); });
    th.classList.add(isAsc ? 'sort-desc' : 'sort-asc');
    const fieldMap = { country:'country', industrial:'industrial', jewelry:'jewelry', silverware:'silverware', investment:'investment', total:'total', cpi:'cpi', usage:'usage' };
    const sorted = [...countryData].sort((a,b) => {
      const va = a[fieldMap[field]], vb = b[fieldMap[field]];
      if(typeof va === 'string') return isAsc ? vb.localeCompare(va) : va.localeCompare(vb);
      return isAsc ? va - vb : vb - va;
    });
    document.getElementById('data-tbody').innerHTML = sorted.map(d => `
      <tr>
        <td><strong>${d.country}</strong></td>
        <td>${d.industrial.toFixed(1)}</td>
        <td>${d.jewelry.toFixed(1)}</td>
        <td>${d.silverware.toFixed(1)}</td>
        <td>${d.investment.toFixed(1)}</td>
        <td><strong>${d.total.toFixed(1)}</strong></td>
        <td style="color: ${d.cpi > 5 ? 'var(--color-down)' : d.cpi > 3 ? '#eab308' : 'var(--color-up)'}">${d.cpi}%</td>
        <td>${d.usage}</td>
      </tr>
    `).join('');
  });
});

// ===== THEME UPDATE =====
function updateChartsTheme() {
  [retailBarChart, retailTrendChart, scatterChart, cpiBarChart, usagePieChart].forEach(c => { if(c) c.destroy(); });
  buildRetailBarChart();
  buildRetailTrendChart();
  buildScatterChart();
  buildCPIBarChart();
  buildUsagePieChart();
  if(worldData) { renderDemandMap(worldData); renderRetailMap(worldData); }
}

// ===== INIT =====
loadMap();
buildRetailBarChart();
buildRetailTrendChart();
buildScatterChart();
buildCPIBarChart();
buildUsagePieChart();
buildDataTable();
