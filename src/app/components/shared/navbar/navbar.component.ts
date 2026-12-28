import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, HostListener } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ConfiguracionService } from '../../../providers/configuracion.service';
import { DESDE_MENU } from '../../../services/menu-reuse.strategy';
import { Observable, Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

export interface ItemMenu {
  nombre: string;
  ruta: string;
}

/** Quien ve el grupo: todos, solo admin y contable, o solo admin. Se decide en el template. */
export type AccesoMenu = 'todos' | 'contabilidad' | 'admin';

export interface GrupoMenu {
  nombre: string;
  /** Trazos de un icono de linea en un viewBox de 24x24. */
  icono: string;
  acceso: AccesoMenu;
  items: ItemMenu[];
}

/** Ancho de ventana por debajo del cual el menu arranca angosto si nunca se eligio otra cosa. */
export const ANCHO_MENU_ANGOSTO = 1400;
/** El mismo corte que styles.css y app.component.css. */
export const PANTALLA_CHICA = 'screen and (max-width: 767px)';
const CLAVE_COLAPSADO = 'menuColapsado';
const CLAVE_GRUPOS = 'menuGruposAbiertos';

export const GRUPOS_MENU: GrupoMenu[] = [
  {
    nombre: 'Ventas', acceso: 'todos', icono: 'M3 4h2l2.4 11h10.2L20 8H6.2M9 20h.01M17 20h.01',
    items: [
      { nombre: 'Registrar venta', ruta: 'venta' },
      { nombre: 'Consulta de ventas', ruta: 'ventas' },
      { nombre: 'Resumen de cuenta por distribuidor', ruta: 'facturas-pendientes' },
      { nombre: 'Facturas', ruta: 'facturas-proveedor' }
    ]
  },
  {
    nombre: 'Pedidos', acceso: 'todos', icono: 'M9 3h6v3H9zM7 4.5H5V21h14V4.5h-2M9 12h6M9 16h4',
    items: [
      { nombre: 'Nuevo pedido', ruta: 'libros' },
      { nombre: 'Consultar pedidos', ruta: 'pedidos' },
      { nombre: 'Pedido a distribuidora', ruta: 'pedidosdistribuidora' },
      { nombre: 'Pedidos a distribuidoras', ruta: 'consultapedidosdistribuidora' },
      { nombre: 'Clientes', ruta: 'clientes' }
    ]
  },
  {
    nombre: 'Consignación', acceso: 'todos', icono: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
    items: [
      { nombre: 'Nuevo remito', ruta: 'remito-consignacion' },
      { nombre: 'Consultar remitos', ruta: 'remitos-consignacion' },
      { nombre: 'Consignaciones actuales', ruta: 'consignaciones-actuales' }
    ]
  },
  {
    nombre: 'Devoluciones', acceso: 'todos', icono: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
    items: [
      { nombre: 'Nuevo remito', ruta: 'remito' },
      { nombre: 'Consultar remitos', ruta: 'remitos' },
      { nombre: 'Configurar remitos', ruta: 'configuracion-remito' }
    ]
  },
  {
    nombre: 'Contabilidad', acceso: 'contabilidad', icono: 'M3 7h18v12H3zM3 7l2-3h14l2 3M16 13h2',
    items: [
      { nombre: 'Caja', ruta: 'caja' },
      { nombre: 'Gastos del mes', ruta: 'gastos' },
      { nombre: 'Cuenta corriente de socios', ruta: 'socios' },
      { nombre: 'Cierre de caja', ruta: 'cierre-caja' },
      { nombre: 'Resultado del mes', ruta: 'resultado-mensual' }
    ]
  },
  {
    nombre: 'Configuración', acceso: 'admin', icono: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
    items: [
      { nombre: 'General', ruta: 'configuracion' },
      { nombre: 'Distribuidoras', ruta: 'distribuidoras' },
      { nombre: 'Negocios de consignación', ruta: 'comercios' },
      { nombre: 'Cuentas de proveedor', ruta: 'cuentas-proveedor' },
      { nombre: 'Usuarios', ruta: 'usuarios' },
      { nombre: 'Importar catálogo', ruta: 'importarcatalogo' }
    ]
  }
];

/**
 * Menu lateral. Plegable en dos niveles: cada grupo se abre y se cierra, y el menu entero se
 * achica a una franja de iconos (con el grupo a la vista al pasar el mouse). Las dos cosas se
 * recuerdan en localStorage; sin preferencia guardada, arranca angosto en pantallas chicas,
 * donde las tablas necesitan el ancho.
 */
@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NavbarComponent implements OnInit, OnDestroy {

  isLoggedIn$: Observable<boolean>;
  isAdmin$: Observable<boolean>;
  tieneAccesoContabilidad$: Observable<boolean>;
  userName$: Observable<string>;
  nombre: string = 'Libros Mario';
  logoUrl: string;
  hasLogo: boolean = false;

  grupos = GRUPOS_MENU;
  /** Tocar la pantalla en la que ya se esta la abre de cero (MenuReuseStrategy). */
  readonly desdeMenu = DESDE_MENU;
  colapsado = false;
  /** En un celular el menu es un cajon que se abre entero: la preferencia de achicarlo no aplica. */
  esMovil = false;
  cajonAbierto = false;
  abiertos: { [grupo: string]: boolean } = {};
  /** Grupo que contiene la pantalla actual: se resalta y se abre al entrar. */
  grupoActivo: string | null = null;
  /** Menu angosto: grupo cuyo panel flotante se cerro al elegir un item (vuelve al sacar el mouse). */
  flotanteCerrado: string | null = null;

  private subs = new Subscription();

  constructor(private router: Router,
              private auth: AuthService,
              private configuracionService: ConfiguracionService) { }

  ngOnInit() {
    this.isLoggedIn$ = this.auth.isLoggedIn;
    this.isAdmin$ = this.auth.isAdmin$;
    this.tieneAccesoContabilidad$ = this.auth.tieneAccesoContabilidad$;
    this.userName$ = this.auth.userName$;
    this.leerPreferencias();
    this.seguirTamanio();
    this.marcarGrupoActivo(this.router.url);
    if (this.router.events) {
      this.subs.add(this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe(e => {
          this.marcarGrupoActivo(e.urlAfterRedirects);
          this.cajonAbierto = false;
        }));
    }
    this.configuracionService.getConfiguracion().subscribe(
      config => {
        if (config.nombre) {
          this.nombre = config.nombre;
        }
        if (config.hasLogo) {
          this.hasLogo = true;
          this.logoUrl = this.configuracionService.getLogoUrl();
        }
      }
    );
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  get angosto(): boolean {
    return this.colapsado && !this.esMovil;
  }

  @HostListener('document:keydown.escape')
  cerrarCajon() {
    this.cajonAbierto = false;
  }

  private seguirTamanio() {
    const consulta = window.matchMedia(PANTALLA_CHICA);
    const actualizar = () => {
      this.esMovil = consulta.matches;
      this.cajonAbierto = false;
    };
    actualizar();
    consulta.addEventListener('change', actualizar);
    this.subs.add(() => consulta.removeEventListener('change', actualizar));
  }

  get iniciales(): string {
    return (this.nombre || '').split(/\s+/).filter(p => p).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }

  visible(grupo: GrupoMenu, admin: boolean, contabilidad: boolean): boolean {
    return grupo.acceso === 'todos' || (grupo.acceso === 'admin' ? admin : contabilidad);
  }

  alternarMenu() {
    this.colapsado = !this.colapsado;
    this.guardar(CLAVE_COLAPSADO, this.colapsado);
  }

  /** Con el menu angosto, tocar un grupo lo agranda con ese grupo abierto: es lo que se buscaba. */
  alternarGrupo(grupo: GrupoMenu) {
    if (this.angosto) {
      this.colapsado = false;
      this.guardar(CLAVE_COLAPSADO, false);
      this.abiertos[grupo.nombre] = true;
    } else {
      this.abiertos[grupo.nombre] = !this.abiertos[grupo.nombre];
    }
    this.guardar(CLAVE_GRUPOS, this.abiertos);
  }

  /**
   * El panel flotante se muestra con :hover y :focus-within, asi que despues del clic seguiria
   * abierto (el mouse sigue encima y el link queda con foco). Se suelta el foco y se lo oculta.
   */
  cerrarFlotante(grupo: GrupoMenu, event?: Event) {
    this.flotanteCerrado = grupo.nombre;
    const link = event && event.currentTarget as HTMLElement;
    if (link && link.blur) {
      link.blur();
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  private marcarGrupoActivo(url: string) {
    const ruta = (url || '').split(/[?#;(]/)[0].replace(/^\//, '').split('/')[0];
    const grupo = this.grupos.find(g => g.items.some(i => i.ruta === ruta));
    this.grupoActivo = grupo ? grupo.nombre : null;
    if (grupo) {
      this.abiertos[grupo.nombre] = true;
    }
  }

  private leerPreferencias() {
    try {
      const colapsado = localStorage.getItem(CLAVE_COLAPSADO);
      this.colapsado = colapsado !== null ? colapsado === 'true' : window.innerWidth < ANCHO_MENU_ANGOSTO;
      this.abiertos = JSON.parse(localStorage.getItem(CLAVE_GRUPOS) || '{}') || {};
    } catch {
      this.abiertos = {};
    }
  }

  /** Las preferencias son una comodidad: si el navegador no deja guardar, el menu sigue andando. */
  private guardar(clave: string, valor: unknown) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      // sin almacenamiento disponible
    }
  }
}
