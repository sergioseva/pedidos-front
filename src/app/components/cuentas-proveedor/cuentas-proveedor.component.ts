import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CuentaProveedorService } from 'src/app/providers/cuenta-proveedor.service';
import { CuentaProveedorModel } from 'src/app/models/cuenta-proveedor.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-cuentas-proveedor',
  templateUrl: './cuentas-proveedor.component.html',
  styleUrls: ['./cuentas-proveedor.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CuentasProveedorComponent implements OnInit {
  cuentas: CuentaProveedorModel[];

  constructor(private cuentaProveedorService: CuentaProveedorService) { }

  ngOnInit() {
    this.cargarCuentas();
  }

  cargarCuentas() {
    this.cuentaProveedorService.getCuentasProveedor().subscribe(
      (cuentas: CuentaProveedorModel[]) => {
        this.cuentas = cuentas;
      }
    );
  }

  borrarCuenta(cuenta: CuentaProveedorModel, i: number) {
    const nombre = cuenta.distribuidora ? cuenta.distribuidora.descripcion : 'esta cuenta';
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar la cuenta de ${nombre}`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.cuentaProveedorService.deleteCuentaProveedor(cuenta.id).subscribe(
          () => { this.cuentas.splice(i, 1); },
          () => {
            Swal.fire({
              title: 'Cuenta de Proveedor',
              // Una cuenta con remitos no se puede borrar: la FK lo impide, y esta bien que asi sea.
              text: 'Error al procesar la operacion. Verifique que la cuenta no tenga remitos asociados.',
              icon: 'error'
            });
          }
        );
      }
    });
  }
}
