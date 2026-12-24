import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { NavbarComponent, GRUPOS_MENU, ANCHO_MENU_ANGOSTO } from './navbar.component';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';
import { ConfiguracionService } from '../../../providers/configuracion.service';
import { mockAuthService, mockRouter, mockConfiguracionService } from '../../../testing/test-helpers';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;
  let authService: any;
  let router: any;

  beforeEach(waitForAsync(() => {
    localStorage.removeItem('menuColapsado');
    localStorage.removeItem('menuGruposAbiertos');
    authService = mockAuthService();
    router = mockRouter();

    TestBed.configureTestingModule({
      declarations: [NavbarComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        { provide: ConfiguracionService, useValue: mockConfiguracionService() }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should subscribe to isLoggedIn$', () => {
    expect(component.isLoggedIn$).toBeTruthy();
  });

  it('should subscribe to isAdmin$', () => {
    expect(component.isAdmin$).toBeTruthy();
  });

  /** El menu de Contabilidad se guia por esto, no por isAdmin$: tiene que verlo un contable tambien. */
  it('should subscribe to tieneAccesoContabilidad$', () => {
    expect(component.tieneAccesoContabilidad$).toBeTruthy();
  });

  it('should subscribe to userName$', () => {
    expect(component.userName$).toBeTruthy();
  });

  describe('logout', () => {
    it('should call auth.logout and navigate to /login', () => {
      component.logout();

      expect(authService.logout).toHaveBeenCalled();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
    });
  });

  describe('menu lateral', () => {
    // La ventana de Karma puede ser mas angosta que un celular segun la maquina: se fija aca.
    beforeEach(() => component.esMovil = false);

    afterEach(() => {
      localStorage.removeItem('menuColapsado');
      localStorage.removeItem('menuGruposAbiertos');
    });

    it('opens the group of the current screen on entry', () => {
      // mockRouter esta en /home, que no es de ningun grupo
      expect(component.grupoActivo).toBeNull();
      (component as any).marcarGrupoActivo('/caja?desde=2026-12-01');
      expect(component.grupoActivo).toBe('Contabilidad');
      expect(component.abiertos['Contabilidad']).toBeTrue();
    });

    it('toggles a group and remembers it', () => {
      component.colapsado = false;
      component.alternarGrupo(GRUPOS_MENU[1]);
      expect(component.abiertos['Pedidos']).toBeTrue();
      expect(JSON.parse(localStorage.getItem('menuGruposAbiertos'))['Pedidos']).toBeTrue();

      component.alternarGrupo(GRUPOS_MENU[1]);
      expect(component.abiertos['Pedidos']).toBeFalse();
    });

    it('collapses and remembers the choice', () => {
      component.colapsado = false;
      component.alternarMenu();
      expect(component.colapsado).toBeTrue();
      expect(localStorage.getItem('menuColapsado')).toBe('true');
    });

    /** Con el menu angosto, tocar un grupo es buscar algo de ahi: se agranda con ese grupo abierto. */
    it('clicking a group in the narrow menu expands it with that group open', () => {
      component.colapsado = true;
      component.abiertos = {};
      component.alternarGrupo(GRUPOS_MENU[0]);
      expect(component.colapsado).toBeFalse();
      expect(component.abiertos['Ventas']).toBeTrue();
    });

    it('choosing an item in the narrow menu closes its floating panel until the mouse leaves', () => {
      const link = { blur: jasmine.createSpy('blur') };
      component.cerrarFlotante(GRUPOS_MENU[0], { currentTarget: link } as any);
      expect(component.flotanteCerrado).toBe('Ventas');
      expect(link.blur).toHaveBeenCalled();
    });

    it('starts narrow on small screens unless a choice was saved', () => {
      const angosta = window.innerWidth < ANCHO_MENU_ANGOSTO;
      expect(component.colapsado).toBe(angosta);

      localStorage.setItem('menuColapsado', String(!angosta));
      (component as any).leerPreferencias();
      expect(component.colapsado).toBe(!angosta);
    });

    it('en un celular ignora la preferencia de menu achicado', () => {
      component.colapsado = true;
      component.esMovil = false;
      expect(component.angosto).toBeTrue();
      component.esMovil = true;
      expect(component.angosto).toBeFalse();
    });

    it('el cajon del celular se abre con el boton y se cierra con Escape o tocando afuera', () => {
      const abrir = fixture.nativeElement.querySelector('.abrir-cajon');
      abrir.click();
      expect(component.cajonAbierto).toBeTrue();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.cajonAbierto).toBeFalse();

      abrir.click();
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      fixture.nativeElement.querySelector('.cajon-fondo').click();
      expect(component.cajonAbierto).toBeFalse();
    });

    it('hides Contabilidad from employees and Configuracion from non-admins', () => {
      const conta = GRUPOS_MENU.find(g => g.nombre === 'Contabilidad');
      const config = GRUPOS_MENU.find(g => g.nombre === 'Configuración');
      expect(component.visible(conta, false, false)).toBeFalse();
      expect(component.visible(conta, false, true)).toBeTrue();
      expect(component.visible(config, false, true)).toBeFalse();
      expect(component.visible(config, true, true)).toBeTrue();
      expect(component.visible(GRUPOS_MENU[0], false, false)).toBeTrue();
    });

    it('keeps every route of the old menu', () => {
      const rutas = GRUPOS_MENU.reduce((acc, g) => acc.concat(g.items.map(i => i.ruta)), [] as string[]);
      ['venta', 'ventas', 'facturas-pendientes', 'facturas-proveedor', 'libros', 'pedidos', 'pedidosdistribuidora',
        'consultapedidosdistribuidora', 'clientes', 'remito', 'remitos', 'remito-consignacion', 'remitos-consignacion',
        'consignaciones-actuales', 'configuracion-remito', 'caja', 'gastos', 'socios', 'cierre-caja', 'resultado-mensual',
        'configuracion', 'distribuidoras', 'comercios', 'cuentas-proveedor', 'usuarios', 'importarcatalogo']
        .forEach(r => expect(rutas).toContain(r));
    });
  });
});
