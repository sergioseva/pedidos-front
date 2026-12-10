export const TIPO_INGRESO = 'INGRESO';
export const TIPO_EGRESO = 'EGRESO';

export const TIPOS_MOVIMIENTO_CAJA: { valor: string; etiqueta: string }[] = [
  { valor: TIPO_INGRESO, etiqueta: 'Ingreso' },
  { valor: TIPO_EGRESO, etiqueta: 'Egreso' }
];

export function etiquetaTipoMovimientoCaja(tipo: string): string {
  const encontrado = TIPOS_MOVIMIENTO_CAJA.find(t => t.valor === tipo);
  return encontrado ? encontrado.etiqueta : (tipo || '');
}

/**
 * Un movimiento de caja cargado a mano (no una venta: esas se calculan solas). El monto llega
 * del backend ya con el signo puesto, igual que MovimientoSocioModel.
 */
export class MovimientoCajaModel {
  id: number;
  fecha: string;
  medioPago: string;
  tipo: string;
  monto: number;
  detalle: string;
}

/**
 * Lo que entro y lo que salio por un medio de pago en el periodo: ventas de mostrador, cobros de
 * comercios en consignacion, retiros/aportes de socios, lo cargado a mano, facturas pagadas y
 * gastos. facturas y gastos ya vienen negativos (es plata que salio), igual que manual/socios cuando son un egreso.
 */
export class ResumenCajaModel {
  medioPago: string;
  /** Lo que entro con las ventas: el ticket menos la seña del pedido que retiraron (esa va en senias). */
  ventas: number;
  /** Señas de pedidos cobradas por este medio, el dia del pedido. */
  senias: number;
  consignacion: number;
  socios: number;
  manual: number;
  facturas: number;
  /** Negativo, igual que facturas: lo gastado por este medio (sin los gastos que genera una factura). */
  gastos: number;
  total: number;
}

export const ORIGEN_VENTA = 'VENTA';
export const ORIGEN_CONSIGNACION = 'CONSIGNACION';
export const ORIGEN_SOCIO = 'SOCIO';
export const ORIGEN_MANUAL = 'MANUAL';
export const ORIGEN_FACTURA = 'FACTURA';
export const ORIGEN_GASTO = 'GASTO';
export const ORIGEN_SENIA = 'SENIA';

const ETIQUETAS_ORIGEN: { [key: string]: string } = {
  [ORIGEN_VENTA]: 'Venta',
  [ORIGEN_CONSIGNACION]: 'Cobro consignacion',
  [ORIGEN_SOCIO]: 'Socio',
  [ORIGEN_MANUAL]: 'Manual',
  [ORIGEN_FACTURA]: 'Factura',
  [ORIGEN_GASTO]: 'Gasto',
  [ORIGEN_SENIA]: 'Seña de pedido'
};

export function etiquetaOrigenCaja(origen: string): string {
  return ETIQUETAS_ORIGEN[origen] || origen || '';
}

/** Un movimiento concreto (venta, cobro de consignacion o manual) detras del resumen de Caja. */
export class DetalleCajaModel {
  origen: string;
  fecha: string;
  /** Null solo en un GASTO viejo, cargado antes de que se pidiera el medio. */
  medioPago: string;
  descripcion: string;
  monto: number;
  /**
   * Id del documento de origen (Venta, el remito de venta de la consignacion, MovimientoSocio,
   * MovimientoCaja o Factura), para poder abrir su detalle completo. Null si alguna vez llega un
   * origen que esta pantalla todavia no sabe resolver.
   */
  origenId?: number;
}
