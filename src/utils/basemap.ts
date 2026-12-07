// Keyless basemap: OpenFreeMap vector tiles (free, no API key, commercial use allowed).
// https://openfreemap.org  Attribution to OpenStreetMap is required.

export const TILE_ORIGIN = "https://tiles.openfreemap.org";

export const BASEMAP_STYLE = {
  light: `${TILE_ORIGIN}/styles/positron`,
  dark: `${TILE_ORIGIN}/styles/dark`,
} as const;

export const BASEMAP_ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> ' +
  '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

/** Matches tiles, styles, sprites and fonts served from TILE_ORIGIN (and nothing else). */
export function tileCachePattern(): RegExp {
  return /^https:\/\/tiles\.openfreemap\.org\//;
}
