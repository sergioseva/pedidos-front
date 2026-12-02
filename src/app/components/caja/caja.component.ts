import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { CajaService } from '../../providers/caja.service';
import { DetalleCajaModel, MovimientoCajaModel, ResumenCajaModel, TIPO_EGRESO, TIPOS_MOVIMIENTO_CAJA,
         etiquetaTipoMovimientoCaja, etiquetaOrigenCaja } from '../../models/caja.model';
import { MEDIOS_PAGO, etiquetaMedioPago } from '../../models/medio-pago.model';

@Component({
  selector: 'app-caja',
  templateUrl: './caja.component.html',
  styleUrls: ['./caja.component.css']
})
export class CajaComponent implements OnInit {
  resumen: ResumenCajaModel[] = [];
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

  constructor(private cajaService: CajaService,
              private datePipe: DatePipe) { }

  ngOnInit() {
    this.dateFilter(0);
  }

  dateFilter(dias: number) {
    this.filtroActivo = dias;
    const desde = new Date();
    desde.setDate(desde.getDate() - dias);
    this.fromDate = this.datePipe.transform(desde, 'yyyy-MM-dd');
    this.toDate = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
    this.cargar();
  }

  onFechaChange() {
    this.filtroActivo = null;
    this.cargar();
  }

  cargar() {
    this.loading = true;
    this.cajaService.resumen(this.fromDate, this.toDate).subscribe(
      (resumen) => {
        this.resumen = resumen;
        this.loading = false;
        this.error = false;
      },
      (err) => this.manejarError(err, 'Error al consultar el resumen de caja'));

    this.cajaService.detalle(this.fromDate, this.toDate).subscribe(
      (detalle) => this.detalle = detalle,
      (err) => this.manejarError(err, 'Error al consultar el detalle de caja'));

    this.cajaService.buscar(this.fromDate, this.toDate).subscribe(
      (movimientos) => this.movimientos = movimientos,
      (err) => this.manejarError(err, 'Error al consultar los movimientos de caja'));
  }

  private manejarError(err: any, fallback: string) {
    this.loading = false;
    this.error = true;
    this.errMessage = (err.error && err.error.message) || fallback;
  }

  get totalGeneral(): number {
    return this.resumen.reduce((acc, r) => acc + r.total, 0);
  }

  etiquetaDeMedio(medioPago: string): string {
    return etiquetaMedioPago(medioPago);
  }

  etiquetaDeTipo(tipo: string): string {
    return etiquetaTipoMovimientoCaja(tipo);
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

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
