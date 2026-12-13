// Ονειροκρίτης: όλα τα όνειρα (ερμηνείες λαϊκής παράδοσης και σύγχρονης ανάγνωσης, για ψυχαγωγία).
// Νέα όνειρα: πρόσθεσέ τα στο σωστό αρχείο του src/content/dreams/ (ένα slug μία φορά).
import { ZOA } from './dreams/zoa.js';
import { ANTHROPOI } from './dreams/anthropoi.js';
import { KATASTASEIS } from './dreams/katastaseis.js';
import { FYSI } from './dreams/fysi.js';
import { ANTIKEIMENA } from './dreams/antikeimena.js';

export const DREAM_CATS = [
  ['zoa', 'Ζώα', ZOA],
  ['anthropoi', 'Άνθρωποι, σώμα και σχέσεις', ANTHROPOI],
  ['katastaseis', 'Καταστάσεις', KATASTASEIS],
  ['fysi', 'Φύση και καιρός', FYSI],
  ['antikeimena', 'Αντικείμενα, μέρη και σύμβολα', ANTIKEIMENA],
];
export const DREAMS = DREAM_CATS.flatMap(([, , list]) => list);
