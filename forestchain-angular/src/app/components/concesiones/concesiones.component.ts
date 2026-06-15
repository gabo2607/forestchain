import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { PARCELAS_BELGICA, ParcelaOsinfor, ESPECIES_PC1, ESPECIES_PC3, EspecieOsinfor } from '../../data/osinfor-data';

const TILE_SATELITE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const TILE_MAPA = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

@Component({
  selector: 'app-concesiones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="topbar">
      <div class="topbar-logo"><div>
        <div class="topbar-title">ForestChain</div>
        <div class="topbar-sub">Trazabilidad Forestal</div>
      </div></div>
      <div style="font-size:13px;color:var(--text2);font-weight:500">Piura, Perú</div>
    </div>

    <div class="scroll">

      <!-- HEADER -->
      <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:16px;padding:14px 16px;margin-top:14px;display:flex;align-items:center;justify-content:space-between;">
        <div>
          <div style="font-size:15px;font-weight:600;color:var(--text)">Hola, Gabriel 👋</div>
          <div style="font-size:13px;color:var(--text2);margin-top:3px">Piura · {{ hoy }} · {{ tiempo ? tiempo.temp + '°C' : '...' }}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span *ngIf="tiempo" style="background:rgba(46,204,113,0.1);border:1px solid rgba(46,204,113,0.2);border-radius:20px;padding:4px 12px;font-size:12px;color:var(--accent);font-weight:500">{{ tiempo.desc }}</span>
          <button (click)="irAMiUbicacion()" style="background:var(--accent);border:none;border-radius:20px;padding:5px 14px;font-size:12px;color:#0a1628;font-weight:700;cursor:pointer;font-family:inherit">📍 Ir</button>
        </div>
      </div>

      <!-- TITULO HABILITANTE -->
      <div class="status-banner">
        <div class="dot"></div>
        <div class="status-text">
          <strong style="color:var(--text)">Título GOREMAD-GRRNYGA-DRFFS/DFFS-TAH/P-MAD-D-008-15</strong><br>
          Comunidad Nativa Bélgica · RUC 20527160121 · Observatorio <span style="color:var(--accent);font-weight:600">VERDE</span>
        </div>
      </div>

      <!-- METRICAS -->
      <div class="metrics metrics-3" style="margin-top:12px">
        <div class="metric"><div class="metric-val">{{ parcelas.length }}</div><div class="metric-lbl">Parcelas (PC)</div></div>
        <div class="metric"><div class="metric-val">{{ totalHa }}</div><div class="metric-lbl">ha autorizadas</div></div>
        <div class="metric"><div class="metric-val" [style.color]="alertas>0?'var(--amber)':'var(--accent)'">{{ alertas }}</div><div class="metric-lbl">Alertas saldo</div></div>
      </div>

      <!-- TOGGLE SATELITE/MAPA -->
      <div style="display:flex;gap:10px;margin-top:14px">
        <button (click)="setVista('satelite')"
          [style.background]="vista==='satelite'?'var(--accent)':'var(--bg3)'"
          [style.border]="vista==='satelite'?'1px solid var(--accent)':'1px solid var(--border2)'"
          [style.color]="vista==='satelite'?'#0a1628':'var(--text2)'"
          [style.fontWeight]="vista==='satelite'?700:400"
          style="flex:1;border-radius:12px;padding:10px;font-size:14px;cursor:pointer;font-family:inherit;transition:all 0.2s">
          🛰️ Satélite
        </button>
        <button (click)="setVista('mapa')"
          [style.background]="vista==='mapa'?'var(--accent)':'var(--bg3)'"
          [style.border]="vista==='mapa'?'1px solid var(--accent)':'1px solid var(--border2)'"
          [style.color]="vista==='mapa'?'#0a1628':'var(--text2)'"
          [style.fontWeight]="vista==='mapa'?700:400"
          style="flex:1;border-radius:12px;padding:10px;font-size:14px;cursor:pointer;font-family:inherit;transition:all 0.2s">
          🗺️ Mapa
        </button>
      </div>

      <!-- MAPA -->
      <div class="sec-title">Parcelas de Corta — Comunidad Nativa Bélgica</div>
      <div class="map-wrap">
        <div id="map" style="height:220px;width:100%"></div>
        <div class="map-legend">
          <div class="legend-item"><div class="legend-dot" style="background:#2ecc71;opacity:0.7"></div>Verificado</div>
          <div class="legend-item"><div class="legend-dot" style="background:#f39c12;opacity:0.7"></div>Alerta</div>
        </div>
      </div>
      <div style="font-size:11px;color:var(--text3);text-align:center;margin-top:4px">🗺️ Tiles cacheados para uso sin conexión en campo</div>

      <!-- LISTA + BOTON AGREGAR -->
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0 8px">
        <div class="sec-title" style="padding:0;margin:0">{{ parcelas.length }} parcelas del Plan de Manejo</div>
        <button (click)="abrirModalAgregar()"
          style="background:var(--accent);border:none;border-radius:20px;padding:6px 14px;font-size:12px;color:#0a1628;font-weight:700;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:4px">
          + Agregar nueva concesión
        </button>
      </div>

      <div *ngFor="let c of parcelas" class="card" [class.amber]="c.estado==='pendiente'" (click)="abrirModalDetalle(c)">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="card-id">{{ c.id }} · Plan {{ c.planId }}</span>
          <span class="badge" [class.badge-green]="c.estado==='verificado'" [class.badge-amber]="c.estado==='pendiente'">
            {{ c.estado==='verificado' ? 'Verificado' : 'Alerta saldo' }}
          </span>
        </div>
        <div class="card-name">{{ c.emoji }} {{ c.nombre }}</div>
        <div class="card-loc">📍 {{ c.region }}</div>
        <div class="card-loc" style="font-family:monospace;font-size:11px;margin-top:2px">{{ c.resolucion }}</div>
        <div class="card-footer">
          <span *ngIf="c.osinfor" class="badge badge-green">OSINFOR ✓</span>
          <span *ngIf="c.eudr" class="badge badge-blue">EUDR Ready</span>
          <span *ngIf="!c.osinfor" class="badge badge-amber">Revisar Shihuahuaco</span>
          <span class="card-vol">{{ c.area }} ha</span>
        </div>
      </div>

    </div>

    <!-- ===== MODAL AGREGAR NUEVA CONCESION ===== -->
    <div class="modal-overlay" [class.open]="modalAgregar" (click)="modalAgregar=false">
      <div class="modal" style="max-height:90vh;overflow-y:auto" (click)="$event.stopPropagation()">
        <div class="modal-title">
          + Agregar nueva concesión
          <button class="modal-close" (click)="modalAgregar=false">×</button>
        </div>

        <!-- Datos básicos -->
        <label class="form-lbl">Nombre de la concesión</label>
        <input class="form-inp" type="text" [(ngModel)]="nuevaConc.nombre" placeholder="Ej: Parcela de Corta 4 — Bélgica">

        <label class="form-lbl" style="margin-top:10px;display:block">N° Título Habilitante</label>
        <input class="form-inp" type="text" [(ngModel)]="nuevaConc.titulo" placeholder="GOREMAD-GRRNYGA-...">

        <div class="form-row">
          <div>
            <label class="form-lbl">N° Plan Operativo</label>
            <input class="form-inp" type="text" [(ngModel)]="nuevaConc.planId" placeholder="77856">
          </div>
          <div>
            <label class="form-lbl">Área (ha)</label>
            <input class="form-inp" type="number" [(ngModel)]="nuevaConc.area" placeholder="1400">
          </div>
        </div>

        <div class="form-row">
          <div>
            <label class="form-lbl">Región</label>
            <select class="form-inp" [(ngModel)]="nuevaConc.region">
              <option>Madre de Dios</option>
              <option>Loreto</option>
              <option>Ucayali</option>
              <option>San Martín</option>
              <option>Amazonas</option>
              <option>Piura</option>
            </select>
          </div>
          <div>
            <label class="form-lbl">Estado</label>
            <select class="form-inp" [(ngModel)]="nuevaConc.estado">
              <option value="verificado">Verificado</option>
              <option value="pendiente">Pendiente</option>
            </select>
          </div>
        </div>

        <label class="form-lbl" style="margin-top:10px;display:block">Especie principal</label>
        <select class="form-inp" [(ngModel)]="nuevaConc.especie">
          <option>Cedro</option><option>Caoba</option><option>Shihuahuaco</option>
          <option>Tornillo</option><option>Capirona</option><option>Ishpingo</option><option>Otra</option>
        </select>

        <label class="form-lbl" style="margin-top:10px;display:block">Resolución</label>
        <input class="form-inp" type="text" [(ngModel)]="nuevaConc.resolucion" placeholder="RGR N° ...">

        <!-- GPS / Coordenadas -->
        <div style="margin-top:14px;background:var(--bg3);border:1px solid var(--border2);border-radius:12px;padding:12px">
          <div style="font-size:12px;color:var(--text2);font-weight:600;margin-bottom:8px">📍 Coordenadas del área</div>

          <div style="display:flex;gap:8px;margin-bottom:8px">
            <button (click)="capturarGPSActual()"
              style="flex:1;background:var(--accent);border:none;border-radius:10px;padding:10px;font-size:13px;color:#0a1628;font-weight:700;cursor:pointer;font-family:inherit">
              📍 Usar mi ubicación GPS
            </button>
            <button (click)="ingresarManual=!ingresarManual"
              style="flex:1;background:var(--bg4);border:1px solid var(--border2);border-radius:10px;padding:10px;font-size:13px;color:var(--text2);cursor:pointer;font-family:inherit">
              ✏️ Ingresar manual
            </button>
          </div>

          <div *ngIf="gpsCapturado" style="font-size:12px;color:var(--accent);margin-bottom:8px">
            ✅ GPS capturado: {{ nuevaConc.lat.toFixed(5) }}, {{ nuevaConc.lng.toFixed(5) }}
          </div>

          <div *ngIf="ingresarManual">
            <div class="form-row">
              <div>
                <label class="form-lbl">Latitud</label>
                <input class="form-inp" type="number" [(ngModel)]="nuevaConc.lat" placeholder="-10.9234" step="0.0001">
              </div>
              <div>
                <label class="form-lbl">Longitud</label>
                <input class="form-inp" type="number" [(ngModel)]="nuevaConc.lng" placeholder="-69.0891" step="0.0001">
              </div>
            </div>
          </div>

          <!-- Mini mapa para seleccionar área -->
          <div style="font-size:12px;color:var(--text2);margin-top:8px;margin-bottom:6px">O toca el mapa para marcar el centro de la concesión:</div>
          <div id="mapa-nuevo" style="height:150px;border-radius:10px;overflow:hidden;border:1px solid var(--border2)"></div>
          <div style="font-size:10px;color:var(--text3);margin-top:4px">Toca el mapa para marcar la ubicación</div>
        </div>

        <div *ngIf="mensajeGuardado" style="background:rgba(46,204,113,0.08);border:1px solid rgba(46,204,113,0.2);border-radius:10px;padding:10px;margin-top:10px;font-size:12px;color:var(--accent)">
          ✅ {{ mensajeGuardado }}
        </div>

        <button class="btn-primary" (click)="guardarConcesion()">
          💾 Guardar concesión
        </button>
      </div>
    </div>

    <!-- ===== MODAL DETALLE PARCELA ===== -->
    <div class="modal-overlay" [class.open]="modalDetalle" (click)="modalDetalle=false">
      <div class="modal" style="max-height:80vh;overflow-y:auto" (click)="$event.stopPropagation()">
        <div class="modal-title">
          {{ parcelaSel?.emoji }} {{ parcelaSel?.id }} — Balance de Extracción
          <button class="modal-close" (click)="modalDetalle=false">×</button>
        </div>
        <div style="font-size:12px;color:var(--text3);margin-bottom:10px">{{ parcelaSel?.resolucion }}</div>

        <div *ngIf="parcelaSel?.id==='PC3'" style="background:rgba(231,76,60,0.08);border:1px solid rgba(231,76,60,0.25);border-radius:12px;padding:10px 12px;margin-bottom:12px">
          <div style="font-size:12px;color:var(--red);font-weight:600">⚠️ Saldo negativo detectado</div>
          <div style="font-size:11px;color:var(--text2);margin-top:3px">Shihuahuaco: autorizado 3,197.06 m³ · extraído 3,400.17 m³ · saldo -203.11 m³</div>
        </div>

        <div *ngFor="let e of especiesDeParcela()" class="detail-row">
          <span class="detail-key">{{ e.comun }}<br><i style="font-size:10px;color:var(--text3)">{{ e.cientifico }}</i></span>
          <span class="detail-val" [style.color]="e.saldo<0?'var(--red)':'var(--text)'">
            {{ e.extraido }} / {{ e.autorizado }} m³<br>
            <span style="font-size:11px">saldo {{ e.saldo }}</span>
          </span>
        </div>
      </div>
    </div>
  `
})
export class ConcesionesComponent implements OnInit, AfterViewInit {
  parcelas = [...PARCELAS_BELGICA];
  modalAgregar = false;
  modalDetalle = false;
  parcelaSel: ParcelaOsinfor | null = null;
  tiempo: { temp: number; desc: string } | null = null;
  vista: 'satelite' | 'mapa' = 'satelite';
  hoy = new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
  gpsCapturado = false;
  ingresarManual = false;
  mensajeGuardado = '';

  nuevaConc = {
    nombre: '', titulo: '', planId: '', area: 0,
    region: 'Madre de Dios', estado: 'pendiente',
    especie: 'Cedro', resolucion: '', lat: -11.00, lng: -69.06
  };

  private map?: L.Map;
  private mapaNuevo?: L.Map;
  private tileLayer?: L.TileLayer;
  private userMarker?: L.CircleMarker;
  private nuevoMarker?: L.Marker;

  totalHa = Math.round(PARCELAS_BELGICA.reduce((s, c) => s + c.area, 0));
  alertas = PARCELAS_BELGICA.filter(p => p.estado === 'pendiente').length;

  ngOnInit() {
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-5.1945&longitude=-80.6328&current=temperature_2m,weathercode&timezone=America%2FLima')
      .then(r => r.json())
      .then(d => {
        const temp = Math.round(d.current.temperature_2m);
        const code = d.current.weathercode;
        let desc = 'Despejado';
        if (code >= 1 && code <= 3) desc = 'Parcialmente nublado';
        if (code >= 51 && code <= 67) desc = 'Lluvia';
        this.tiempo = { temp, desc };
      })
      .catch(() => this.tiempo = { temp: 25, desc: 'Parcialmente nublado' });
  }

  ngAfterViewInit() { setTimeout(() => this.initMap(), 0); }

  private initMap() {
    this.map = L.map('map', { zoomControl: false, attributionControl: false }).setView([-11.00, -69.06], 10);
    this.tileLayer = L.tileLayer(TILE_SATELITE, { maxZoom: 17 }).addTo(this.map);
    for (const c of this.parcelas) {
      L.polygon(c.coords, { color: c.color, fillColor: c.color, fillOpacity: 0.25, weight: 2 }).addTo(this.map!);
      const label = L.divIcon({
        className: '',
        html: `<div style="background:rgba(10,22,40,.85);border:1px solid ${c.color};border-radius:8px;padding:3px 8px;font-size:11px;color:${c.color};font-family:system-ui;white-space:nowrap;font-weight:600;">${c.id}<br><span style="color:#8fa8c0;font-size:10px;">${c.area} ha</span></div>`,
        iconAnchor: [0, 0],
      });
      L.marker(c.center, { icon: label }).addTo(this.map!);
    }
  }

  setVista(v: 'satelite' | 'mapa') {
    this.vista = v;
    if (!this.map || !this.tileLayer) return;
    this.map.removeLayer(this.tileLayer);
    this.tileLayer = L.tileLayer(v === 'satelite' ? TILE_SATELITE : TILE_MAPA, { maxZoom: 17 }).addTo(this.map);
  }

  irAMiUbicacion() {
    navigator.geolocation.getCurrentPosition(pos => {
      const latlng: [number, number] = [pos.coords.latitude, pos.coords.longitude];
      this.map?.flyTo(latlng, 15);
      if (this.userMarker) this.map?.removeLayer(this.userMarker);
      this.userMarker = L.circleMarker(latlng, { radius: 6, color: '#fff', fillColor: '#4285F4', fillOpacity: 1, weight: 2.5 }).addTo(this.map!);
    }, () => alert('No se pudo obtener ubicación'));
  }

  abrirModalAgregar() {
    this.modalAgregar = true;
    this.mensajeGuardado = '';
    this.gpsCapturado = false;
    this.ingresarManual = false;
    this.nuevaConc = { nombre:'', titulo:'', planId:'', area:0, region:'Madre de Dios', estado:'pendiente', especie:'Cedro', resolucion:'', lat:-11.00, lng:-69.06 };
    setTimeout(() => this.initMapaNuevo(), 300);
  }

  private initMapaNuevo() {
    if (this.mapaNuevo) {
      this.mapaNuevo.remove();
      this.mapaNuevo = undefined;
    }
    const el = document.getElementById('mapa-nuevo');
    if (!el) return;
    this.mapaNuevo = L.map('mapa-nuevo', { zoomControl: false, attributionControl: false }).setView([-11.00, -69.06], 9);
    L.tileLayer(TILE_SATELITE, { maxZoom: 17 }).addTo(this.mapaNuevo);
    this.mapaNuevo.on('click', (e: L.LeafletMouseEvent) => {
      this.nuevaConc.lat = e.latlng.lat;
      this.nuevaConc.lng = e.latlng.lng;
      this.gpsCapturado = true;
      if (this.nuevoMarker) this.mapaNuevo!.removeLayer(this.nuevoMarker);
      this.nuevoMarker = L.marker([e.latlng.lat, e.latlng.lng]).addTo(this.mapaNuevo!);
    });
  }

  capturarGPSActual() {
    navigator.geolocation.getCurrentPosition(pos => {
      this.nuevaConc.lat = pos.coords.latitude;
      this.nuevaConc.lng = pos.coords.longitude;
      this.gpsCapturado = true;
      this.mapaNuevo?.flyTo([pos.coords.latitude, pos.coords.longitude], 13);
      if (this.nuevoMarker) this.mapaNuevo?.removeLayer(this.nuevoMarker);
      this.nuevoMarker = L.marker([pos.coords.latitude, pos.coords.longitude]).addTo(this.mapaNuevo!);
    }, () => alert('No se pudo obtener GPS'));
  }

  guardarConcesion() {
    if (!this.nuevaConc.nombre.trim()) { alert('Ingresa el nombre de la concesión'); return; }
    const nueva: ParcelaOsinfor = {
      id: `PC${this.parcelas.length + 1}`,
      nombre: this.nuevaConc.nombre,
      emoji: '🌳',
      region: this.nuevaConc.region,
      planId: this.nuevaConc.planId || 'Por asignar',
      resolucion: this.nuevaConc.resolucion || 'Pendiente resolución',
      area: this.nuevaConc.area || 0,
      estado: this.nuevaConc.estado as 'verificado' | 'pendiente',
      osinfor: false,
      eudr: false,
      coords: [
        [this.nuevaConc.lat - 0.02, this.nuevaConc.lng - 0.02],
        [this.nuevaConc.lat - 0.02, this.nuevaConc.lng + 0.02],
        [this.nuevaConc.lat + 0.02, this.nuevaConc.lng + 0.02],
        [this.nuevaConc.lat + 0.02, this.nuevaConc.lng - 0.02],
      ],
      center: [this.nuevaConc.lat, this.nuevaConc.lng],
      color: '#3498db',
    };
    this.parcelas = [...this.parcelas, nueva];
    this.mensajeGuardado = `Concesión "${nueva.nombre}" guardada correctamente`;
    setTimeout(() => { this.modalAgregar = false; this.mensajeGuardado = ''; }, 1500);
  }

  abrirModalDetalle(p: ParcelaOsinfor) { this.parcelaSel = p; this.modalDetalle = true; }

  especiesDeParcela(): EspecieOsinfor[] {
    if (!this.parcelaSel) return [];
    return this.parcelaSel.id === 'PC3' ? ESPECIES_PC3 : ESPECIES_PC1;
  }
}
