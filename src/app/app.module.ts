import { BrowserModule } from '@angular/platform-browser';
import { NgModule, APP_INITIALIZER, ErrorHandler } from '@angular/core';
import * as Sentry from '@sentry/angular';

import { AppComponent } from './app.component';
import { NavbarComponent } from './components/shared/navbar/navbar.component';
import { CopiarLinkComponent } from './components/shared/copiar-link/copiar-link.component';
import { ClientesComponent } from './components/clientes/clientes.component';
import { HomeComponent } from './components/home/home.component';


//routes
import { RouterModule, RouteReuseStrategy } from '@angular/router';
import { MenuReuseStrategy } from './services/menu-reuse.strategy';
import { ROUTES } from './app.routes';

import { HttpClient, provideHttpClient, withInterceptorsFromDi, withJsonpSupport, withXhr } from '@angular/common/http';
import { PedidosComponent } from './components/pedidos/pedidos.component';
import { PedidoLibrosPipe } from './pipes/pedido-libros.pipe';

//locale
import { registerLocaleData, DatePipe } from '@angular/common';
import localeAr from '@angular/common/locales/es-AR';
registerLocaleData(localeAr);
//pagination
import { PaginationModule } from 'ngx-bootstrap/pagination';
import { ModalModule } from 'ngx-bootstrap/modal';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RegistroComponent } from './components/registro/registro.component';
import { LoginComponent } from './components/login/login.component';
import { from, of, Observable, ObservableInput } from 'rxjs';
import { ClienteComponent } from './components/cliente/cliente/cliente.component';
import { LibrosComponent } from './components/libros/libros.component';
import { LibroImagenPipe } from './pipes/libro-imagen.pipe';
import { PedidoComponent } from './components/pedido/pedido.component';
import { VentaComponent } from './components/venta/venta.component';
import { VentasComponent } from './components/ventas/ventas.component';
import { ConfigService } from './providers/config.service';
import { catchError, map } from 'rxjs/operators';
import { PedidoItemComponent } from './components/pedido-item/pedido-item.component';
import { NgSelectModule } from '@ng-select/ng-select';
import { DisableControlDirective } from './directives/disable-control.directive';
import { TablaMovilDirective } from './directives/tabla-movil.directive';
import { PrintLayoutComponent } from './components/impresiones/print-layout/print-layout.component';
import { PedidoImpresoComponent } from './components/impresiones/pedido-impreso/pedido-impreso.component';
import { PedidoDistribuidoraComponent } from './components/pedido-distribuidora/pedido-distribuidora.component';
import { ImportarCatalogoComponent } from './components/importar-catalogo/importar-catalogo.component';
import { RemitoComponent } from './components/remito/remito.component';
import { RemitosComponent } from './components/remitos/remitos.component';
import { RemitoItemComponent } from './components/remito-item/remito-item.component';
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

export function load(http: HttpClient, config: ConfigService): (() => Promise<boolean>) {
  return (): Promise<boolean> => {
    return new Promise<boolean>((resolve: (a: boolean) => void): void => {
       http.get('./config.json')
         .pipe(
           map((x: ConfigService) => {
             config.baseUrl = x.baseUrl;
             config.nombre = x.nombre;
             config.direccion = x.direccion;
             config.telefono = x.telefono;
             console.log(`config.json leido`);
             console.log(`apuntando a ${config.baseUrl}`);
             console.log(`leido nombre ${config.nombre}`);
             resolve(true);
           }),
           catchError((x: { status: number }, caught: Observable<void>): ObservableInput<{}> => {
             config.baseUrl = '/api';
             config.nombre = 'Libros Mario';
             config.direccion = '3 de Caballeria 761 - Gualeguaychu';
             config.telefono = 'Telefono: 425900';
             console.warn(`config.json no encontrado, usando fallback`);
             console.log(`apuntando a ${config.baseUrl}`);
             if (x.status !== 404) {
               resolve(false);
             }
             resolve(true);
             return of({});
           })
         ).subscribe();
    });
  };
}

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    CopiarLinkComponent,
    ClientesComponent,
    HomeComponent,
    PedidosComponent,
    PedidoLibrosPipe,
    RegistroComponent,
    LoginComponent,
    ClienteComponent,
    LibrosComponent,
    LibroImagenPipe,
    PedidoComponent,
    VentaComponent,
    VentasComponent,
    PedidoItemComponent,
    DisableControlDirective,
    TablaMovilDirective,
    PrintLayoutComponent,
    PedidoImpresoComponent,
    PedidoDistribuidoraComponent,
    ImportarCatalogoComponent,
    RemitoComponent,
    RemitosComponent,
    RemitoItemComponent,
    RemitoImpresoComponent,
    DistribuidorasComponent,
    DistribuidoraComponent,
    ConfiguracionRemitoComponent,
    ConfiguracionComponent,
    UsuariosComponent,
    UsuarioComponent,
    ConsultaPedidosDistribuidoraComponent,
    ComerciosComponent,
    ComercioComponent,
    EstadoCuentaConsignacionComponent,
    ReciboImpresoComponent,
    EstadoCuentaImpresoComponent,
    PendientesFacturarImpresoComponent,
    CuentasProveedorComponent,
    CuentaProveedorComponent,
    GastosComponent,
    GastoComponent,
    SociosComponent,
    MovimientoSocioComponent,
    ResultadoMensualComponent,
    CierreCajaComponent,
    FacturasProveedorComponent,
    FacturasPendientesComponent,
    CajaComponent,
  ],

  imports: [
    BrowserModule,
    RouterModule.forRoot(ROUTES, { onSameUrlNavigation: 'reload' }),
    PaginationModule,
    ModalModule,
    FormsModule,
    ReactiveFormsModule,
    NgSelectModule
  ],

  providers: [DatePipe,
    { provide: RouteReuseStrategy, useExisting: MenuReuseStrategy },
    // Reemplaza a HttpClientModule/HttpClientJsonpModule (deprecados en Angular 18), con el mismo
    // comportamiento: interceptores registrados por DI y soporte JSONP.
    provideHttpClient(withXhr(), withInterceptorsFromDi(), withJsonpSupport()),
    {
      provide: APP_INITIALIZER,
      useFactory: load,
      deps: [
        HttpClient,
        ConfigService
      ],
      multi: true
    },
    {
      provide: ErrorHandler,
      useValue: Sentry.createErrorHandler({ showDialog: false })
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
