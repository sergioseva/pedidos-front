import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { CierreCajaService } from '../../providers/cierre-caja.service';
import { CierreCajaModel, CierreCajaRequestModel } from '../../models/cierre-caja.model';
import { SaldoCuentaModel, etiquetaCuenta, etiquetaMesCierre } from '../../models/saldo-caja.model';

@Component({
  selector: 'app-cierre-caja',
  templateUrl: './cierre-caja.component.html',
  styleUrls: ['./cierre-caja.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CierreCajaComponent implements OnInit {
  /** Primer dia del mes que se esta cerrando. */
  mesActual = this.primerDiaDelMes(new Date());
  cierre: CierreCajaModel;
  /** Lo que se esta tipeando, separado del ultimo cierre leido para no pisarlo mientras carga. */
  efectivo: number = null;
  banco: number = null;
  mercadopago: number = null;
  dolares: number = null;
  observaciones = '';
  loading = false;
  guardando = false;
  error = false;
  errMessage: string;
  etiquetaCuenta = etiquetaCuenta;
  etiquetaMesCierre = etiquetaMesCierre;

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
    this.cierreCajaService.getCierreCaja(mes).subscribe(
      (cierre) => {
        this.cierre = cierre;
        this.efectivo = cierre.efectivo ?? null;
        this.banco = cierre.banco ?? null;
        this.mercadopago = cierre.mercadopago ?? null;
        this.dolares = cierre.dolares ?? null;
        this.observaciones = cierre.observaciones || '';
        this.loading = false;
        this.error = false;
      },
      (err) => {
        this.loading = false;
        this.error = true;
        this.errMessage = (err.error && err.error.message) || 'Error al consultar el cierre de caja';
      });
  }

  /** Si hay un cierre anterior del que partir: sin el, no hay saldo con que comparar. */
  get haySaldo(): boolean {
    return !!this.cierre && !!this.cierre.cierreBase;
  }

  /** Lo tipeado para una cuenta, para que cada diferencia responda en vivo. */
  contadoDe(cuenta: string): number | null {
    switch (cuenta) {
      case 'EFECTIVO': return this.efectivo;
      case 'BANCO': return this.banco;
      default: return this.mercadopago;
    }
  }

  /** Positiva: sobra. Negativa: falta. Null si no hay saldo o no se conto esa cuenta. */
  diferenciaDe(c: SaldoCuentaModel): number | null {
    const contado = this.contadoDe(c.cuenta);
    if (c.saldoFinal === null || contado === null || contado === undefined) {
      return null;
    }
    return Math.round((contado - c.saldoFinal) * 100) / 100;
  }

  /** Lo contado en las tres cuentas; los dolares quedan afuera porque no tienen saldo calculado. */
  get totalContado(): number {
    return (this.efectivo || 0) + (this.banco || 0) + (this.mercadopago || 0);
  }

  /** Null hasta que esten las tres cuentas: una vacia no es cero, es que falta contarla. */
  get diferencia(): number | null {
    if (!this.haySaldo || this.cierre.saldoTeorico === null) {
      return null;
    }
    if ([this.efectivo, this.banco, this.mercadopago].some(v => v === null || v === undefined)) {
      return null;
    }
    return Math.round((this.totalContado - this.cierre.saldoTeorico) * 100) / 100;
  }

  etiquetaDiferencia(valor: number | null): string {
    if (valor === null) {
      return '—';
    }
    if (valor === 0) {
      return 'Cuadra';
    }
    return (valor < 0 ? 'Falta ' : 'Sobra ') + this.formatPrecio(Math.abs(valor));
  }

  guardar() {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    const request: CierreCajaRequestModel = {
      mes: this.datePipe.transform(this.mesActual, 'yyyy-MM-dd'),
      efectivo: this.efectivo,
      banco: this.banco,
      mercadopago: this.mercadopago,
      dolares: this.dolares,
      observaciones: this.observaciones
    };

    this.cierreCajaService.guardarCierreCaja(request).subscribe(
      (cierre) => {
        this.guardando = false;
        this.cierre = cierre;
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Cierre de caja guardado',
          showConfirmButton: false,
          timer: 2000
        });
      },
      (err) => {
        this.guardando = false;
        Swal.fire({
          title: 'Cierre de caja',
          text: (err.error && err.error.message) || 'Error al guardar el cierre',
          icon: 'error'
        });
      });
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
