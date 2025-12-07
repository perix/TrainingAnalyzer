/**
 * Componente Mappa per visualizzazione tracciato GPX
 * Usa Google Maps JavaScript API per mostrare il percorso
 */

"use client";

import { useEffect, useRef, useState } from "react";
import type { TrackPoint } from "@/types";

interface ActivityMapProps {
    /** Array di punti del tracciato da visualizzare */
    trackPoints: TrackPoint[];
    /** Altezza del contenitore mappa (default 400px) */
    height?: string;
}

/**
 * ActivityMap - Visualizza il tracciato GPX su Google Maps
 * Disegna una polyline colorata e marker per inizio/fine
 */
export default function ActivityMap({
    trackPoints,
    height = "400px",
}: ActivityMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const [map, setMap] = useState<google.maps.Map | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Carica Google Maps API
    useEffect(() => {
        const loadGoogleMaps = async () => {
            // Verifica se API già caricata
            if (window.google?.maps) {
                initializeMap();
                return;
            }

            // Verifica API key
            const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
            if (!apiKey) {
                setError("API Key Google Maps non configurata");
                setIsLoading(false);
                return;
            }

            // Carica script Google Maps
            try {
                const script = document.createElement("script");
                script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
                script.async = true;
                script.defer = true;
                script.onload = () => initializeMap();
                script.onerror = () => {
                    setError("Errore nel caricamento di Google Maps");
                    setIsLoading(false);
                };
                document.head.appendChild(script);
            } catch {
                setError("Errore nel caricamento di Google Maps");
                setIsLoading(false);
            }
        };

        loadGoogleMaps();
    }, []);

    // Inizializza la mappa quando lo script è caricato
    const initializeMap = () => {
        if (!mapRef.current || !window.google?.maps || trackPoints.length === 0) {
            setIsLoading(false);
            return;
        }

        // Calcola centro e bounds
        const bounds = new google.maps.LatLngBounds();
        trackPoints.forEach((pt) => {
            bounds.extend(new google.maps.LatLng(pt.lat, pt.lon));
        });

        // Crea mappa con stile dark
        const mapInstance = new google.maps.Map(mapRef.current, {
            center: bounds.getCenter(),
            zoom: 14,
            mapTypeId: google.maps.MapTypeId.ROADMAP,
            styles: darkMapStyle,
            gestureHandling: "cooperative",
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
        });

        // Adatta zoom ai bounds
        mapInstance.fitBounds(bounds, 50);

        // Disegna tracciato
        drawPath(mapInstance, trackPoints);

        // Aggiungi marker start/end
        addMarkers(mapInstance, trackPoints);

        setMap(mapInstance);
        setIsLoading(false);
    };

    // Ridisegna quando cambiano i trackpoints
    useEffect(() => {
        if (map && trackPoints.length > 0) {
            drawPath(map, trackPoints);
            addMarkers(map, trackPoints);

            // Ricalcola bounds
            const bounds = new google.maps.LatLngBounds();
            trackPoints.forEach((pt) => {
                bounds.extend(new google.maps.LatLng(pt.lat, pt.lon));
            });
            map.fitBounds(bounds, 50);
        }
    }, [map, trackPoints]);

    // Mostra loading o errore
    if (error) {
        return (
            <div
                className="map-container"
                style={{ height, display: "flex", alignItems: "center", justifyContent: "center" }}
            >
                <div className="text-center">
                    <p style={{ color: "var(--color-error)" }}>{error}</p>
                    <p style={{ color: "var(--color-text-muted)", fontSize: "var(--font-size-sm)" }}>
                        Configura NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
                    </p>
                </div>
            </div>
        );
    }

    if (trackPoints.length === 0) {
        return (
            <div
                className="map-container"
                style={{ height, display: "flex", alignItems: "center", justifyContent: "center" }}
            >
                <p style={{ color: "var(--color-text-muted)" }}>Nessun tracciato da visualizzare</p>
            </div>
        );
    }

    return (
        <div style={{ position: "relative" }}>
            {isLoading && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "var(--color-bg-secondary)",
                        borderRadius: "var(--radius-xl)",
                        zIndex: 1,
                    }}
                >
                    <div className="spinner spinner-lg"></div>
                </div>
            )}
            <div
                ref={mapRef}
                className="map-container"
                style={{ height }}
            />
        </div>
    );
}

/**
 * Disegna il tracciato sulla mappa come polyline
 */
function drawPath(map: google.maps.Map, trackPoints: TrackPoint[]) {
    // Crea array di coordinate
    const path = trackPoints.map(
        (pt) => new google.maps.LatLng(pt.lat, pt.lon)
    );

    // Polyline principale
    new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: "#6366f1", // Color primario
        strokeOpacity: 0.9,
        strokeWeight: 4,
        map,
    });

    // Bordo per visibilità
    new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: "#0f172a",
        strokeOpacity: 0.4,
        strokeWeight: 8,
        map,
    });
}

/**
 * Aggiunge marker per punto di partenza e arrivo
 */
function addMarkers(map: google.maps.Map, trackPoints: TrackPoint[]) {
    if (trackPoints.length < 2) return;

    const startPoint = trackPoints[0];
    const endPoint = trackPoints[trackPoints.length - 1];

    // Marker Start (verde)
    new google.maps.Marker({
        position: { lat: startPoint.lat, lng: startPoint.lon },
        map,
        title: "Partenza",
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: "#10b981",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3,
        },
    });

    // Marker End (rosso)
    new google.maps.Marker({
        position: { lat: endPoint.lat, lng: endPoint.lon },
        map,
        title: "Arrivo",
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: "#ef4444",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3,
        },
    });
}

/**
 * Stile dark mode per Google Maps
 */
const darkMapStyle: google.maps.MapTypeStyle[] = [
    { elementType: "geometry", stylers: [{ color: "#1e293b" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#0f172a" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
    {
        featureType: "administrative.locality",
        elementType: "labels.text.fill",
        stylers: [{ color: "#cbd5e1" }],
    },
    {
        featureType: "poi",
        elementType: "labels.text.fill",
        stylers: [{ color: "#64748b" }],
    },
    {
        featureType: "poi.park",
        elementType: "geometry",
        stylers: [{ color: "#1e3a2f" }],
    },
    {
        featureType: "road",
        elementType: "geometry",
        stylers: [{ color: "#334155" }],
    },
    {
        featureType: "road",
        elementType: "geometry.stroke",
        stylers: [{ color: "#475569" }],
    },
    {
        featureType: "road.highway",
        elementType: "geometry",
        stylers: [{ color: "#475569" }],
    },
    {
        featureType: "transit",
        elementType: "geometry",
        stylers: [{ color: "#2d3748" }],
    },
    {
        featureType: "water",
        elementType: "geometry",
        stylers: [{ color: "#0c4a6e" }],
    },
];
