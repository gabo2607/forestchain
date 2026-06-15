import { Injectable, signal } from '@angular/core';
import { ForestChainService, LoteRegistroRequest } from './forest-chain.service';

export interface RegistroPendiente {
  id: string;
  fotoDataUrl: string;
  fotoTipo: string;
  form: LoteRegistroRequest;
  capturadoEn: string; // timestamp original, antes de sincronizar
  sincronizado: boolean;
}

const STORAGE_KEY = 'forestchain_pendientes';

@Injectable({ providedIn: 'root' })
export class OfflineSyncService {
  // Señal reactiva: true = sin conexión
  online = signal<boolean>(navigator.onLine);
  pendientes = signal<RegistroPendiente[]>(this.cargar());

  constructor(private fc: ForestChainService) {
    window.addEventListener('online', () => {
      this.online.set(true);
      this.sincronizarTodos();
    });
    window.addEventListener('offline', () => {
      this.online.set(false);
    });
  }

  private cargar(): RegistroPendiente[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private guardar() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.pendientes()));
  }

  /** Guarda un registro localmente (offline-first). Devuelve el id local. */
  guardarLocal(fotoDataUrl: string, fotoTipo: string, form: LoteRegistroRequest, capturadoEn: string): string {
    const id = 'local-' + Date.now();
    const item: RegistroPendiente = { id, fotoDataUrl, fotoTipo, form, capturadoEn, sincronizado: false };
    this.pendientes.set([...this.pendientes(), item]);
    this.guardar();

    if (this.online()) {
      this.sincronizarUno(item);
    }
    return id;
  }

  pendientesSinSincronizar(): RegistroPendiente[] {
    return this.pendientes().filter(p => !p.sincronizado);
  }

  sincronizarTodos() {
    for (const p of this.pendientesSinSincronizar()) {
      this.sincronizarUno(p);
    }
  }

  private dataUrlToFile(dataUrl: string, tipo: string, nombre: string): File {
    const arr = dataUrl.split(',');
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new File([u8arr], nombre, { type: tipo });
  }

  private sincronizarUno(item: RegistroPendiente) {
    const file = this.dataUrlToFile(item.fotoDataUrl, item.fotoTipo, 'arbol.jpg');

    // 1. Analizar con IA (requiere conexión)
    this.fc.analizarArbol(file, item.form.especieDeclarada).subscribe({
      next: (res) => {
        const formActualizado: LoteRegistroRequest = {
          ...item.form,
          especieDetectada: res.analisis.especieComun,
          confianzaIA: res.analisis.confianza,
          cites: res.analisis.cites,
          estadoArbol: res.analisis.estadoArbol,
        };

        // 2. Registrar en blockchain
        this.fc.registrarLote(formActualizado).subscribe({
          next: () => this.marcarSincronizado(item.id),
          error: () => {} // se reintenta en el próximo evento "online"
        });
      },
      error: () => {} // se reintenta en el próximo evento "online"
    });
  }

  private marcarSincronizado(id: string) {
    this.pendientes.set(
      this.pendientes().map(p => p.id === id ? { ...p, sincronizado: true } : p)
    );
    this.guardar();
  }

  limpiarSincronizados() {
    this.pendientes.set(this.pendientes().filter(p => !p.sincronizado));
    this.guardar();
  }
}
