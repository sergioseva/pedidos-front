import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { HomeComponent } from './components/home/home.component';
import { ClientesComponent } from './components/clientes/clientes.component';
import { PedidosComponent } from './components/pedidos/pedidos.component';
import { RegistroComponent } from './components/registro/registro.component';
import { LoginComponent } from './components/login/login.component';
import { AuthGuard } from './guards/auth.guard';
import { ClienteComponent } from './components/cliente/cliente/cliente.component';
import { LibrosComponent } from './components/libros/libros.component';
import { PedidoComponent } from './components/pedido/pedido.component';
import { PrintLayoutComponent } from './components/impresiones/print-layout/print-layout.component';
import { PedidoImpresoComponent } from './components/impresiones/pedido-impreso/pedido-impreso.component';
import { PedidoDistribuidoraComponent } from './components/pedido-distribuidora/pedido-distribuidora.component';
import { ImportarCatalogoComponent } from './components/importar-catalogo/importar-catalogo.component';
import { RemitoComponent } from './components/remito/remito.component';
import { RemitosComponent } from './components/remitos/remitos.component';
import { RemitoImpresoComponent } from './components/impresiones/remito-impreso/remito-impreso.component';
import { ReciboImpresoComponent } from './components/impresiones/recibo-impreso/recibo-impreso.component';
import { EstadoCuentaImpresoComponent } from './components/impresiones/estado-cuenta-impreso/estado-cuenta-impreso.component';
import { PendientesFacturarImpresoComponent } from
  './components/impresiones/pendientes-facturar-impreso/pendientes-facturar-impreso.component';
import { DistribuidorasComponent } from './components/distribuidoras/distribuidoras.component';
import { DistribuidoraComponent } from './components/distribuidora/distribuidora.component';
import { ConfiguracionRemitoComponent } from './components/configuracion-remito/configuracion-remito.component';
import { ConfiguracionComponent } from './components/configuracion/configuracion.component';
import { UsuariosComponent } from './components/usuarios/usuarios.component';
import { UsuarioComponent } from './components/usuario/usuario.component';
import { AdminGuard } from './guards/admin.guard';
import { ContabilidadGuard } from './guards/contabilidad.guard';
import { VentaComponent } from './components/venta/venta.component';
import { VentasComponent } from './components/ventas/ventas.component';
import { ConsultaPedidosDistribuidoraComponent } from './components/consulta-pedidos-distribuidora/consulta-pedidos-distribuidora.component';
import { ComerciosComponent } from './components/comercios/comercios.component';
import { ComercioComponent } from './components/comercio/comercio.component';
import { EstadoCuentaConsignacionComponent } from './components/estado-cuenta-consignacion/estado-cuenta-consignacion.component';
import { CuentasProveedorComponent } from './components/cuentas-proveedor/cuentas-proveedor.component';
import { CuentaProveedorComponent } from './components/cuenta-proveedor/cuenta-proveedor.component';
import { GastosComponent } from './components/gastos/gastos.component';
import { GastoComponent } from './components/gasto/gasto.component';
import { SociosComponent } from './components/socios/socios.component';
import { MovimientoSocioComponent } from './components/movimiento-socio/movimiento-socio.component';
import { ResultadoMensualComponent } from './components/resultado-mensual/resultado-mensual.component';
import { CierreCajaComponent } from './components/cierre-caja/cierre-caja.component';
import { FacturasProveedorComponent } from './components/facturas-proveedor/facturas-proveedor.component';
import { FacturasPendientesComponent } from './components/facturas-pendientes/facturas-pendientes.component';
import { CajaComponent } from './components/caja/caja.component';
import { confirmarReinicioGuard } from './services/menu-reuse.strategy';
import { TIPO_CONSIGNACION, TIPO_DEVOLUCION } from './models/remito.model';


// `formulario`: tocar su propio menu no la reinicia, para no perder lo que se esta cargando.
export const ROUTES: Routes = [
    { path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
    { path: 'libros', component: LibrosComponent, canActivate: [AuthGuard] },
    { path: 'clientes', component: ClientesComponent, canActivate: [AuthGuard] },
    { path: 'cliente/:id', component: ClienteComponent, canActivate: [AuthGuard] },
    { path: 'clientes/:page', component: ClientesComponent, canActivate: [AuthGuard] },
    { path: 'pedidos', component: PedidosComponent, canActivate: [AuthGuard] },
    { path: 'pedidosdistribuidora', component: PedidoDistribuidoraComponent, canActivate: [AuthGuard], data: { formulario: true } },
    { path: 'consultapedidosdistribuidora', component: ConsultaPedidosDistribuidoraComponent, canActivate: [AuthGuard] },
    { path: 'importarcatalogo', component: ImportarCatalogoComponent, canActivate: [AuthGuard], data: { formulario: true } },
    { path: 'pedido', component: PedidoComponent, canActivate: [AuthGuard], data: { formulario: true } },
    // Anyone at the counter can ring up a sale; only admins may read the money back.
    { path: 'venta', component: VentaComponent, canActivate: [AuthGuard], data: { formulario: true } },
    // Cualquier usuario: un empleado consulta el historial (solo lectura, sin totales ni datos contables).
    { path: 'ventas', component: VentasComponent, canActivate: [AuthGuard] },
    // Los dos tipos de remito comparten componente; `data.tipo` decide destinatario, textos e impresion.
    { path: 'remito', component: RemitoComponent, canActivate: [AuthGuard], data: { tipo: TIPO_DEVOLUCION, formulario: true } },
    { path: 'remitos', component: RemitosComponent, canActivate: [AuthGuard], data: { tipo: TIPO_DEVOLUCION } },
    { path: 'remito-consignacion', component: RemitoComponent, canActivate: [AuthGuard], data: { tipo: TIPO_CONSIGNACION, formulario: true } },
    { path: 'remitos-consignacion', component: RemitosComponent, canActivate: [AuthGuard], data: { tipo: TIPO_CONSIGNACION } },
    // 'always': sin esto Angular no consulta el guard cuando solo cambian los parametros de la URL.
    { path: 'consignaciones-actuales', component: EstadoCuentaConsignacionComponent, canActivate: [AuthGuard],
      canDeactivate: [confirmarReinicioGuard], runGuardsAndResolvers: 'always' },
    // Menu de Contabilidad: un admin o un contable, via ContabilidadGuard (no AdminGuard).
    { path: 'caja', component: CajaComponent, canActivate: [ContabilidadGuard] },
    // Gastos reales del negocio: mismo nivel de sensibilidad que los reportes de ventas.
    { path: 'gastos', component: GastosComponent, canActivate: [ContabilidadGuard] },
    { path: 'gasto/:id', component: GastoComponent, canActivate: [ContabilidadGuard] },
    { path: 'socios', component: SociosComponent, canActivate: [ContabilidadGuard] },
    { path: 'movimiento-socio', component: MovimientoSocioComponent, canActivate: [ContabilidadGuard] },
    { path: 'resultado-mensual', component: ResultadoMensualComponent, canActivate: [ContabilidadGuard] },
    { path: 'cierre-caja', component: CierreCajaComponent, canActivate: [ContabilidadGuard], data: { formulario: true } },
    // Facturas y Pendientes de Facturar quedan afuera de ContabilidadGuard a proposito: cargar una
    // factura y asignarle lo pendiente es parte del trabajo normal de cualquier usuario, no solo
    // de un admin o un contable.
    { path: 'facturas-proveedor', component: FacturasProveedorComponent, canActivate: [AuthGuard] },
    { path: 'facturas-pendientes', component: FacturasPendientesComponent, canActivate: [AuthGuard] },
    // Menu de Configuracion: admin solo, ContabilidadGuard no alcanza para estas.
    { path: 'distribuidoras', component: DistribuidorasComponent, canActivate: [AdminGuard] },
    { path: 'distribuidora/:id', component: DistribuidoraComponent, canActivate: [AdminGuard] },
    { path: 'comercios', component: ComerciosComponent, canActivate: [AdminGuard] },
    { path: 'comercio/:id', component: ComercioComponent, canActivate: [AdminGuard] },
    { path: 'cuentas-proveedor', component: CuentasProveedorComponent, canActivate: [AdminGuard] },
    { path: 'cuenta-proveedor/:id', component: CuentaProveedorComponent, canActivate: [AdminGuard] },
    { path: 'configuracion-remito', component: ConfiguracionRemitoComponent, canActivate: [AuthGuard], data: { formulario: true } },
    { path: 'configuracion', component: ConfiguracionComponent, canActivate: [AdminGuard], data: { formulario: true } },
    { path: 'usuarios', component: UsuariosComponent, canActivate: [AdminGuard] },
    { path: 'usuario/:id', component: UsuarioComponent, canActivate: [AdminGuard] },
    { path: 'registro', component: RegistroComponent },
    { path: 'login', component: LoginComponent },
    { path: 'print', outlet: 'print', component: PrintLayoutComponent,
            children: [
                        { path: 'printpedido/:pedidoId', component: PedidoImpresoComponent },
                        { path: 'printremito/:remitoId', component: RemitoImpresoComponent },
                        { path: 'printrecibo/:remitoId', component: ReciboImpresoComponent },
                        { path: 'printrecibo/:remitoId/:reciboId', component: ReciboImpresoComponent },
                        { path: 'printestadocuenta/:comercioId', component: EstadoCuentaImpresoComponent },
                        { path: 'printpendientesfacturar', component: PendientesFacturarImpresoComponent }
            ]
    },
    { path: '**', component: HomeComponent },


];
