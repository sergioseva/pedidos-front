import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { UsuarioComponent } from './usuario.component';
import { UsuariosService } from '../../providers/usuarios.service';
import { Router, ActivatedRoute } from '@angular/router';
import { mockRouter, mockActivatedRoute } from '../../testing/test-helpers';
import { of } from 'rxjs';

describe('UsuarioComponent', () => {
  let component: UsuarioComponent;
  let fixture: ComponentFixture<UsuarioComponent>;
  let usuariosService: any;
  let router: any;

  function createComponent(routeParams: any = { id: 'nuevo' }) {
    usuariosService = {
      validarEmail: jasmine.createSpy('validarEmail').and.returnValue(of({ available: true })),
      validarUser: jasmine.createSpy('validarUser').and.returnValue(of({ available: true })),
      registrarUser: jasmine.createSpy('registrarUser').and.returnValue(of({})),
      getUsuario: jasmine.createSpy('getUsuario').and.returnValue(of({
        name: 'Test', username: 'testuser', email: 'test@test.com', roles: ['ROLE_USER', 'ROLE_CONTABLE']
      })),
      updateUsuario: jasmine.createSpy('updateUsuario').and.returnValue(of({})),
      // existeUsuario/existeEmail en el componente llaman UsuariosService.prototype.validarUser/
      // validarEmail .bind(this.usuariosService) en vez de this.usuariosService.validarUser/
      // validarEmail -- por eso los spies de arriba no alcanzan, y el mock necesita tambien lo que
      // esos metodos reales usan internamente (this.http.get, this.URLUsuariosService).
      http: { get: jasmine.createSpy('http.get').and.returnValue(of({ available: true })) },
      URLUsuariosService: 'http://test-api'
    };
    router = mockRouter();

    TestBed.configureTestingModule({
      declarations: [UsuarioComponent],
      imports: [ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: UsuariosService, useValue: usuariosService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: mockActivatedRoute(routeParams) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UsuarioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  afterEach(() => {
    if (fixture) { fixture.destroy(); }
    TestBed.resetTestingModule();
  });

  describe('new mode', () => {
    beforeEach(waitForAsync(() => {
      createComponent({ id: 'nuevo' });
    }));

    it('should create in new mode', () => {
      expect(component).toBeTruthy();
      expect(component.isNew).toBe(true);
    });

    it('should require all fields', () => {
      expect(component.forma.controls.email.valid).toBe(false);
      expect(component.forma.controls.name.valid).toBe(false);
      expect(component.forma.controls.username.valid).toBe(false);
      expect(component.forma.controls.password.valid).toBe(false);
    });

    /** El reclamo real: los roles no son un FormControl (un grupo de checkboxes no se expresa bien como uno solo), asi que se validan aparte. */
    it('should require at least one rol seleccionado', () => {
      expect(component.rolesSeleccionados.length).toBe(0);
    });

    it('should validate email pattern', () => {
      component.forma.controls.email.setValue('invalid');
      expect(component.forma.controls.email.valid).toBe(false);
    });

    describe('toggleRol', () => {
      it('should add the role when not yet selected', () => {
        component.toggleRol('ROLE_ADMIN');
        expect(component.rolesSeleccionados).toEqual(['ROLE_ADMIN']);
      });

      it('should remove the role when already selected', () => {
        component.toggleRol('ROLE_ADMIN');
        component.toggleRol('ROLE_ADMIN');
        expect(component.rolesSeleccionados).toEqual([]);
      });

      it('should allow more than one role at the same time', () => {
        component.toggleRol('ROLE_ADMIN');
        component.toggleRol('ROLE_CONTABLE');
        expect(component.rolesSeleccionados).toEqual(['ROLE_ADMIN', 'ROLE_CONTABLE']);
      });
    });

    describe('onSubmit', () => {
      it('does not submit without at least one role selected', () => {
        component.forma.controls.name.setValue('Nuevo');
        component.forma.controls.username.setValue('nuevo');
        component.forma.controls.email.setValue('nuevo@test.com');
        component.forma.controls.password.setValue('12345678');
        component.forma.controls.password2.setValue('12345678');

        component.onSubmit();

        expect(usuariosService.registrarUser).not.toHaveBeenCalled();
      });

      it('sends the selected roles when creating a user', () => {
        component.forma.controls.name.setValue('Nuevo');
        component.forma.controls.username.setValue('nuevo');
        component.forma.controls.email.setValue('nuevo@test.com');
        component.forma.controls.password.setValue('12345678');
        component.forma.controls.password2.setValue('12345678');
        component.toggleRol('ROLE_CONTABLE');

        component.onSubmit();

        expect(usuariosService.registrarUser).toHaveBeenCalledWith(
          jasmine.objectContaining({ roles: ['ROLE_CONTABLE'] }));
      });
    });
  });

  describe('edit mode', () => {
    beforeEach(waitForAsync(() => {
      createComponent({ id: '1' });
    }));

    it('should load user data', () => {
      expect(usuariosService.getUsuario).toHaveBeenCalledWith('1');
      expect(component.isNew).toBe(false);
    });

    /** El reclamo real: un usuario puede tener mas de un rol a la vez. */
    it('should preselect every role the user already has', () => {
      expect(component.rolesSeleccionados).toEqual(['ROLE_USER', 'ROLE_CONTABLE']);
    });

    it('should not require password in edit mode', () => {
      expect(component.forma.controls.password.valid).toBe(true);
    });

    it('sends the updated roles when editing a user', () => {
      component.toggleRol('ROLE_ADMIN');

      component.onSubmit();

      expect(usuariosService.updateUsuario).toHaveBeenCalledWith('1',
        jasmine.objectContaining({ roles: ['ROLE_USER', 'ROLE_CONTABLE', 'ROLE_ADMIN'] }));
    });
  });
});
