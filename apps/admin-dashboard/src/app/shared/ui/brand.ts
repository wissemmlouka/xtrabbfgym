import { Component } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `<b>XTRA BBF</b> <i>Premium</i>`,
  styles: `
    :host {
      display: inline-flex;
      align-items: baseline;
      gap: 0.4em;
      line-height: 1;
      white-space: nowrap;
      color: var(--ivory);
    }
    b {
      font-stretch: 125%;
      font-weight: 780;
      letter-spacing: -0.02em;
      font-size: 1.0625em;
    }
    i {
      font: italic 420 1.2em/1 'Newsreader', serif;
      color: var(--gold);
    }
  `,
})
export class Brand {}
