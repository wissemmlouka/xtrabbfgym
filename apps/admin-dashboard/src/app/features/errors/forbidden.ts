import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Empty } from '../../shared/ui/state';

@Component({
  selector: 'app-forbidden',
  imports: [Empty, RouterLink],
  template: `<app-empty icon="alert" heading="Vous n’avez pas accès à cette page." text="Un administrateur peut modifier vos droits dans la page Équipe."><a class="btn btn-line" routerLink="/">Revenir à la vue d’ensemble</a></app-empty>`,
})
export default class Forbidden {}
