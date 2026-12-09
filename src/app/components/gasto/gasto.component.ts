import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { GastoModel, CATEGORIAS_GASTO } from '../../models/gasto.model';
import { MEDIOS_PAGO } from '../../models/medio-pago.model';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { GastoService } from '../../providers/gasto.service';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-gasto',
  templateUrl: './gasto.component.html',
  styleUrls: ['./gasto.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class GastoComponent implements OnInit {
  gasto: GastoModel;
  categorias = CATEGORIAS_GASTO;
  mediosPago = MEDIOS_PAGO;
  /** El gasto lo genero el pago de una factura: no lleva medio propio (ya sale de Caja por la factura). */
  deFactura = false;
  forma: FormGroup;
  guardando = false;
  id: any;
  headerText = 'Nuevo Gasto';

  constructor(private router: Router,
              private route: ActivatedRoute,
              private gastoService: GastoService,
              private datePipe: DatePipe) {
    this.gasto = new GastoModel();
    this.gasto.fecha = new Date();
    this.buildForm();
  }

  ngOnInit() {
    this.retrieveData();
  }

  private retrieveData(): void {
    this.route.params
      .subscribe(parametros => {
        this.id = parametros['id'];
        if (this.id !== 'nuevo') {
          this.gastoService.getGasto(this.id)
            .subscribe((gasto: any) => {
              this.gasto = gasto;
              this.headerText = gasto.detalle || 'Gasto';
              this.deFactura = gasto.facturaId != null;
              if (this.deFactura) {
                this.forma.controls['medioPago'].clearValidators();
                this.forma.controls['medioPago'].updateValueAndValidity();
              }
              this.forma.patchValue({
                ...gasto,
                fecha: this.datePipe.transform(gasto.fecha, 'yyyy-MM-dd')
              });
            });
        }
      });
  }

  private buildForm() {
    this.forma = new FormGroup({
      'fecha': new FormControl(this.datePipe.transform(this.gasto.fecha, 'yyyy-MM-dd'), Validators.required),
      'categoria': new FormControl(this.gasto.categoria, Validators.required),
      'monto': new FormControl(this.gasto.monto, [Validators.required, Validators.min(0.01)]),
      'medioPago': new FormControl(this.gasto.medioPago, Validators.required),
      'detalle': new FormControl(this.gasto.detalle),
      'recurrente': new FormControl(this.gasto.recurrente || false)
    });
  }

  /** Un envio a la vez, igual que en los otros formularios de alta: sin esto, dos clics duplican el gasto. */
  onSubmit() {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    this.gasto = this.forma.value;
    let peticion: Observable<any>;

    if (this.id !== 'nuevo') {
      peticion = this.gastoService.updateGasto(this.id, this.gasto);
    } else {
      peticion = this.gastoService.insertGasto(this.gasto);
    }

    peticion.subscribe(() => {
      this.guardando = false;
      Swal.fire({
        title: 'Gasto',
        text: 'Se procesó correctamente',
        icon: 'success'
      });
      this.router.navigate(['/gastos']);
    },
    (err) => {
      this.guardando = false;
      Swal.fire({
        title: 'Gasto',
        text: (err.error && err.error.message) || 'Error al procesar la operacion',
        icon: 'error'
      });
    });
  }
}
