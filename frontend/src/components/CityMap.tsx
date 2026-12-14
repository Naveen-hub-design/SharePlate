import React, { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export type CityMapStyle = 'street' | 'satellite' | 'dark';

export interface CityMapMarker {
  id: string;
  lat: number;
  lng: number;
  html: string;
  popupHtml?: string;
  onClick?: () => void;
}

export interface CityMapRoute {
  id: string;
  coordinates: [number, number][]; // [lat, lng]
  color?: string;
  width?: number;
  dashed?: boolean;
}

export interface CityMapCircle {
  id: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  color?: string;
  fillOpacity?: number;
}

interface CityMapProps {
  center?: [number, number]; // [lat, lng]
  zoom?: number;
  mapStyle?: CityMapStyle;
  enable3DBuildings?: boolean;
  enable3DTerrain?: boolean;
  markers?: CityMapMarker[];
  routes?: CityMapRoute[];
  circles?: CityMapCircle[];
  fitBoundsPoints?: [number, number][];
  className?: string;
  children?: React.ReactNode;
}

const LIBERTY_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

const SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'google-satellite': {
      type: 'raster',
      tiles: [
        'https://mt0.google.com/vt/lyrs=y&hl=en&gl=IN&x={x}&y={y}&z={z}',
        'https://mt1.google.com/vt/lyrs=y&hl=en&gl=IN&x={x}&y={y}&z={z}',
        'https://mt2.google.com/vt/lyrs=y&hl=en&gl=IN&x={x}&y={y}&z={z}',
        'https://mt3.google.com/vt/lyrs=y&hl=en&gl=IN&x={x}&y={y}&z={z}',
      ],
      tileSize: 256,
      attribution: '© Google Satellite',
    },
  },
  layers: [
    {
      id: 'google-satellite-layer',
      type: 'raster',
      source: 'google-satellite',
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

const DARK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'carto-dark': {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
      attribution: '© OpenStreetMap © CARTO',
    },
  },
  layers: [
    {
      id: 'carto-dark-layer',
      type: 'raster',
      source: 'carto-dark',
      minzoom: 0,
      maxzoom: 20,
    },
  ],
};

function createCircleGeoJSON(lat: number, lng: number, radiusMeters: number, points = 48) {
  const coords: [number, number][] = [];
  const distanceX = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));
  const distanceY = radiusMeters / 110540;
  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    coords.push([lng + distanceX * Math.cos(theta), lat + distanceY * Math.sin(theta)]);
  }
  coords.push(coords[0]);
  return {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [coords],
    },
    properties: {},
  };
}

export const CityMap: React.FC<CityMapProps> = ({
  center = [12.9716, 77.5946],
  zoom = 13,
  mapStyle = 'street',
  enable3DBuildings = true,
  enable3DTerrain = false,
  markers = [],
  routes = [],
  circles = [],
  fitBoundsPoints,
  className = 'w-full h-full',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const styleLoadedRef = useRef(false);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current) return;

    const initialStyle =
      mapStyle === 'satellite'
        ? SATELLITE_STYLE
        : mapStyle === 'dark'
          ? DARK_STYLE
          : LIBERTY_STYLE_URL;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: initialStyle,
      center: [center[1], center[0]],
      zoom,
      pitch: enable3DBuildings && mapStyle === 'street' ? 45 : 0,
      bearing: 0,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');

    map.on('style.load', () => {
      styleLoadedRef.current = true;
      syncOverlays(map);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      styleLoadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Helper to add 3D buildings, terrain, routes, and circles
  const syncOverlays = (map: maplibregl.Map) => {
    if (!map.isStyleLoaded()) return;

    // 1. 3D Buildings (only on Liberty vector style)
    if (mapStyle === 'street' && enable3DBuildings) {
      if (!map.getLayer('city-3d-buildings') && map.getSource('openmaptiles')) {
        const layers = map.getStyle().layers || [];
        const labelLayerId = layers.find(
          (l: maplibregl.LayerSpecification) => l.type === 'symbol' && l.layout && (l.layout as Record<string, unknown>)['text-field']
        )?.id;

        map.addLayer(
          {
            id: 'city-3d-buildings',
            source: 'openmaptiles',
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 14,
            paint: {
              'fill-extrusion-color': '#d1d5db',
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                14,
                0,
                14.5,
                ['coalesce', ['get', 'render_height'], 12],
              ],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.78,
            },
          },
          labelLayerId
        );
      }
    } else if (map.getLayer('city-3d-buildings')) {
      map.removeLayer('city-3d-buildings');
    }

    // 2. 3D Terrain DEM
    if (enable3DTerrain) {
      if (!map.getSource('terrarium-dem')) {
        map.addSource('terrarium-dem', {
          type: 'raster-dem',
          tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
          encoding: 'terrarium',
          tileSize: 256,
          maxzoom: 15,
        });
      }
      map.setTerrain({ source: 'terrarium-dem', exaggeration: 1.4 });
    } else {
      map.setTerrain(null);
    }

    // 3. Circles (Hotspots)
    const circleSourceId = 'city-circles-source';
    const circleLayerId = 'city-circles-fill';
    const circleFeatures = circles.map((c) => ({
      ...createCircleGeoJSON(c.lat, c.lng, c.radiusMeters),
      properties: {
        color: c.color || '#EF4444',
        opacity: c.fillOpacity ?? 0.14,
      },
    }));

    if (map.getSource(circleSourceId)) {
      (map.getSource(circleSourceId) as maplibregl.GeoJSONSource).setData({
        type: 'FeatureCollection',
        features: circleFeatures,
      });
    } else {
      map.addSource(circleSourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: circleFeatures },
      });
      map.addLayer({
        id: circleLayerId,
        type: 'fill',
        source: circleSourceId,
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['get', 'opacity'],
        },
      });
    }

    // 4. Routes (Polylines with glowing casing)
    const routeSourceId = 'city-routes-source';
    const routeCasingId = 'city-routes-casing';
    const routeLayerId = 'city-routes-line';

    const routeFeatures = routes
      .filter((r) => r.coordinates.length >= 2)
      .map((r) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'LineString' as const,
          coordinates: r.coordinates.map(([lat, lng]) => [lng, lat]),
        },
        properties: {
          color: r.color || '#10B981',
          width: r.width || 5,
        },
      }));

    if (map.getSource(routeSourceId)) {
      (map.getSource(routeSourceId) as maplibregl.GeoJSONSource).setData({
        type: 'FeatureCollection',
        features: routeFeatures,
      });
    } else {
      map.addSource(routeSourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: routeFeatures },
      });
      map.addLayer({
        id: routeCasingId,
        type: 'line',
        source: routeSourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': ['+', ['get', 'width'], 4],
          'line-opacity': 0.85,
        },
      });
      map.addLayer({
        id: routeLayerId,
        type: 'line',
        source: routeSourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'width'],
          'line-opacity': 0.95,
        },
      });
    }
  };

  // Handle style changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nextStyle =
      mapStyle === 'satellite'
        ? SATELLITE_STYLE
        : mapStyle === 'dark'
          ? DARK_STYLE
          : LIBERTY_STYLE_URL;

    styleLoadedRef.current = false;
    map.setStyle(nextStyle);
    map.easeTo({
      pitch: enable3DBuildings && mapStyle === 'street' ? 45 : 0,
      duration: 600,
    });
  }, [mapStyle, enable3DBuildings]);

  // Sync 3D terrain, routes, circles when props change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    syncOverlays(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enable3DBuildings, enable3DTerrain, routes, circles]);

  // Sync markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    markers.forEach((item) => {
      const el = document.createElement('div');
      el.innerHTML = item.html;
      el.style.cursor = 'pointer';

      if (item.onClick) {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          item.onClick?.();
        });
      }

      const marker = new maplibregl.Marker({ element: el }).setLngLat([item.lng, item.lat]);

      if (item.popupHtml) {
        const popup = new maplibregl.Popup({ offset: 22, closeButton: true }).setHTML(item.popupHtml);
        marker.setPopup(popup);
      }

      marker.addTo(map);
      markersRef.current.push(marker);
    });
  }, [markers]);

  // Fly to center/zoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitBoundsPoints?.length) return;
    map.flyTo({
      center: [center[1], center[0]],
      zoom,
      duration: 900,
      essential: true,
    });
  }, [center, zoom, fitBoundsPoints]);

  // Fit bounds when points provided
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fitBoundsPoints || fitBoundsPoints.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    fitBoundsPoints.forEach(([lat, lng]) => bounds.extend([lng, lat]));
    map.fitBounds(bounds, { padding: 64, maxZoom: 15, duration: 800 });
  }, [fitBoundsPoints]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
      {children}
    </div>
  );
};
