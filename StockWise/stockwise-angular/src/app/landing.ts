import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

const dashboardSections = new Set([
  'dashboard',
  'products',
  'categories',
  'dairy',
  'suppliers',
  'customers',
  'employees',
  'sales',
  'sale-items',
  'purchases',
  'payments',
  'warehouses',
  'stock-moves',
]);

@Component({
  imports: [RouterLink],
  selector: 'stockwise-landing',
  templateUrl: './landing.html',
})
export class Landing implements OnInit {
  private readonly router = inject(Router);

  ngOnInit(): void {
    const section = window.location.hash.slice(1);
    if (dashboardSections.has(section)) {
      void this.router.navigateByUrl(`/dashboard.html#${section}`);
    }
  }
}
