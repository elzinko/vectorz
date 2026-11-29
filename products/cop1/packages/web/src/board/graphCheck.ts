/** Contrat `ezk graph check --json` (v1) : les briques de la méthode et leurs liens, tels que le daemon les relaie. */
export type GraphKind = 'profile' | 'skill' | 'agent' | 'bundle' | 'rule' | 'tool' | 'command' | 'recipe';

export interface GraphNode {
  kind: GraphKind;
  id: string;
  fichier?: string;
}

export interface GraphEdge {
  from: string;
  fromKind: GraphKind;
  link: string;
  verb: string;
  to: string;
  toKind: GraphKind;
}

export interface GraphCheck {
  nodes: GraphNode[];
  edges: GraphEdge[];
  nodeCount: Record<GraphKind, number>;
  edgeCount: number;
}

/** Un contrat utilisable : ses briques et ses liens existent. Sinon l'écran dit pourquoi, au lieu de planter. */
export function isGraphCheck(value: unknown): value is GraphCheck {
  const c = value as Partial<GraphCheck> | null | undefined;
  return Array.isArray(c?.nodes) && Array.isArray(c?.edges);
}

/** La lecture du graphe par le serveur local, commune à la Carte de la méthode et aux pages d'objet. */
export const GRAPH_READING = {
  path: 'graph',
  field: 'graph',
  isUsable: isGraphCheck,
  incompleteReason: 'contrat du graphe incomplet (briques ou liens absents)',
};
