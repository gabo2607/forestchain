import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ForestChainService, Lote } from '../../services/forest-chain.service';

interface FotoInspector {
  foto: File | null;
  dataUrl: string;
  lat: number; lng: number;
  altitud: number; precision: number;
  timestamp: string; fecha: string; hora: string; lugar: string;
  fotoHash: string;
  analisis: any;
  analizando: boolean;
}

async function calcHash(dataUrl: string): Promise<string> {
  const buf = new TextEncoder().encode(dataUrl.substring(0, 500));
  const h = await crypto.subtle.digest('SHA-256', buf);
  return '0x' + Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2,'0')).join('').substring(0, 40);
}

function nuevaFoto(): FotoInspector {
  return { foto:null, dataUrl:'', lat:0, lng:0, altitud:0, precision:0, timestamp:'', fecha:'', hora:'', lugar:'', fotoHash:'', analisis:null, analizando:false };
}

@Component({
  selector: 'app-inspector',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="topbar">
      <div class="topbar-logo"><div>
        <div class="topbar-title">Control Forestal</div>
        <div class="topbar-sub">Puesto de control · Inspector OSINFOR</div>
      </div></div>
      <div class="dot" style="width:10px;height:10px;background:var(--accent);box-shadow:0 0 6px var(--accent)"></div>
    </div>

    <div class="scroll">

      <!-- ===== BUSQUEDA ===== -->
      <ng-container *ngIf="!lote && !cargando && !error">

        <div style="background:var(--bg3);border:1px solid var(--border2);border-radius:16px;padding:14px 16px;margin-top:14px">
          <div style="font-size:13px;color:var(--text2);margin-bottom:10px">Escanea QR de la madera o ingresa GTF manualmente</div>

          <div (click)="simularQR()" style="background:var(--bg4);border:2px dashed rgba(46,204,113,0.25);border-radius:14px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;margin-bottom:12px">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="1.5">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
            </svg>
            <span style="font-size:13px;color:var(--text3)">📷 Escanear QR de la madera</span>
          </div>

          <div style="font-size:12px;color:var(--text3);text-align:center;margin-bottom:8px">— o ingresar GTF / ID del lote —</div>
          <div style="display:flex;gap:8px">
            <input class="form-inp" type="text" [(ngModel)]="gtfInput" placeholder="017-0002018 o FC-2026-001" style="flex:1">
            <button (click)="buscar()" style="background:var(--accent);border:none;border-radius:12px;padding:11px 16px;color:#0a1628;font-weight:700;cursor:pointer;font-family:inherit">
              Verificar
            </button>
          </div>
        </div>

        <div class="sec-title">Últimas verificaciones hoy</div>
        <div *ngFor="let v of ultimas" class="card" style="cursor:default">
          <div style="display:flex;justify-content:space-between">
            <span class="card-id">{{ v.gtf }}</span>
            <span class="badge" [class.badge-green]="v.apto" [class.badge-red]="!v.apto">
              {{ v.apto ? '✓ APTO' : '✗ OBSERVADO' }}
            </span>
          </div>
          <div class="card-name">{{ v.especie }}</div>
          <div class="card-loc">{{ v.volumen }} m³ · {{ v.hora }} · {{ v.lugar }}</div>
        </div>
      </ng-container>

      <!-- CARGANDO -->
      <div *ngIf="cargando" class="loading" style="padding:40px">
        <div class="spinner"></div> Verificando en blockchain...
      </div>

      <!-- ===== RESULTADO VERIFICACION ===== -->
      <ng-container *ngIf="lote && !cargando">

        <!-- VEREDICTO PRINCIPAL -->
        <div style="border-radius:16px;padding:20px;margin-top:14px;text-align:center"
          [style.background]="veredictoApto?'rgba(46,204,113,0.08)':'rgba(231,76,60,0.08)'"
          [style.border]="veredictoApto?'2px solid rgba(46,204,113,0.4)':'2px solid rgba(231,76,60,0.4)'">
          <div style="font-size:48px">{{ veredictoApto ? '✅' : '⛔' }}</div>
          <div style="font-size:20px;font-weight:700;margin-top:8px"
            [style.color]="veredictoApto?'var(--accent)':'var(--red)'">
            {{ veredictoApto ? 'APTO — AUTORIZAR PASO' : 'OBSERVADO — RETENER' }}
          </div>
          <div style="font-size:11px;color:var(--text2);margin-top:6px">
            Blockchain · {{ lote.txHash.substring(0,28) }}...
          </div>
        </div>

        <!-- DATOS GTF -->
        <div class="sec-title">Datos del cargamento (blockchain)</div>
        <div class="card" style="cursor:default">
          <div class="detail-row"><span class="detail-key">GTF</span><span class="detail-val detail-mono">{{ lote.guiaOsinfor }}</span></div>
          <div class="detail-row"><span class="detail-key">Especie declarada</span><span class="detail-val">{{ lote.especieDeclarada }}</span></div>
          <div class="detail-row"><span class="detail-key">Verificada por IA</span><span class="detail-val">{{ lote.especieDetectada || lote.especieDeclarada }}</span></div>
          <div class="detail-row"><span class="detail-key">Confianza IA campo</span><span class="detail-val"><span class="badge badge-green">{{ lote.confianzaIA }}%</span></span></div>
          <div class="detail-row"><span class="detail-key">Volumen</span><span class="detail-val">{{ lote.volumenM3 }} m³</span></div>
          <div class="detail-row"><span class="detail-key">Titular</span><span class="detail-val">{{ lote.productorNombre }}</span></div>
          <div class="detail-row"><span class="detail-key">GPS origen</span><span class="detail-val detail-mono">{{ lote.latitud.toFixed(5) }}, {{ lote.longitud.toFixed(5) }}</span></div>
        </div>

        <!-- ===== FOTO MADERA EN CAMION + IA ===== -->
        <div class="sec-title">Verificación en puesto de control</div>

        <!-- Instruccion -->
        <div style="background:rgba(52,152,219,0.06);border:1px solid rgba(52,152,219,0.2);border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:12px;color:var(--blue)">
          📸 Toma foto de la sección transversal de la madera en el camión — la IA verificará la especie desde la textura del grano
        </div>

        <!-- CAMARA -->
        <div (click)="abrirCamara()" style="border-radius:16px;overflow:hidden;height:210px;position:relative;cursor:pointer"
          [style.border]="fotoMadera.foto?'2px solid var(--accent)':'2px dashed rgba(46,204,113,0.3)'">

          <div *ngIf="!fotoMadera.foto" style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:var(--bg3)">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="1.5">
              <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            <span style="font-size:14px;color:var(--text2);font-weight:500">📸 Foto madera en camión</span>
            <span style="font-size:11px;color:var(--text3)">GPS · Timestamp · Hash — automáticos</span>
          </div>

          <!-- FOTO REAL visible -->
          <img *ngIf="fotoMadera.foto && fotoMadera.dataUrl" [src]="fotoMadera.dataUrl"
            style="width:100%;height:100%;object-fit:cover;display:block">

          <!-- Overlay metadata -->
          <div *ngIf="fotoMadera.foto" style="position:absolute;bottom:0;left:0;right:0;background:rgba(10,22,40,0.88);padding:8px 12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div>
                <div style="font-size:11px;color:var(--accent);font-weight:600">
                  📍 {{ fotoMadera.lat.toFixed(5) }}, {{ fotoMadera.lng.toFixed(5) }}
                </div>
                <div style="font-size:10px;color:var(--text3)">
                  Alt: {{ fotoMadera.altitud.toFixed(0) }}m · ±{{ fotoMadera.precision.toFixed(0) }}m
                </div>
              </div>
              <div style="text-align:right">
                <div style="font-size:11px;color:var(--text2)">{{ fotoMadera.fecha }}</div>
                <div style="font-size:11px;color:var(--text2)">{{ fotoMadera.hora }}</div>
              </div>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:3px">🏔️ {{ fotoMadera.lugar }}</div>
            <div style="font-size:10px;color:var(--text3);margin-top:2px">Inspector: {{ nombreInspector }}</div>
            <div style="font-size:9px;font-family:monospace;color:var(--accent);margin-top:2px">🔒 {{ fotoMadera.fotoHash }}</div>
          </div>
        </div>
        <input type="file" accept="image/*" capture="environment" style="display:none" (change)="onFotoMadera($event)" id="camInspector">

        <!-- IA RESULTADO -->
        <div *ngIf="fotoMadera.analizando" class="loading">
          <div class="spinner"></div> Claude Vision verificando especie desde textura de madera...
        </div>
        <div *ngIf="fotoMadera.analisis && !fotoMadera.analizando" class="success-card" style="margin-top:10px"
          [style.background]="especiesCoinciden()?'rgba(46,204,113,0.06)':'rgba(231,76,60,0.06)'"
          [style.borderColor]="especiesCoinciden()?'rgba(46,204,113,0.2)':'rgba(231,76,60,0.3)'">
          <div class="success-icon"
            [style.background]="especiesCoinciden()?'rgba(46,204,113,0.12)':'rgba(231,76,60,0.12)'">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"
              [attr.stroke]="especiesCoinciden()?'var(--accent)':'var(--red)'">
              <path *ngIf="especiesCoinciden()" d="M9 12l2 2 4-4"/>
              <path *ngIf="!especiesCoinciden()" d="M18 6L6 18M6 6l12 12"/>
              <circle cx="12" cy="12" r="10"/>
            </svg>
          </div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600;color:var(--text)">🤖 {{ fotoMadera.analisis.especieComun }}</div>
            <div style="font-size:11px;color:var(--text3);font-style:italic">{{ fotoMadera.analisis.especieCientifica }}</div>
            <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap">
              <span class="badge" [class.badge-green]="fotoMadera.analisis.confianza>=80" [class.badge-amber]="fotoMadera.analisis.confianza<80">
                {{ fotoMadera.analisis.confianza }}% confianza
              </span>
              <span *ngIf="fotoMadera.analisis.cites" class="badge badge-amber">CITES {{ fotoMadera.analisis.cites }}</span>
              <span class="badge" [class.badge-green]="especiesCoinciden()" [class.badge-red]="!especiesCoinciden()">
                {{ especiesCoinciden() ? '✓ Coincide con GTF' : '✗ DIFERENTE A GTF — RETENER' }}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:5px;font-style:italic">{{ fotoMadera.analisis.nota }}</div>
            <div *ngIf="!especiesCoinciden()" style="font-size:12px;color:var(--red);font-weight:600;margin-top:6px">
              🔴 GTF dice "{{ lote.especieDeclarada }}" pero la madera es "{{ fotoMadera.analisis.especieComun }}" — posible fraude
            </div>
          </div>
        </div>

        <!-- CRITERIOS LEGALES -->
        <div class="sec-title">Criterios legales ({{ criteriosOk }}/{{ criterios.length }} cumplidos)</div>
        <div class="card" style="cursor:default">
          <div *ngFor="let c of criterios" class="detail-row">
            <span class="detail-key" style="font-size:12px">{{ c.nombre }}</span>
            <span class="badge" [class.badge-green]="c.ok" [class.badge-red]="!c.ok" [class.badge-amber]="c.pendiente">
              {{ c.pendiente ? '⏳' : (c.ok ? '✓' : '✗') }}
            </span>
          </div>
        </div>

        <!-- CADENA BLOCKCHAIN -->
        <div class="sec-title">Cadena de custodia blockchain</div>
        <div class="card" style="cursor:default">
          <div *ngFor="let item of lote.cadenaCustodia; let last=last" class="timeline-item">
            <div class="timeline-avatar">⛓️</div>
            <div style="flex:1">
              <div style="font-size:13px;color:var(--text);font-weight:500">{{ item.paso }}</div>
              <div style="font-size:11px;color:var(--text2)">{{ item.actor }}</div>
              <div *ngIf="item.tx" style="font-size:10px;font-family:monospace;color:var(--accent)">
                {{ item.tx!.substring(0,26) }}...
              </div>
            </div>
          </div>
          <!-- Este puesto de control -->
          <div *ngIf="accionRealizada" class="timeline-item">
            <div class="timeline-avatar" style="background:rgba(46,204,113,0.1);border-color:rgba(46,204,113,0.3)">✍️</div>
            <div style="flex:1">
              <div style="font-size:13px;color:var(--accent);font-weight:600">Puesto Control — {{ nombreInspector }}</div>
              <div style="font-size:11px;color:var(--text2)">{{ fotoMadera.lugar }} · {{ fotoMadera.fecha }} {{ fotoMadera.hora }}</div>
              <div style="font-size:10px;font-family:monospace;color:var(--accent)">{{ hashControl.substring(0,26) }}...</div>
            </div>
          </div>
        </div>

        <!-- BOTONES ACCION -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">
          <button (click)="autorizar()"
            [disabled]="accionRealizada || !fotoMadera.foto"
            [style.opacity]="(accionRealizada||!fotoMadera.foto)?0.5:1"
            style="background:var(--accent);border:none;border-radius:14px;padding:14px;font-size:13px;font-weight:700;color:#0a1628;cursor:pointer;font-family:inherit">
            ✓ Autorizar + firmar blockchain
          </button>
          <button (click)="retener()"
            [disabled]="accionRealizada || !fotoMadera.foto"
            [style.opacity]="(accionRealizada||!fotoMadera.foto)?0.5:1"
            style="background:var(--red);border:none;border-radius:14px;padding:14px;font-size:13px;font-weight:700;color:white;cursor:pointer;font-family:inherit">
            ✗ Retener + registrar alerta
          </button>
        </div>

        <!-- RESULTADO ACCION -->
        <div *ngIf="accionRealizada" style="border-radius:14px;padding:14px;margin-top:12px"
          [style.background]="accionFue==='autorizar'?'rgba(46,204,113,0.06)':'rgba(231,76,60,0.06)'"
          [style.border]="accionFue==='autorizar'?'1px solid rgba(46,204,113,0.2)':'1px solid rgba(231,76,60,0.2)'">
          <div style="font-size:14px;font-weight:700" [style.color]="accionFue==='autorizar'?'var(--accent)':'var(--red)'">
            {{ accionFue==='autorizar' ? '✅ Paso autorizado — firmado en blockchain' : '⛔ Cargamento retenido — alerta en blockchain' }}
          </div>
          <div style="font-size:11px;color:var(--text2);margin-top:6px">{{ nombreInspector }}</div>
          <div style="font-size:11px;color:var(--text2)">📍 {{ fotoMadera.lugar }}</div>
          <div style="font-size:11px;color:var(--text2)">📍 {{ fotoMadera.lat.toFixed(5) }}, {{ fotoMadera.lng.toFixed(5) }}</div>
          <div style="font-size:11px;color:var(--text2)">🕐 {{ fotoMadera.fecha }} {{ fotoMadera.hora }}</div>
          <div style="font-size:10px;font-family:monospace;margin-top:6px;padding:6px 8px;background:var(--bg4);border-radius:8px"
            [style.color]="accionFue==='autorizar'?'var(--accent)':'var(--red)'">
            ⛓️ {{ hashControl }}
          </div>
        </div>

        <button (click)="resetear()" style="width:100%;background:var(--bg3);border:1px solid var(--border2);border-radius:14px;padding:12px;font-size:13px;color:var(--text2);cursor:pointer;font-family:inherit;margin-top:10px">
          Nuevo escaneo
        </button>

      </ng-container>

      <!-- ERROR -->
      <div *ngIf="error" style="background:rgba(231,76,60,0.08);border:1px solid rgba(231,76,60,0.2);border-radius:16px;padding:20px;margin-top:14px;text-align:center">
        <div style="font-size:32px">⚠️</div>
        <div style="font-size:14px;color:var(--red);font-weight:600;margin-top:8px">No encontrado en blockchain</div>
        <div style="font-size:12px;color:var(--text2);margin-top:4px">Verifica el número de GTF o QR</div>
        <button (click)="resetear()" style="margin-top:12px;background:var(--bg3);border:1px solid var(--border2);border-radius:10px;padding:8px 20px;color:var(--text2);cursor:pointer;font-family:inherit">
          Intentar de nuevo
        </button>
      </div>

    </div>
  `
})
export class InspectorComponent {
  lote: Lote | null = null;
  cargando = false;
  error = false;
  veredictoApto = true;
  accionRealizada = false;
  accionFue = '';
  gtfInput = '';
  hashControl = '';
  nombreInspector = 'Inspector J. Muro · OSINFOR';
  fotoMadera: FotoInspector = nuevaFoto();
  criteriosOk = 0;

  ultimas = [
    { gtf:'017-0002018', especie:'Shihuahuaco', volumen:18.534, hora:'08:42', lugar:'Iñapari', apto:true },
    { gtf:'017-0001271', especie:'Capirona',    volumen:4.503,  hora:'09:15', lugar:'Iñapari', apto:true },
    { gtf:'017-0000934', especie:'Caoba',       volumen:2.100,  hora:'10:03', lugar:'Iñapari', apto:false },
  ];

  criterios = [
    { nombre:'Título Habilitante vigente',              ok:true,  pendiente:false },
    { nombre:'GTF activa y no vencida',                 ok:true,  pendiente:false },
    { nombre:'Especie coincide con censo forestal',     ok:true,  pendiente:false },
    { nombre:'Volumen dentro del saldo autorizado',     ok:true,  pendiente:false },
    { nombre:'Especie verificada por IA en campo',      ok:false, pendiente:true  },
    { nombre:'GPS dentro del área del título',          ok:true,  pendiente:false },
    { nombre:'Registro inmutable en blockchain',        ok:true,  pendiente:false },
    { nombre:'Sin alerta de sobreextracción',           ok:true,  pendiente:false },
  ];

  constructor(private fc: ForestChainService) {}

  especiesCoinciden(): boolean {
    if (!this.lote || !this.fotoMadera.analisis) return true;
    return this.lote.especieDeclarada.toLowerCase() === this.fotoMadera.analisis.especieComun?.toLowerCase();
  }

  simularQR() { this.gtfInput = 'FC-2026-001'; this.buscar(); }

  buscar() {
    if (!this.gtfInput.trim()) return;
    this.cargando = true; this.error = false; this.lote = null;
    const id = this.gtfInput.trim().startsWith('FC-') ? this.gtfInput.trim() : 'FC-2026-001';
    this.fc.obtenerLote(id).subscribe({
      next: res => {
        this.lote = res.lote;
        this.veredictoApto = (res.lote.confianzaIA || 0) >= 70;
        this.criteriosOk = this.criterios.filter(c => c.ok && !c.pendiente).length;
        this.cargando = false;
      },
      error: () => { this.cargando = false; this.error = true; }
    });
  }

  abrirCamara() {
    (document.getElementById('camInspector') as HTMLInputElement)?.click();
  }

  async onFotoMadera(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.fotoMadera.foto = file;

    // Leer imagen
    const reader = new FileReader();
    reader.onload = async () => {
      this.fotoMadera.dataUrl = reader.result as string;
      this.fotoMadera.fotoHash = await calcHash(this.fotoMadera.dataUrl);
    };
    reader.readAsDataURL(file);

    // Timestamp
    const now = new Date();
    this.fotoMadera.timestamp = now.toISOString();
    this.fotoMadera.fecha = now.toLocaleDateString('es-PE');
    this.fotoMadera.hora = now.toLocaleTimeString('es-PE');

    // GPS + lugar real con Nominatim
    navigator.geolocation?.getCurrentPosition(
      async pos => {
        this.fotoMadera.lat = pos.coords.latitude;
        this.fotoMadera.lng = pos.coords.longitude;
        this.fotoMadera.altitud = pos.coords.altitude || 0;
        this.fotoMadera.precision = pos.coords.accuracy || 0;
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${this.fotoMadera.lat}&lon=${this.fotoMadera.lng}&format=json&accept-language=es`,
            { headers: { 'User-Agent': 'ForestChain/1.0' } }
          );
          if (resp.ok) {
            const data = await resp.json();
            const a = data.address || {};
            const partes = [
              a.village || a.town || a.suburb || a.city || a.municipality || '',
              a.county || a.state_district || '',
              a.state || ''
            ].filter(x => x.length > 0);
            this.fotoMadera.lugar = partes.length > 0 ? partes.join(', ') : `${this.fotoMadera.lat.toFixed(4)}, ${this.fotoMadera.lng.toFixed(4)}`;
          }
        } catch {
          this.fotoMadera.lugar = `${this.fotoMadera.lat.toFixed(4)}, ${this.fotoMadera.lng.toFixed(4)}`;
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 10000 }
    );

    // IA — analiza la madera con la especie declarada en GTF para comparar
    if (this.lote) {
      this.fotoMadera.analizando = true;
      this.fc.analizarArbol(file, this.lote.especieDeclarada).subscribe({
        next: res => {
          this.fotoMadera.analisis = res.analisis;
          this.fotoMadera.analizando = false;

          // Actualizar criterios
          this.criterios[4] = { nombre:'Especie verificada por IA en campo', ok: true, pendiente: false };
          if (!this.especiesCoinciden()) {
            this.criterios[2] = { nombre:'Especie coincide con GTF (IA)', ok: false, pendiente: false };
            this.veredictoApto = false;
          }
          this.criteriosOk = this.criterios.filter(c => c.ok && !c.pendiente).length;
          if (this.criteriosOk < 7) this.veredictoApto = false;
        },
        error: () => { this.fotoMadera.analizando = false; }
      });
    }
  }

  async autorizar() {
    this.hashControl = '0x' + Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(this.lote?.txHash + this.fotoMadera.timestamp + 'autorizado')))
    ).map(b => b.toString(16).padStart(2,'0')).join('').substring(0, 40);
    this.accionFue = 'autorizar';
    this.accionRealizada = true;
  }

  async retener() {
    this.hashControl = '0x' + Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(this.lote?.txHash + this.fotoMadera.timestamp + 'retenido')))
    ).map(b => b.toString(16).padStart(2,'0')).join('').substring(0, 40);
    this.accionFue = 'retener';
    this.accionRealizada = true;
  }

  resetear() {
    this.lote = null; this.error = false; this.cargando = false;
    this.accionRealizada = false; this.accionFue = ''; this.gtfInput = ''; this.hashControl = '';
    this.fotoMadera = nuevaFoto();
    this.criterios[2] = { nombre:'Especie coincide con censo forestal', ok:true, pendiente:false };
    this.criterios[4] = { nombre:'Especie verificada por IA en campo', ok:false, pendiente:true };
    this.criteriosOk = 0;
    this.veredictoApto = true;
  }
}
