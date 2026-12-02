import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { FacturaService } from '../../providers/factura.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { FacturaModel } from '../../models/factura.model';
import { CuentaProveedorModel, etiquetaCuentaProveedor } from '../../models/cuenta-proveedor.model';

@Component({
  selector: 'app-facturas-proveedor',
  templateUrl: './facturas-proveedor.component.html',
  styleUrls: ['./facturas-proveedor.component.css']
})
export class FacturasProveedorComponent implements OnInit {
  facturas: FacturaModel[] = [];
  cuentas: (CuentaProveedorModel & { descripcion: string })[] = [];
  cuentaFiltro: CuentaProveedorModel = null;
  loading = false;
  error = false;
  errMessage: string;

  showNuevaFactura = false;
  guardando = false;
  nueva = { cuentaProveedorId: null, numero: '', fecha: '', vencimiento: '', monto: null };

  constructor(private facturaService: FacturaService,
              private cuentaProveedorService: CuentaProveedorService,
              private datePipe: DatePipe) { }

  ngOnInit() {
    this.cuentaProveedorService.getCuentasProveedor().subscribe((cuentas: CuentaProveedorModel[]) => {
      this.cuentas = cuentas.map((c: any) => ({ ...c, descripcion: etiquetaCuentaProveedor(c) }));
    });
    this.cargar();
  }

  cargar() {
    this.loading = true;
    this.facturaService.buscar(this.cuentaFiltro ? this.cuentaFiltro.id : null).subscribe(
      (facturas) => {
        this.facturas = facturas;
        this.loading = false;
        this.error = false;
      },
      (err) => {
        this.loading = false;
        this.error = true;
        this.errMessage = (err.error && err.error.message) || 'Error al consultar las facturas';
      });
  }

  toggleNuevaFactura() {
    this.showNuevaFactura = !this.showNuevaFactura;
    if (this.showNuevaFactura) {
      this.nueva = {
        cuentaProveedorId: this.cuentaFiltro ? this.cuentaFiltro.id : null,
        numero: '', fecha: this.datePipe.transform(new Date(), 'yyyy-MM-dd'), vencimiento: '', monto: null
      };
    }
  }

  guardarFactura() {
    if (!this.nueva.cuentaProveedorId || !this.nueva.numero || !this.nueva.monto || this.nueva.monto <= 0 || this.guardando) {
      return;
    }
    this.guardando = true;
    this.facturaService.crearFactura(this.nueva as any).subscribe(
      () => {
        this.guardando = false;
        this.showNuevaFactura = false;
        this.cargar();
      },
      (err) => {
        this.guardando = false;
        Swal.fire({
          title: 'Factura',
          text: (err.error && err.error.message) || 'Error al guardar la factura',
          icon: 'error'
        });
      });
  }

  marcarPagada(factura: FacturaModel) {
    Swal.fire({
      title: 'Marcar como pagada',
      input: 'date',
      inputValue: this.datePipe.transform(new Date(), 'yyyy-MM-dd'),
      showCancelButton: true,
      confirmButtonText: 'Confirmar'
    }).then(resp => {
      if (resp.value) {
        this.facturaService.marcarPagada(factura.id, resp.value).subscribe(
          () => this.cargar(),
          () => Swal.fire({ title: 'Factura', text: 'Error al registrar el pago', icon: 'error' })
        );
      }
    });
  }

  borrarFactura(factura: FacturaModel) {
    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea borrar la factura "${factura.numero}"`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then(resp => {
      if (resp.value) {
        this.facturaService.deleteFactura(factura.id).subscribe(
          () => this.cargar(),
          (err) => {
            Swal.fire({
              title: 'Factura',
              // El backend la rechaza si ya tiene libros asignados: borrarla perderia la asignacion.
              text: (err.error && err.error.message) || 'Error al borrar la factura',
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
