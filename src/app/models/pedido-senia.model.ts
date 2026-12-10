/** Un pedido con seña que todavia no se retiro, tal como lo lista /pedidos/seniasSinRetirar. */
export interface PedidoSeniaModel {
  id: number;
  fecha: string;
  clienteId: number;
  cliente: string;
  senia: number;
  total: number;
  medioPago: string;
  /** Titulos del pedido separados por coma. */
  libros: string;
}
