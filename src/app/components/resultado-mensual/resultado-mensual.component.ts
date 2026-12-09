import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CierreCajaService } from '../../providers/cierre-caja.service';
import { ResultadoMensualModel } from '../../models/resultado-mensual.model';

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

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value || 0);
  }
}
