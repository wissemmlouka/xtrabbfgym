import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { GlobalPositionStrategy } from '@angular/cdk/overlay';
import { Component, inject, Injectable, Type } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface Confirmation {
  title: string;
  text: string;
  action: string;
  danger?: boolean;
}

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="body">
      <h2 id="confirm-title">{{ data.title }}</h2>
      <p>{{ data.text }}</p>
      <div class="actions">
        <button type="button" class="btn btn-line" (click)="ref.close(false)" cdkFocusInitial>Annuler</button>
        <button type="button" class="btn" [class]="data.danger ? 'btn-danger' : 'btn-primary'" (click)="ref.close(true)">{{ data.action }}</button>
      </div>
    </div>
  `,
  styles: `
    .body {
      display: grid;
      gap: 12px;
      padding: 24px;
    }
    .actions {
      justify-content: flex-end;
      margin-block-start: 10px;
    }
    p {
      color: var(--text-2);
    }
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<Confirmation>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
}

@Injectable({ providedIn: 'root' })
export class Dialogs {
  private readonly dialog = inject(Dialog);

  async confirm(data: Confirmation): Promise<boolean> {
    const ref = this.dialog.open<boolean>(ConfirmDialog, {
      data,
      role: 'alertdialog',
      ariaLabelledBy: 'confirm-title',
      width: '460px',
      panelClass: 'dialog-panel',
      backdropClass: 'dialog-backdrop',
    });
    return (await firstValueFrom(ref.closed)) === true;
  }

  /** Opens a form dialog and resolves with what it closed with, or undefined when it was dismissed. */
  open<R, D = unknown>(component: Type<unknown>, label: string, data?: D, width = '520px'): Promise<R | undefined> {
    const ref = this.dialog.open<R>(component, { data, ariaLabel: label, width, panelClass: 'dialog-panel', backdropClass: 'dialog-backdrop' });
    return firstValueFrom(ref.closed);
  }

  /** Same as open(), as a full-height sheet on the side: for longer editors. */
  sheet<R, D = unknown>(component: Type<unknown>, label: string, data?: D): Promise<R | undefined> {
    const ref = this.dialog.open<R>(component, {
      data,
      ariaLabel: label,
      width: 'min(620px, 100vw)',
      height: '100dvh',
      maxWidth: '100vw',
      panelClass: 'sheet-panel',
      backdropClass: 'dialog-backdrop',
      positionStrategy: new GlobalPositionStrategy().top('0').right('0'),
      disableClose: true, // a click beside a half-filled editor must not lose it
    });
    return firstValueFrom(ref.closed);
  }
}
