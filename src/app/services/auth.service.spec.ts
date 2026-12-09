import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { ConfigService } from '../providers/config.service';
import { mockConfigService } from '../testing/test-helpers';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';

function createTestJwt(payload: any, expiredOffset?: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  if (expiredOffset !== undefined) {
    payload.exp = Math.floor(Date.now() / 1000) + expiredOffset;
  }
  const body = btoa(JSON.stringify(payload));
  const signature = 'test-signature';
  return `${header}.${body}.${signature}`;
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: ConfigService, useValue: mockConfigService() },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.clear();
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('leerToken', () => {
    it('should return empty string when no token in localStorage', () => {
      expect(service.leerToken()).toBe('');
    });

    it('should return stored token', () => {
      localStorage.setItem('token', 'stored-token');

      const result = service.leerToken();

      expect(result).toBe('stored-token');
    });
  });

  describe('estaAutenticado', () => {
    it('should return false for empty token', () => {
      service.userToken = '';

      expect(service.estaAutenticado()).toBe(false);
    });

    it('should return false for short token (length < 2)', () => {
      service.userToken = 'x';

      expect(service.estaAutenticado()).toBe(false);
    });

    it('should return true for non-expired JWT', () => {
      const token = createTestJwt({ sub: 'user', name: 'Test' }, 3600);
      service.userToken = token;

      expect(service.estaAutenticado()).toBe(true);
    });

    it('should return false for expired JWT', () => {
      const token = createTestJwt({ sub: 'user', name: 'Test' }, -3600);
      service.userToken = token;

      expect(service.estaAutenticado()).toBe(false);
    });

    it('should update loggedIn BehaviorSubject', () => {
      let loggedInValue: boolean;
      service.isLoggedIn.subscribe(v => loggedInValue = v);

      const token = createTestJwt({ sub: 'user' }, 3600);
      service.userToken = token;
      service.estaAutenticado();

      expect(loggedInValue).toBe(true);
    });
  });

  describe('login', () => {
    it('should POST to /auth/login', () => {
      const usuario = { username: 'testuser', password: 'pass123' } as any;
      const token = createTestJwt({ sub: 'testuser', name: 'Test', roles: [] }, 3600);

      service.login(usuario).subscribe();

      const req = httpMock.expectOne('http://test-api/auth/login');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ usernameOrEmail: 'testuser', password: 'pass123' });
      req.flush({ accessToken: token });
    });

    it('should store token and set loggedIn to true', () => {
      let loggedInValue: boolean;
      service.isLoggedIn.subscribe(v => loggedInValue = v);

      const usuario = { username: 'testuser', password: 'pass123' } as any;
      const token = createTestJwt({ sub: 'testuser', name: 'Test', roles: [] }, 3600);

      service.login(usuario).subscribe();
      httpMock.expectOne('http://test-api/auth/login').flush({ accessToken: token });

      expect(localStorage.getItem('token')).toBe(token);
      expect(loggedInValue).toBe(true);
    });
  });

  describe('logout', () => {
    it('should clear localStorage keys and reset subjects', () => {
      localStorage.setItem('token', 'some-token');
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_ADMIN']));
      localStorage.setItem('userName', 'Test');

      let loggedInValue: boolean;
      let adminValue: boolean;
      let contabilidadValue: boolean;
      let nameValue: string;
      service.isLoggedIn.subscribe(v => loggedInValue = v);
      service.isAdmin$.subscribe(v => adminValue = v);
      service.tieneAccesoContabilidad$.subscribe(v => contabilidadValue = v);
      service.userName$.subscribe(v => nameValue = v);

      service.logout();

      expect(localStorage.getItem('token')).toBeNull();
      expect(localStorage.getItem('userRoles')).toBeNull();
      expect(localStorage.getItem('userName')).toBeNull();
      expect(loggedInValue).toBe(false);
      expect(adminValue).toBe(false);
      expect(contabilidadValue).toBe(false);
      expect(nameValue).toBe('');
    });
  });

  describe('isAdmin', () => {
    it('should return true when userRoles includes ROLE_ADMIN', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_ADMIN']));

      expect(service.isAdmin()).toBe(true);
    });

    it('should return false when userRoles is only ROLE_USER', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_USER']));

      expect(service.isAdmin()).toBe(false);
    });

    it('should return false when no userRoles', () => {
      expect(service.isAdmin()).toBe(false);
    });
  });

  describe('isContable', () => {
    it('should return true when userRoles includes ROLE_CONTABLE', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_CONTABLE']));

      expect(service.isContable()).toBe(true);
    });

    it('should return false when userRoles is only ROLE_USER', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_USER']));

      expect(service.isContable()).toBe(false);
    });
  });

  /** El reclamo real: un contable (sin ser admin) tiene que poder ver Contabilidad igual que un admin. */
  describe('tieneAccesoContabilidad', () => {
    it('should be true for an admin', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_ADMIN']));

      expect(service.tieneAccesoContabilidad()).toBe(true);
    });

    it('should be true for a contable that is not admin', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_USER', 'ROLE_CONTABLE']));

      expect(service.tieneAccesoContabilidad()).toBe(true);
    });

    it('should be false for a plain user', () => {
      localStorage.setItem('userRoles', JSON.stringify(['ROLE_USER']));

      expect(service.tieneAccesoContabilidad()).toBe(false);
    });
  });

  describe('extractUserFromToken', () => {
    it('should decode JWT and store name and the full roles list in localStorage', () => {
      const token = createTestJwt({ sub: 'testuser', name: 'Test User', roles: ['ROLE_ADMIN', 'ROLE_CONTABLE'] }, 3600);
      service.userToken = token;

      service.extractUserFromToken();

      expect(localStorage.getItem('userName')).toBe('Test User');
      expect(JSON.parse(localStorage.getItem('userRoles'))).toEqual(['ROLE_ADMIN', 'ROLE_CONTABLE']);
    });

    it('should update BehaviorSubjects', () => {
      let nameValue: string;
      let adminValue: boolean;
      let contabilidadValue: boolean;
      service.userName$.subscribe(v => nameValue = v);
      service.isAdmin$.subscribe(v => adminValue = v);
      service.tieneAccesoContabilidad$.subscribe(v => contabilidadValue = v);

      const token = createTestJwt({ sub: 'testuser', name: 'Admin', roles: ['ROLE_ADMIN'] }, 3600);
      service.userToken = token;
      service.extractUserFromToken();

      expect(nameValue).toBe('Admin');
      expect(adminValue).toBe(true);
      expect(contabilidadValue).toBe(true);
    });

    it('should use sub as name when name is not in token', () => {
      const token = createTestJwt({ sub: 'testuser', roles: [] }, 3600);
      service.userToken = token;

      service.extractUserFromToken();

      expect(localStorage.getItem('userName')).toBe('testuser');
    });

    it('should keep admin and contabilidad access false when roles do not include either', () => {
      const token = createTestJwt({ sub: 'user', name: 'User', roles: ['ROLE_USER'] }, 3600);
      service.userToken = token;

      service.extractUserFromToken();

      expect(service.isAdmin()).toBe(false);
      expect(service.tieneAccesoContabilidad()).toBe(false);
    });

    /** El reclamo real: un contable (sin ser admin) tiene que quedar con acceso a Contabilidad. */
    it('should grant contabilidad access for ROLE_CONTABLE without ROLE_ADMIN', () => {
      let contabilidadValue: boolean;
      service.tieneAccesoContabilidad$.subscribe(v => contabilidadValue = v);

      const token = createTestJwt({ sub: 'contador', name: 'Contador', roles: ['ROLE_USER', 'ROLE_CONTABLE'] }, 3600);
      service.userToken = token;
      service.extractUserFromToken();

      expect(service.isAdmin()).toBe(false);
      expect(service.isContable()).toBe(true);
      expect(contabilidadValue).toBe(true);
    });
  });

  describe('getTokenExpirationDate', () => {
    it('should extract exp claim as Date', () => {
      const futureTime = Math.floor(Date.now() / 1000) + 3600;
      const token = createTestJwt({ exp: futureTime });

      const date = service.getTokenExpirationDate(token);

      expect(date instanceof Date).toBe(true);
      expect(date.getTime()).toBe(futureTime * 1000);
    });

    it('should return null when exp is missing', () => {
      const token = createTestJwt({ sub: 'user' });

      const date = service.getTokenExpirationDate(token);

      expect(date).toBeNull();
    });
  });
});
