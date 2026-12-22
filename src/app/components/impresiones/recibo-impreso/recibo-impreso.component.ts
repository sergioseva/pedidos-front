import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RemitoModel } from '../../../models/remito.model';
import { ReciboModel } from '../../../models/recibo.model';
import { RemitosService } from '../../../providers/remitos.service';
import { PrintRemitoService } from '../../../providers/print-remito.service';
import { ConfiguracionRemitoService } from '../../../providers/configuracion-remito.service';

/**
 * Recibo de un pago de una liquidacion de consignacion. Se imprime por el remito de venta al que
 * pertenece, que es lo que el operador tiene a mano, y el numero de recibo: el comercio puede
 * pagar en partes y cada pago lleva su propio recibo. Los recibos vienen con el remito.
 */
@Component({
  selector: 'app-recibo-impreso',
  templateUrl: './recibo-impreso.component.html',
  styleUrls: ['./recibo-impreso.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ReciboImpresoComponent implements OnInit {
  remitoId: number;
  reciboId: number;
  remito: RemitoModel;
  recibo: ReciboModel;
  remitente: string;

  private remitoLoaded = false;
  private configLoaded = false;

  constructor(route: ActivatedRoute,
              private remitosService: RemitosService,
              private printService: PrintRemitoService,
              private configuracionRemitoService: ConfiguracionRemitoService) {
    this.remitoId = route.snapshot.params['remitoId'];
    const reciboId = route.snapshot.params['reciboId'];
    this.reciboId = reciboId != null ? Number(reciboId) : null;

    this.remitosService.getRemito(this.remitoId).subscribe(
      (remito: RemitoModel) => {
        this.remito = remito;
        this.recibo = this.elegirRecibo(remito && remito.recibos || []);
        this.remitoLoaded = true;
        this.checkDataReady();
      },
      () => {
        this.remitoLoaded = true;
        this.checkDataReady();
      });

    this.configuracionRemitoService.getConfiguracion().subscribe(
      config => {
        this.remitente = config.remitente;
        this.configLoaded = true;
        this.checkDataReady();
      },
      () => {
        this.remitente = '';
        this.configLoaded = true;
        this.checkDataReady();
      });
  }

  ngOnInit() {
  }

  get comercio(): string {
    return this.remito && this.remito.re_comercio_cm ? this.remito.re_comercio_cm.descripcion : '';
  }

  get totalTapa(): number {
    return (this.remito && this.remito.items || [])
      .reduce((acc, i) => acc + i.ri_cantidad * (i.ri_precio || 0), 0);
  }

  get comision(): number {
    return this.remito && this.remito.re_comision ? this.remito.re_comision : 0;
  }

  get montoComision(): number {
    return this.totalTapa * this.comision / 100;
  }

  get descuento(): number {
    return this.remito && this.remito.re_descuento ? this.remito.re_descuento : 0;
  }

  /** Lo que el comercio debe por todo el remito: tapa menos comision menos descuento. */
  get netoRemito(): number {
    return Math.max(0, this.totalTapa * (100 - this.comision) / 100 - this.descuento);
  }

  /** El monto que vale es el del recibo: es el que se firmo. */
  get montoNeto(): number {
    if (this.recibo && this.recibo.rc_monto != null) {
      return this.recibo.rc_monto;
    }
    return this.netoRemito;
  }

  /** Lo pagado con recibos anteriores a este. */
  get pagadoAntes(): number {
    if (!this.recibo || !this.remito) {
      return 0;
    }
    return (this.remito.recibos || [])
      .filter(r => r.rc_recibo_k < this.recibo.rc_recibo_k)
      .reduce((acc, r) => acc + (r.rc_monto || 0), 0);
  }

  /** Lo que el comercio sigue debiendo despues de este pago. */
  get saldoPendiente(): number {
    const saldo = this.netoRemito - this.pagadoAntes - this.montoNeto;
    return saldo > 0.005 ? saldo : 0;
  }

  /**
   * Un pago parcial lo dice y muestra la cuenta (lo anterior y lo que queda). Un pago unico por
   * el total se imprime igual que siempre.
   */
  get esPagoParcial(): boolean {
    return this.pagadoAntes > 0.005 || this.saldoPendiente > 0;
  }

  private elegirRecibo(recibos: ReciboModel[]): ReciboModel {
    if (this.reciboId != null) {
      return recibos.find(r => r.rc_recibo_k === this.reciboId) || null;
    }
    return recibos.length ? recibos[recibos.length - 1] : null;
  }

  formatPrecio(value: number): string {
    return '$ ' + Intl.NumberFormat('es-AR', {maximumFractionDigits: 0}).format(value || 0);
  }

  private checkDataReady() {
    if (this.remitoLoaded && this.configLoaded) {
      this.printService.onDataReady();
    }
  }
}
