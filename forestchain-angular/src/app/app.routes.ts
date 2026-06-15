import { Routes } from '@angular/router';
import { ConcesionesComponent } from './components/concesiones/concesiones.component';
import { RegistrarComponent } from './components/registrar/registrar.component';
import { HistorialComponent } from './components/historial/historial.component';
import { VerificacionesComponent } from './components/verificaciones/verificaciones.component';
import { VerificarPublicoComponent } from './components/verificar-publico/verificar-publico.component';
import { InspectorComponent } from './components/inspector/inspector.component';

export const routes: Routes = [
  { path: '', component: ConcesionesComponent },
  { path: 'registrar', component: RegistrarComponent },
  { path: 'historial', component: HistorialComponent },
  { path: 'verificaciones', component: VerificacionesComponent },
  { path: 'inspector', component: InspectorComponent },
  { path: 'verificar/:loteId', component: VerificarPublicoComponent },
];
