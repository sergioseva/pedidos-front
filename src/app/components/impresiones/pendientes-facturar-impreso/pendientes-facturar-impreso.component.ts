import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { PendienteFacturarModel, ORIGEN_CONSIGNACION } from '../../../models/factura.model';
import { PrintRemitoService } from '../../../providers/print-remito.service';
import { ConfiguracionRemitoService } from '../../../providers/configuracion-remito.service';

/**
 * Listado de lo pendiente de facturar que el operador elige reportar a la distribuidora, para
 * dejarlo por escrito. No se recarga del backend por id, a diferencia de los demas impresos: la
 * seleccion es de la pantalla y PrintRemitoService la deja stasheada antes de navegar aca.
 */
@Component({
  selector: 'app-pendientes-facturar-impreso',
  templateUrl: './pendientes-facturar-impreso.component.html',
  styleUrls: ['./pendientes-facturar-impreso.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PendientesFacturarImpresoComponent implements OnInit {
  cuenta: string;
  filas: PendienteFacturarModel[] = [];
  remitente: string;
  fechaEmision = new Date();

  constructor(private printService: PrintRemitoService,
              private configuracionRemitoService: ConfiguracionRemitoService) {
    this.cuenta = this.printService.cuentaPendientesFacturar;
    this.filas = this.printService.pendientesFacturarSeleccionados || [];
  }

  ngOnInit() {
    this.configuracionRemitoService.getConfiguracion().subscribe(
      config => {
        this.remitente = config.remitente;
        this.printService.onDataReady();
      },
      () => {
        this.remitente = '';
        this.printService.onDataReady();
      });
  }

  esConsignacion(fila: PendienteFacturarModel): boolean {
    return fila.origen === ORIGEN_CONSIGNACION;
  }

  get unidades(): number {
    return this.filas.reduce((acc, f) => acc + (f.cantidad || 0), 0);
  }

  get total(): number {
    return this.filas.reduce((acc, f) => acc + (f.montoAFacturar || 0), 0);
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
