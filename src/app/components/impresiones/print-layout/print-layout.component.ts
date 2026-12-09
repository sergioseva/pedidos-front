import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ConfigService } from '../../../providers/config.service';
import { ConfiguracionService } from '../../../providers/configuracion.service';
import { PrintRemitoService } from '../../../providers/print-remito.service';

@Component({
  selector: 'app-print-layout',
  templateUrl: './print-layout.component.html',
  styleUrls: ['./print-layout.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PrintLayoutComponent implements OnInit {

  nombre: string;
  direccion: string;
  telefono: string;
  logoUrl: string;
  showLogo: boolean = false;
  /** El pie ("esta nota es requisito para retirar") solo corresponde a la nota de pedido. */
  isPedido = false;
  private seccion = 'pedido';

  constructor(private config: ConfigService,
              private router: Router,
              private configuracionService: ConfiguracionService,
              private printService: PrintRemitoService) {
    this.nombre = config.nombre;
    this.direccion = config.direccion;
    this.telefono = config.telefono;
    // Set logo URL immediately so the browser starts loading it
    this.logoUrl = this.configuracionService.getLogoUrl();
  }

  ngOnInit() {
    // El encabezado se decide por la ruta del outlet de impresion. Sin el caso del recibo,
    // caia en el default y se imprimia un recibo de pago titulado "NOTA DE PEDIDO".
    const url = this.router.url;
    if (url.indexOf('printpendientesfacturar') !== -1) {
      this.seccion = 'pendientesfacturar';
    } else if (url.indexOf('printestadocuenta') !== -1) {
      this.seccion = 'estadocuenta';
    } else if (url.indexOf('printrecibo') !== -1) {
      this.seccion = 'recibo';
    } else if (url.indexOf('printremito') !== -1) {
      this.seccion = 'remito';
    } else {
      this.seccion = 'pedido';
      this.isPedido = true;
    }
    this.configuracionService.getConfiguracion().subscribe(
      c => {
        if (c.nombre) { this.nombre = c.nombre; }
        if (c.direccion) { this.direccion = c.direccion; }
        if (c.telefono) { this.telefono = c.telefono; }
        this.showLogo = c.hasLogo;
      }
    );
  }

  /**
   * El remito de venta se completa recien cuando `RemitoImpresoComponent` carga el remito,
   * despues de este `ngOnInit`: por eso es un getter y no un valor fijado una sola vez.
   */
  get titulo(): string {
    switch (this.seccion) {
      case 'estadocuenta': return 'DETALLE DE CONSIGNACION';
      case 'pendientesfacturar': return 'PENDIENTES DE FACTURAR';
      case 'recibo': return 'RECIBO DE PAGO';
      case 'remito': return this.printService.tituloRemito || 'REMITO';
      default: return 'NOTA DE PEDIDO';
    }
  }

  onLogoError() {
    this.showLogo = false;
  }

}
