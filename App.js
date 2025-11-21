import { createClient } from "@supabase/supabase-js";
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";
import { Alert, Button, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { WebView } from "react-native-webview";

// --- CONFIGURE AQUI ---
const SUPABASE_URL = "https://vscelthoomjweftepuzz.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZzY2VsdGhvb21qd2VmdGVwdXp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM3NTk2MDIsImV4cCI6MjA3OTMzNTYwMn0.gyMlmpIMToHY6x5uVXBy8GeZyvNkE8oBTb2_JQC5W6E";
// -------------------------
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default function App() {
  const [region, setRegion] = useState(null);
  const [marker, setMarker] = useState(null);
  const [address, setAddress] = useState("");
  const [locations, setLocations] = useState([]);
  const [mapMode, setMapMode] = useState("native"); // 'native' ou 'leaflet'
  const mapRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permissão necessária", "Permissão de localização negada.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const r = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      setRegion(r);
      setMarker({ latitude: r.latitude, longitude: r.longitude, name: "Minha posição" });
      fetchLocationsFromSupabase();
    })();
  }, []);

  async function geocodeAddress(q) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
      const res = await fetch(url, { headers: { "User-Agent": "EasyLocationsApp/1.0 (youremail@example.com)" } });
      const json = await res.json();
      if (json.length === 0) {
        Alert.alert("Não encontrado", "Endereço não encontrado.");
        return null;
      }
      const place = json[0];
      return { latitude: parseFloat(place.lat), longitude: parseFloat(place.lon), display_name: place.display_name };
    } catch (err) {
      Alert.alert("Erro", "Falha na geocodificação.");
      return null;
    }
  }

  async function reverseGeocode(lat, lon) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
      const res = await fetch(url, { headers: { "User-Agent": "EasyLocationsApp/1.0 (youremail@example.com)" } });
      const json = await res.json();
      return json.display_name || "";
    } catch {
      return "";
    }
  }

  async function onSearch() {
    if (!address) return;
    const place = await geocodeAddress(address);
    if (!place) return;
    const m = { latitude: place.latitude, longitude: place.longitude, name: place.display_name };
    setMarker(m);
    setRegion({ ...m, latitudeDelta: 0.01, longitudeDelta: 0.01 });

    if (mapRef.current && mapMode === "native") {
      mapRef.current.animateToRegion({ ...m, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
    }
  }

  async function saveMarkerToSupabase(name) {
    if (!marker) return;
    try {
      const { error } = await supabase.from("locations").insert([
        { name: name || (marker.name || "Sem nome"), latitude: marker.latitude, longitude: marker.longitude },
      ]);
      if (error) throw error;
      Alert.alert("Salvo", "Local salvo no Supabase.");
      fetchLocationsFromSupabase();
    } catch (err) {
      Alert.alert("Erro", "Falha ao salvar no Supabase.");
    }
  }

  async function fetchLocationsFromSupabase() {
    try {
      const { data, error } = await supabase.from("locations").select("*").order("inserted_at", { ascending: false });
      if (error) throw error;
      setLocations(data || []);
    } catch (err) {
      console.warn(err);
    }
  }

  function renderLocationItem({ item }) {
    return (
      <TouchableOpacity
        style={styles.item}
        onPress={() => {
          const m = { latitude: item.latitude, longitude: item.longitude, name: item.name };
          setMarker(m);
          setRegion({ ...m, latitudeDelta: 0.01, longitudeDelta: 0.01 });
        }}
      >
        <Text style={{ fontWeight: "600" }}>{item.name}</Text>
        <Text>{item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <TextInput
          placeholder="Digite um endereço ou lugar"
          value={address}
          onChangeText={setAddress}
          style={styles.input}
        />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button title="Buscar" onPress={onSearch} />
          <Button title="Salvar" onPress={() => saveMarkerToSupabase(address || marker?.name)} />
          <Button title={mapMode === "native" ? "Usar Leaflet" : "Usar Native"} onPress={() => setMapMode(mapMode === "native" ? "leaflet" : "native")} />
        </View>
      </View>

      <View style={styles.mapContainer}>
        {mapMode === "native" ? (
          region ? (
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={region}
              showsUserLocation
            >
              {marker && <Marker coordinate={{ latitude: marker.latitude, longitude: marker.longitude }} title={marker.name} />}
              {locations.map(loc => (
                <Marker key={loc.id} coordinate={{ latitude: loc.latitude, longitude: loc.longitude }} title={loc.name} pinColor="blue" />
              ))}
            </MapView>
          ) : (
            <Text>Carregando mapa...</Text>
          )
        ) : (
          <WebView
            originWhitelist={["*"]}
            source={{ html: generateLeafletHTML(marker || locations[0], locations) }}
            style={styles.map}
          />
        )}
      </View>

      <View style={styles.list}>
        <Text style={{ fontWeight: "700", marginBottom: 6 }}>Locais salvos</Text>
        <FlatList data={locations} keyExtractor={i => i.id} renderItem={renderLocationItem} />
      </View>
    </View>
  );
}

function generateLeafletHTML(center, locations = []) {
  const centerLat = center ? center.latitude : 0;
  const centerLon = center ? center.longitude : 0;
  const markersJSON = JSON.stringify(locations.map(l => ({ lat: l.latitude, lon: l.longitude, name: l.name })));

  return `
  <!doctype html>
  <html>
  <head>
    <meta name="viewport" content="initial-scale=1, maximum-scale=1"/>
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.3/dist/leaflet.css"/>
    <style>html,body,#map{height:100%;margin:0;padding:0}</style>
  </head>
  <body>
    <div id="map"></div>
    <script src="https://unpkg.com/leaflet@1.9.3/dist/leaflet.js"></script>
    <script>
      const map = L.map('map').setView([${centerLat}, ${centerLon}], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      const markers = ${markersJSON};
      markers.forEach(m => {
        L.marker([m.lat, m.lon]).addTo(map).bindPopup(m.name || '');
      });

      if(markers.length === 0 && ${centerLat} !== 0) {
        L.marker([${centerLat}, ${centerLon}]).addTo(map).bindPopup('Local');
      }
    </script>
  </body>
  </html>
  `;
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 8, backgroundColor: "#fff" },
  controls: { gap: 8, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#ddd", padding: 8, borderRadius: 6, marginBottom: 6 },
  mapContainer: { flex: 1, borderRadius: 8, overflow: "hidden", marginBottom: 8 },
  map: { flex: 1 },
  list: { height: 220 },
  item: { padding: 8, borderBottomWidth: 1, borderBottomColor: "#eee" }
});
