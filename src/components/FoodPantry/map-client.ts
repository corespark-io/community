import {
  Map as MapLibreMap,
  Marker,
  Popup,
  LngLatBounds,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// Vite bundles the worker together with its shared chunk and returns one self-contained URL.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { BASEMAP_STYLE } from "../../utils/basemap";
import { filterPantries, circlePolygon, distanceMiles, type PantryFilter } from "../../utils/pantry";
import { pantryPopupHtml, type PantryRecord } from "../../utils/pantryHtml";

const dataEl = document.getElementById("map-data");
if (dataEl) init(JSON.parse(dataEl.textContent ?? "{}"));

function init(data: { pantries: PantryRecord[]; mapRadius: number }) {
  const { pantries, mapRadius } = data;
  setWorkerUrl(workerUrl);

  const mapEl = document.getElementById("map") as HTMLElement;
  const mapFallback = document.getElementById("map-fallback") as HTMLElement;
  const form = document.getElementById("search-and-filter-form") as HTMLFormElement;
  const searchInput = document.getElementById("search-input") as HTMLInputElement;
  const statusEl = document.getElementById("pantry-status") as HTMLElement;
  const noResults = document.getElementById("no-results-message") as HTMLElement;
  const listEl = document.getElementById("pantry-list") as HTMLElement;
  const centerBtn = document.getElementById("center-on-user") as HTMLButtonElement;
  const legendToggle = document.getElementById("map-legend-toggle") as HTMLButtonElement;
  const legendContent = document.getElementById("map-legend-content") as HTMLElement;
  const legendRangeItem = document.getElementById("legend-range-item") as HTMLElement;

  const DEFAULT_CENTER: [number, number] = [-80.5, 36.5];
  const DEFAULT_BOUNDS: [[number, number], [number, number]] = [
    [-82.5, 35.7],
    [-78.9, 37.6],
  ]; // SW VA + NW NC box

  const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const animate = () => !reducedMotion.matches;

  let map: MapLibreMap | null = null;
  let userLngLat: [number, number] | null = null;
  const markers = new globalThis.Map<string, Marker>();
  let pantryIdToOpen: string | null = new URLSearchParams(window.location.search).get("pantry");
  let currentFilter: PantryRecord[] = pantries;

  // ---------- list (server-rendered; enhanced here) ----------
  const cards = new globalThis.Map<string, HTMLElement>();
  listEl.querySelectorAll<HTMLElement>("li[data-pantry-id]").forEach((el) => cards.set(el.dataset.pantryId!, el));
  listEl.querySelectorAll<HTMLElement>(".show-on-map").forEach((b) => (b.hidden = false));

  const byId = new globalThis.Map(pantries.map((p) => [p.id, p]));
  const hasCoords = (p: PantryRecord) =>
    typeof p.data.location.latitude === "number" && typeof p.data.location.longitude === "number";

  function renderList(filtered: PantryRecord[]) {
    const visible = new Set(filtered.map((p) => p.id));
    const ordered = [...filtered];
    if (userLngLat) {
      const here = { lat: userLngLat[1], lng: userLngLat[0] };
      const dist = (p: PantryRecord) =>
        hasCoords(p)
          ? distanceMiles(here, { lat: p.data.location.latitude!, lng: p.data.location.longitude! })
          : Infinity;
      ordered.sort((a, b) => dist(a) - dist(b));
      ordered.forEach((p) => {
        const d = dist(p);
        const badge = cards.get(p.id)?.querySelector<HTMLElement>(".pantry-distance");
        if (badge) badge.textContent = Number.isFinite(d) ? `${d.toFixed(1)} mi away` : "";
      });
    }
    cards.forEach((el, id) => {
      el.hidden = !visible.has(id);
    });
    ordered.forEach((p) => {
      const el = cards.get(p.id);
      if (el) listEl.appendChild(el);
    });
    statusEl.textContent =
      filtered.length === 0
        ? "No pantries match your search."
        : `Showing ${filtered.length} of ${pantries.length} pantries${userLngLat ? ", nearest first" : ""}.`;
    noResults.hidden = filtered.length !== 0;
  }

  // ---------- filtering ----------
  const checked = (name: string) =>
    Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)).map((el) => el.value);

  function currentCriteria(): PantryFilter {
    return {
      query: searchInput.value,
      services: checked("servicesOffered"),
      types: checked("serviceTypes"),
      areas: checked("serviceAreas"),
      docs: checked("requiredDocs"),
    };
  }

  function applyFilter() {
    currentFilter = filterPantries(pantries, currentCriteria());
    renderList(currentFilter);
    if (map) updateMarkers(currentFilter);
  }

  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", applyFilter);

  // ---------- legend + center button ----------
  const setLegendExpanded = (expanded: boolean) => {
    legendToggle.setAttribute("aria-expanded", String(expanded));
    legendContent.hidden = !expanded;
  };
  legendToggle.addEventListener("click", () => {
    setLegendExpanded(legendToggle.getAttribute("aria-expanded") !== "true");
  });
  setLegendExpanded(false);

  const setCenterBtnVisible = (visible: boolean) => {
    centerBtn.hidden = !visible;
    centerBtn.disabled = !visible;
    legendRangeItem.hidden = !visible;
  };
  setCenterBtnVisible(false);

  centerBtn.addEventListener("click", () => {
    if (!map || !userLngLat) return;
    fitCoords(circlePolygon(userLngLat[1], userLngLat[0], mapRadius, 32));
  });

  // ---------- map helpers ----------
  const rangeColor = () => (colorScheme.matches ? "#00B4D8" : "#0066D6");

  function ensureRange() {
    if (!map || !userLngLat) return;
    const feature = {
      type: "Feature" as const,
      properties: {},
      geometry: { type: "Polygon" as const, coordinates: [circlePolygon(userLngLat[1], userLngLat[0], mapRadius)] },
    };
    const source = map.getSource("user-range") as GeoJSONSource | undefined;
    if (source) {
      source.setData(feature);
    } else {
      map.addSource("user-range", { type: "geojson", data: feature });
      map.addLayer({
        id: "user-range-fill",
        type: "fill",
        source: "user-range",
        paint: { "fill-color": rangeColor(), "fill-opacity": 0.1 },
      });
      map.addLayer({
        id: "user-range-line",
        type: "line",
        source: "user-range",
        paint: { "line-color": rangeColor(), "line-width": 2 },
      });
    }
  }

  function fitCoords(coords: [number, number][]) {
    if (!map || coords.length === 0) return;
    const bounds = coords.reduce((b, c) => b.extend(c), new LngLatBounds(coords[0], coords[0]));
    map.fitBounds(bounds, { padding: 48, maxZoom: 15, animate: animate(), duration: 600 });
  }

  function jumpTo(coord: [number, number], zoom = 15) {
    map?.easeTo({ center: coord, zoom, animate: animate(), duration: 600 });
  }

  function pantryCoord(p: PantryRecord): [number, number] {
    return [p.data.location.longitude!, p.data.location.latitude!];
  }

  // ---------- markers ----------
  function buildMarker(p: PantryRecord): Marker {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pantry-marker";
    button.setAttribute("aria-label", `Food pantry: ${p.data.name}`);
    const img = document.createElement("img");
    img.src = "/assets/icons/markers/food-pantry.webp";
    img.alt = "";
    img.width = 41;
    img.height = 41;
    button.appendChild(img);

    const popup = new Popup({
      className: "custom-pantry-popup",
      maxWidth: "320px",
      offset: {
        bottom: [0, -41],
        "bottom-left": [0, -41],
        "bottom-right": [0, -41],
        top: [0, 8],
        "top-left": [0, 8],
        "top-right": [0, 8],
        left: [8, -20],
        right: [-8, -20],
        center: [0, 0],
      },
    }).setHTML(pantryPopupHtml(p));

    popup.on("open", () => {
      const el = popup.getElement();
      el?.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          popup.remove();
          button.focus();
        }
      });
    });

    return new Marker({ element: button, anchor: "bottom" }).setLngLat(pantryCoord(p)).setPopup(popup);
  }

  function updateMarkers(filtered: PantryRecord[]) {
    if (!map) return;
    markers.forEach((m) => m.remove());
    markers.clear();
    const located = filtered.filter(hasCoords);
    located.forEach((p) => {
      const marker = buildMarker(p).addTo(map!);
      markers.set(p.id, marker);
    });

    if (pantryIdToOpen && markers.has(pantryIdToOpen)) {
      const id = pantryIdToOpen;
      pantryIdToOpen = null;
      showOnMap(id, false);
    } else if (userLngLat) {
      fitCoords(circlePolygon(userLngLat[1], userLngLat[0], mapRadius, 32));
    } else if (located.length === 1) {
      jumpTo(pantryCoord(located[0]));
    } else if (located.length > 1) {
      fitCoords(located.map(pantryCoord));
    } else {
      fitCoords(DEFAULT_BOUNDS);
    }
  }

  function showOnMap(id: string, scrollToMap = true) {
    const p = byId.get(id);
    const marker = markers.get(id);
    if (!map || !p || !marker) return;
    if (scrollToMap) mapEl.scrollIntoView({ block: "center", behavior: animate() ? "smooth" : "auto" });
    jumpTo(pantryCoord(p));
    if (!marker.getPopup().isOpen()) marker.togglePopup();
  }

  // ---------- delegated actions (list + popups) ----------
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const show = target.closest<HTMLElement>(".show-on-map");
    if (show?.dataset.pantryId) {
      showOnMap(show.dataset.pantryId);
      return;
    }
    const share = target.closest<HTMLButtonElement>(".share-btn");
    if (share?.dataset.pantryId) {
      const url = new URL(window.location.origin + window.location.pathname);
      url.searchParams.set("pantry", share.dataset.pantryId);
      const label = share.firstChild?.textContent ?? "Share";
      navigator.clipboard
        .writeText(url.href)
        .then(() => {
          share.firstChild!.textContent = "Copied!";
          share.disabled = true;
          setTimeout(() => {
            share.firstChild!.textContent = label;
            share.disabled = false;
          }, 2000);
        })
        .catch(() => {
          share.firstChild!.textContent = "Copy failed";
        });
    }
  });

  // ---------- map creation ----------
  let userMarker: Marker | null = null;
  function addUserMarker() {
    if (!map || !userLngLat || userMarker) return;
    const el = document.createElement("div");
    el.className = "user-marker";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "Your location");
    const img = document.createElement("img");
    img.src = "/assets/icons/markers/you-are-here.webp";
    img.alt = "";
    img.width = 42;
    img.height = 42;
    el.appendChild(img);
    userMarker = new Marker({ element: el, anchor: "bottom" }).setLngLat(userLngLat).addTo(map);
    setCenterBtnVisible(true);
    if (map.isStyleLoaded()) ensureRange();
  }

  function initMap(center: [number, number], zoom: number) {
    if (map) return;
    try {
      map = new MapLibreMap({
        container: mapEl,
        style: colorScheme.matches ? BASEMAP_STYLE.dark : BASEMAP_STYLE.light,
        center,
        zoom,
        cooperativeGestures: true,
        // The OpenFreeMap style supplies the required OpenStreetMap attribution.
        attributionControl: { compact: true },
      });
    } catch (err) {
      console.error("Map could not be created:", err);
      mapEl.hidden = true;
      centerBtn.hidden = true;
      mapFallback.hidden = false;
      return;
    }
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.on("style.load", ensureRange);
    map.on("error", (e) => console.warn("Map error:", e.error?.message ?? e));

    colorScheme.addEventListener("change", (e) => {
      map?.setStyle(e.matches ? BASEMAP_STYLE.dark : BASEMAP_STYLE.light);
    });

    addUserMarker();

    updateMarkers(currentFilter);
  }

  // ---------- geolocation ----------
  const startDefault = () => {
    setCenterBtnVisible(false);
    initMap(DEFAULT_CENTER, 9);
  };

  // List works immediately; the map follows once we know where the user is (or after 2s).
  applyFilter();

  const locationTimeout = window.setTimeout(startDefault, 2000);
  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        window.clearTimeout(locationTimeout);
        userLngLat = [pos.coords.longitude, pos.coords.latitude];
        renderList(currentFilter);
        if (map) {
          // The default map already started (slow location fix): add the user to it.
          addUserMarker();
          updateMarkers(currentFilter);
        } else {
          initMap(userLngLat, 13);
        }
      },
      () => {
        window.clearTimeout(locationTimeout);
        startDefault();
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  } else {
    window.clearTimeout(locationTimeout);
    startDefault();
  }
}
