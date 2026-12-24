import { Component } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `<img src="/logo.webp" alt="XTRA BBF Gym Premium" width="306" height="348" />`,
  styles: `
    :host {
      display: inline-block;
      line-height: 0;
    }
    img {
      width: auto;
      height: var(--brand-height, 64px);
    }
  `,
})
export class Brand {}
