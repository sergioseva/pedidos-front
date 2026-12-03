import { Component, OnInit } from '@angular/core';
import { CuentaProveedorModel } from '../../models/cuenta-proveedor.model';
import { DistribuidoraModel } from '../../models/distribuidora.model';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { DistribuidoraService } from '../../providers/distribuidora.service';
import Swal from 'sweetalert2';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-cuenta-proveedor',
  templateUrl: './cuenta-proveedor.component.html',
  styleUrls: ['./cuenta-proveedor.component.css']
})
export class CuentaProveedorComponent implements OnInit {
  cuenta: CuentaProveedorModel;
  distribuidoras: DistribuidoraModel[] = [];
  forma: FormGroup;
  guardando = false;
  id: any;
  headerText = 'Nueva Cuenta de Proveedor';

  constructor(private router: Router,
              private route: ActivatedRoute,
              private cuentaProveedorService: CuentaProveedorService,
              private distribuidoraService: DistribuidoraService) {
    this.cuenta = new CuentaProveedorModel();
    this.buildForm();
  }

  ngOnInit() {
    // Una distribuidora de compra en firme no tiene sentido aca: esta cuenta es para la que
    // vende primero y factura despues, con un margen que no le aplica.
    this.distribuidoraService.getDistribuidoras(true).subscribe(d => this.distribuidoras = d);
    this.retrieveData();
  }

  private retrieveData(): void {
    this.route.params
      .subscribe(parametros => {
        this.id = parametros['id'];
        if (this.id !== 'nueva') {
          this.cuentaProveedorService.getCuentaProveedor(this.id)
            .subscribe((cuenta: any) => {
              this.cuenta = cuenta;
              this.headerText = cuenta.distribuidora ? cuenta.distribuidora.descripcion : 'Cuenta de Proveedor';
              this.forma.patchValue(cuenta);
            });
        }
      });
  }

  private buildForm() {
    this.forma = new FormGroup({
      'distribuidora': new FormControl(this.cuenta.distribuidora, Validators.required),
      'titular': new FormControl(this.cuenta.titular),
      'margen': new FormControl(this.cuenta.margen,
        [Validators.min(0), Validators.max(100)]),
      'activa': new FormControl(this.cuenta.activa === undefined ? true : this.cuenta.activa)
    });
  }

  /**
   * Un envio a la vez, igual que ComercioComponent: sin esto, dos clics seguidos antes de que
   * vuelva la respuesta crean dos cuentas.
   */
  onSubmit() {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    this.cuenta = this.forma.value;
    let peticion: Observable<any>;

    if (this.id !== 'nueva') {
      peticion = this.cuentaProveedorService.updateCuentaProveedor(this.id, this.cuenta);
    } else {
      peticion = this.cuentaProveedorService.insertCuentaProveedor(this.cuenta);
    }

    peticion.subscribe(() => {
      this.guardando = false;
      Swal.fire({
        title: 'Cuenta de Proveedor',
        text: 'Se procesó correctamente',
        icon: 'success'
      });
      this.router.navigate(['/cuentas-proveedor']);
    },
    (err) => {
      this.guardando = false;
      Swal.fire({
        title: 'Cuenta de Proveedor',
        text: (err.error && err.error.message) || 'Error al procesar la operacion',
        icon: 'error'
      });
    });
  }
}
