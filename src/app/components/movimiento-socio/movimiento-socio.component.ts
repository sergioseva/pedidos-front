import { Component } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { MovimientoSocioService } from '../../providers/movimiento-socio.service';
import { MovimientoSocioModel, SOCIOS, TIPOS_MOVIMIENTO, TIPO_PAGO_POR_CUENTA_DE } from '../../models/movimiento-socio.model';

/**
 * Solo alta: no hay pantalla de edicion porque no hay UPDATE en el backend (ver la nota de clase
 * de MovimientoSocio). Un movimiento mal cargado se borra desde la lista y se vuelve a cargar.
 */
@Component({
  selector: 'app-movimiento-socio',
  templateUrl: './movimiento-socio.component.html',
  styleUrls: ['./movimiento-socio.component.css']
})
export class MovimientoSocioComponent {
  socios = SOCIOS;
  tipos = TIPOS_MOVIMIENTO;
  tipoPagoPorCuentaDe = TIPO_PAGO_POR_CUENTA_DE;
  forma: FormGroup;
  guardando = false;

  constructor(private router: Router,
              private movimientoSocioService: MovimientoSocioService,
              private datePipe: DatePipe) {
    this.forma = new FormGroup({
      'fecha': new FormControl(this.datePipe.transform(new Date(), 'yyyy-MM-dd'), Validators.required),
      'socio': new FormControl(null, Validators.required),
      'tipo': new FormControl(null, Validators.required),
      'monto': new FormControl(null, [Validators.required, Validators.min(0.01)]),
      'contraparte': new FormControl(null),
      'detalle': new FormControl('')
    });
  }

  get esPagoPorCuentaDe(): boolean {
    return this.forma.controls['tipo'].value === this.tipoPagoPorCuentaDe;
  }

  /** Un envio a la vez, igual que en los otros formularios de alta. */
  onSubmit() {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    const movimiento: MovimientoSocioModel = this.forma.value;
    if (!this.esPagoPorCuentaDe) {
      movimiento.contraparte = null;
    }

    this.movimientoSocioService.insertMovimiento(movimiento).subscribe(() => {
      this.guardando = false;
      Swal.fire({
        title: 'Movimiento',
        text: 'Se registró correctamente',
        icon: 'success'
      });
      this.router.navigate(['/socios']);
    },
    (err) => {
      this.guardando = false;
      Swal.fire({
        title: 'Movimiento',
        text: (err.error && err.error.message) || 'Error al procesar la operacion',
        icon: 'error'
      });
    });
  }
}
