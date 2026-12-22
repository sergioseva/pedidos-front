import { ContabilidadGuard } from './contabilidad.guard';
import { mockAuthService, mockRouter } from '../testing/test-helpers';

describe('ContabilidadGuard', () => {
  let guard: ContabilidadGuard;
  let authService: any;
  let router: any;

  beforeEach(() => {
    authService = mockAuthService();
    router = mockRouter();
    guard = new ContabilidadGuard(authService, router);
  });

  it('should return true when authenticated and with acceso a contabilidad (admin or contable)', () => {
    authService.estaAutenticado.and.returnValue(true);
    authService.tieneAccesoContabilidad.and.returnValue(true);

    const result = guard.canActivate(null, { url: '/caja' } as any);

    expect(result).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should return false and navigate to /home when authenticated but without acceso a contabilidad', () => {
    authService.estaAutenticado.and.returnValue(true);
    authService.tieneAccesoContabilidad.and.returnValue(false);

    const result = guard.canActivate(null, { url: '/caja' } as any);

    expect(result).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should send to login and back to the same link when not authenticated', () => {
    authService.estaAutenticado.and.returnValue(false);
    authService.tieneAccesoContabilidad.and.returnValue(true);

    const result = guard.canActivate(null, { url: '/caja?desde=2026-12-01' } as any);

    expect(result).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { return: '/caja?desde=2026-12-01' } });
  });
});
