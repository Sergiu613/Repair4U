// Reporter propriu pentru node:test: afiseaza rezultatele ca text simplu, fara simboluri.
// Runner-ul ii trimite evenimente (test pornit, test trecut, test picat, informatie),
// iar reporterul transforma fiecare eveniment intr-un rand de text.
module.exports = async function* reporter(source) {
  let passed = 0;
  let failed = 0;

  for await (const event of source) {
    const { name, nesting, message, details } = event.data ?? {};

    switch (event.type) {
      // Inceputul unui scenariu (T1, T2...): afisam titlul lui.
      case 'test:start':
        if (nesting === 0) yield `\n${name}\n`;
        break;

      // Un pas reusit.
      case 'test:pass':
        if (nesting > 0) {
          passed++;
          yield `  OK     ${name}\n`;
        }
        break;

      // Un pas picat: afisam si motivul, pe un singur rand.
      // Daca a picat un scenariu doar pentru ca a picat un pas din el, nu il mai afisam a doua oara.
      case 'test:fail': {
        if (details?.error?.failureType === 'subtestsFailed') break;
        if (nesting > 0) failed++;
        const error = details?.error?.cause ?? details?.error;
        const reason = String(error?.message ?? error).replace(/\s+/g, ' ').trim();
        yield `  PICAT  ${name}\n         ${reason}\n`;
        break;
      }

      // Informatia trimisa din test cu t.diagnostic(...), afisata sub pasul ei.
      case 'test:diagnostic':
        if (nesting > 0) yield `         ${message}\n`;
        break;
    }
  }

  yield `\nRezultat: ${passed + failed} pasi, ${passed} trecuti, ${failed} picati\n`;
};
