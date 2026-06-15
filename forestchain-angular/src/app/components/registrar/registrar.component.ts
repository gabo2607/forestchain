import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ForestChainService, AnalisisIA, RegistroResponse } from '../../services/forest-chain.service';
import { OfflineSyncService } from '../../services/offline-sync.service';
import { TODAS_ESPECIES } from '../../data/osinfor-data';

interface FotoMeta {
  foto: File | null;
  dataUrl: string;
  lat: number; lng: number;
  altitud: number; precision: number;
  timestamp: string; fecha: string; hora: string; lugar: string;
  fotoHash: string;
  analisis: AnalisisIA | null;
  analizando: boolean;
}

interface Alerta { tipo: 'error' | 'warning'; mensaje: string; }

const POLIGONOS: Record<string, [number, number][]> = {
  'PC1 · Plan 77853': [[-10.905,-69.115],[-10.905,-69.097],[-10.923,-69.097],[-10.923,-69.115]],
  'PC2 · Plan 77854': [[-10.860,-69.115],[-10.860,-69.085],[-10.905,-69.085],[-10.905,-69.115]],
  'PC3 · Plan 77855': [[-10.905,-69.115],[-10.905,-69.080],[-10.950,-69.080],[-10.950,-69.115]],
};

function distM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R*2*Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function dentroPoligono(lat: number, lng: number, pol: [number,number][]): boolean {
  let d = false; const n = pol.length;
  for (let i = 0, j = n-1; i < n; j = i++) {
    const [yi,xi] = pol[i], [yj,xj] = pol[j];
    if (((yi>lat) !== (yj>lat)) && (lng < (xj-xi)*(lat-yi)/(yj-yi)+xi)) d = !d;
  }
  return d;
}

async function calcHash(dataUrl: string): Promise<string> {
  const buf = new TextEncoder().encode(dataUrl.substring(0, 500));
  const h = await crypto.subtle.digest('SHA-256', buf);
  return '0x' + Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2,'0')).join('').substring(0, 40);
}

function nuevaFoto(): FotoMeta {
  return { foto:null, dataUrl:'', lat:-11.00, lng:-69.06, altitud:0, precision:0, timestamp:'', fecha:'', hora:'', lugar:'', fotoHash:'', analisis:null, analizando:false };
}

@Component({
  selector: 'app-registrar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="topbar">
      <div class="topbar-logo"><div>
        <div class="topbar-title">Registrar Árbol</div>
        <div class="topbar-sub">2 fases · Blockchain · Offline-first</div>
      </div></div>
    </div>

    <div class="scroll">

      <!-- CONEXION -->
      <div class="status-banner" style="margin-top:14px"
        [style.borderColor]="offline.online()?'var(--border)':'rgba(243,156,18,0.3)'">
        <div class="dot"
          [style.background]="offline.online()?'var(--accent)':'var(--amber)'"
          [style.boxShadow]="offline.online()?'0 0 6px var(--accent)':'0 0 6px var(--amber)'">
        </div>
        <div class="status-text">
          <strong style="color:var(--text)">{{ offline.online() ? '🌐 En línea — IA y blockchain activos' : '📴 Sin conexión — modo campo' }}</strong><br>
          <span *ngIf="!offline.online()">GPS activo. Fotos se sincronizan al volver señal con timestamp original.</span>
          <span *ngIf="offline.online()">GPS + IA + blockchain en tiempo real.</span>
        </div>
      </div>

      <div *ngIf="pendientesCount()>0" class="status-banner" style="margin-top:8px;border-color:rgba(243,156,18,0.3)">
        <div class="dot" style="background:var(--amber);box-shadow:0 0 6px var(--amber)"></div>
        <div class="status-text"><strong style="color:var(--amber)">{{ pendientesCount() }} pendiente(s) de sincronizar</strong></div>
      </div>

      <!-- STEPPER -->
      <div style="display:flex;align-items:center;margin-top:14px;background:var(--bg3);border:1px solid var(--border2);border-radius:14px;padding:12px 16px;gap:4px">
        <div style="flex:1;text-align:center">
          <div style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:13px;font-weight:700"
            [style.background]="fase>=1?'var(--accent)':'var(--bg4)'" [style.color]="fase>=1?'#0a1628':'var(--text3)'">1</div>
          <div style="font-size:10px;margin-top:4px" [style.color]="fase>=1?'var(--accent)':'var(--text3)'">🌳 En pie</div>
        </div>
        <div style="flex:0.5;height:2px" [style.background]="fase>=2?'var(--accent)':'var(--border2)'"></div>
        <div style="flex:1;text-align:center">
          <div style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:13px;font-weight:700"
            [style.background]="fase>=2?'var(--accent)':'var(--bg4)'" [style.color]="fase>=2?'#0a1628':'var(--text3)'">2</div>
          <div style="font-size:10px;margin-top:4px" [style.color]="fase>=2?'var(--accent)':'var(--text3)'">🪓 Tocón</div>
        </div>
        <div style="flex:0.5;height:2px" [style.background]="fase>=3?'var(--accent)':'var(--border2)'"></div>
        <div style="flex:1;text-align:center">
          <div style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:13px;font-weight:700"
            [style.background]="fase>=3?'var(--accent)':'var(--bg4)'" [style.color]="fase>=3?'#0a1628':'var(--text3)'">3</div>
          <div style="font-size:10px;margin-top:4px" [style.color]="fase>=3?'var(--accent)':'var(--text3)'">⛓️ Blockchain</div>
        </div>
      </div>

      <!-- ===== FASE 1 — ARBOL EN PIE ===== -->
      <ng-container *ngIf="fase===1">
        <div class="sec-title">Fase 1 — Árbol EN PIE</div>

        <label class="form-lbl">Especie declarada</label>
        <select class="form-inp" [(ngModel)]="form.especie" (ngModelChange)="onEspeciaCambia()">
          <option *ngFor="let e of especies" [value]="e.comun">
            {{ e.comun }} — {{ e.cientifico }}{{ e.cites ? ' · CITES ' + e.cites : '' }}
          </option>
        </select>

        <!-- SALDO inmediato al seleccionar especie -->
        <div *ngIf="especieSeleccionada()" class="status-banner" style="margin-top:10px"
          [style.borderColor]="especieSeleccionada()!.saldo<=0?'rgba(231,76,60,0.3)':'rgba(46,204,113,0.2)'">
          <div class="dot"
            [style.background]="especieSeleccionada()!.saldo<=0?'var(--red)':'var(--accent)'"
            [style.boxShadow]="especieSeleccionada()!.saldo<=0?'0 0 6px var(--red)':'0 0 6px var(--accent)'">
          </div>
          <div class="status-text">
            <strong [style.color]="especieSeleccionada()!.saldo<=0?'var(--red)':'var(--text)'">
              {{ especieSeleccionada()!.cites ? 'CITES ' + especieSeleccionada()!.cites + ' · ' : '' }}Saldo: {{ especieSeleccionada()!.saldo }} m³
            </strong><br>
            Autorizado {{ especieSeleccionada()!.autorizado }} m³ · Extraído {{ especieSeleccionada()!.extraido }} m³
            <span *ngIf="especieSeleccionada()!.saldo<=0" style="color:var(--red)"> — ⚠️ BLOQUEADO: sin saldo disponible</span>
          </div>
        </div>

        <div class="form-row">
          <div>
            <label class="form-lbl">Parcela de Corta</label>
            <select class="form-inp" [(ngModel)]="form.concesion">
              <option>PC1 · Plan 77853</option>
              <option>PC2 · Plan 77854</option>
              <option>PC3 · Plan 77855</option>
            </select>
          </div>
          <div>
            <label class="form-lbl">Código árbol</label>
            <input class="form-inp" type="text" [(ngModel)]="form.codigoArbol" placeholder="Ej: 3403">
          </div>
        </div>

        <!-- CAMARA FASE 1 -->
        <div (click)="abrirCamara(1)" style="border-radius:16px;overflow:hidden;margin-top:14px;height:210px;position:relative;cursor:pointer"
          [style.border]="f1.foto?'2px solid var(--accent)':'2px dashed rgba(46,204,113,0.3)'">

          <div *ngIf="!f1.foto" style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:var(--bg3)">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="1.5"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span style="font-size:14px;color:var(--text2);font-weight:500">📸 Foto árbol EN PIE</span>
            <span style="font-size:11px;color:var(--text3)">GPS · Timestamp · Hash — automáticos</span>
          </div>

          <!-- FOTO REAL visible -->
          <img *ngIf="f1.foto && f1.dataUrl" [src]="f1.dataUrl"
            style="width:100%;height:100%;object-fit:cover;display:block">

          <!-- Overlay metadata encima de la foto -->
          <div *ngIf="f1.foto" style="position:absolute;bottom:0;left:0;right:0;background:rgba(10,22,40,0.88);padding:8px 12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div>
                <div style="font-size:11px;color:var(--accent);font-weight:600">
                  📍 {{ f1.lat.toFixed(5) }}, {{ f1.lng.toFixed(5) }}
                </div>
                <div style="font-size:10px;color:var(--text3)">
                  Alt: {{ f1.altitud.toFixed(0) }}m · ±{{ f1.precision.toFixed(0) }}m
                </div>
              </div>
              <div style="text-align:right">
                <div style="font-size:11px;color:var(--text2)">{{ f1.fecha }}</div>
                <div style="font-size:11px;color:var(--text2)">{{ f1.hora }}</div>
              </div>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:3px">🏔️ {{ f1.lugar }}</div>
            <div style="font-size:9px;font-family:monospace;color:var(--accent);margin-top:2px">🔒 {{ f1.fotoHash }}</div>
          </div>
        </div>
        <input type="file" accept="image/*" capture="environment" style="display:none" (change)="onFoto($event,1)" id="cam1">

        <!-- IA RESULTADO FASE 1 -->
        <div *ngIf="f1.analizando" class="loading"><div class="spinner"></div> Claude Vision analizando especie...</div>
        <div *ngIf="f1.analisis && !f1.analizando" class="success-card" style="margin-top:10px">
          <div class="success-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600;color:var(--text)">🤖 {{ f1.analisis.especieComun }}</div>
            <div style="font-size:11px;color:var(--text3);font-style:italic">{{ f1.analisis.especieCientifica }}</div>
            <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap">
              <span class="badge" [class.badge-green]="f1.analisis.confianza>=80" [class.badge-amber]="f1.analisis.confianza<80">
                {{ f1.analisis.confianza }}% confianza
              </span>
              <span *ngIf="f1.analisis.cites" class="badge badge-amber">CITES {{ f1.analisis.cites }}</span>
              <span class="badge" [class.badge-green]="f1.analisis.estadoArbol==='sano'" [class.badge-amber]="f1.analisis.estadoArbol!=='sano'">
                {{ f1.analisis.estadoArbol }}
              </span>
              <span class="badge" [class.badge-green]="f1.analisis.coincideConDeclarada" [class.badge-red]="!f1.analisis.coincideConDeclarada">
                {{ f1.analisis.coincideConDeclarada ? '✓ Coincide con declarada' : '✗ Especie diferente' }}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:5px;font-style:italic">{{ f1.analisis.nota }}</div>
          </div>
        </div>

        <!-- ALERTAS FASE 1 -->
        <div *ngFor="let a of alertas1" style="border-radius:10px;padding:10px 12px;margin-top:8px;font-size:12px"
          [style.background]="a.tipo==='error'?'rgba(231,76,60,0.08)':'rgba(243,156,18,0.08)'"
          [style.border]="a.tipo==='error'?'1px solid rgba(231,76,60,0.3)':'1px solid rgba(243,156,18,0.3)'"
          [style.color]="a.tipo==='error'?'var(--red)':'var(--amber)'">
          {{ a.tipo==='error' ? '🔴' : '🟡' }} {{ a.mensaje }}
        </div>

        <button class="btn-primary"
          [disabled]="!f1.foto || (especieSeleccionada()?.saldo||1)<=0"
          (click)="irFase2()">
          ✓ Árbol en pie registrado — Continuar a Tocón
        </button>
      </ng-container>

      <!-- ===== FASE 2 — TOCON ===== -->
      <ng-container *ngIf="fase===2">
        <div class="sec-title">Fase 2 — TOCÓN (árbol talado)</div>

        <!-- Resumen fase 1 -->
        <div class="card" style="cursor:default;background:rgba(46,204,113,0.04);margin-bottom:10px">
          <div style="font-size:11px;color:var(--text3)">✓ Fase 1 completada</div>
          <div style="font-size:13px;font-weight:600;color:var(--text)">Árbol {{ form.codigoArbol }} · {{ form.especie }}</div>
          <div style="font-size:11px;color:var(--text2)">📍 {{ f1.lugar }}</div>
          <div style="font-size:10px;color:var(--text3)">{{ f1.lat.toFixed(5) }}, {{ f1.lng.toFixed(5) }} · {{ f1.fecha }} {{ f1.hora }}</div>
          <div style="font-size:9px;font-family:monospace;color:var(--accent)">🔒 {{ f1.fotoHash }}</div>
        </div>

        <div style="background:rgba(243,156,18,0.06);border:1px solid rgba(243,156,18,0.2);border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:12px;color:var(--amber)">
          ⚠️ Permanece en el mismo punto GPS del árbol. El sistema verificará que coincide.
        </div>

        <div class="form-row">
          <div>
            <label class="form-lbl">Volumen (m³)</label>
            <input class="form-inp" type="number" [(ngModel)]="form.volumen" placeholder="18.5">
          </div>
          <div>
            <label class="form-lbl">N° GTF</label>
            <input class="form-inp" type="text" [(ngModel)]="form.gtf" placeholder="017-0002018">
          </div>
        </div>

        <!-- CAMARA FASE 2 -->
        <div (click)="abrirCamara(2)" style="border-radius:16px;overflow:hidden;margin-top:12px;height:210px;position:relative;cursor:pointer"
          [style.border]="f2.foto?'2px solid var(--amber)':'2px dashed rgba(243,156,18,0.3)'">

          <div *ngIf="!f2.foto" style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:var(--bg3)">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="1.5"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span style="font-size:14px;color:var(--text2);font-weight:500">📸 Foto del TOCÓN</span>
            <span style="font-size:11px;color:var(--text3)">Con código del árbol visible</span>
          </div>

          <img *ngIf="f2.foto && f2.dataUrl" [src]="f2.dataUrl"
            style="width:100%;height:100%;object-fit:cover;display:block">

          <div *ngIf="f2.foto" style="position:absolute;bottom:0;left:0;right:0;background:rgba(10,22,40,0.88);padding:8px 12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div>
                <div style="font-size:11px;color:var(--accent);font-weight:600">
                  📍 {{ f2.lat.toFixed(5) }}, {{ f2.lng.toFixed(5) }}
                </div>
                <div style="font-size:10px;color:var(--text3)">
                  Alt: {{ f2.altitud.toFixed(0) }}m · ±{{ f2.precision.toFixed(0) }}m
                </div>
              </div>
              <div style="text-align:right">
                <div style="font-size:11px;color:var(--text2)">{{ f2.fecha }}</div>
                <div style="font-size:11px;color:var(--text2)">{{ f2.hora }}</div>
              </div>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:3px">🏔️ {{ f2.lugar }}</div>
            <div *ngIf="f2.foto" style="font-size:10px;margin-top:3px"
              [style.color]="distancia()<50?'var(--accent)':'var(--red)'">
              📏 Distancia al árbol en pie: {{ distancia().toFixed(0) }}m
              {{ distancia()<50 ? '✓' : '⚠️ Muy lejos' }}
            </div>
            <div style="font-size:9px;font-family:monospace;color:var(--accent);margin-top:2px">🔒 {{ f2.fotoHash }}</div>
          </div>
        </div>
        <input type="file" accept="image/*" capture="environment" style="display:none" (change)="onFoto($event,2)" id="cam2">

        <!-- IA FASE 2 -->
        <div *ngIf="f2.analizando" class="loading"><div class="spinner"></div> IA verificando especie en tocón...</div>
        <div *ngIf="f2.analisis && !f2.analizando" class="success-card" style="margin-top:10px">
          <div class="success-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
          </div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600;color:var(--text)">🤖 {{ f2.analisis.especieComun }}</div>
            <div style="font-size:11px;color:var(--text3);font-style:italic">{{ f2.analisis.especieCientifica }}</div>
            <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap">
              <span class="badge" [class.badge-green]="f2.analisis.confianza>=80" [class.badge-amber]="f2.analisis.confianza<80">
                {{ f2.analisis.confianza }}% confianza
              </span>
              <span class="badge" [class.badge-green]="coinciden()" [class.badge-red]="!coinciden()">
                {{ coinciden() ? '✓ Coincide con Fase 1' : '✗ Especie diferente a Fase 1' }}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:5px;font-style:italic">{{ f2.analisis.nota }}</div>
          </div>
        </div>

        <!-- ALERTAS FASE 2 -->
        <div *ngFor="let a of alertas2" style="border-radius:10px;padding:10px 12px;margin-top:6px;font-size:12px"
          [style.background]="a.tipo==='error'?'rgba(231,76,60,0.08)':'rgba(243,156,18,0.08)'"
          [style.border]="a.tipo==='error'?'1px solid rgba(231,76,60,0.3)':'1px solid rgba(243,156,18,0.3)'"
          [style.color]="a.tipo==='error'?'var(--red)':'var(--amber)'">
          {{ a.tipo==='error' ? '🔴' : '🟡' }} {{ a.mensaje }}
        </div>

        <div *ngIf="f2.foto && alertas2.length===0"
          style="border-radius:10px;padding:10px 12px;margin-top:6px;font-size:12px;background:rgba(46,204,113,0.06);border:1px solid rgba(46,204,113,0.2);color:var(--accent)">
          ✅ GPS coincide · Tiempo válido · Especie confirmada — Todo OK
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">
          <button (click)="fase=1"
            style="background:var(--bg3);border:1px solid var(--border2);border-radius:14px;padding:12px;font-size:13px;color:var(--text2);cursor:pointer;font-family:inherit">
            ← Volver
          </button>
          <button class="btn-primary" style="margin-top:0"
            [disabled]="!f2.foto || registrando || hayErrores()"
            (click)="registrar()">
            {{ registrando ? 'Procesando...' : (offline.online() ? '⛓️ Registrar en Blockchain' : '📥 Guardar offline') }}
          </button>
        </div>
      </ng-container>

      <!-- ===== FASE 3 — EXITO ===== -->
      <ng-container *ngIf="fase===3">
        <div style="text-align:center;padding:20px 0">
          <div style="font-size:52px">{{ offline.online() ? '⛓️' : '📥' }}</div>
          <div style="font-size:16px;font-weight:700;margin-top:8px"
            [style.color]="offline.online()?'var(--accent)':'var(--amber)'">
            {{ offline.online() ? 'Registrado en Blockchain' : 'Guardado — Pendiente sync' }}
          </div>
          <div style="font-size:12px;color:var(--text2);margin-top:4px">
            {{ offline.online() ? 'Inmutable · Verificable globalmente · Árbol 2 fases' : 'Se sincronizará con timestamp original del campo' }}
          </div>
        </div>

        <div *ngIf="resultado" class="card" style="cursor:default">
          <div class="detail-row"><span class="detail-key">Lote ID</span><span class="detail-val detail-mono">{{ resultado.loteId }}</span></div>
          <div class="detail-row"><span class="detail-key">Árbol código</span><span class="detail-val">{{ form.codigoArbol }}</span></div>
          <div class="detail-row"><span class="detail-key">Especie</span><span class="detail-val">{{ form.especie }}</span></div>
          <div class="detail-row"><span class="detail-key">Lugar (GPS)</span><span class="detail-val">{{ f1.lugar }}</span></div>
          <div class="detail-row"><span class="detail-key">GPS Fase 1 (en pie)</span><span class="detail-val detail-mono">{{ f1.lat.toFixed(5) }}, {{ f1.lng.toFixed(5) }}</span></div>
          <div class="detail-row"><span class="detail-key">GPS Fase 2 (tocón)</span><span class="detail-val detail-mono">{{ f2.lat.toFixed(5) }}, {{ f2.lng.toFixed(5) }}</span></div>
          <div class="detail-row"><span class="detail-key">Distancia GPS</span>
            <span class="detail-val" [style.color]="distancia()<50?'var(--accent)':'var(--amber)'">{{ distancia().toFixed(0) }} metros</span>
          </div>
          <div class="detail-row"><span class="detail-key">Hash foto 1</span><span class="detail-val detail-mono" style="font-size:10px">{{ f1.fotoHash }}</span></div>
          <div class="detail-row"><span class="detail-key">Hash foto 2</span><span class="detail-val detail-mono" style="font-size:10px">{{ f2.fotoHash }}</span></div>
          <div class="detail-row"><span class="detail-key">Tx Hash</span><span class="detail-val detail-mono">{{ resultado.txHash.substring(0,22) }}...</span></div>
          <div class="detail-row"><span class="detail-key">Bloque</span><span class="detail-val detail-mono">{{ resultado.bloque }}</span></div>
        </div>

        <!-- QR -->
        <div style="background:white;border-radius:16px;padding:16px;margin-top:14px;text-align:center">
          <svg viewBox="0 0 115 115" style="width:140px;height:140px;margin:0 auto;display:block" xmlns="http://www.w3.org/2000/svg">
            <rect width="115" height="115" fill="white"/>
            <g fill="black">
              <rect x="5" y="5" width="20" height="20"/><rect x="30" y="5" width="5" height="5"/>
              <rect x="40" y="5" width="5" height="5"/><rect x="75" y="5" width="20" height="20"/>
              <rect x="5" y="30" width="5" height="5"/><rect x="20" y="30" width="5" height="5"/>
              <rect x="35" y="30" width="15" height="5"/><rect x="75" y="30" width="5" height="5"/>
              <rect x="5" y="40" width="5" height="15"/><rect x="40" y="40" width="10" height="5"/>
              <rect x="60" y="40" width="5" height="10"/><rect x="85" y="40" width="5" height="5"/>
              <rect x="5" y="75" width="20" height="20"/><rect x="30" y="75" width="5" height="5"/>
              <rect x="40" y="80" width="10" height="5"/><rect x="55" y="85" width="15" height="5"/>
              <rect x="75" y="75" width="20" height="20"/><rect x="30" y="90" width="5" height="5"/>
              <rect x="45" y="90" width="5" height="5"/><rect x="60" y="75" width="5" height="5"/>
              <rect x="70" y="80" width="5" height="5"/>
            </g>
          </svg>
          <div style="font-size:11px;color:#666;margin-top:8px">Pegar en la madera — Inspector y comprador escanean este QR</div>
          <div style="font-size:10px;color:#999;margin-top:2px">{{ resultado?.qrUrl }}</div>
        </div>

        <div class="qr-actions" style="justify-content:center;margin-top:10px">
          <button class="qr-btn" (click)="copiar()">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
            Copiar link
          </button>
          <button class="qr-btn" (click)="whatsapp()">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>
            WhatsApp
          </button>
        </div>

        <button class="btn-primary"
          style="background:var(--bg3);color:var(--text2);border:1px solid var(--border2);margin-top:10px"
          (click)="reset()">
          + Registrar otro árbol
        </button>
      </ng-container>

    </div>
  `
})
export class RegistrarComponent {
  fase = 1;
  registrando = false;
  resultado: RegistroResponse | null = null;
  alertas1: Alerta[] = [];
  alertas2: Alerta[] = [];
  especies = TODAS_ESPECIES;

  form = {
    especie: 'Cedro',
    concesion: 'PC1 · Plan 77853',
    volumen: 18.5,
    gtf: 'GTF-2026-0081',
    codigoArbol: ''
  };

  f1: FotoMeta = nuevaFoto();
  f2: FotoMeta = nuevaFoto();

  constructor(private fc: ForestChainService, public offline: OfflineSyncService) {
    this.obtenerGPS(this.f1);
  }

  pendientesCount() { return this.offline.pendientesSinSincronizar().length; }
  especieSeleccionada() { return this.especies.find(e => e.comun === this.form.especie) || null; }
  distancia() { return distM(this.f1.lat, this.f1.lng, this.f2.lat, this.f2.lng); }
  coinciden() {
    if (!this.f1.analisis || !this.f2.analisis) return true;
    return this.f1.analisis.especieComun.toLowerCase() === this.f2.analisis.especieComun.toLowerCase();
  }
  hayErrores() { return this.alertas2.some(a => a.tipo === 'error'); }

  // Al cambiar especie — mostrar saldo inmediatamente y actualizar alertas
  onEspeciaCambia() {
    this.validar1();
  }

  abrirCamara(f: number) {
    const id = f === 1 ? 'cam1' : 'cam2';
    (document.getElementById(id) as HTMLInputElement)?.click();
  }

  async onFoto(ev: Event, f: number) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const fase = f === 1 ? this.f1 : this.f2;
    fase.foto = file;

    // Leer imagen
    const reader = new FileReader();
    reader.onload = async () => {
      fase.dataUrl = reader.result as string;
      fase.fotoHash = await calcHash(fase.dataUrl);
    };
    reader.readAsDataURL(file);

    // Timestamp
    const now = new Date();
    fase.timestamp = now.toISOString();
    fase.fecha = now.toLocaleDateString('es-PE');
    fase.hora = now.toLocaleTimeString('es-PE');

    // GPS + lugar
    await this.obtenerGPS(fase);

    // IA si hay conexión
    if (this.offline.online()) this.analizarIA(f);

    if (f === 1) this.validar1();
    if (f === 2) this.validar2();
  }

  obtenerGPS(fase: FotoMeta): Promise<void> {
    return new Promise(resolve => {
      navigator.geolocation?.getCurrentPosition(
        async pos => {
          fase.lat = pos.coords.latitude;
          fase.lng = pos.coords.longitude;
          fase.altitud = pos.coords.altitude || 0;
          fase.precision = pos.coords.accuracy || 0;

          // Reverse geocoding con Nominatim (OpenStreetMap, gratis, sin API key)
          try {
            const resp = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${fase.lat}&lon=${fase.lng}&format=json&accept-language=es`,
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
              fase.lugar = partes.length > 0 ? partes.join(', ') : `${fase.lat.toFixed(4)}, ${fase.lng.toFixed(4)}`;
            } else {
              fase.lugar = `${fase.lat.toFixed(4)}, ${fase.lng.toFixed(4)}`;
            }
          } catch {
            fase.lugar = `${fase.lat.toFixed(4)}, ${fase.lng.toFixed(4)}`;
          }
          resolve();
        },
        () => resolve(),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  analizarIA(f: number) {
    const fase = f === 1 ? this.f1 : this.f2;
    if (!fase.foto) return;
    fase.analizando = true;

    // Especie declarada + CITES va al prompt de Claude para comparar
    const esp = this.especieSeleccionada();
    const especieConInfo = `${this.form.especie}${esp?.cites ? ' (CITES ' + esp.cites + ')' : ''}${esp?.cientifico ? ' / ' + esp.cientifico : ''}`;

    this.fc.analizarArbol(fase.foto, especieConInfo).subscribe({
      next: res => {
        fase.analisis = res.analisis;
        fase.analizando = false;
        if (f === 1) this.validar1();
        if (f === 2) this.validar2();
      },
      error: () => { fase.analizando = false; }
    });
  }

  validar1() {
    this.alertas1 = [];
    const esp = this.especieSeleccionada();
    if (esp && esp.saldo <= 0)
      this.alertas1.push({ tipo: 'error', mensaje: `${esp.comun} sin saldo disponible (${esp.saldo} m³) — BLOQUEADO` });
    const pol = POLIGONOS[this.form.concesion];
    if (pol && this.f1.foto && !dentroPoligono(this.f1.lat, this.f1.lng, pol))
      this.alertas1.push({ tipo: 'warning', mensaje: 'GPS fuera del polígono de la parcela seleccionada' });
    if (this.f1.analisis && !this.f1.analisis.coincideConDeclarada)
      this.alertas1.push({ tipo: 'warning', mensaje: `IA detectó ${this.f1.analisis.especieComun} pero declaraste ${this.form.especie} — verificar` });
    if (this.f1.analisis && this.f1.analisis.confianza < 70)
      this.alertas1.push({ tipo: 'warning', mensaje: `Confianza IA baja (${this.f1.analisis.confianza}%) — tomar mejor foto` });
  }

  validar2() {
    this.alertas2 = [];
    const d = this.distancia();
    if (d > 50)
      this.alertas2.push({ tipo: 'error', mensaje: `GPS no coincide: ${d.toFixed(0)}m de distancia (máx 50m) — posible fraude` });
    if (this.f1.timestamp && this.f2.timestamp) {
      const mins = (new Date(this.f2.timestamp).getTime() - new Date(this.f1.timestamp).getTime()) / 60000;
      if (mins < 5 && mins > 0)
        this.alertas2.push({ tipo: 'warning', mensaje: `Solo ${mins.toFixed(0)} min entre fotos — verificar tiempo real de tala` });
    }
    if (this.f2.analisis && !this.coinciden())
      this.alertas2.push({ tipo: 'error', mensaje: `Tocón (${this.f2.analisis.especieComun}) ≠ árbol en pie (${this.f1.analisis?.especieComun})` });
    const esp = this.especieSeleccionada();
    if (esp && this.form.volumen > esp.saldo)
      this.alertas2.push({ tipo: 'error', mensaje: `Volumen ${this.form.volumen} m³ excede saldo disponible ${esp.saldo} m³` });
  }

  irFase2() {
    this.obtenerGPS(this.f2);
    this.fase = 2;
  }

  registrar() {
    this.registrando = true;
    const req = {
      especieDeclarada: this.form.especie,
      especieDetectada: this.f1.analisis?.especieComun || this.form.especie,
      confianzaIA: this.f1.analisis?.confianza || 0,
      cites: this.f1.analisis?.cites || this.especieSeleccionada()?.cites || null,
      estadoArbol: this.f1.analisis?.estadoArbol || 'sano',
      volumenM3: this.form.volumen,
      guiaOsinfor: this.form.gtf,
      concesion: this.form.concesion,
      latitud: this.f1.lat,
      longitud: this.f1.lng,
      productorNombre: `CCNN Bélgica · Árbol ${this.form.codigoArbol}`
    };

    if (!this.offline.online()) {
      this.offline.guardarLocal(this.f1.dataUrl, this.f1.foto?.type || 'image/jpeg', req, this.f1.timestamp);
      this.registrando = false;
      this.fase = 3;
      return;
    }

    this.fc.registrarLote(req).subscribe({
      next: res => { this.resultado = res; this.registrando = false; this.fase = 3; },
      error: () => { this.registrando = false; alert('Error. Verifica backend en localhost:5000'); }
    });
  }

  copiar() {
    if (this.resultado) { navigator.clipboard.writeText(this.resultado.qrUrl); alert('Link copiado'); }
  }

  whatsapp() {
    if (this.resultado) window.open(`https://wa.me/?text=${encodeURIComponent('Verifica: ' + this.resultado.qrUrl)}`, '_blank');
  }

  reset() {
    this.fase = 1; this.resultado = null; this.registrando = false;
    this.alertas1 = []; this.alertas2 = [];
    this.f1 = nuevaFoto(); this.f2 = nuevaFoto();
    this.form = { especie: 'Cedro', concesion: 'PC1 · Plan 77853', volumen: 18.5, gtf: 'GTF-2026-0081', codigoArbol: '' };
    this.obtenerGPS(this.f1);
  }
}
