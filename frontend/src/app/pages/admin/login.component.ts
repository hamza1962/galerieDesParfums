import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="container narrow box">
      <h1>Espace administrateur</h1>
      <form (ngSubmit)="submit()">
        <label>Identifiant <input name="u" [(ngModel)]="username" autocomplete="username" required /></label>
        <label>Mot de passe <input name="p" type="password" [(ngModel)]="password" autocomplete="current-password" required /></label>
        @if (error()) { <p class="err">{{ error() }}</p> }
        <button class="btn block" [disabled]="busy()">Se connecter</button>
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
      error: e => { this.busy.set(false); this.error.set(errorMessage(e, 'Connexion impossible')); },
    });
  }
}
