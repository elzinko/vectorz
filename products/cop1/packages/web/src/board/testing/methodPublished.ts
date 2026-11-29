/**
 * Une commande montrée par l'écran existe-t-elle côté méthode ? (fiches 20261128094701670 et 20261128094701684)
 * `ezk <domaine> [<verbe>] …` est une commande publiée par `ezk help --json` ; `/<skill> <sous-commande> …` est une
 * sous-commande d'un skill. La liste vit dans `ficheGestes.method.json`, extraite de la méthode.
 */
import method from '../ficheGestes.method.json';

export function isPublished(command: string): boolean {
  const [head = '', second = '', third] = command.split(' ');
  // Une commande sans verbe (`ezk release <vX.Y>`) est publiée sous son seul domaine.
  if (head === 'ezk') return method.commandes.some((c) => c.domaine === second && (c.verbe === null || c.verbe === third));
  const skill = method.skills.find((s) => `/${s.id}` === head);
  return skill !== undefined && skill.sousCommandes.includes(second);
}
