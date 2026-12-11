/*
 * Chargé par le seul navigateur de revue visuelle (`--init-script` dans `.claude/agents/visual-reviewer.md`),
 * jamais par l'application.
 * Fige la date courante au 2026-12-14 à 10:00, heure locale : seuls `Date` appelé sans argument
 * et `Date.now()` sont remplacés, les autres constructions de `Date` sont inchangées.
 */
(() => {
  const RealDate = Date;
  const frozenTime = new RealDate(2026, 11, 14, 10, 0, 0, 0).getTime();

  const FrozenDate = new Proxy(RealDate, {
    construct(target, args, newTarget) {
      return Reflect.construct(target, args.length === 0 ? [frozenTime] : args, newTarget);
    },
    // `Date()` sans `new` ignore ses arguments et renvoie la date courante en texte
    apply() {
      return new RealDate(frozenTime).toString();
    },
  });

  RealDate.now = () => frozenTime;
  RealDate.prototype.constructor = FrozenDate;
  globalThis.Date = FrozenDate;
})();
