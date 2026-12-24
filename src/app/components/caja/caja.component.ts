import { Component, OnInit, TemplateRef, ChangeDetectionStrategy, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import Swal from 'sweetalert2';
import { CajaService } from '../../providers/caja.service';
import { VentasService } from '../../providers/ventas.service';
import { RemitosService } from '../../providers/remitos.service';
import { FacturaService } from '../../providers/factura.service';
import { MovimientoSocioService } from '../../providers/movimiento-socio.service';
import { etiquetaTipoMovimiento } from '../../models/movimiento-socio.model';
import { DetalleCajaModel, MovimientoCajaModel, ResumenCajaModel, TIPO_EGRESO, TIPOS_MOVIMIENTO_CAJA,
         ORIGEN_VENTA, ORIGEN_CONSIGNACION, ORIGEN_SOCIO, ORIGEN_MANUAL, ORIGEN_FACTURA, ORIGEN_GASTO, ORIGEN_SENIA,
         etiquetaTipoMovimientoCaja, etiquetaOrigenCaja } from '../../models/caja.model';
import { MEDIOS_PAGO, etiquetaMedioPago } from '../../models/medio-pago.model';
import { SaldosCajaModel, etiquetaCuenta, etiquetaPuntoDePartida, fechaCorta } from '../../models/saldo-caja.model';
import { UrlEstadoService } from '../../services/url-estado.service';

const PRESETS = [0, 1, 7, 30];

@Component({
  selector: 'app-caja',
  templateUrl: './caja.component.html',
  styleUrls: ['./caja.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CajaComponent implements OnInit {
  @ViewChild('detalleModal') detalleModal: TemplateRef<any>;

  /** El movimiento cuyo detalle pidio abrir el link (?detalle=VENTA-33), hasta que llegue el detalle. */
  private detalleDelLink: string = null;
  resumen: ResumenCajaModel[] = [];
  /** El saldo de cada cuenta: lo que no cambia con el rango y sirve para controlar. */
  saldos: SaldosCajaModel = null;
  etiquetaCuenta = etiquetaCuenta;
  etiquetaPuntoDePartida = etiquetaPuntoDePartida;
  fechaCorta = fechaCorta;
  detalle: DetalleCajaModel[] = [];
  movimientos: MovimientoCajaModel[] = [];

  mediosPago = MEDIOS_PAGO;
  tiposMovimiento = TIPOS_MOVIMIENTO_CAJA;

  fromDate: string = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
  toDate: string = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
  filtroActivo: number = null;

  loading = false;
  error = false;
  errMessage: string;

  showNuevoMovimiento = false;
  guardando = false;
  nuevo: Partial<MovimientoCajaModel> = {};

  /** Lo que se esta mostrando en el modal de detalle, segun el origen de la fila elegida. */
  detalleAbierto: DetalleCajaModel;
  ventaDetalle: any;
  remitoDetalle: any;
  facturaDetalle: any;
  movimientoSocioDetalle: any;
  movimientoManualDetalle: MovimientoCajaModel;
  cargandoDetalle = false;
  modalRef: BsModalRef;

  constructor(private cajaService: CajaService,
              private ventasService: VentasService,
              private remitosService: RemitosService,
              private facturaService: FacturaService,
              private movimientoSocioService: MovimientoSocioService,
              private modalService: BsModalService,
              private datePipe: DatePipe,
              private urlEstado: UrlEstadoService) { }

  /**
   * Un link copiado de esta pantalla trae el rango y, si habia uno abierto, el detalle de un
   * movimiento. Las fechas van explicitas: un "Hoy" abierto otro dia muestra lo que se vio.
   */
  ngOnInit() {
    const p = this.urlEstado.leer();
    this.detalleDelLink = p['detalle'] || null;
    if (p['desde'] || p['hasta']) {
      this.fromDate = p['desde'] || p['hasta'];
      this.toDate = p['hasta'] || p['desde'];
      const dias = Number(p['rango']);
      const rango = p['rango'] != null && p['rango'] !== '' && PRESETS.includes(dias) ? this.rangoDe(dias) : null;
      this.filtroActivo = rango && rango.desde === this.fromDate && rango.hasta === this.toDate ? dias : null;
      this.cargar();
      return;
    }
    this.dateFilter(0);
  }

  dateFilter(dias: number) {
    this.filtroActivo = dias;
    const rango = this.rangoDe(dias);
    this.fromDate = rango.desde;
    this.toDate = rango.hasta;
    this.cargar();
  }

  private rangoDe(dias: number): { desde: string, hasta: string } {
    const desde = new Date();
    desde.setDate(desde.getDate() - dias);
    return {
      desde: this.datePipe.transform(desde, 'yyyy-MM-dd'),
      hasta: this.datePipe.transform(new Date(), 'yyyy-MM-dd')
    };
  }

  private paraUrl(detalle: string = null) {
    return {
      desde: this.fromDate,
      hasta: this.toDate,
      rango: this.filtroActivo == null ? null : String(this.filtroActivo),
      detalle
    };
  }

  private claveDetalle(d: DetalleCajaModel): string {
    return d.origen + '-' + d.origenId;
  }

  onFechaChange() {
    this.filtroActivo = null;
    this.cargar();
  }

  cargar() {
    this.urlEstado.escribir(this.paraUrl());
    this.loading = true;
    this.cajaService.resumen(this.fromDate, this.toDate).subscribe(
      (resumen) => {
        this.resumen = resumen;
        this.loading = false;
        this.error = false;
      },
      (err) => this.manejarError(err, 'Error al consultar el resumen de caja'));

    this.cajaService.saldos(this.fromDate, this.toDate).subscribe(
      (saldos) => this.saldos = saldos,
      () => this.saldos = null);
    this.cajaService.detalle(this.fromDate, this.toDate).subscribe(
      (detalle) => {
        this.detalle = detalle;
        this.abrirElDelLink();
      },
      (err) => this.manejarError(err, 'Error al consultar el detalle de caja'));

    this.cajaService.buscar(this.fromDate, this.toDate).subscribe(
      (movimientos) => this.movimientos = movimientos,
      (err) => this.manejarError(err, 'Error al consultar los movimientos de caja'));
  }

  /** Abre (una sola vez) el detalle que pedia el link, si esta en el rango. */
  private abrirElDelLink(): void {
    if (!this.detalleDelLink) {
      return;
    }
    const d = this.detalle.find(x => this.claveDetalle(x) === this.detalleDelLink);
    this.detalleDelLink = null;
    if (d) {
      // Los movimientos manuales salen de la otra consulta: se espera un tick a que lleguen tambien.
      setTimeout(() => this.verDetalle(d, this.detalleModal));
    }
  }

  private manejarError(err: any, fallback: string) {
    this.loading = false;
    this.error = true;
    this.errMessage = (err.error && err.error.message) || fallback;
  }

  get totalGeneral(): number {
    return this.resumen.reduce((acc, r) => acc + r.total, 0);
  }

  /**
   * Gastos viejos, cargados antes de que se pidiera el medio: figuran en el detalle pero no restan
   * de ninguna cuenta en el resumen. Se avisa para que se corrijan desde Gastos.
   */
  get gastosSinMedio(): DetalleCajaModel[] {
    return this.detalle.filter(d => d.origen === ORIGEN_GASTO && !d.medioPago);
  }

  get totalGastosSinMedio(): number {
    return this.gastosSinMedio.reduce((acc, d) => acc + d.monto, 0);
  }

  etiquetaDeMedio(medioPago: string): string {
    return medioPago ? etiquetaMedioPago(medioPago) : 'Sin medio';
  }

  etiquetaDeTipo(tipo: string): string {
    return etiquetaTipoMovimientoCaja(tipo);
  }

  /** RETIRO/APORTE/etc. de MovimientoSocio, un dominio distinto al INGRESO/EGRESO de Caja. */
  etiquetaDeTipoSocio(tipo: string): string {
    return etiquetaTipoMovimiento(tipo);
  }

  etiquetaDeOrigen(origen: string): string {
    return etiquetaOrigenCaja(origen);
  }

  toggleNuevoMovimiento() {
    this.showNuevoMovimiento = !this.showNuevoMovimiento;
    if (this.showNuevoMovimiento) {
      this.nuevo = { fecha: this.datePipe.transform(new Date(), 'yyyy-MM-dd') };
    }
  }

  guardarMovimiento() {
    if (!this.nuevo.fecha || !this.nuevo.medioPago || !this.nuevo.tipo || !this.nuevo.monto
        || this.nuevo.monto <= 0 || this.guardando) {
      return;
    }
    this.guardando = true;
    this.cajaService.insertMovimiento(this.nuevo as MovimientoCajaModel).subscribe(
      () => {
        this.guardando = false;
        this.showNuevoMovimiento = false;
        this.cargar();
      },
      (err) => {
        this.guardando = false;
        Swal.fire({
          title: 'Movimiento de caja',
          text: (err.error && err.error.message) || 'Error al guardar el movimiento',
          icon: 'error'
        });
      });
  }

  borrarMovimiento(movimiento: MovimientoCajaModel) {
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar este movimiento de ${this.formatPrecio(Math.abs(movimiento.monto))}`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.cajaService.deleteMovimiento(movimiento.id).subscribe(
          () => this.cargar(),
          () => Swal.fire({ title: 'Movimiento de caja', text: 'Error al borrar el movimiento', icon: 'error' })
        );
      }
    });
  }

  esEgreso(tipo: string): boolean {
    return tipo === TIPO_EGRESO;
  }

  /**
   * El resumen ya dice lo esencial de cada movimiento; esto trae el documento completo detras.
   * Para MANUAL no hace falta pedir nada: ya esta cargado en `movimientos`, la otra tabla de esta
   * misma pantalla.
   */
  verDetalle(d: DetalleCajaModel, template: TemplateRef<any>) {
    this.detalleAbierto = d;
    this.ventaDetalle = null;
    this.remitoDetalle = null;
    this.facturaDetalle = null;
    this.movimientoSocioDetalle = null;
    this.movimientoManualDetalle = null;
    this.cargandoDetalle = true;
    this.modalRef = this.modalService.show(template, { class: 'modal-lg' });
    this.urlEstado.abrirDetalle(this.paraUrl(this.claveDetalle(d)), 'detalle');
    // Cerrado como sea (boton, fondo, Esc), el link vuelve a ser el de la caja sola.
    this.modalRef?.onHidden?.subscribe(() => this.urlEstado.cerrarDetalle(this.paraUrl(), 'detalle'));

    const listo = () => this.cargandoDetalle = false;
    const fallo = () => {
      this.cargandoDetalle = false;
      Swal.fire({ title: 'Detalle del movimiento', text: 'No se pudo cargar el detalle', icon: 'error' });
    };

    switch (d.origen) {
      case ORIGEN_VENTA:
        this.ventasService.getVenta(d.origenId).subscribe((v) => { this.ventaDetalle = v; listo(); }, fallo);
        break;
      case ORIGEN_CONSIGNACION:
        this.remitosService.getRemito(d.origenId).subscribe((r) => { this.remitoDetalle = r; listo(); }, fallo);
        break;
      case ORIGEN_FACTURA:
        this.facturaService.getFactura(d.origenId).subscribe((f) => { this.facturaDetalle = f; listo(); }, fallo);
        break;
      case ORIGEN_SOCIO:
        this.movimientoSocioService.getById(d.origenId).subscribe((m) => { this.movimientoSocioDetalle = m; listo(); }, fallo);
        break;
      case ORIGEN_SENIA:
      case ORIGEN_GASTO:
        // La fila ya trae categoria, detalle, medio y monto: el modal solo ofrece ir a editarlo.
        listo();
        break;
      case ORIGEN_MANUAL:
        this.movimientoManualDetalle = this.movimientos.find(m => m.id === d.origenId);
        listo();
        break;
      default:
        listo();
    }
  }

  cerrarDetalle() {
    if (this.modalRef) {
      this.modalRef.hide();
    }
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
