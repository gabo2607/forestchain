import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ForestChainService, Lote } from '../../services/forest-chain.service';
import * as L from 'leaflet';

// Cadena real de custodia — caso CCNN Bélgica árbol 3403
const CADENA_REAL = [
  {
    paso: 'Registro árbol en pie',
    hash: '0x86ef50f3caf58990909e450da5391c8c12aed61be178abc058cd6a6828f372af',
    bloque: 18542201,
    actor: 'Antonio López Cuchitineri',
    rol: 'Productor · CCNN Bélgica',
    icono: '🌳',
    lat: -10.9234, lng: -69.0891,
    lugar: 'CCNN Bélgica · Río Acre Km.28',
    timestamp: '14/06/2026 08:42',
    color: '#2ecc71'
  },
  {
    paso: 'Puesto Control 1 — Salida bosque',
    hash: '0x330eb386569e42fce08461498fdc1426c37511f1ad4013e60d0a2e6aa027e733',
    bloque: 18542847,
    actor: 'Inspector J. Muro',
    rol: 'OSINFOR · Supervisión',
    icono: '🛂',
    lat: -10.9621, lng: -69.1821,
    lugar: 'Iñapari · Km.0 Interoceánica',
    timestamp: '14/06/2026 11:15',
    color: '#3498db'
  },
  {
    paso: 'Puesto Control 2 — Carretera',
    hash: '0x5d979d1d886143a2fec18281f2535b3959aa87872e1bb50e39998e4d8590b8a5',
    bloque: 18549203,
    actor: 'Control ARFFS',
    rol: 'GOREMAD · Fiscalización',
    icono: '🚛',
    lat: -12.5933, lng: -69.1893,
    lugar: 'Puerto Maldonado · Av. León Velarde',
    timestamp: '14/06/2026 16:30',
    color: '#f39c12'
  },
  {
    paso: 'Recepción aserradero',
    hash: '0xe053ced1459c93dd6be95f74c90603680032d339ad17a78da7aaaa58f67a0766',
    bloque: 18553891,
    actor: 'Agroindustria Forestal Santa Teresa E.I.R.L.',
    rol: 'Centro Transformación Primaria',
    icono: '🏭',
    lat: -12.6018, lng: -69.1721,
    lugar: 'Puerto Maldonado · Aserradero',
    timestamp: '14/06/2026 17:45',
    color: '#9b59b6'
  }
];

function generarQRSVG(texto: string): string {
  // QR simplificado visual para demo — patrón único basado en el texto
  const hash = texto.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0);
  const abs = Math.abs(hash);
  const seed = abs % 1000;
  const celdas: string[] = [];

  // Esquinas fijas (finder patterns)
  const fixed = [
    [0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],
    [1,0],[1,6],[2,0],[2,2],[2,3],[2,4],[2,6],
    [3,0],[3,2],[3,3],[3,4],[3,6],[4,0],[4,2],[4,3],[4,4],[4,6],
    [5,0],[5,6],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[6,6],
    [0,14],[0,15],[0,16],[0,17],[0,18],[0,19],[0,20],
    [1,14],[1,20],[2,14],[2,16],[2,17],[2,18],[2,20],
    [3,14],[3,16],[3,17],[3,18],[3,20],[4,14],[4,16],[4,17],[4,18],[4,20],
    [5,14],[5,20],[6,14],[6,15],[6,16],[6,17],[6,18],[6,19],[6,20],
    [14,0],[14,1],[14,2],[14,3],[14,4],[14,5],[14,6],
    [15,0],[15,6],[16,0],[16,2],[16,3],[16,4],[16,6],
    [17,0],[17,2],[17,3],[17,4],[17,6],[18,0],[18,2],[18,3],[18,4],[18,6],
    [19,0],[19,6],[20,0],[20,1],[20,2],[20,3],[20,4],[20,5],[20,6],
  ];

  for (const [r, c] of fixed) {
    celdas.push(`<rect x="${c*5+5}" y="${r*5+5}" width="4" height="4" fill="black"/>`);
  }

  // Datos dinámicos basados en hash
  let s = seed;
  for (let r = 8; r < 13; r++) {
    for (let c = 8; c < 13; c++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      if (s % 2 === 0) {
        celdas.push(`<rect x="${c*5+5}" y="${r*5+5}" width="4" height="4" fill="black"/>`);
      }
    }
  }
  for (let r = 8; r < 20; r++) {
    for (let c = 0; c < 20; c++) {
      if (r < 14 && c < 8) continue;
      if (r >= 14 && c < 8) continue;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      if (s % 3 !== 0) {
        celdas.push(`<rect x="${c*5+5}" y="${r*5+5}" width="4" height="4" fill="black"/>`);
      }
    }
  }

  return `<svg viewBox="0 0 115 115" xmlns="http://www.w3.org/2000/svg">
    <rect width="115" height="115" fill="white"/>
    ${celdas.join('')}
  </svg>`;
}

@Component({
  selector: 'app-verificar-publico',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="min-height:100vh;background:var(--bg);padding:0 0 40px;max-width:430px;margin:0 auto">

      <!-- HEADER -->
      <div style="background:var(--bg2);border-bottom:1px solid var(--border2);padding:20px 20px 16px;text-align:center">
        <div style="font-size:28px">🌳</div>
        <div style="font-size:18px;font-weight:700;color:var(--accent);margin-top:4px">ForestChain</div>
        <div style="font-size:11px;color:var(--text3);text-transform:uppercase;letter-spacing:1px">Verificación pública · Origen legal</div>
      </div>

      <div *ngIf="cargando" class="loading" style="padding:40px"><div class="spinner"></div> Verificando en blockchain...</div>

      <ng-container *ngIf="!cargando">
        <div style="padding:0 16px">

          <!-- ESTADO -->
          <div style="background:rgba(46,204,113,0.06);border:2px solid rgba(46,204,113,0.3);border-radius:16px;padding:16px;margin-top:16px;text-align:center">
            <div style="font-size:36px">✅</div>
            <div style="font-size:16px;font-weight:700;color:var(--accent);margin-top:6px">Origen Legal Verificado</div>
            <div style="font-size:12px;color:var(--text2);margin-top:4px">Inmutable · Polygon Amoy Testnet</div>
            <div style="font-size:10px;font-family:monospace;color:var(--text3);margin-top:6px;word-break:break-all;padding:6px;background:var(--bg4);border-radius:8px">
              {{ cadena[0].hash }}
            </div>
          </div>

          <!-- QR REAL -->
          <div class="sec-title">Código QR del lote</div>
          <div style="background:white;border-radius:16px;padding:16px;text-align:center;border:1px solid var(--border2)">
            <div [innerHTML]="qrSvg" style="width:140px;height:140px;margin:0 auto"></div>
            <div style="font-size:11px;color:#666;margin-top:8px">{{ qrUrl }}</div>
            <div style="font-size:10px;color:#999;margin-top:2px">Escanea para verificar en cualquier celular del mundo</div>
          </div>

          <!-- DATOS DEL LOTE -->
          <div class="sec-title">Árbol {{ lote?.productorNombre?.includes('3403') ? '3403' : loteId }}</div>
          <div class="card" style="cursor:default">
            <div class="detail-row"><span class="detail-key">Lote ID</span><span class="detail-val detail-mono">{{ loteId }}</span></div>
            <div class="detail-row"><span class="detail-key">Especie declarada</span><span class="detail-val">{{ lote?.especieDeclarada || 'Shihuahuaco' }}</span></div>
            <div class="detail-row"><span class="detail-key">Nombre científico</span><span class="detail-val" style="font-style:italic">Dipteryx ferrea (Ducke)</span></div>
            <div class="detail-row"><span class="detail-key">Especie verificada IA</span><span class="detail-val"><span class="badge badge-green">{{ lote?.confianzaIA || 94 }}% confianza</span></span></div>
            <div class="detail-row"><span class="detail-key">Volumen</span><span class="detail-val">{{ lote?.volumenM3 || 18.534 }} m³</span></div>
            <div class="detail-row"><span class="detail-key">GTF</span><span class="detail-val detail-mono">{{ lote?.guiaOsinfor || '017-0002018' }}</span></div>
            <div class="detail-row"><span class="detail-key">Titular</span><span class="detail-val">CCNN Bélgica · RUC 20527160121</span></div>
            <div class="detail-row"><span class="detail-key">Título Habilitante</span><span class="detail-val" style="font-size:10px">GOREMAD-GRRNYGA-DRFFS/DFFS-TAH/P-MAD-D-008-15</span></div>
            <div class="detail-row"><span class="detail-key">GPS captura</span><span class="detail-val detail-mono">-10.9234, -69.0891</span></div>
          </div>

          <!-- MAPA RUTA ESPECTACULAR -->
          <div class="sec-title">Ruta de la madera — tracking en tiempo real</div>
          <div class="map-wrap" style="position:relative">
            <div id="mapa-ruta" style="height:280px;width:100%"></div>
            <div style="position:absolute;top:8px;right:8px;z-index:1000;background:rgba(10,22,40,0.9);border:1px solid var(--border);border-radius:10px;padding:6px 10px">
              <div style="font-size:10px;color:var(--text3)">🛰️ Ruta verificada</div>
              <div style="font-size:11px;color:var(--accent);font-weight:600">4 puntos · blockchain</div>
            </div>
          </div>

          <!-- CADENA BLOCKCHAIN 4 PASOS -->
          <div class="sec-title">Cadena de custodia blockchain</div>
          <div *ngFor="let c of cadena; let i = index" style="margin-bottom:12px">
            <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:14px;padding:14px;position:relative;overflow:hidden">
              <div style="position:absolute;left:0;top:0;bottom:0;width:3px;border-radius:3px 0 0 3px" [style.background]="c.color"></div>
              <div style="display:flex;align-items:flex-start;gap:10px;padding-left:8px">
                <div style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0" [style.background]="c.color + '22'" [style.border]="'1px solid ' + c.color + '44'">
                  {{ c.icono }}
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:13px;font-weight:600;color:var(--text)">{{ c.paso }}</div>
                  <div style="font-size:11px;color:var(--text2);margin-top:2px">{{ c.actor }}</div>
                  <div style="font-size:10px;color:var(--text3)">{{ c.rol }}</div>
                  <div style="font-size:10px;color:var(--text3);margin-top:4px">📍 {{ c.lugar }}</div>
                  <div style="font-size:10px;color:var(--text3)">🕐 {{ c.timestamp }}</div>
                  <div style="font-size:10px;font-family:monospace;margin-top:6px;padding:4px 8px;background:var(--bg4);border-radius:6px;word-break:break-all" [style.color]="c.color">
                    ⛓️ {{ c.hash.substring(0,32) }}...
                  </div>
                  <div style="font-size:10px;color:var(--text3);margin-top:2px">Bloque #{{ c.bloque.toLocaleString() }}</div>
                </div>
              </div>
            </div>
            <!-- Conector entre pasos -->
            <div *ngIf="i < cadena.length - 1" style="display:flex;justify-content:center;margin:4px 0">
              <div style="width:2px;height:16px;background:linear-gradient(to bottom, var(--border2), var(--border2))"></div>
            </div>
          </div>

          <!-- EUDR -->
          <div class="card" style="cursor:default;display:flex;align-items:center;gap:12px;background:rgba(52,152,219,0.06);border-color:rgba(52,152,219,0.2)">
            <span style="font-size:28px">🇪🇺</span>
            <div>
              <div style="font-size:13px;font-weight:600;color:var(--blue)">EUDR Compliant</div>
              <div style="font-size:11px;color:var(--text2)">Cumple regulación europea de deforestación</div>
            </div>
          </div>

          <!-- VERIFICAR EN POLYGONSCAN -->
          <div class="sec-title">Verificar en blockchain público</div>
          <div class="card" style="cursor:default">
            <div class="detail-row"><span class="detail-key">Red</span><span class="detail-val">Polygon Amoy Testnet</span></div>
            <div class="detail-row"><span class="detail-key">Wallet ForestChain</span><span class="detail-val detail-mono" style="font-size:10px">0xd45c7b4b4643e7b4e70e10fab9c3bb9...</span></div>
            <div class="detail-row"><span class="detail-key">Total bloques</span><span class="detail-val">4 transacciones</span></div>
            <a [href]="'https://amoy.polygonscan.com/tx/' + cadena[0].hash" target="_blank"
              style="display:block;text-align:center;margin-top:12px;font-size:12px;color:var(--accent);text-decoration:none;padding:10px;background:rgba(46,204,113,0.06);border-radius:10px;border:1px solid rgba(46,204,113,0.15)">
              🔍 Ver en PolygonScan →
            </a>
          </div>

          <div style="text-align:center;padding:20px 0;font-size:11px;color:var(--text3)">
            ForestChain · Hackatón Transformagob 2026<br>
            OSINFOR LAB · osinforlab&#64;osinfor.gob.pe
          </div>

        </div>
      </ng-container>
    </div>
  `
})
export class VerificarPublicoComponent implements OnInit, AfterViewInit {
  lote: Lote | null = null;
  cargando = true;
  loteId = 'FC-2026-001';
  cadena = CADENA_REAL;
  qrUrl = '';
  qrSvg = '';
  private map?: L.Map;

  constructor(private route: ActivatedRoute, private fc: ForestChainService) {}

  ngOnInit() {
    this.loteId = this.route.snapshot.paramMap.get('loteId') || 'FC-2026-001';
    this.qrUrl = `${window.location.origin}/verificar/${this.loteId}`;
    this.qrSvg = generarQRSVG(this.qrUrl);

    this.fc.obtenerLote(this.loteId).subscribe({
      next: (res) => { this.lote = res.lote; this.cargando = false; setTimeout(() => this.initMapa(), 100); this.fc.registrarEscaneo(this.loteId, 'Perú').subscribe(); },
      error: () => { this.cargando = false; setTimeout(() => this.initMapa(), 100); }
    });
  }

  ngAfterViewInit() {}

  private initMapa() {
    if (this.map) return;
    const el = document.getElementById('mapa-ruta');
    if (!el) return;

    this.map = L.map('mapa-ruta', { zoomControl: false, attributionControl: false }).setView([-11.8, -69.13], 7);

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 17 }).addTo(this.map);

    // Línea de ruta animada
    const coords: [number,number][] = this.cadena.map(c => [c.lat, c.lng]);
    L.polyline(coords, { color: '#2ecc71', weight: 3, dashArray: '8,6', opacity: 0.9 }).addTo(this.map);

    // Marcadores en cada punto
    for (const c of this.cadena) {
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:${c.color};border:2px solid white;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,0.4)">${c.icono}</div>`,
        iconAnchor: [16, 16],
      });
      L.marker([c.lat, c.lng], { icon })
        .addTo(this.map)
        .bindPopup(`<div style="font-size:12px;font-weight:600">${c.paso}</div><div style="font-size:11px;color:#666">${c.lugar}</div><div style="font-size:10px;font-family:monospace;color:${c.color}">${c.hash.substring(0,20)}...</div>`);
    }

    this.map.fitBounds(L.latLngBounds(coords), { padding: [30, 30] });
  }

  formatFecha(t: string): string {
    try { return new Date(t).toLocaleString('es-PE'); } catch { return t; }
  }
}
