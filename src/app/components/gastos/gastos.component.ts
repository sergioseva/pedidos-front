import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { GastoService } from '../../providers/gasto.service';
import { GastoModel, CATEGORIAS_GASTO, etiquetaCategoria } from '../../models/gasto.model';
import { etiquetaMedioPago } from '../../models/medio-pago.model';
import Swal from 'sweetalert2';
import { UrlEstadoService } from '../../services/url-estado.service';

/** Una categoria con lo gastado este mes y el anterior, para poder compararlos de un vistazo. */
interface FilaCategoria {
  categoria: string;
  etiqueta: string;
  actual: number;
  anterior: number;
}

@Component({
  selector: 'app-gastos',
  templateUrl: './gastos.component.html',
  styleUrls: ['./gastos.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class GastosComponent implements OnInit {
  /** Primer dia del mes que se esta mirando. */
  mesActual = this.primerDiaDelMes(new Date());
  gastosDelMes: GastoModel[] = [];
  filasCategoria: FilaCategoria[] = [];
  totalActual = 0;
  totalAnterior = 0;
  loading = false;
  error = false;
  errMessage: string;

  constructor(private gastoService: GastoService,
              private datePipe: DatePipe,
              private urlEstado: UrlEstadoService) { }

  /** Un link copiado de esta pantalla trae el mes (?mes=2026-11). */
  ngOnInit() {
    const mes = String(this.urlEstado.leer()['mes'] || '');
    const partes = /^(\d{4})-(\d{2})$/.exec(mes);
    if (partes && Number(partes[2]) >= 1 && Number(partes[2]) <= 12) {
      this.mesActual = new Date(Number(partes[1]), Number(partes[2]) - 1, 1);
    }
    this.cargar();
  }

  get labelMes(): string {
    const etiqueta = this.datePipe.transform(this.mesActual, 'MMMM yyyy', undefined, 'es-AR') || '';
    return etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1);
  }

  private primerDiaDelMes(fecha: Date): Date {
    return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
  }

  private ultimoDiaDelMes(fecha: Date): Date {
    return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0);
  }

  private mesAnteriorA(fecha: Date): Date {
    return new Date(fecha.getFullYear(), fecha.getMonth() - 1, 1);
  }

  private formatoApi(fecha: Date): string {
    return this.datePipe.transform(fecha, 'yyyy-MM-dd');
  }

  cambiarMes(delta: number) {
    this.mesActual = new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() + delta, 1);
    this.cargar();
  }

  irAHoy() {
    this.mesActual = this.primerDiaDelMes(new Date());
    this.cargar();
  }

  cargar() {
    this.urlEstado.escribir({ mes: this.datePipe.transform(this.mesActual, 'yyyy-MM') });
    const desdeActual = this.formatoApi(this.mesActual);
    const hastaActual = this.formatoApi(this.ultimoDiaDelMes(this.mesActual));
    const mesAnterior = this.mesAnteriorA(this.mesActual);
    const desdeAnterior = this.formatoApi(mesAnterior);
    const hastaAnterior = this.formatoApi(this.ultimoDiaDelMes(mesAnterior));

    this.loading = true;
    this.gastoService.buscar(desdeActual, hastaActual).subscribe(
      (actuales) => {
        this.gastosDelMes = actuales;
        this.totalActual = this.sumar(actuales);

        this.gastoService.buscar(desdeAnterior, hastaAnterior).subscribe(
          (anteriores) => {
            this.totalAnterior = this.sumar(anteriores);
            this.filasCategoria = this.agruparPorCategoria(actuales, anteriores);
            this.loading = false;
            this.error = false;
          },
          (err) => this.manejarError(err));
      },
      (err) => this.manejarError(err));
  }

  private manejarError(err: any) {
    this.loading = false;
    this.error = true;
    this.errMessage = (err.error && err.error.message) || 'Error al consultar los gastos';
  }

  private sumar(gastos: GastoModel[]): number {
    return (gastos || []).reduce((acc, g) => acc + (g.monto || 0), 0);
  }

  /** Todas las categorias conocidas, tengan o no movimientos: asi se ve de un vistazo cual bajo a cero. */
  private agruparPorCategoria(actuales: GastoModel[], anteriores: GastoModel[]): FilaCategoria[] {
    return CATEGORIAS_GASTO.map(c => ({
      categoria: c.valor,
      etiqueta: c.etiqueta,
      actual: this.sumar((actuales || []).filter(g => g.categoria === c.valor)),
      anterior: this.sumar((anteriores || []).filter(g => g.categoria === c.valor))
    })).filter(f => f.actual > 0 || f.anterior > 0);
  }

  /** Sin medio y sin factura: un gasto viejo que no descuenta de ninguna cuenta en Caja. */
  sinMedio(gasto: GastoModel): boolean {
    return !gasto.medioPago && gasto.facturaId == null;
  }

  etiquetaDeMedio(gasto: GastoModel): string {
    return gasto.facturaId != null ? 'Por la factura' : etiquetaMedioPago(gasto.medioPago);
  }

  etiquetaDe(categoria: string): string {
    return etiquetaCategoria(categoria);
  }

  borrarGasto(gasto: GastoModel, i: number) {
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar el gasto "${gasto.detalle || this.etiquetaDe(gasto.categoria)}"`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.gastoService.deleteGasto(gasto.id).subscribe(
          () => {
            this.gastosDelMes.splice(i, 1);
            this.totalActual = this.sumar(this.gastosDelMes);
            this.filasCategoria = this.filasCategoria.map(f => f.categoria === gasto.categoria
              ? { ...f, actual: this.sumar(this.gastosDelMes.filter(g => g.categoria === f.categoria)) }
              : f);
          },
          () => {
            Swal.fire({
              title: 'Gasto',
              text: 'Error al borrar el gasto',
              icon: 'error'
            });
          }
        );
      }
    });
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
