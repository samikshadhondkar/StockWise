import { Routes } from '@angular/router';
import { Home } from './home';
import { Landing } from './landing';
import { NotFound } from './not-found';

export const routes: Routes = [
  { path: '', component: Landing },
  { path: 'index.html', component: Landing },
  { path: 'login', component: Home },
  { path: 'dashboard.html', component: Home },
  { path: '404', component: NotFound },
  { path: '**', component: NotFound },
];
