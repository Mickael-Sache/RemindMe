import { MatDialogConfig } from '@angular/material/dialog';

/**
 * Animation d'ouverture des modales de formulaire (ActivityDialog, CategoryDialog).
 * 250 ms = token M3 « medium1 » pour l'entrée d'un dialog ; Material utilise 150 ms par défaut.
 * Sortie laissée au défaut Material (75 ms). Ignoré quand les animations sont réduites
 * (MATERIAL_ANIMATIONS / prefers-reduced-motion).
 */
export const FORM_DIALOG_ANIMATION: Pick<MatDialogConfig, 'enterAnimationDuration'> = {
  enterAnimationDuration: '250ms',
};
