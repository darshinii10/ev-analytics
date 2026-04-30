// Initialize Lucide Icons
lucide.createIcons();

// --- Chart.js Global Config ---
Chart.defaults.color = '#9BA1A6';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(11, 15, 26, 0.9)';
Chart.defaults.plugins.tooltip.titleColor = '#FFF';
Chart.defaults.plugins.tooltip.padding = 12;
Chart.defaults.plugins.tooltip.borderColor = 'rgba(255, 255, 255, 0.1)';
Chart.defaults.plugins.tooltip.borderWidth = 1;

const neonCyan = '#00F0FF';
const neonGreen = '#00FF88';
const neonPurple = '#8A2BE2';
const gridColor = 'rgba(255, 255, 255, 0.05)';

function createGradient(ctx, color1, color2) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
}

// Global chart references
let salesGrowthChart, regionalAdoptionChart, correlationChart, costComparisonChart;

function initCharts() {
    // 1. EV Sales Growth vs Stations
    const ctx1 = document.getElementById('salesGrowthChart').getContext('2d');
    const gradientCyan = createGradient(ctx1, 'rgba(0, 240, 255, 0.5)', 'rgba(0, 240, 255, 0.0)');
    const gradientGreen = createGradient(ctx1, 'rgba(0, 255, 136, 0.5)', 'rgba(0, 255, 136, 0.0)');

    salesGrowthChart = new Chart(ctx1, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'EV Sales (Millions)',
                    data: [],
                    borderColor: neonCyan,
                    backgroundColor: gradientCyan,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#07090F',
                    pointBorderColor: neonCyan
                },
                {
                    label: 'Charging Stations (x10,000)',
                    data: [],
                    borderColor: neonGreen,
                    backgroundColor: gradientGreen,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#07090F',
                    pointBorderColor: neonGreen
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { color: gridColor, drawBorder: false } },
                y: { grid: { color: gridColor, drawBorder: false }, beginAtZero: true }
            },
            interaction: { mode: 'index', intersect: false }
        }
    });

    // 2. Regional Adoption
    const ctx2 = document.getElementById('regionalAdoptionChart').getContext('2d');
    regionalAdoptionChart = new Chart(ctx2, {
        type: 'polarArea',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    'rgba(0, 240, 255, 0.7)',
                    'rgba(0, 255, 136, 0.7)',
                    'rgba(138, 43, 226, 0.7)',
                    'rgba(255, 115, 0, 0.7)',
                    'rgba(255, 255, 255, 0.3)',
                    'rgba(255, 0, 102, 0.7)',
                    'rgba(50, 205, 50, 0.7)',
                    'rgba(255, 215, 0, 0.7)'
                ],
                borderColor: '#07090F',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'right' } },
            scales: { r: { display: false } }
        }
    });

    // 3. Correlation
    const ctx3 = document.getElementById('correlationChart').getContext('2d');
    correlationChart = new Chart(ctx3, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Regions',
                data: [],
                backgroundColor: neonCyan,
                borderColor: 'rgba(0, 240, 255, 0.5)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { title: { display: true, text: 'Stations Extrapolated', color: '#9BA1A6' }, grid: { color: gridColor } },
                y: { title: { display: true, text: 'Adoption Rate (%)', color: '#9BA1A6' }, grid: { color: gridColor } }
            }
        }
    });

    // 4. Costs
    const ctx4 = document.getElementById('costComparisonChart').getContext('2d');
    costComparisonChart = new Chart(ctx4, {
        type: 'bar',
        data: {
            labels: ['Electric Vehicle (EV)', 'Internal Combustion (ICE)'],
            datasets: [
                { label: 'Initial Cost', data: [0, 0], backgroundColor: 'rgba(138, 43, 226, 0.8)' },
                { label: 'Energy/Fuel', data: [0, 0], backgroundColor: 'rgba(0, 240, 255, 0.8)' },
                { label: 'Maintenance', data: [0, 0], backgroundColor: 'rgba(0, 255, 136, 0.8)' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { stacked: true, grid: { display: false } },
                y: { stacked: true, grid: { color: gridColor } }
            }
        }
    });
}

// Fetch APIs
const API_BASE = 'http://localhost:8000/api';

// Tab Switching logic
function switchTab(viewId, navId, title) {
    // Hide all views
    document.querySelectorAll('.view-section').forEach(view => {
        view.classList.remove('active-view');
    });

    // Remove active from all nav items
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });

    // Show correct view
    document.getElementById(viewId).classList.add('active-view');
    
    // Set active nav item
    document.getElementById(navId).classList.add('active');

    // Update title badge
    if (document.getElementById('view-title-badge')) {
        document.getElementById('view-title-badge').innerText = title;
    }

    // Force chart resize when changing display from none to block
    // to fix Chart.js canvas dimensional bugs
    if(salesGrowthChart) salesGrowthChart.resize();
    if(regionalAdoptionChart) regionalAdoptionChart.resize();
    if(correlationChart) correlationChart.resize();
    if(costComparisonChart) costComparisonChart.resize();
}

async function updateDashboard() {
    const year = document.getElementById('yearFilter').value;
    const region = document.getElementById('regionFilter').value;
    const vehicle = document.getElementById('vehicleFilter').value;

    try {
        // 1. Fetch KPIs
        const kpiRes = await fetch(`${API_BASE}/kpis?year=${year}&region=${region}&vehicle=${vehicle}`);
        const kpiData = await kpiRes.json();
        
        document.getElementById('kpi-ev-sold').innerText = kpiData.ev_sold + 'M';
        document.getElementById('kpi-stations').innerText = kpiData.stations.toLocaleString();
        document.getElementById('kpi-adoption-rate').innerText = kpiData.adoption_rate + '%';
        document.getElementById('kpi-avg-savings').innerText = '₹' + kpiData.avg_savings.toLocaleString();

        document.getElementById('current-adoption-lbl').innerText = kpiData.adoption_rate + '%';

        // 2. Fetch Growth History
        const growthRes = await fetch(`${API_BASE}/charts/growth?region=${region}&vehicle=${vehicle}`);
        const growthData = await growthRes.json();
        salesGrowthChart.data.labels = growthData.labels;
        salesGrowthChart.data.datasets[0].data = growthData.ev_sales;
        salesGrowthChart.data.datasets[1].data = growthData.stations;
        salesGrowthChart.update();

        // 3. Fetch Regional Adoption
        const regionalRes = await fetch(`${API_BASE}/charts/regional?year=${year}&vehicle=${vehicle}`);
        const regionalData = await regionalRes.json();
        regionalAdoptionChart.data.labels = regionalData.labels;
        regionalAdoptionChart.data.datasets[0].data = regionalData.data;
        regionalAdoptionChart.update();

        // 4. Fetch Correlation
        const corrRes = await fetch(`${API_BASE}/charts/correlation?year=${year}&vehicle=${vehicle}`);
        const corrData = await corrRes.json();
        correlationChart.data.datasets[0].data = corrData.data;
        correlationChart.update();

        // 5. Fetch Costs
        const costRes = await fetch(`${API_BASE}/charts/costs?year=${year}&vehicle=${vehicle}`);
        const costData = await costRes.json();
        const evParams = costData.ev;
        const iceParams = costData.ice;
        
        // Initial, Energy, Maintenance
        costComparisonChart.data.datasets[0].data = [evParams[0] || 0, iceParams[0] || 0];
        costComparisonChart.data.datasets[1].data = [evParams[1] || 0, iceParams[1] || 0];
        costComparisonChart.data.datasets[2].data = [evParams[2] || 0, iceParams[2] || 0];
        costComparisonChart.update();

        // 6. Fetch Prediction
        const predRes = await fetch(`${API_BASE}/predict?region=${region}&vehicle=${vehicle}`);
        const predData = await predRes.json();
        if (predData.target_2030) {
            document.getElementById('prediction2030').innerText = '2030 Target: ' + predData.target_2030 + '%';
            document.getElementById('prediction-bar').style.width = Math.min(predData.target_2030, 100) + '%';
        } else {
            document.getElementById('prediction2030').innerText = 'Net Prediction: N/A';
            document.getElementById('prediction-bar').style.width = '0%';
        }
        
    } catch (err) {
        console.error('Error fetching dashboard data:', err);
    }
}

// Add event listeners tracking UI Elements
document.addEventListener('DOMContentLoaded', () => {
    initCharts();
    updateDashboard();

    // LIVE DATA STREAM: Poll EV Data API every 2.5 seconds for real-time updates
    setInterval(() => {
        // Only fetch if window is active to save resources
        if (document.visibilityState === 'visible') {
            updateDashboard();
        }
    }, 2500);

    document.getElementById('yearFilter').addEventListener('change', updateDashboard);
    document.getElementById('regionFilter').addEventListener('change', updateDashboard);
    document.getElementById('vehicleFilter').addEventListener('change', updateDashboard);

    // Sidebar Navigation Event Listeners
    document.getElementById('nav-overview').addEventListener('click', (e) => { e.preventDefault(); switchTab('view-overview', 'nav-overview', 'Overview'); });
    document.getElementById('nav-analytics').addEventListener('click', (e) => { e.preventDefault(); switchTab('view-analytics', 'nav-analytics', 'Analytics'); });
    document.getElementById('nav-geomaps').addEventListener('click', (e) => { e.preventDefault(); switchTab('view-geomaps', 'nav-geomaps', 'Geo-Maps'); });
    document.getElementById('nav-cost').addEventListener('click', (e) => { e.preventDefault(); switchTab('view-cost', 'nav-cost', 'Cost Analysis'); });

    // Minor UI enhancements as per existing script
    document.querySelectorAll('.kpi-card, .chart-card, .stat-row').forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-4px)';
            card.style.boxShadow = '0 12px 40px rgba(0,0,0,0.5)';
            card.style.zIndex = '1';
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
            card.style.boxShadow = '';
            card.style.zIndex = '';
        });
    });
});
