import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { AuthService } from '../../core/auth.service';
import { adminError } from './admin-texts';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <div class="container narrow box">
      <h1>{{ 'admin.login.title' | t }}</h1>
      <form (ngSubmit)="submit()">
        <label>{{ 'admin.login.user' | t }} <input name="u" dir="ltr" [(ngModel)]="username" autocomplete="username" required /></label>
        <label>{{ 'admin.login.password' | t }} <input name="p" type="password" dir="ltr" [(ngModel)]="password" autocomplete="current-password" required /></label>
        @if (error()) { <p class="err">{{ error() }}</p> }
        <button class="btn block" [disabled]="busy()">{{ 'admin.login.submit' | t }}</button>
      </form>
    </div>
  `,
  styles: [`
    .box { max-width: 380px; padding: 3rem 0; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: .3rem; }
    .err { color: #b3261e; }
  `],
})
export class AdminLoginComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private i18n = inject(I18nService);
  private router = inject(Router);
  username = '';
  password = '';
  readonly busy = signal(false);
  readonly error = signal('');

  submit() {
    this.busy.set(true);
    this.error.set('');
    this.api.login(this.username, this.password).subscribe({
      next: r => { this.auth.setToken(r.token); this.router.navigate(['/admin']); },
      error: e => { this.busy.set(false); this.error.set(adminError(this.i18n, e, 'admin.err.login')); },
    });
  }
}
