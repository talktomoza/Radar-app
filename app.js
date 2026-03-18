// App Configuration
const config = {
    finlandBounds: {
        lamin: 59.5,
        lomin: 19.5,
        lamax: 70.5,
        lomax: 32.0
    },
    mapCenter: [64.0, 26.0],
    mapZoom: 5,
    pollIntervalMs: 15000, // 15 seconds
    apiUrl: 'https://opensky-network.org/api/states/all'
};

// State
let map;
let markers = {}; // Map grouping aircraft by icao24
let currentTimeout;

// DOM Elements
const flightCountEl = document.getElementById('flight-count');
const lastUpdateEl = document.getElementById('last-update');
const statusDot = document.getElementById('status-dot');
const errorMessageEl = document.getElementById('error-message');

// Initialize Map
function initMap() {
    // Initialize Leaflet map
    map = L.map('map', {
        zoomControl: false // We'll rely on scroll/pinch by default or add it nicely
    }).setView(config.mapCenter, config.mapZoom);

    // Add zoom control manually to bottom right
    L.control.zoom({
        position: 'bottomright'
    }).addTo(map);

    // Add Dark Matter CartoDB tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    // Start data polling
    fetchFlightData();
}

// Fetch data from OpenSky API
async function fetchFlightData() {
    try {
        setLoadingState(true);
        
        const url = `${config.apiUrl}?lamin=${config.finlandBounds.lamin}&lomin=${config.finlandBounds.lomin}&lamax=${config.finlandBounds.lamax}&lomax=${config.finlandBounds.lomax}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            if (response.status === 429) {
                throw new Error("Rate limit exceeded. Waiting for next cycle.");
            }
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        updateMap(data.states || []);
        
        setErrorState(false);
        updateTimestamp();
        
    } catch (error) {
        console.error("Error fetching flight data:", error);
        setErrorState(true, error.message);
    } finally {
        setLoadingState(false);
        
        // Schedule next update
        if (currentTimeout) clearTimeout(currentTimeout);
        currentTimeout = setTimeout(fetchFlightData, config.pollIntervalMs);
    }
}

// Update markers on the map
function updateMap(states) {
    const currentIcaos = new Set();
    
    states.forEach(state => {
        // State indices based on OpenSky documentation
        const icao24 = state[0];
        const callsign = (state[1] || 'Unknown').trim();
        const originCountry = state[2];
        const longitude = state[5];
        const latitude = state[6];
        const altitude = state[7] !== null ? Math.round(state[7]) : 'N/A'; // meters
        const velocity = state[9] !== null ? Math.round(state[9] * 3.6) : 'N/A'; // convert m/s to km/h
        const trueTrack = state[10] || 0; // heading
        
        // Skip if no valid location
        if (longitude === null || latitude === null) return;
        
        currentIcaos.add(icao24);
        
        // Create custom DivIcon for rotation mapping
        // The plane SVG is pointing UP by default (0 degrees)
        const planeIcon = L.divIcon({
            html: `<img src="assets/plane.svg" style="transform: rotate(${trueTrack}deg); width: 28px; height: 28px;" />`,
            className: 'plane-marker',
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
        });
        
        const popupHtml = `
            <div class="popup-content">
                <div class="popup-header">
                    <h3>${callsign !== 'Unknown' ? callsign : icao24.toUpperCase()}</h3>
                    <p>${originCountry}</p>
                </div>
                <div class="popup-details">
                    <div class="detail-row">
                        <span class="detail-label">Altitude</span>
                        <span class="detail-value">${altitude !== 'N/A' ? altitude + ' m' : 'Ground'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Speed</span>
                        <span class="detail-value">${velocity !== 'N/A' ? velocity + ' km/h' : 'N/A'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Heading</span>
                        <span class="detail-value">${Math.round(trueTrack)}&deg;</span>
                    </div>
                </div>
            </div>
        `;

        if (markers[icao24]) {
            // Update existing marker
            markers[icao24].setLatLng([latitude, longitude]);
            markers[icao24].setIcon(planeIcon);
            markers[icao24].setPopupContent(popupHtml);
        } else {
            // Create new marker
            const marker = L.marker([latitude, longitude], { icon: planeIcon })
                .bindPopup(popupHtml)
                .addTo(map);
            markers[icao24] = marker;
        }
    });
    
    // Remove markers that are no longer in the state vector
    Object.keys(markers).forEach(icao24 => {
        if (!currentIcaos.has(icao24)) {
            map.removeLayer(markers[icao24]);
            delete markers[icao24];
        }
    });

    // Update UI count
    flightCountEl.textContent = `${currentIcaos.size} flights tracked`;
}

// UI State Management
function setLoadingState(isLoading) {
    if (isLoading) {
        statusDot.classList.remove('active', 'error');
        statusDot.style.backgroundColor = '#f59e0b'; // amber while fetching
    }
}

function setErrorState(isError, message = "") {
    if (isError) {
        statusDot.classList.remove('active');
        statusDot.classList.add('error');
        statusDot.style.backgroundColor = '';
        errorMessageEl.textContent = message;
        errorMessageEl.classList.remove('hidden');
    } else {
        statusDot.classList.remove('error');
        statusDot.classList.add('active');
        statusDot.style.backgroundColor = '';
        errorMessageEl.classList.add('hidden');
    }
}

function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    lastUpdateEl.textContent = `Last update: ${timeString}`;
}

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', initMap);
