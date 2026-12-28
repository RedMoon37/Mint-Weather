import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Loader2, MapPin } from 'lucide-react';
import { reverseGeocodeDetailed } from '../services/weatherApi';
import type { CityOption } from '../types/applet';

interface LocationMapPickerProps {
  city: CityOption;
  accentColor: string;
  onSelectLocation: (city: CityOption) => void;
}

export function LocationMapPicker({
  city,
  accentColor,
  onSelectLocation,
}: LocationMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [city.latitude, city.longitude],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    const marker = L.circleMarker([city.latitude, city.longitude], {
      radius: 8,
      fillColor: accentColor,
      color: '#ffffff',
      weight: 2.5,
      opacity: 1,
      fillOpacity: 0.95,
    }).addTo(map);

    map.on('click', async (event: L.LeafletMouseEvent) => {
      const { lat, lng } = event.latlng;
      marker.setLatLng([lat, lng]);
      setResolving(true);
      try {
        const resolved = await reverseGeocodeDetailed(lat, lng, 'Harita');
        onSelectRef.current(resolved);
      } finally {
        setResolving(false);
      }
    });

    mapRef.current = map;
    markerRef.current = marker;

    window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([city.latitude, city.longitude]);
    marker.setStyle({ fillColor: accentColor });
    map.setView([city.latitude, city.longitude], Math.max(map.getZoom(), 12), {
      animate: true,
      duration: 0.35,
    });
  }, [city.latitude, city.longitude, accentColor]);

  const detailAddress = [city.street, city.neighborhood, city.district, city.name]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(', ');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-[#98a3b0]">
        <span className="flex items-center gap-1">
          <MapPin size={12} className="text-[#78c94b]" />
          Haritaya tıklayarak sokak veya mahalle seçin
        </span>
        {resolving && (
          <span className="flex items-center gap-1 text-[#a8e284]">
            <Loader2 size={11} className="animate-spin" />
            Adres alınıyor
          </span>
        )}
      </div>

      <div className="mw-leaflet-container relative h-44 w-full overflow-hidden rounded-lg border border-[#2f3640] bg-[#13161a]">
        <div ref={containerRef} className="h-full w-full" />
      </div>

      <div className="rounded-lg border border-[#2a313a] bg-[#13161a] px-3 py-2 text-[11px]">
        <p className="truncate font-medium text-white">
          {detailAddress || city.name}
        </p>
        <p className="mt-0.5 font-mono text-[10.5px] text-[#838e9b] tabular-nums">
          {city.latitude.toFixed(4)}, {city.longitude.toFixed(4)}
          {city.source ? ` · ${city.source}` : ''}
        </p>
      </div>
    </div>
  );
}
