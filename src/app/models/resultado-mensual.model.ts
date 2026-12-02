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
}
