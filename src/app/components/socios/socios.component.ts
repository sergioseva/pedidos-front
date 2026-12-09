import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MovimientoSocioService } from '../../providers/movimiento-socio.service';
import { MovimientoSocioModel, SaldoSocioModel, SOCIOS, etiquetaSocio, etiquetaTipoMovimiento }
  from '../../models/movimiento-socio.model';
import { etiquetaMedioPago } from '../../models/medio-pago.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-socios',
  templateUrl: './socios.component.html',
  styleUrls: ['./socios.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class SociosComponent implements OnInit {
  saldos: SaldoSocioModel[] = [];
  movimientos: MovimientoSocioModel[] = [];
  socios = SOCIOS;
  socioFiltro = '';
  loading = false;
  error = false;
  errMessage: string;

  constructor(private movimientoSocioService: MovimientoSocioService) { }

  ngOnInit() {
    this.cargarSaldos();
    this.cargarMovimientos();
  }

  private cargarSaldos() {
    this.movimientoSocioService.getSaldos().subscribe(saldos => this.saldos = saldos);
  }

  cargarMovimientos() {
    this.loading = true;
    this.movimientoSocioService.buscar('', '', this.socioFiltro).subscribe(
      (movimientos) => {
        this.movimientos = movimientos;
        this.loading = false;
        this.error = false;
      },
      (err) => {
        this.loading = false;
        this.error = true;
        this.errMessage = (err.error && err.error.message) || 'Error al consultar los movimientos';
      });
  }

  etiquetaDeSocio(socio: string): string {
    return etiquetaSocio(socio);
  }

  etiquetaDeTipo(tipo: string): string {
    return etiquetaTipoMovimiento(tipo);
  }

  etiquetaDeMedio(medioPago: string): string {
    return etiquetaMedioPago(medioPago);
  }

  saldoDe(socio: string): number {
    const fila = this.saldos.find(s => s.socio === socio);
    return fila ? fila.saldo : 0;
  }

  borrarMovimiento(movimiento: MovimientoSocioModel, i: number) {
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar este movimiento de ${this.etiquetaDeSocio(movimiento.socio)}`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.movimientoSocioService.deleteMovimiento(movimiento.id).subscribe(
          () => {
            this.movimientos.splice(i, 1);
            this.cargarSaldos();
          },
          () => {
            Swal.fire({
              title: 'Movimiento',
              text: 'Error al borrar el movimiento',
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
