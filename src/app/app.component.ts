import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppComponent {
  title = 'libreria';
  /** El menu lateral solo tiene sentido con sesion: en el login la pantalla va entera. */
  isLoggedIn$: Observable<boolean>;

  constructor(auth: AuthService) {
    this.isLoggedIn$ = auth.isLoggedIn;
  }
}
