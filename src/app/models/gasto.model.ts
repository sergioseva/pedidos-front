/** Categorias fijas: el desplegable de la pantalla no admite texto libre, el backend tampoco. */
export const CATEGORIA_SUELDOS = 'SUELDOS';
export const CATEGORIA_ALQUILER = 'ALQUILER';
export const CATEGORIA_IMPUESTOS = 'IMPUESTOS';
export const CATEGORIA_SERVICIOS = 'SERVICIOS';
export const CATEGORIA_INSUMOS = 'INSUMOS';
export const CATEGORIA_FLETES = 'FLETES';
export const CATEGORIA_MERCADERIA = 'MERCADERIA';
export const CATEGORIA_OTROS = 'OTROS';

export const CATEGORIAS_GASTO: { valor: string; etiqueta: string }[] = [
  { valor: CATEGORIA_SUELDOS, etiqueta: 'Sueldos' },
  { valor: CATEGORIA_ALQUILER, etiqueta: 'Alquiler' },
  { valor: CATEGORIA_IMPUESTOS, etiqueta: 'Impuestos' },
  { valor: CATEGORIA_SERVICIOS, etiqueta: 'Servicios' },
  { valor: CATEGORIA_INSUMOS, etiqueta: 'Insumos' },
  { valor: CATEGORIA_FLETES, etiqueta: 'Fletes' },
  { valor: CATEGORIA_MERCADERIA, etiqueta: 'Mercadería' },
  { valor: CATEGORIA_OTROS, etiqueta: 'Otros' }
];

/** Nombre para mostrar de una categoria; '' si no matchea ninguna conocida. */
export function etiquetaCategoria(categoria: string): string {
  const encontrada = CATEGORIAS_GASTO.find(c => c.valor === categoria);
  return encontrada ? encontrada.etiqueta : (categoria || '');
}

/** Un gasto real del negocio. Nunca un retiro personal de un socio: eso va aparte. */
export class GastoModel {
  id: number;
  fecha: Date;
  categoria: string;
  monto: number;
  detalle: string;
  recurrente = false;
  /**
   * De donde salio la plata (uno de MEDIOS_PAGO): es lo que descuenta el gasto de esa cuenta en
   * Caja. Obligatorio al cargar; null solo en gastos viejos (anteriores a que se pidiera) y en los
   * que genera el pago de una factura.
   */
  medioPago: string = null;
  /**
   * La factura cuyo pago genero este gasto, o null si se cargo a mano. Esos no llevan medio: el
   * pago ya sale de Caja como factura pagada, con el medio de la factura.
   */
  facturaId?: number;
}
