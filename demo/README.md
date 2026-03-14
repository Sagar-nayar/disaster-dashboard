Demo — no backend required

This folder contains a self-contained demo of the frontend built artifacts with mocked data so anyone can open and explore the UI without installing backend services or running Docker.

How to open

- Double-click `demo/index.html` to open it in your browser. Modern browsers should load the app; if the page looks blank, try opening it with a local file-serving method (see below).

Recommended (fastest, no install for many users):
- Upload the `demo/` folder to GitHub Pages or Netlify — these services will serve the static files and make the demo accessible to anyone.

Local alternatives (if double-clicking doesn't work):
- If you have Python installed, run:

```bash
# Python 3
python -m http.server --directory demo 8000
# then open http://localhost:8000 in your browser
```

- Or, if you have Node installed, run:

```bash
npx serve demo
# or
npx http-server demo
```

Notes
- The demo uses mocked data and intercepts API calls so no backend or Elasticsearch is required.
- The demo includes Mapbox CSS; the visuals are functional but some map features may look limited without a Mapbox token.
- For a permanent public demo, deploy this `demo/` folder to GitHub Pages or another static host.
