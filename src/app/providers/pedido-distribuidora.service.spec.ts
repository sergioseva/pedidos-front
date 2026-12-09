import { TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { PedidoDistribuidoraService } from './pedido-distribuidora.service';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { AuthService } from '../services/auth.service';
import { ConfigService } from './config.service';
import { mockCustomHttpClient, mockAuthService, mockConfigService } from '../testing/test-helpers';
import { of } from 'rxjs';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';

describe('PedidoDistribuidoraService', () => {
  let service: PedidoDistribuidoraService;
  let chttp: any;

  beforeEach(() => {
    chttp = mockCustomHttpClient();

    TestBed.configureTestingModule({
      providers: [
        PedidoDistribuidoraService,
        { provide: CustomHttpClientService, useValue: chttp },
        { provide: AuthService, useValue: mockAuthService() },
        { provide: ConfigService, useValue: mockConfigService() },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(PedidoDistribuidoraService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('confirmarPedido', () => {
    it('should POST pedido to the correct URL', () => {
      const pedido = { distribuidora: { id: 1 }, items: [{ id: 1 }] };
      chttp.post.and.returnValue(of({}));

      service.confirmarPedido(pedido).subscribe();

      expect(chttp.post).toHaveBeenCalledWith('http://test-api/pedidodistribuidora', pedido);
    });
  });

  describe('buscarPedidosDistribuidora', () => {
    it('should call correct search URL with params', () => {
      chttp.get.and.returnValue(of([]));

      service.buscarPedidosDistribuidora('test', '2024-01-01', '2024-01-31');

      expect(chttp.get).toHaveBeenCalledWith(
        'http://test-api/pedidosdistribuidora/search/findByAny?parametro=test&fechaDesde=2024-01-01&fechaHasta=2024-01-31'
      );
    });

    it('should call with empty params', () => {
      chttp.get.and.returnValue(of([]));

      service.buscarPedidosDistribuidora('', '2024-01-01', '2024-01-31');

      expect(chttp.get).toHaveBeenCalledWith(
        'http://test-api/pedidosdistribuidora/search/findByAny?parametro=&fechaDesde=2024-01-01&fechaHasta=2024-01-31'
      );
    });
  });
});
