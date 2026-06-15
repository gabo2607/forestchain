# ForestChain 🌳⛓️
**Trazabilidad forestal inmutable en blockchain**  
Hackatón Transformagob 2026 — OsinforLAB  
Demo: https://forestchain.vercel.app

---

## ¿Qué es ForestChain?

PWA que registra cada árbol maderable en dos fases (árbol en pie + tocón) con foto real, GPS automático, timestamp y análisis de especie por IA (Claude Vision - Anthropic), grabando cada evento en blockchain Polygon de forma inmutable. Genera un QR único por árbol verificable desde cualquier parte del mundo.

---

## Stack técnico

| Capa | Tecnología |
|---|---|
| Frontend | Angular 18 (PWA) |
| Backend | .NET 8 Web API |
| IA | Claude Vision — Anthropic (`claude-haiku-4-5`) |
| Blockchain | Polygon Amoy testnet |
| Mapas | Leaflet + Esri satelital + OpenStreetMap |
| Geocodificación | Nominatim (OpenStreetMap) — sin API key |
| Clima | Open-Meteo — sin API key |

---

## Requisitos previos

- Node.js 18+
- .NET 8 SDK
- Angular CLI (`npm install -g @angular/cli`)
- API key de Anthropic → obtén la tuya en: https://console.anthropic.com

---

## Levantar localmente

### 1. Backend (.NET 8)

```bash
cd ForestChain.Api
```

Abre `appsettings.json` y reemplaza `TU_API_KEY_AQUI` con tu API key de Anthropic:

```json
{
  "Anthropic": {
    "ApiKey": "sk-ant-api03-..."
  }
}
```

Luego:

```bash
dotnet run
# API corriendo en http://localhost:5000
# Swagger en http://localhost:5000/swagger
```

### 2. Frontend (Angular 18)

```bash
cd forestchain-angular
npm install
ng serve
# App corriendo en http://localhost:4200
```

> **Importante:** Si el backend corre en un puerto distinto a 5000, actualiza la constante `API` en `src/app/services/forest-chain.service.ts`

---

## Módulos de la aplicación

| Módulo | Descripción |
|---|---|
| **Lotes (Concesiones)** | Mapa satelital con parcelas PC1/PC2/PC3, Balance de Extracción, agregar nueva concesión con GPS |
| **Registrar** | Registro árbol en 2 fases: foto en pie + foto tocón, IA valida especie, GPS automático, blockchain |
| **Historial** | Lista de lotes registrados con QR descargable y compartible por WhatsApp |
| **Inspector** | Puesto de control: escanea QR, foto madera, IA verifica especie, firma en blockchain |
| **Verificaciones** | Estadísticas de escaneos por país en tiempo real |
| **Verificar público** | Landing pública del QR: mapa de ruta, cadena de custodia blockchain, badge EUDR |

---

## Arquitectura blockchain

```
Árbol en pie (Fase 1)
  → Hash SHA-256 foto + GPS + timestamp → Polygon TX Hash 1

Tocón (Fase 2)
  → Hash encadenado a TX Hash 1 → Polygon TX Hash 2

Puesto Control 1 (Inspector OSINFOR)
  → Hash encadenado a TX Hash 2 → Polygon TX Hash 3

Puesto Control 2
  → Hash encadenado a TX Hash 3 → Polygon TX Hash 4

Comprador escanea QR → ve toda la cadena en polygonscan.com
```

- **Escritura:** RPC público Polygon (`https://polygon-rpc.com`)
- **Lectura:** API pública PolygonScan (`https://api.polygonscan.com`)
- **Producción gubernamental:** migración a Hyperledger Fabric (sin criptomoneda)

---

## Modo offline

- GPS funciona sin internet (chip GPS del dispositivo)
- Fotos + datos se guardan localmente (localStorage)
- Tiles del mapa cacheados con Service Worker para uso en campo
- Al recuperar señal: sync automático con timestamp original del campo
- La IA (Claude Vision) se ejecuta al sincronizar, no en campo

---

## Caso de uso real

**Comunidad Nativa Bélgica** — RUC 20527160121  
Río Acre Km.28 · Iñapari · Tahuamanu · Madre de Dios  
Título: GOREMAD-GRRNYGA-DRFFS/DFFS-TAH/P-MAD-D-008-15  
Plan Operativo 19 — RGR N°1120-2025-GOREMAD-GRFFS  
7,660 árboles · 48,964.013 m³ · 6,790.60 ha

---

## Endpoints principales

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/analizar-arbol` | Analiza foto con Claude Vision |
| POST | `/registrar-lote` | Registra en blockchain |
| GET | `/lote/{loteId}` | Obtiene datos del lote |
| POST | `/escaneo/{loteId}` | Registra escaneo del QR |
| GET | `/estadisticas/{loteId}` | Stats de escaneos por país |

---

## Links

- 🌐 Demo: https://forestchain.vercel.app
- 📦 Repositorio: https://github.com/gabo2607/forestchain
- 🔍 Verificar lote demo: https://forestchain.vercel.app/verificar/FC-2026-001
- ⛓️ PolygonScan: https://amoy.polygonscan.com

---

## Declaración

Solución prototípica, experimental y demostrativa.  
Hackatón Nacional Transformagob 2026 — Gabriel Nizama Duque
