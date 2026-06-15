import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface LoteOption { id: string; especie: string; emoji: string; }

const LOTES: LoteOption[] = [
  { id: 'FC-2026-001', especie: 'Cedro', emoji: '🌳' },
  { id: 'FC-2026-002', especie: 'Caoba', emoji: '🌲' },
  { id: 'FC-2026-003', especie: 'Tornillo', emoji: '🌴' },
];

interface ScanItem { pais: string; flag: string; actor: string; tipo: 'importador' | 'aduana' | 'osinfor'; fecha: string; }

const SCANS: ScanItem[] = [
  { pais: 'Alemania', flag: '🇩🇪', actor: 'Holzimport GmbH', tipo: 'importador', fecha: 'Hace 2h' },
  { pais: 'Perú', flag: '🇵🇪', actor: 'Inspector OSINFOR — J. Muro', tipo: 'osinfor', fecha: 'Hace 5h' },
  { pais: 'China', flag: '🇨🇳', actor: 'Aduana Shanghai', tipo: 'aduana', fecha: 'Ayer' },
  { pais: 'Estados Unidos', flag: '🇺🇸', actor: 'Pacific Lumber Co.', tipo: 'importador', fecha: 'Hace 2 días' },
  { pais: 'Países Bajos', flag: '🇳🇱', actor: 'EU Timber Trade B.V.', tipo: 'importador', fecha: 'Hace 3 días' },
];

interface PaisStat { pais: string; flag: string; escaneos: number; pct: number; }

const PAISES: PaisStat[] = [
  { pais: 'Alemania', flag: '🇩🇪', escaneos: 18, pct: 100 },
  { pais: 'China', flag: '🇨🇳', escaneos: 12, pct: 67 },
  { pais: 'Estados Unidos', flag: '🇺🇸', escaneos: 9, pct: 50 },
  { pais: 'Países Bajos', flag: '🇳🇱', escaneos: 5, pct: 28 },
  { pais: 'Perú (OSINFOR)', flag: '🇵🇪', escaneos: 3, pct: 17 },
];

@Component({
  selector: 'app-verificaciones',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="topbar">
      <div class="topbar-logo">
        <div>
          <div class="topbar-title">Verificaciones</div>
          <div class="topbar-sub">Quién escanea tus lotes</div>
        </div>
      </div>
    </div>

    <div class="scroll">
      <!-- METRICAS -->
      <div class="metrics metrics-2" style="margin-top:14px">
        <div class="metric"><div class="metric-val">47</div><div class="metric-lbl">Escaneos totales</div></div>
        <div class="metric"><div class="metric-val">5</div><div class="metric-lbl">Países</div></div>
        <div class="metric"><div class="metric-val">12</div><div class="metric-lbl">Lotes activos</div></div>
        <div class="metric"><div class="metric-val">94%</div><div class="metric-lbl">Confianza IA prom.</div></div>
      </div>

      <!-- SELECTOR DE LOTE -->
      <div class="sec-title">Seleccionar lote</div>
      <div class="chip-selector">
        <div class="chip" [class.active]="loteSel==='todos'" (click)="loteSel='todos'">Todos los lotes</div>
        <div *ngFor="let l of lotes" class="chip" [class.active]="loteSel===l.id" (click)="loteSel=l.id">
          {{ l.emoji }} {{ l.id }}
        </div>
      </div>

      <!-- ESCANEOS POR PAIS -->
      <div class="sec-title">Escaneos por país</div>
      <div class="card" style="cursor:default">
        <div *ngFor="let p of paises" style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--text)">
            <span>{{ p.flag }} {{ p.pais }}</span>
            <span style="color:var(--text2)">{{ p.escaneos }}</span>
          </div>
          <div class="pais-bar-bg"><div class="pais-bar" [style.width]="p.pct + '%'"></div></div>
        </div>
      </div>

      <!-- TIMELINE -->
      <div class="sec-title">Actividad reciente</div>
      <div class="card" style="cursor:default">
        <div *ngFor="let s of scans" class="timeline-item">
          <div class="timeline-avatar">{{ s.flag }}</div>
          <div style="flex:1">
            <div style="font-size:13px;color:var(--text);font-weight:500">{{ s.actor }}</div>
            <div style="display:flex;align-items:center;gap:6px;margin-top:3px">
              <span class="badge"
                [class.badge-blue]="s.tipo==='importador'"
                [class.badge-amber]="s.tipo==='aduana'"
                [class.badge-green]="s.tipo==='osinfor'">
                {{ s.tipo === 'importador' ? 'Importador' : s.tipo === 'aduana' ? 'Aduana' : 'OSINFOR' }}
              </span>
              <span style="font-size:11px;color:var(--text3)">{{ s.fecha }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- COMPARTIR -->
      <div class="sec-title">Compartir lote</div>
      <div class="card" style="cursor:default">
        <div class="share-link">
          <span>localhost:4200/verificar/FC-2026-001</span>
          <button class="copy-btn" (click)="copiarLink()">Copiar</button>
        </div>
        <div class="share-btns">
          <div class="share-btn" (click)="whatsapp()">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>
            WhatsApp
          </div>
          <div class="share-btn" (click)="verQR()">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
            Ver QR
          </div>
          <div class="share-btn" (click)="descargarQR()" style="grid-column:span 2">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Descargar QR
          </div>
        </div>
      </div>
    </div>
  `
})
export class VerificacionesComponent {
  lotes = LOTES;
  scans = SCANS;
  paises = PAISES;
  loteSel = 'todos';

  copiarLink() {
    navigator.clipboard.writeText('http://localhost:4200/verificar/FC-2026-001');
    alert('Link copiado');
  }

  whatsapp() {
    const texto = encodeURIComponent('Verifica el origen legal de este lote: http://localhost:4200/verificar/FC-2026-001');
    window.open(`https://wa.me/?text=${texto}`, '_blank');
  }

  verQR() {
    alert('Mostrando QR de FC-2026-001');
  }

  descargarQR() {
    alert('Descargando QR de FC-2026-001');
  }
}
