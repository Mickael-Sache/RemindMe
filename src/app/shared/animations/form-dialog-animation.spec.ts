import { describe, expect, it } from 'vitest';
import { FORM_DIALOG_ANIMATION } from './form-dialog-animation';

describe('FORM_DIALOG_ANIMATION', () => {
  it("fixe la durée d'entrée à 250 ms", () => {
    expect(FORM_DIALOG_ANIMATION.enterAnimationDuration).toBe('250ms');
  });

  it("ne définit que la durée d'entrée (aucune autre option de dialog)", () => {
    expect(Object.keys(FORM_DIALOG_ANIMATION)).toEqual(['enterAnimationDuration']);
  });

  it("peut être étalée dans une config d'ouverture sans écraser data / width", () => {
    const config = { data: { a: 1 }, width: '480px', ...FORM_DIALOG_ANIMATION };
    expect(config).toEqual({ data: { a: 1 }, width: '480px', enterAnimationDuration: '250ms' });
  });
});
