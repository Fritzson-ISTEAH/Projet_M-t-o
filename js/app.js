// Initialise la carte Leaflet avec une vue par défaut
let map;
let marker;
function ensureMap() {
    if (map) return;
    map = L.map('map', { zoomControl: true }).setView([19.0, -72.0], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(map);
}

document.getElementById('weatherForm').addEventListener('submit', async function(event) {
    event.preventDefault();

    const cityInput = document.getElementById('cityInput');
    const errorDiv = document.getElementById('error-message');
    const loadingDiv = document.getElementById('loading');
    const weatherCard = document.getElementById('weatherCard');
    
    const cityNameHTML = document.getElementById('cityName');
    const tempHTML = document.getElementById('temperature');
    const statusHTML = document.getElementById('weatherStatus');
    const windHTML = document.getElementById('windSpeed');
    const iconHTML = document.getElementById('weatherIcon');

    // Nwaye tèks la ak trim()
    const query = cityInput.value.trim();

    // 1. Validasyon ak Aksesibilite (A11y) si champ an vid
    if (query === "") {
        cityInput.setAttribute('aria-invalid', 'true');
        cityInput.setAttribute('aria-describedby', 'error-message');
        errorDiv.textContent = "Veuillez saisir le nom d'une ville.";
        weatherCard.classList.add('card-hidden');
        return;
    }

    // Reyisiyalize eta erè a si li te genyen avan
    cityInput.removeAttribute('aria-invalid');
    cityInput.removeAttribute('aria-describedby');
    errorDiv.textContent = "";

    // Afiche Spinner Chajman, kache ansyen kat la
    loadingDiv.classList.remove('loading-hidden');
    weatherCard.classList.add('card-hidden');

    try {
        // ETAP 1: Rele API Géocodage pou jwenn Latitid ak Lonjitid
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`;
        const geoResponse = await fetch(geoUrl);

        if (!geoResponse.ok) {
            throw new Error("ErreurRéseau");
        }

        const geoData = await geoResponse.json();

        // Si vil la pa egziste (tableau vide)
        if (!geoData.results || geoData.results.length === 0) {
            cityInput.setAttribute('aria-invalid', 'true');
            errorDiv.textContent = "Aucun résultat trouvé pour cette recherche. Veuillez vérifier l'orthographe.";
            loadingDiv.classList.add('loading-hidden');
            return;
        }

        const location = geoData.results[0];
        const lat = location.latitude;
        const lon = location.longitude;
        // Si gen non peyi a, n ap mete l, sinon n ap jis kite non vil la
        const fullLocationName = location.country ? `${location.name}, ${location.country}` : location.name;

        // ETAP 2: Rele API Météo a avèk kowòdone nou jwenn yo
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
        const weatherResponse = await fetch(weatherUrl);

        if (!weatherResponse.ok) {
            throw new Error("ErreurRéseau");
        }

        const weatherData = await weatherResponse.json();
        const current = weatherData.current_weather;

        // Sekirite Kont XSS: Nou itilize textContent OBLIGATWAman pou varyab yo
        cityNameHTML.textContent = fullLocationName;
        tempHTML.textContent = `${current.temperature}°C`;
        windHTML.textContent = `${current.windspeed} km/h`;

        // Dekode Weathercode la (WMO Code)
        const codeInfo = decodeWeatherCode(current.weathercode);
        statusHTML.textContent = codeInfo.text;
        iconHTML.textContent = codeInfo.icon;

        // Kache spinner a epi afiche kat rezilta a
        loadingDiv.classList.add('loading-hidden');
        weatherCard.classList.remove('card-hidden');

        // Affiche et centre la carte sur la position
        const mapDiv = document.getElementById('map');
        mapDiv.classList.remove('map-hidden');
        ensureMap();
        map.setView([lat, lon], 10);
        if (marker) marker.setLatLng([lat, lon]);
        else marker = L.marker([lat, lon]).addTo(map);

    } catch (error) {
        // Kache spinner a
        loadingDiv.classList.add('loading-hidden');
        cityInput.setAttribute('aria-invalid', 'true');
        
        // Jere kalite erè rezo oswa sèvè ki pa aksesib
        errorDiv.textContent = "Connexion impossible. Veuillez vérifier votre accès à internet.";
        console.error("Erreur détectée:", error);
    }
});

// Fonksyon pou netwaye eta erè a depi itilizatè a kòmanse tape yon bagay
document.getElementById('cityInput').addEventListener('input', function() {
    this.removeAttribute('aria-invalid');
    this.removeAttribute('aria-describedby');
    document.getElementById('error-message').textContent = "";
});

/**
 * Fonksyon pou tradui kòd nimerik WMO yo an tèks klè ak ikòn
 */
function decodeWeatherCode(code) {
    if (code === 0) return { text: "Ensoleillé / Ciel dégagé", icon: "☀️" };
    if ([1, 2, 3].includes(code)) return { text: "Partiellement Nuageux", icon: "⛅" };
    if ([45, 48].includes(code)) return { text: "Brouillard", icon: "🌫️" };
    if ([51, 53, 55, 56, 57].includes(code)) return { text: "Bruine légère", icon: "🌦️" };
    if ([61, 63, 65, 66, 67].includes(code)) return { text: "Pluvieux", icon: "🌧️" };
    if ([71, 73, 75, 77].includes(code)) return { text: "Chute de Neige", icon: "❄️" };
    if ([80, 81, 82].includes(code)) return { text: "Averses de pluie", icon: "🌧️" };
    if ([95, 96, 99].includes(code)) return { text: "Orageux", icon: "⛈️" };
    return { text: "Nuageux", icon: "☁️" };
}