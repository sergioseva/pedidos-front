import { SaldoCuentaModel } from './saldo-caja.model';

/**
 * El resultado (ganancia) de un mes. Nunca se guarda: se calcula siempre a partir de Venta,
 * Remito y Gasto. Los retiros y aportes de socios no entran aca.
 */
export class ResultadoMensualModel {
  mes: string;
  ventasMostrador: number;
  ingresoComercioConsignacion: number;
  margenProveedorConsignacion: number;
  gastos: number;
  resultadoNeto: number;
  /** Ausente si el backend todavia no se actualizo. */
  posicion?: PosicionModel;
}

/** Cuanta plata tiene que haber al terminar el mes y donde esta: una foto, no lo que paso en el mes. */
export class PosicionModel {
  cuentas: SaldoCuentaModel[];
  desde: string;
  conPuntoDePartida: boolean;
  /** Negativo: plata del negocio que tiene el socio. */
  socios: { socio: string; saldo: number }[];
  /** En dolares, los del ultimo cierre: no entran en ningun total. */
  dolares: number;
  dolaresMes: string;
  cajaTotal: number;
  facturasPendientes: number;
  /** Vendido de proveedores que todavia no facturaron: se debe igual que una factura. */
  sinFacturar: number;
  gananciaTotal: number;
}
