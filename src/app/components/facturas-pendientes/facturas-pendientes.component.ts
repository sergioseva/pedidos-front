import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { FacturaService } from '../../providers/factura.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { PendienteFacturarModel, FacturaModel, etiquetaTipoFactura, ORIGEN_CONSIGNACION } from '../../models/factura.model';
import { ResumenCuentaProveedorModel, etiquetaResumenCuentaProveedor } from '../../models/cuenta-proveedor.model';
import { PrintRemitoService } from '../../providers/print-remito.service';

interface PendienteFila extends PendienteFacturarModel {
  seleccionado: boolean;
}

@Component({
  selector: 'app-facturas-pendientes',
  templateUrl: './facturas-pendientes.component.html',
  styleUrls: ['./facturas-pendientes.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FacturasPendientesComponent implements OnInit {
  resumen: (ResumenCuentaProveedorModel & { descripcion: string })[] = [];
  cuentaSeleccionada: (ResumenCuentaProveedorModel & { descripcion: string }) = null;
  pendientes: PendienteFila[] = [];
  facturasDisponibles: (FacturaModel & { descripcion: string })[] = [];
  facturaElegida: number = null;
  loading = false;
  asignando = false;
  error = false;
  errMessage: string;

  constructor(private facturaService: FacturaService,
              private cuentaProveedorService: CuentaProveedorService,
              public printService: PrintRemitoService,
              private datePipe: DatePipe) { }

  ngOnInit() {
    this.cargarResumen();
  }

  cargarResumen() {
    this.cuentaProveedorService.getPendienteDeFacturar().subscribe(
      (resumen) => {
        this.resumen = resumen.map(c => ({ ...c, descripcion: etiquetaResumenCuentaProveedor(c) }));
      },
      (err) => this.manejarError(err, 'Error al consultar el resumen de cuentas de proveedor'));
  }

  elegirCuenta(cuenta: ResumenCuentaProveedorModel & { descripcion: string }) {
    this.cuentaSeleccionada = cuenta;
    this.facturaElegida = null;
    this.cargarPendientes();
    this.cargarFacturasDisponibles();
  }

  private cargarPendientes() {
    this.loading = true;
    this.facturaService.pendientesDeFacturar(this.cuentaSeleccionada.id).subscribe(
      (items) => {
        this.pendientes = items.map(i => ({ ...i, seleccionado: false }));
        this.loading = false;
        this.error = false;
      },
      (err) => this.manejarError(err, 'Error al consultar lo pendiente de facturar'));
  }

  private cargarFacturasDisponibles() {
    this.facturaService.buscar(this.cuentaSeleccionada.id).subscribe(
      (facturas) => this.facturasDisponibles = facturas.filter(f => !f.pagada)
        .map(f => ({ ...f, descripcion: this.etiquetaFactura(f) })),
      () => this.facturasDisponibles = []);
  }

  /** El combo de facturas puede ser largo: ademas del numero, tipo/fecha/vencimiento/importe para distinguirlas. */
  private etiquetaFactura(f: FacturaModel): string {
    const fecha = this.datePipe.transform(f.fecha, 'dd/MM/yyyy', '-0300', 'es-AR');
    const vencimiento = f.vencimiento ? this.datePipe.transform(f.vencimiento, 'dd/MM/yyyy', '-0300', 'es-AR') : null;
    return `${f.numero} (${etiquetaTipoFactura(f.tipo)}) - ${fecha}`
      + (vencimiento ? ` - vence ${vencimiento}` : '')
      + ` - ${this.formatPrecio(f.monto)}`;
  }

  private manejarError(err: any, fallback: string) {
    this.loading = false;
    this.error = true;
    this.errMessage = (err.error && err.error.message) || fallback;
  }

  volver() {
    this.cuentaSeleccionada = null;
    this.pendientes = [];
  }

  toggleTodos(checked: boolean) {
    this.pendientes.forEach(p => p.seleccionado = checked);
  }

  get algunoSeleccionado(): boolean {
    return this.pendientes.some(p => p.seleccionado);
  }

  get totalSeleccionado(): number {
    return this.pendientes.filter(p => p.seleccionado).reduce((acc, p) => acc + p.montoAFacturar, 0);
  }

  asignar() {
    const items = this.pendientes.filter(p => p.seleccionado);
    if (!items.length || !this.facturaElegida || this.asignando) {
      return;
    }
    this.asignando = true;
    const payload = items.map(i => ({ origen: i.origen, itemId: i.itemId, margenPct: i.margenPct }));
    this.facturaService.asignar(this.facturaElegida, payload).subscribe(
      () => {
        this.asignando = false;
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Items asignados a la factura',
                    showConfirmButton: false, timer: 2000 });
        this.cargarPendientes();
        this.cargarResumen();
        this.facturaElegida = null;
      },
      (err) => {
        this.asignando = false;
        Swal.fire({
          title: 'Asignar factura',
          text: (err.error && err.error.message) || 'Error al asignar la factura',
          icon: 'error'
        });
      });
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }

  esConsignacion(fila: PendienteFacturarModel): boolean {
    return fila.origen === ORIGEN_CONSIGNACION;
  }

  /**
   * La libreria puede no querer reportar todo lo pendiente de una vez: imprime solo lo marcado,
   * no la lista entera de la cuenta.
   */
  imprimir() {
    const items = this.pendientes.filter(p => p.seleccionado);
    if (!items.length) {
      return;
    }
    this.printService.imprimirPendientesFacturar(this.cuentaSeleccionada.descripcion, items);
  }
}
