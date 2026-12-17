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
  /** Los libros con su precio: la venta que retira el pedido los carga solos. */
  items?: { isbn: string; libro: string; autor: string; editorial: string; cantidad: number; precio: number }[];
}
