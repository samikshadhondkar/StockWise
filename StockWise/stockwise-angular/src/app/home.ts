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
}
