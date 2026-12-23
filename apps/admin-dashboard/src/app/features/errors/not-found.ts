import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Empty } from '../../shared/ui/state';

@Component({
  selector: 'app-not-found',
  imports: [Empty, RouterLink],
  template: `<app-empty heading="Cette page n’existe pas." text="Le lien est peut-être ancien ou incomplet."><a class="btn btn-line" routerLink="/">Revenir à la vue d’ensemble</a></app-empty>`,
})
export default class NotFound {}
