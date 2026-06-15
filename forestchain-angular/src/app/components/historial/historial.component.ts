import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface LoteDemo {
  loteId: string;
  especie: string;
  emoji: string;
  volumen: number;
  fecha: string;
  mes: string;
  gtf: string;
  estado: 'osinfor' | 'pendiente';
  eudr: boolean;
  qrUrl: string;
}

const LOTES_DEMO: LoteDemo[] = [
  { loteId: 'FC-2026-001', especie: 'Cedro', emoji: '🌳', volumen: 45.2, fecha: '03 Jun 2026', mes: 'Junio 2026', gtf: 'GTF-2026-0081', estado: 'osinfor', eudr: true, qrUrl: 'http://localhost:4200/verificar/FC-2026-001' },
  { loteId: 'FC-2026-002', especie: 'Caoba', emoji: '🌲', volumen: 28.7, fecha: '01 Jun 2026', mes: 'Junio 2026', gtf: 'GTF-2026-0079', estado: 'pendiente', eudr: false, qrUrl: 'http://localhost:4200/verificar/FC-2026-002' },
  { loteId: 'FC-2026-003', especie: 'Tornillo', emoji: '🌴', volumen: 61.4, fecha: '29 May 2026', mes: 'Mayo 2026', gtf: 'GTF-2026-0075', estado: 'osinfor', eudr: true, qrUrl: 'http://localhost:4200/verificar/FC-2026-003' },
  { loteId: 'FC-2026-004', especie: 'Capirona', emoji: '🌳', volumen: 19.3, fecha: '25 May 2026', mes: 'Mayo 2026', gtf: 'GTF-2026-0070', estado: 'osinfor', eudr: false, qrUrl: 'http://localhost:4200/verificar/FC-2026-004' },
];

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="topbar">
      <div class="topbar-logo">
        <div>
          <div class="topbar-title">Historial</div>
          <div class="topbar-sub">Lotes registrados</div>
        </div>
      </div>
    </div>

    <div class="scroll">
      <div class="search-wrap" style="margin-top:14px">
        <div class="search-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        </div>
        <input class="search-inp" placeholder="Buscar por especie, GTF o ID..." [(ngModel)]="busqueda" name="busqueda">
      </div>

      <div class="filtros" style="margin-top:12px">
        <div class="filtro" [class.active]="filtro==='todos'" (click)="filtro='todos'">Todos</div>
        <div class="filtro" [class.active]="filtro==='osinfor'" (click)="filtro='osinfor'">OSINFOR ✓</div>
        <div class="filtro" [class.active]="filtro==='pendiente'" (click)="filtro='pendiente'">Pendiente</div>
        <div class="filtro" [class.active]="filtro==='eudr'" (click)="filtro='eudr'">EUDR Ready</div>
        <div class="filtro" [class.active]="filtro==='cedro'" (click)="filtro='cedro'">Cedro</div>
        <div class="filtro" [class.active]="filtro==='caoba'" (click)="filtro='caoba'">Caoba</div>
      </div>

      <ng-container *ngFor="let mesGroup of lotesPorMes()">
        <div class="mes-header">{{ mesGroup.mes }}</div>
        <div *ngFor="let lote of mesGroup.lotes" class="card" [class.open]="expandido===lote.loteId" (click)="toggleExpand(lote.loteId)">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <span class="card-id">{{ lote.loteId }}</span>
            <span class="badge" [class.badge-green]="lote.estado==='osinfor'" [class.badge-amber]="lote.estado==='pendiente'">
              {{ lote.estado === 'osinfor' ? 'OSINFOR ✓' : 'Pendiente' }}
            </span>
          </div>
          <div class="card-name">{{ lote.emoji }} {{ lote.especie }}</div>
          <div class="card-loc">📄 {{ lote.gtf }} · {{ lote.fecha }}</div>
          <div class="card-footer">
            <span *ngIf="lote.eudr" class="badge badge-blue">EUDR Ready</span>
            <span class="card-vol">{{ lote.volumen }} m³</span>
          </div>

          <div class="lote-detail" [class.show]="expandido===lote.loteId" (click)="$event.stopPropagation()">
            <div class="detail-row"><span class="detail-key">Volumen</span><span class="detail-val">{{ lote.volumen }} m³</span></div>
            <div class="detail-row"><span class="detail-key">GTF</span><span class="detail-val detail-mono">{{ lote.gtf }}</span></div>
            <div class="detail-row"><span class="detail-key">Fecha</span><span class="detail-val">{{ lote.fecha }}</span></div>
            <div class="detail-row"><span class="detail-key">Estado OSINFOR</span><span class="detail-val">{{ lote.estado === 'osinfor' ? '✅ Verificado' : '🟡 Pendiente inspección' }}</span></div>

            <div class="qr-mini-wrap">
              <div class="qr-mini">
                <svg viewBox="0 0 100 100"><rect width="100" height="100" fill="white"/>
                  <g fill="black">
                    <rect x="5" y="5" width="20" height="20"/><rect x="35" y="5" width="10" height="10"/><rect x="75" y="5" width="20" height="20"/>
                    <rect x="5" y="35" width="10" height="10"/><rect x="45" y="35" width="20" height="10"/><rect x="75" y="35" width="10" height="10"/>
                    <rect x="5" y="75" width="20" height="20"/><rect x="55" y="85" width="20" height="10"/><rect x="75" y="75" width="20" height="20"/>
                  </g>
                </svg>
              </div>
              <div style="flex:1">
                <div style="font-size:12px;color:var(--text2)">Código QR del lote</div>
                <div class="qr-actions">
                  <button class="qr-btn" (click)="descargar(lote)">
                    <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                    Descargar
                  </button>
                  <button class="qr-btn" (click)="whatsapp(lote)">
                    <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>
                    WhatsApp
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `
})
export class HistorialComponent {
  lotes = LOTES_DEMO;
  busqueda = '';
  filtro = 'todos';
  expandido: string | null = null;

  toggleExpand(loteId: string) {
    this.expandido = this.expandido === loteId ? null : loteId;
  }

  lotesPorMes(): { mes: string; lotes: LoteDemo[] }[] {
    let filtrados = this.lotes;

    if (this.busqueda.trim()) {
      const q = this.busqueda.toLowerCase();
      filtrados = filtrados.filter(l =>
        l.especie.toLowerCase().includes(q) ||
        l.gtf.toLowerCase().includes(q) ||
        l.loteId.toLowerCase().includes(q)
      );
    }

    if (this.filtro === 'osinfor') filtrados = filtrados.filter(l => l.estado === 'osinfor');
    if (this.filtro === 'pendiente') filtrados = filtrados.filter(l => l.estado === 'pendiente');
    if (this.filtro === 'eudr') filtrados = filtrados.filter(l => l.eudr);
    if (this.filtro === 'cedro') filtrados = filtrados.filter(l => l.especie === 'Cedro');
    if (this.filtro === 'caoba') filtrados = filtrados.filter(l => l.especie === 'Caoba');

    const grupos: { [mes: string]: LoteDemo[] } = {};
    for (const lote of filtrados) {
      if (!grupos[lote.mes]) grupos[lote.mes] = [];
      grupos[lote.mes].push(lote);
    }

    return Object.entries(grupos).map(([mes, lotes]) => ({ mes, lotes }));
  }

  descargar(lote: LoteDemo) {
    alert('Descargando QR de ' + lote.loteId);
  }

  whatsapp(lote: LoteDemo) {
    const texto = encodeURIComponent(`Verifica el origen legal de este lote de ${lote.especie}: ${lote.qrUrl}`);
    window.open(`https://wa.me/?text=${texto}`, '_blank');
  }
}
