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
 * Lo que entro por un medio de pago en el periodo: ventas de mostrador, cobros de comercios en
 * consignacion y lo cargado a mano.
 */
export class ResumenCajaModel {
  medioPago: string;
  ventas: number;
  consignacion: number;
  socios: number;
  manual: number;
  total: number;
}

export const ORIGEN_VENTA = 'VENTA';
export const ORIGEN_CONSIGNACION = 'CONSIGNACION';
export const ORIGEN_SOCIO = 'SOCIO';
export const ORIGEN_MANUAL = 'MANUAL';

const ETIQUETAS_ORIGEN: { [key: string]: string } = {
  [ORIGEN_VENTA]: 'Venta',
  [ORIGEN_CONSIGNACION]: 'Cobro consignacion',
  [ORIGEN_SOCIO]: 'Socio',
  [ORIGEN_MANUAL]: 'Manual'
};

export function etiquetaOrigenCaja(origen: string): string {
  return ETIQUETAS_ORIGEN[origen] || origen || '';
}

/** Un movimiento concreto (venta, cobro de consignacion o manual) detras del resumen de Caja. */
export class DetalleCajaModel {
  origen: string;
  fecha: string;
  medioPago: string;
  descripcion: string;
  monto: number;
}
