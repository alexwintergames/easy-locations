# EasyLocations (Expo + Supabase)

## O que faz
App móvel que busca localização, geocodifica endereços, exibe em mapa e salva em Supabase.

## Rodando localmente
1. clonar repo
2. npm install
3. configurar SUPABASE_URL e SUPABASE_ANON_KEY em App.js ou config
4. npx expo start -> abrir no celular

## Recursos
- expo-location (permissões GPS)
- Geocodificação: Nominatim (OpenStreetMap)
- Mapas: react-native-maps (nativo) + Leaflet via WebView
- Backend: Supabase (tabela `locations`)

## Scripts úteis
- `npm start`
- `npm run android` / `npm run ios` (se usar bare workflow)

## 🔍 Comparativo entre APIs de Mapas

| Critério | react-native-maps (Google) | Leaflet + OpenStreetMap (WebView) |
|---------|-----------------------------|------------------------------------|
| **Custo** | Pode exigir Google API Key após free tier | Totalmente gratuito (OSM) |
| **Integração com Expo** | Boa no mobile, mas não funciona no Expo Web | Funciona no mobile e no Expo Web via WebView |
| **Desempenho (Mobile)** | Excelente, nativo, suave | Menor desempenho por rodar em WebView |
| **Desempenho (Web)** | Não funciona no Expo Web | Funciona normalmente |
| **Qualidade do mapa** | Alta (Google Maps) | Boa, depende do tile server do OSM |
| **Customização** | Alta (markers, polylines, mapas estilizados) | Alta (plugins Leaflet), mas via JS |
| **Facilidade de uso** | API simples e direta | Fácil, mas é HTML/JS dentro do WebView |
| **Recursos avançados** | Street View, rotas, locais, camadas 3D | Plugins, heatmaps, clusters, mas sem Street View |
| **Limitações** | Requer chave e pode ter custo | Uso deve respeitar limites do OSM |
| **Melhor para** | Apps nativos focados em mobile | Apps híbridos ou web-first / Leves / Gratuitos |