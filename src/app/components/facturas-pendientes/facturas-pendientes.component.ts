import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { FacturaService } from '../../providers/factura.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { PendienteFacturarModel, FacturaModel, etiquetaTipoFactura, ORIGEN_CONSIGNACION } from '../../models/factura.model';
import { ResumenCuentaProveedorModel, etiquetaResumenCuentaProveedor } from '../../models/cuenta-proveedor.model';
import { PrintRemitoService } from '../../providers/print-remito.service';

interface PendienteFila extends PendienteFacturarModel {
  seleccionado: boolean;
  /** El que calculo el servidor: vuelve a valer si se borra el margen, porque asi se asigna. */
  montoOriginal: number;
}

/**
 * Hasta aca la diferencia con la factura es redondeo de precios (se vendio a $ 29.700 y se
 * facturo a $ 29.699) y no un libro de mas o de menos: ninguno vale tan poco.
 */
const TOLERANCIA_REDONDEO = 10;

@Component({
  selector: 'app-facturas-pendientes',
  templateUrl: './facturas-pendientes.component.html',
  styleUrls: ['./facturas-pendientes.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FacturasPendientesComponent implements OnInit, OnDestroy {
  resumen: (ResumenCuentaProveedorModel & { descripcion: string })[] = [];
  cuentaSeleccionada: (ResumenCuentaProveedorModel & { descripcion: string }) = null;
  pendientes: PendienteFila[] = [];
  facturasDisponibles: (FacturaModel & { descripcion: string })[] = [];
  facturaElegida: number = null;
  loading = false;
  asignando = false;
  error = false;
  errMessage: string;
  /** La cuenta que pide la URL (?cuenta=15): manda ella, asi "Atras" del navegador vuelve a la lista. */
  private cuentaEnUrl: number = null;
  private subs = new Subscription();

  constructor(private facturaService: FacturaService,
              private cuentaProveedorService: CuentaProveedorService,
              public printService: PrintRemitoService,
              private datePipe: DatePipe,
              private router: Router,
              private route: ActivatedRoute) { }

  ngOnInit() {
    this.subs.add(this.route.queryParams.subscribe(p => {
      this.cuentaEnUrl = Number(p['cuenta']) || null;
      this.mostrarLoDeLaUrl();
    }));
    this.cargarResumen();
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  /** Se llama tambien al llegar el resumen: con un link directo, la URL se lee antes que las cuentas. */
  private mostrarLoDeLaUrl() {
    if (this.cuentaEnUrl === (this.cuentaSeleccionada ? this.cuentaSeleccionada.id : null)) {
      return;
    }
    this.pendientes = [];
    this.facturaElegida = null;
    this.cuentaSeleccionada = this.resumen.find(c => c.id === this.cuentaEnUrl) || null;
    if (this.cuentaSeleccionada) {
      this.cargarPendientes();
      this.cargarFacturasDisponibles();
    }
  }

  cargarResumen() {
    this.cuentaProveedorService.getPendienteDeFacturar().subscribe(
      (resumen) => {
        this.resumen = resumen.map(c => ({ ...c, descripcion: etiquetaResumenCuentaProveedor(c) }));
        this.mostrarLoDeLaUrl();
      },
      (err) => this.manejarError(err, 'Error al consultar el resumen de cuentas de proveedor'));
  }

  elegirCuenta(cuenta: ResumenCuentaProveedorModel & { descripcion: string }) {
    this.router.navigate([], { relativeTo: this.route, queryParams: { cuenta: cuenta.id } });
  }

  private cargarPendientes() {
    this.loading = true;
    this.facturaService.pendientesDeFacturar(this.cuentaSeleccionada.id).subscribe(
      (items) => {
        this.pendientes = items.map(i => ({ ...i, seleccionado: false, montoOriginal: i.montoAFacturar }));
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
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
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

  /** Con el margen corregido a mano cambia lo que se va a facturar: es lo que se compara con la factura. */
  cambiarMargen(fila: PendienteFila, margenPct: number) {
    fila.margenPct = margenPct;
    fila.montoAFacturar = margenPct == null
      ? fila.montoOriginal
      : (fila.cantidad || 0) * (fila.precio || 0) * (100 - margenPct) / 100;
  }

  get factura(): FacturaModel {
    return this.facturasDisponibles.find(f => f.id === this.facturaElegida) || null;
  }

  /**
   * Lo que falta (positivo) o sobra (negativo) para llegar al monto de la factura, contando lo
   * que ya se le asigno antes. Contra el monto entero y no contra lo que queda a pagar: las notas
   * de credito bajan el pago, no los libros facturados.
   */
  get diferencia(): number {
    const f = this.factura;
    return f ? Math.round((f.monto - (f.montoAsignado || 0) - this.totalSeleccionado) * 100) / 100 : 0;
  }

  get coincide(): boolean {
    return Math.abs(this.diferencia) <= TOLERANCIA_REDONDEO;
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
    // Negativo cuando las notas de credito superan lo que se debe: el signo va antes del $.
    const n = Math.round(value || 0);
    return (n < 0 ? '− ' : '') + '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(Math.abs(n));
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
