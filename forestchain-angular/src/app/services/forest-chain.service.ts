import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const API = 'http://localhost:5000';

export interface AnalisisIA {
  especieComun: string;
  especieCientifica: string;
  confianza: number;
  cites: string | null;
  estadoArbol: string;
  coincideConDeclarada: boolean;
  nota: string;
}

export interface AnalisisResponse {
  success: boolean;
  analisis: AnalisisIA;
  timestamp: string;
}

export interface LoteRegistroRequest {
  especieDeclarada: string;
  especieDetectada: string;
  confianzaIA: number;
  cites: string | null;
  estadoArbol: string;
  volumenM3: number;
  guiaOsinfor: string;
  concesion: string;
  latitud: number;
  longitud: number;
  productorNombre: string;
}

export interface RegistroResponse {
  success: boolean;
  loteId: string;
  txHash: string;
  bloque: string;
  timestamp: string;
  qrUrl: string;
}

export interface CadenaCustodiaItem {
  paso: string;
  timestamp: string;
  actor: string;
  tx?: string;
}

export interface Lote {
  loteId: string;
  txHash: string;
  bloque: string;
  timestamp: string;
  especieDeclarada: string;
  especieDetectada: string;
  confianzaIA: number;
  cites: string | null;
  estadoArbol: string;
  volumenM3: number;
  guiaOsinfor: string;
  concesion: string;
  latitud: number;
  longitud: number;
  qrUrl: string;
  productorNombre: string;
  escaneos: number;
  cadenaCustodia: CadenaCustodiaItem[];
}

export interface EstadisticasResponse {
  success: boolean;
  loteId: string;
  totalEscaneos: number;
  paises: { [key: string]: number };
  ultimosEscaneos: { timestamp: string; pais: string; ciudad: string }[];
}

@Injectable({ providedIn: 'root' })
export class ForestChainService {
  constructor(private http: HttpClient) {}

  analizarArbol(foto: File, especieDeclarada: string): Observable<AnalisisResponse> {
    const fd = new FormData();
    fd.append('foto', foto);
    fd.append('especieDeclarada', especieDeclarada);
    return this.http.post<AnalisisResponse>(`${API}/analizar-arbol`, fd);
  }

  registrarLote(req: LoteRegistroRequest): Observable<RegistroResponse> {
    return this.http.post<RegistroResponse>(`${API}/registrar-lote`, req);
  }

  obtenerLote(loteId: string): Observable<{ success: boolean; lote: Lote }> {
    return this.http.get<{ success: boolean; lote: Lote }>(`${API}/lote/${loteId}`);
  }

  registrarEscaneo(loteId: string, pais: string = 'Desconocido'): Observable<any> {
    return this.http.post(`${API}/escaneo/${loteId}?pais=${pais}`, {});
  }

  obtenerEstadisticas(loteId: string): Observable<EstadisticasResponse> {
    return this.http.get<EstadisticasResponse>(`${API}/estadisticas/${loteId}`);
  }

  listarLotes(): Observable<{ success: boolean; total: number; lotes: Lote[] }> {
    return this.http.get<{ success: boolean; total: number; lotes: Lote[] }>(`${API}/lotes`);
  }
}
