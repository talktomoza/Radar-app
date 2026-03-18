# Finland Live Flight Radar

A real-time, sleek web application that tracks flights exclusively over Finland. Built with vanilla HTML/CSS/JS and the [OpenSky Network API](https://opensky-network.org/).

## Features
- **Real-Time Tracking:** Accurate, live flight status mapping over Finland's airspace.
- **Premium Design:** Glassmorphism UI combined with "CartoDB Dark Matter" map tiles for a modern, sleek aesthetic.
- **Data Details:** Click on any aircraft to see its callsign, altitude, speed, and country of origin.
- **Dynamic Icons:** Aircraft rotate dynamically to reflect their real true-track heading.
- **Rate-Limit Resilient:** Features built-in API rate limit management and clean UI feedback.

## Tech Stack
- HTML5, CSS3, JavaScript (Vanilla)
- [Leaflet.js](https://leafletjs.com/) for interactive mapping
- OpenSky Network REST API
- Google Fonts (Inter)

## Getting Started
To run this project locally, simply clone the repository and serve the files over a local web server (since CORS may block direct `file://` API fetching depending on your browser).

### Using Python:
```bash
python -m http.server 8000
```

### Using Node.js (serve):
```bash
npx serve
```

Then, open `http://localhost:8000` or `http://localhost:3000` (depending on your server) in your browser.

## Credits
Data provided by the [OpenSky Network](https://opensky-network.org/), a community-based ADS-B receiver network. Map tiles by [CARTO](https://carto.com/).
