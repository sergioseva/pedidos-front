import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CierreCajaService } from '../../providers/cierre-caja.service';
import { PosicionModel, ResultadoMensualModel } from '../../models/resultado-mensual.model';
import { etiquetaCuenta } from '../../models/saldo-caja.model';

@Component({
  selector: 'app-resultado-mensual',
  templateUrl: './resultado-mensual.component.html',
  styleUrls: ['./resultado-mensual.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ResultadoMensualComponent implements OnInit {
  /** Primer dia del mes que se esta mirando. */
  mesActual = this.primerDiaDelMes(new Date());
  resultado: ResultadoMensualModel;
  loading = false;
  error = false;
  errMessage: string;
  etiquetaCuenta = etiquetaCuenta;

  constructor(private cierreCajaService: CierreCajaService,
              private datePipe: DatePipe) { }

  ngOnInit() {
    this.cargar();
  }

  get labelMes(): string {
    const etiqueta = this.datePipe.transform(this.mesActual, 'MMMM yyyy', undefined, 'es-AR') || '';
    return etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1);
  }

  private primerDiaDelMes(fecha: Date): Date {
    return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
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
    this.loading = true;
    const mes = this.datePipe.transform(this.mesActual, 'yyyy-MM-dd');
    this.cierreCajaService.getResultadoMensual(mes).subscribe(
      (resultado) => {
        this.resultado = resultado;
        this.loading = false;
        this.error = false;
      },
      (err) => {
        this.loading = false;
        this.error = true;
        this.errMessage = (err.error && err.error.message) || 'Error al calcular el resultado del mes';
      });
  }

  get posicion(): PosicionModel {
    return this.resultado && this.resultado.posicion;
  }

  get esMesActual(): boolean {
    return this.mesActual.getTime() === this.primerDiaDelMes(new Date()).getTime();
  }

  get ultimoDia(): Date {
    return new Date(this.mesActual.getFullYear(), this.mesActual.getMonth() + 1, 0);
  }

  get cajaInicial(): number {
    return this.posicion.cuentas.reduce((t, c) => t + c.saldoInicial, 0);
  }

  get movimientos(): number {
    return this.posicion.cuentas.reduce((t, c) => t + c.movimientos, 0);
  }

  /** Lo facturado sin pagar mas lo vendido que falta que facturen: las dos cosas se deben. */
  get pendienteDePago(): number {
    return this.posicion.facturasPendientes + this.posicion.sinFacturar;
  }

  /** Lo que se debe va con el menos adelante. Puede dar al reves si hay mas notas de credito que facturas. */
  formatDeuda(value: number): string {
    return (value > 0 ? '− ' : '') + this.formatPrecio(Math.abs(value));
  }

  get gananciaConsignacion(): number {
    return this.resultado.ingresoComercioConsignacion + this.resultado.margenProveedorConsignacion;
  }

  nombreSocio(socio: string): string {
    return socio.charAt(0) + socio.slice(1).toLowerCase();
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
