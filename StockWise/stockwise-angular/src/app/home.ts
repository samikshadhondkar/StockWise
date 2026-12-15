import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'stockwise-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements AfterViewInit, OnDestroy, OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  email = '';
  password = '';
  passwordVisible = false;
  isDashboard = false;
  isSigningIn = false;
  loginStatus = '';
  dashboardError = '';
  dashboardLoading = true;
  private dashboardScript?: HTMLScriptElement;

  ngOnInit(): void {
    this.isDashboard =
      this.route.snapshot.routeConfig?.path === 'dashboard.html' || window.location.hash.length > 1;
  }

  ngAfterViewInit(): void {
    if (!this.isDashboard) {
      void this.initialiseGoogleLogin();
      return;
    }
    const script = document.createElement('script');
    this.dashboardScript = script;
    script.src = new URL('js/app.js', document.baseURI).toString();
    script.onerror = () => {
      this.dashboardLoading = false;
      this.dashboardError = 'The dashboard could not be loaded. Refresh the page to try again.';
      this.changeDetector.markForCheck();
    };
    script.onload = () => {
      this.dashboardLoading = false;
      this.changeDetector.markForCheck();
    };
    document.body.appendChild(script);
  }

  ngOnDestroy(): void {
    this.dashboardScript?.remove();
    window.dispatchEvent(new Event('stockwise:dispose-dashboard'));
  }

  openDashboard(): void {
    if (this.isSigningIn) {
      return;
    }

    this.isSigningIn = true;
    this.loginStatus = 'Opening the demo dashboard…';
    window.setTimeout(() => {
      this.isSigningIn = false;
      this.loginStatus = '';
      this.email = '';
      this.password = '';
      this.changeDetector.markForCheck();
      void this.router.navigateByUrl('/dashboard.html');
    }, 350);
  }

  returnToLogin(event: Event): void {
    event.preventDefault();
    this.loginStatus = '';
    this.email = '';
    this.password = '';
    this.passwordVisible = false;
    void this.router.navigateByUrl('/login');
  }

  private get authApiBase(): string {
    const configured = (window as Window & { STOCKWISE_AUTH_API_BASE?: string }).STOCKWISE_AUTH_API_BASE;
    return String(configured || '').replace(/\/$/, '');
  }

  private csrfToken(): string {
    const found = document.cookie.match(/(?:^|; )csrftoken=([^;]*)/);
    return found ? decodeURIComponent(found[1]) : '';
  }

  private async initialiseGoogleLogin(): Promise<void> {
    if (!this.authApiBase) {
      this.loginStatus = 'Google sign-in is unavailable until the Django API URL is configured.';
      this.changeDetector.markForCheck();
      return;
    }
    try {
      const configResponse = await fetch(`${this.authApiBase}/api/auth/google/config/`, { credentials: 'include' });
      if (!configResponse.ok) throw new Error('Google sign-in has not been configured on the server.');
      const config = await configResponse.json() as { client_id: string };
      const google = await this.waitForGoogleLibrary();
      google.accounts.id.initialize({
        client_id: config.client_id,
        callback: (response: { credential?: string }) => void this.handleGoogleCredential(response),
        auto_select: false,
        cancel_on_tap_outside: true,
        context: 'signin',
      });
      const target = document.getElementById('google-login-button');
      if (target) {
        google.accounts.id.renderButton(target, {
          type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 320,
        });
      }
      google.accounts.id.prompt();
    } catch (error) {
      this.loginStatus = error instanceof Error ? error.message : 'Google sign-in could not be loaded.';
      this.changeDetector.markForCheck();
    }
  }

  private waitForGoogleLibrary(tries = 40): Promise<any> {
    const google = (window as Window & { google?: any }).google;
    if (google?.accounts?.id) return Promise.resolve(google);
    if (tries <= 0) return Promise.reject(new Error('The Google sign-in library could not be loaded.'));
    return new Promise((resolve) => window.setTimeout(resolve, 150)).then(() => this.waitForGoogleLibrary(tries - 1));
  }

  private async handleGoogleCredential(response: { credential?: string }): Promise<void> {
    if (!response.credential) {
      this.loginStatus = 'Google sign-in was cancelled. Please try again.';
      this.changeDetector.markForCheck();
      return;
    }
    this.isSigningIn = true;
    this.loginStatus = 'Verifying your Google account…';
    this.changeDetector.markForCheck();
    try {
      const loginResponse = await fetch(`${this.authApiBase}/api/auth/google/`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': this.csrfToken() },
        body: JSON.stringify({ id_token: response.credential }),
      });
      const data = await loginResponse.json() as { access?: string; user?: { full_name?: string; username?: string; email?: string }; detail?: string };
      if (!loginResponse.ok || !data.access || !data.user) throw new Error(data.detail || 'Google sign-in failed.');
      sessionStorage.setItem('stockwise.token', data.access);
      sessionStorage.setItem('stockwise.user-name', data.user.full_name || data.user.username || '');
      if (data.user.email) sessionStorage.setItem('stockwise.user-email', data.user.email);
      await this.router.navigateByUrl('/dashboard.html');
    } catch (error) {
      this.loginStatus = error instanceof TypeError ? 'Could not reach the authentication server.' :
        error instanceof Error ? error.message : 'Google sign-in failed.';
    } finally {
      this.isSigningIn = false;
      this.changeDetector.markForCheck();
    }
  }
}
