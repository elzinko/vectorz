import { type IncomingMessage, type Server, type ServerResponse, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { EventBus } from '@cop1/shared-kernel';
import { COP1_VERSION, DEFAULT_WEB_PORT, type HealthInfo } from '../domain/DaemonState.js';
import type { AuthCheckResult } from './AuthChecker.js';
import type { ImageReading } from './imageFileReader.js';
import { guardRequest } from './requestGuard.js';

const MAX_BODY_SIZE = 10_240; // 10 KB

/**
 * fiche 0031 (ADR-028) — hydrate `GET /api/supervision/runs` au montage du
 * front (le SSE `/events` ne rejoue pas le passé).
 */
export type SupervisionProvider = () => unknown[];

/** fiche 0022 — historique des runs terminés / passés (lecture disque). */
export type HistoryProvider = (query: { limit: number; projectRoot?: string }) => unknown[];

/** fiche 0062 — projets déclarés dans le registre (lecture seule). */
export interface SupervisionProjectDto {
  id: string;
  path: string;
  method: string;
  projectRoot: string;
}

export type ProjectsProvider = () => SupervisionProjectDto[];

/** fiche board (ADR-074) — GET /api/board : la donnée du board, projets indexés par nom. */
export type BoardProvider = () => Record<string, unknown>;

/**
 * Minimal request-handler port for the blocage API (fiche 0021). Structurally
 * satisfied by `BlocageApiHandler` — keeps HttpServer free of a concrete feature
 * dependency. `handle` returns true when it owns the route (the response has
 * already been written).
 */
export interface BlocageApiPort {
  handle(req: IncomingMessage, res: ServerResponse): boolean;
}

/**
 * ADR-035 D4 — Port minimal pour la route POST /api/supervision/runs/abandon.
 * Garde HttpServer sans dépendance concrète à la feature supervision.
 */
export interface RunAbandonHandler {
  execute(runDir: string): Promise<{ status: 200 | 202 | 404 | 409; body: unknown }>;
}

/** fiche 20261102151630248 — le pouce de revue, posé par la commande de la méthode. */
export interface VerdictHandler {
  execute(body: unknown): Promise<{ status: number; body: unknown }>;
}

/** fiche 20261126170000113 — la fermeture d'une alerte de la cloche, posée par la commande de la méthode. */
export interface AlertCloseHandler {
  execute(body: unknown): Promise<{ status: number; body: unknown }>;
}

/** fiche 20261114131617010 — la rétro demandée, déposée par la commande de la méthode (jamais jouée ici). */
export interface RetroRequestHandler {
  execute(body: unknown): Promise<{ status: number; body: unknown }>;
}

/**
 * Une lecture par projet, servie depuis la mémoire du daemon (jamais d'attente) : la loi (fiche
 * 20260826222044335), l'annuaire (fiche 20261128093846629), les recettes (fiche 20261104090518109) et les étapes fines (fiche
 * 20261110191135802) passent par elle.
 */
export interface ProjectReadHandler {
  read(projet: string): { status: number; body: unknown };
}

/** fiche 20261128093846710 — la lecture gardée d'un fichier Markdown d'un projet ou de la méthode. */
export interface ProjectFileHandler {
  read(
    projet: string,
    path: string | null,
    base: string,
  ): Promise<{ status: number; body: unknown }>;
}

/** fiche 20261129163317060 — la lecture gardée d'une image de preuve d'écran d'un projet. */
export interface ProjectImageHandler {
  read(projet: string, path: string | null): Promise<ImageReading>;
}

/** fiche 20261114131616451 — UNE recette d'un projet (`ezk recipes show <id> --json`). */
export interface RecipeShowHandler {
  read(projet: string, id: string): { status: number; body: unknown };
}

/** fiches 20261129134050107 et 20261129134050138 — un objet de la loi, une fiche : lus à la demande, un par un. */
export interface ProjectObjectHandler {
  lawObject(
    projet: string,
    genre: string | null,
    id: string | null,
  ): Promise<{ status: number; body: unknown }>;
  fiche(projet: string, id: string | null): Promise<{ status: number; body: unknown }>;
  /** fiche 20261129163317180 — la « prête » du projet (`ezk dor show --json`) : aucun identifiant. */
  dor(projet: string): Promise<{ status: number; body: unknown }>;
}

/** fiche 20260826222044335 — la loi d'un projet. */
export type LawHandler = ProjectReadHandler;

/** fiche 0063 — ancrage projet (geste humain depuis le Moniteur). */
export interface ProjectAnchorHandler {
  execute(body: unknown): Promise<{ status: 200 | 400 | 409; body: unknown }>;
}

export class HttpServer {
  private server: Server | null = null;
  private readonly startedAt: number = Date.now();
  private sseClients: Set<ServerResponse> = new Set();
  private supervisionProvider: SupervisionProvider | null = null;
  private historyProvider: HistoryProvider | null = null;
  private projectsProvider: ProjectsProvider | null = null;
  private boardProvider: BoardProvider | null = null;
  private authChecker: (() => Promise<AuthCheckResult>) | null = null;
  private blocageApiHandler: BlocageApiPort | null = null;
  private runAbandonHandler: RunAbandonHandler | null = null;
  private projectAnchorHandler: ProjectAnchorHandler | null = null;
  private verdictHandler: VerdictHandler | null = null;
  private retroRequestHandler: RetroRequestHandler | null = null;
  private lawHandler: LawHandler | null = null;
  private recipesHandler: ProjectReadHandler | null = null;
  private recipeShowHandler: RecipeShowHandler | null = null;
  private processShowHandler: ProjectReadHandler | null = null;
  private graphHandler: ProjectReadHandler | null = null;
  private retrosHandler: ProjectReadHandler | null = null;
  private mesuresHandler: ProjectReadHandler | null = null;
  private helpHandler: ProjectReadHandler | null = null;
  private glossaireHandler: ProjectReadHandler | null = null;
  private nowHandler: ProjectReadHandler | null = null;
  private alertCloseHandler: AlertCloseHandler | null = null;
  private fileHandler: ProjectFileHandler | null = null;
  private objectHandler: ProjectObjectHandler | null = null;
  private imageHandler: ProjectImageHandler | null = null;
  private eventBusWired = false;
  /** Le port réellement écouté, et celui de la page web : ce que la garde tient pour « local ». */
  private boundPort = 0;
  private webPort = DEFAULT_WEB_PORT;

  /** fiche 20261102165708468 — le port de la page de mission control, dont l'Origin peut écrire. */
  setWebPort(port: number): void {
    this.webPort = port;
  }

  setSupervisionProvider(provider: SupervisionProvider): void {
    this.supervisionProvider = provider;
  }

  /** fiche 0022 — GET /api/supervision/history */
  setHistoryProvider(provider: HistoryProvider): void {
    this.historyProvider = provider;
  }

  /** fiche 0062 — liste registre (vide si absent). */
  setProjectsProvider(provider: ProjectsProvider): void {
    this.projectsProvider = provider;
  }

  /** fiche board (ADR-074) — GET /api/board */
  setBoardProvider(provider: BoardProvider): void {
    this.boardProvider = provider;
  }

  setAuthChecker(checker: () => Promise<AuthCheckResult>): void {
    this.authChecker = checker;
  }

  setBlocageApiHandler(handler: BlocageApiPort): void {
    this.blocageApiHandler = handler;
  }

  /** ADR-035 D4 — câblage de la route POST /api/supervision/runs/abandon. */
  setRunAbandonHandler(handler: RunAbandonHandler): void {
    this.runAbandonHandler = handler;
  }

  /** fiche 0063 — POST /api/supervision/projects/anchor. */
  setProjectAnchorHandler(handler: ProjectAnchorHandler): void {
    this.projectAnchorHandler = handler;
  }

  /** fiche 20261102151630248 — POST /api/verdict. */
  setVerdictHandler(handler: VerdictHandler): void {
    this.verdictHandler = handler;
  }

  /** fiche 20261114131617010 — POST /api/retro-request. */
  setRetroRequestHandler(handler: RetroRequestHandler): void {
    this.retroRequestHandler = handler;
  }

  /** fiche 20260826222044335 — GET /api/law/<projet>. */
  setLawHandler(handler: LawHandler): void {
    this.lawHandler = handler;
  }

  /** fiche 20261129144920465 — GET /api/glossaire/<projet> : les termes du glossaire (`ezk glossaire show --json`). */
  setGlossaireHandler(handler: ProjectReadHandler): void {
    this.glossaireHandler = handler;
  }

  /** fiche 20261128093846629 — GET /api/help/<projet> : commandes, skills et agents (`ezk help --json`). */
  setHelpHandler(handler: ProjectReadHandler): void {
    this.helpHandler = handler;
  }

  /** fiche 20261104090518109 — GET /api/recipes/<projet>. */
  setRecipesHandler(handler: ProjectReadHandler): void {
    this.recipesHandler = handler;
  }

  /** fiche 20261114131616451 — GET /api/recipes/<projet>/<id> : le corps d'une recette. */
  setRecipeShowHandler(handler: RecipeShowHandler): void {
    this.recipeShowHandler = handler;
  }

  /** fiche 20261110191135802 — GET /api/process/<projet> : les étapes fines de chaque skill. */
  setProcessShowHandler(handler: ProjectReadHandler): void {
    this.processShowHandler = handler;
  }

  /** fiche 20261117114544792 — GET /api/graph/<projet> : les briques de la méthode et leurs liens. */
  setGraphHandler(handler: ProjectReadHandler): void {
    this.graphHandler = handler;
  }

  /** fiche 20260826072532537 — GET /api/retros/<projet> : les rétros capturées et leurs propositions. */
  setRetrosHandler(handler: ProjectReadHandler): void {
    this.retrosHandler = handler;
  }

  /** fiche 20261212140709423 — GET /api/mesures/<projet> : le dernier relevé du mesureur (`ezk mesure show --json`). */
  setMesuresHandler(handler: ProjectReadHandler): void {
    this.mesuresHandler = handler;
  }

  /** fiche 20261126170000113 — POST /api/now/close : ferme une alerte de la cloche (`ezk now close`). */
  setAlertCloseHandler(handler: AlertCloseHandler): void {
    this.alertCloseHandler = handler;
  }

  /** fiche 20261126170000112 — GET /api/now/<projet> : les alertes de la cloche (`ezk now --json`). */
  setNowHandler(handler: ProjectReadHandler): void {
    this.nowHandler = handler;
  }

  /** fiches 20261128093846710 et 20261212140709423 — GET /api/file/<projet>?path=…&base=… : un fichier Markdown, ou la déclaration d'une métrique, lecture gardée. */
  setFileHandler(handler: ProjectFileHandler): void {
    this.fileHandler = handler;
  }

  /** fiche 20261129163317060 — GET /api/image/<projet>?path=… : une image de preuve d'écran, lecture gardée. */
  setImageHandler(handler: ProjectImageHandler): void {
    this.imageHandler = handler;
  }

  /** fiches 20261129134050107 et 20261129134050138 — GET /api/law-object/<projet>?genre=&id= et GET /api/fiche/<projet>?id=, puis (20261129163317180) GET /api/dor/<projet>. */
  setObjectHandler(handler: ProjectObjectHandler): void {
    this.objectHandler = handler;
  }

  setEventBus(eventBus: EventBus): void {
    // F4: idempotent — wrapping `emit` more than once would broadcast each event
    // multiple times. Guard so a re-call (e.g. composition wiring) is a no-op.
    if (this.eventBusWired) return;
    this.eventBusWired = true;
    // Bridge all events to SSE clients
    const originalEmit = eventBus.emit.bind(eventBus);
    eventBus.emit = (eventType: string, payload: unknown) => {
      originalEmit(eventType, payload);
      this.broadcastSSE(eventType, payload);
    };
  }

  start(port: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = createServer((req, res) => {
        this.handleRequest(req, res);
      });

      this.server.on('error', reject);
      this.server.listen(port, '127.0.0.1', () => {
        this.boundPort = (this.server?.address() as AddressInfo).port;
        resolve();
      });
    });
  }

  private handleRequest(req: IncomingMessage, res: ServerResponse): void {
    // fiche 20261102165708468 — la garde passe avant toute route : un refus n'exécute rien.
    const verdict = guardRequest(
      {
        method: req.method ?? 'GET',
        host: req.headers.host,
        origin: req.headers.origin,
        contentType: req.headers['content-type'],
      },
      { daemonPort: this.boundPort, webPort: this.webPort },
    );
    if (!verdict.ok) {
      req.resume(); // vide le corps non lu : sinon la connexion se coupe en plein envoi
      res.writeHead(verdict.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: verdict.reason }));
      return;
    }

    if (req.method === 'GET' && req.url === '/health') {
      const health: HealthInfo = {
        status: 'ok',
        uptime: Math.floor((Date.now() - this.startedAt) / 1000),
        version: COP1_VERSION,
        pid: process.pid,
      };
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(health));
      return;
    }

    if (req.method === 'GET' && req.url?.startsWith('/api/supervision/history')) {
      const url = new URL(req.url, 'http://127.0.0.1');
      const limitRaw = url.searchParams.get('limit');
      const limitParsed = limitRaw ? Number.parseInt(limitRaw, 10) : 20;
      const limit =
        Number.isFinite(limitParsed) && limitParsed > 0 ? Math.min(limitParsed, 100) : 20;
      const projectRoot = url.searchParams.get('projectRoot') ?? undefined;
      const data = this.historyProvider?.({ limit, projectRoot }) ?? [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }

    if (req.method === 'GET' && req.url === '/api/supervision/runs') {
      const data = this.supervisionProvider?.() ?? [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }

    if (req.method === 'GET' && req.url === '/api/supervision/projects') {
      const data = this.projectsProvider?.() ?? [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }

    if (req.method === 'GET' && req.url === '/api/board') {
      let data: Record<string, unknown> = {};
      try {
        data = this.boardProvider?.() ?? {};
      } catch {
        data = {}; // le board dégrade proprement plutôt que de faire crasher le daemon
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }

    if (req.method === 'GET' && req.url === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(':ok\n\n');

      this.sseClients.add(res);
      req.on('close', () => {
        this.sseClients.delete(res);
      });
      return;
    }

    if (req.method === 'GET' && req.url === '/api/auth/check') {
      void this.handleAuthCheck(res);
      return;
    }

    // ADR-035 D4 — abandon d'un run orphelin depuis le Moniteur
    if (req.method === 'POST' && req.url === '/api/supervision/runs/abandon') {
      void this.handleRunAbandon(req, res);
      return;
    }

    // fiche 0063 — ancrage projet (geste humain)
    if (req.method === 'POST' && req.url === '/api/supervision/projects/anchor') {
      void this.handleProjectAnchor(req, res);
      return;
    }

    // fiche 20261102151630248 — le pouce de revue, posé par la commande de la méthode
    if (req.method === 'POST' && req.url === '/api/verdict') {
      this.handleVerdict(req, res);
      return;
    }

    // fiche 20261114131617010 — la rétro demandée : déposée par la commande de la méthode, jamais jouée
    if (req.method === 'POST' && req.url === '/api/retro-request') {
      this.handleRetroRequest(req, res);
      return;
    }

    // fiche 20260826222044335 — la loi d'un projet, servie depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/law/')) {
      this.handleProjectRead('/api/law/', 'law_unavailable', this.lawHandler, req.url, res);
      return;
    }

    // fiche 20261128093846629 — l'annuaire de la méthode, servi depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/help/')) {
      this.handleProjectRead('/api/help/', 'help_unavailable', this.helpHandler, req.url, res);
      return;
    }

    // fiche 20261129144920465 — le glossaire de la méthode, servi depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/glossaire/')) {
      this.handleProjectRead(
        '/api/glossaire/',
        'glossaire_unavailable',
        this.glossaireHandler,
        req.url,
        res,
      );
      return;
    }

    // fiche 20261104090518109 — les recettes d'un projet, servies depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/recipes/')) {
      if ((req.url.split('?')[0] ?? '').includes('/', '/api/recipes/'.length)) {
        this.handleRecipeShow(req.url, res);
        return;
      }
      this.handleProjectRead(
        '/api/recipes/',
        'recipes_unavailable',
        this.recipesHandler,
        req.url,
        res,
      );
      return;
    }

    // fiche 20261110191135802 — les étapes fines de chaque skill, servies depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/process/')) {
      this.handleProjectRead(
        '/api/process/',
        'process_unavailable',
        this.processShowHandler,
        req.url,
        res,
      );
      return;
    }

    // fiche 20261117114544792 — le graphe de la méthode, servi depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/graph/')) {
      this.handleProjectRead('/api/graph/', 'graph_unavailable', this.graphHandler, req.url, res);
      return;
    }

    // fiche 20261126170000112 — les alertes de la cloche, servies depuis la mémoire du daemon
    // fiche 20261126170000113 — fermer une alerte de la cloche, par la commande de la méthode
    if (req.method === 'POST' && req.url === '/api/now/close') {
      this.handleAlertClose(req, res);
      return;
    }

    if (req.method === 'GET' && req.url?.startsWith('/api/now/')) {
      this.handleProjectRead('/api/now/', 'now_unavailable', this.nowHandler, req.url, res);
      return;
    }

    // fiche 20261128093846710 — un fichier Markdown, lu à la demande par la lecture gardée
    if (req.method === 'GET' && req.url?.startsWith('/api/file/')) {
      void this.handleFileRead(req.url, res);
      return;
    }

    // fiche 20261129163317060 — une image de preuve d'écran, lue à la demande par la lecture gardée
    if (req.method === 'GET' && req.url?.startsWith('/api/image/')) {
      void this.handleImageRead(req.url, res);
      return;
    }

    // fiches 20261129134050107 et 20261129134050138 — un objet de la loi, une fiche : lus à la demande
    if (
      req.method === 'GET' &&
      (req.url?.startsWith('/api/law-object/') ||
        req.url?.startsWith('/api/fiche/') ||
        req.url?.startsWith('/api/dor/'))
    ) {
      void this.handleObjectRead(req.url, res);
      return;
    }

    // fiche 20260826072532537 — les rétros capturées, servies depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/retros/')) {
      this.handleProjectRead(
        '/api/retros/',
        'retros_unavailable',
        this.retrosHandler,
        req.url,
        res,
      );
      return;
    }

    // fiche 20261212140709423 — les mesures, servies depuis la mémoire du daemon
    if (req.method === 'GET' && req.url?.startsWith('/api/mesures/')) {
      this.handleProjectRead(
        '/api/mesures/',
        'mesures_unavailable',
        this.mesuresHandler,
        req.url,
        res,
      );
      return;
    }

    // fiche 0021 — GET /api/blocages + POST /api/blocages/:id/resolve. The
    // handler returns true when it owns the route (response already written).
    if (this.blocageApiHandler?.handle(req, res)) {
      return;
    }

    // E4 — epoch-1 pilot routes (/api/orchestrator/*, /api/sprint/status) removed → 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not_found' }));
  }

  /** Chunked JSON body parse with a MAX_BODY_SIZE guard. */
  private readJsonBody(
    req: IncomingMessage,
    res: ServerResponse,
    onParsed: (parsed: unknown) => void,
  ): void {
    let body = '';
    let bodySize = 0;
    req.on('data', (chunk: Buffer) => {
      bodySize += chunk.length;
      if (bodySize > MAX_BODY_SIZE) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Request body too large' }));
        req.destroy();
        return;
      }
      body += chunk.toString();
    });
    req.on('end', () => {
      if (bodySize > MAX_BODY_SIZE) return;
      try {
        onParsed(body ? JSON.parse(body) : {});
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: message }));
      }
    });
  }

  private handleProjectRead(
    prefix: string,
    unavailable: string,
    handler: ProjectReadHandler | null,
    url: string,
    res: ServerResponse,
  ): void {
    if (!handler) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: unavailable }));
      return;
    }
    let projet = '';
    try {
      projet = decodeURIComponent((url.split('?')[0] ?? '').slice(prefix.length));
    } catch {
      projet = '';
    }
    const { status, body } =
      projet && !projet.includes('/')
        ? handler.read(projet)
        : { status: 404, body: { error: 'not_found' } };
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  }

  /** fiche 20261114131616451 — `/api/recipes/<projet>/<id>` : deux segments décodés, rien d'autre. */
  private handleRecipeShow(url: string, res: ServerResponse): void {
    const reply = (status: number, body: unknown): void => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (!this.recipeShowHandler) {
      reply(503, { error: 'recipes_unavailable' });
      return;
    }
    let segments: string[] = [];
    try {
      segments = (url.split('?')[0] ?? '')
        .slice('/api/recipes/'.length)
        .split('/')
        .map(decodeURIComponent);
    } catch {
      segments = [];
    }
    const [projet, id] = segments;
    if (segments.length !== 2 || !projet || !id || projet.includes('/') || id.includes('/')) {
      reply(404, { error: 'not_found' });
      return;
    }
    const { status, body } = this.recipeShowHandler.read(projet, id);
    reply(status, body);
  }

  private async handleFileRead(url: string, res: ServerResponse): Promise<void> {
    const reply = (status: number, body: unknown): void => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (!this.fileHandler) return reply(503, { error: 'file_unavailable' });
    const [pathname = '', query = ''] = url.split('?');
    const params = new URLSearchParams(query);
    let projet = '';
    try {
      projet = decodeURIComponent(pathname.slice('/api/file/'.length));
    } catch {
      projet = '';
    }
    if (!projet || projet.includes('/')) return reply(404, { error: 'not_found' });
    const { status, body } = await this.fileHandler
      .read(projet, params.get('path'), params.get('base') ?? 'projet')
      .catch(() => ({
        status: 500,
        body: { error: 'illisible', message: 'Ce fichier n’a pas pu être lu.' },
      }));
    reply(status, body);
  }

  private async handleImageRead(url: string, res: ServerResponse): Promise<void> {
    const refuse = (status: number, body: unknown): void => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (!this.imageHandler) return refuse(503, { error: 'image_unavailable' });
    const [pathname = '', query = ''] = url.split('?');
    let projet = '';
    try {
      projet = decodeURIComponent(pathname.slice('/api/image/'.length));
    } catch {
      projet = '';
    }
    if (!projet || projet.includes('/')) return refuse(404, { error: 'not_found' });
    const reading = await this.imageHandler
      .read(projet, new URLSearchParams(query).get('path'))
      .catch(
        (): ImageReading => ({
          status: 500,
          body: { error: 'illisible', message: 'Cette image n’a pas pu être lue.' },
        }),
      );
    if (!('image' in reading)) return refuse(reading.status, reading.body);
    // Le type vient de l'extension, jamais du contenu ; `nosniff` interdit au navigateur de le deviner.
    res.writeHead(200, {
      'Content-Type': reading.image.contentType,
      'Content-Length': reading.image.bytes.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
    });
    res.end(reading.image.bytes);
  }

  private async handleObjectRead(url: string, res: ServerResponse): Promise<void> {
    const reply = (status: number, body: unknown): void => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (!this.objectHandler) return reply(503, { error: 'object_unavailable' });
    const prefix =
      ['/api/law-object/', '/api/dor/', '/api/fiche/'].find((p) => url.startsWith(p)) ??
      '/api/fiche/';
    const [pathname = '', query = ''] = url.split('?');
    const params = new URLSearchParams(query);
    let projet = '';
    try {
      projet = decodeURIComponent(pathname.slice(prefix.length));
    } catch {
      projet = '';
    }
    if (!projet || projet.includes('/')) return reply(404, { error: 'not_found' });
    const read =
      prefix === '/api/law-object/'
        ? this.objectHandler.lawObject(projet, params.get('genre'), params.get('id'))
        : prefix === '/api/dor/'
          ? this.objectHandler.dor(projet)
          : this.objectHandler.fiche(projet, params.get('id'));
    const { status, body } = await read.catch(() => ({
      status: 500,
      body: { error: 'illisible', message: 'Cet objet n’a pas pu être lu.' },
    }));
    reply(status, body);
  }

  private async handleAuthCheck(res: ServerResponse): Promise<void> {
    const result: AuthCheckResult = this.authChecker
      ? await this.authChecker()
      : {
          ok: false,
          model: null,
          error: 'auth checker not configured',
          availability: 'unavailable',
        };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
  }

  private async handleRunAbandon(req: IncomingMessage, res: ServerResponse): Promise<void> {
    this.readJsonBody(req, res, (parsed) => {
      const body = parsed as { runDir?: string };
      if (!body.runDir || typeof body.runDir !== 'string') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'runDir field is required (string)' }));
        return;
      }

      if (!this.runAbandonHandler) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'abandon handler not configured' }));
        return;
      }

      void this.runAbandonHandler
        .execute(body.runDir)
        .then(({ status, body: responseBody }) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(responseBody));
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        });
    });
  }

  private async handleProjectAnchor(req: IncomingMessage, res: ServerResponse): Promise<void> {
    this.readJsonBody(req, res, (parsed) => {
      if (!this.projectAnchorHandler) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'anchor handler not configured' }));
        return;
      }
      void this.projectAnchorHandler
        .execute(parsed)
        .then(({ status, body: responseBody }) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(responseBody));
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        });
    });
  }

  private handleVerdict(req: IncomingMessage, res: ServerResponse): void {
    this.readJsonBody(req, res, (parsed) => {
      if (!this.verdictHandler) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'verdict handler not configured' }));
        return;
      }
      void this.verdictHandler
        .execute(parsed)
        .then(({ status, body: responseBody }) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(responseBody));
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        });
    });
  }

  private handleAlertClose(req: IncomingMessage, res: ServerResponse): void {
    this.readJsonBody(req, res, (parsed) => {
      if (!this.alertCloseHandler) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'alert close handler not configured' }));
        return;
      }
      void this.alertCloseHandler
        .execute(parsed)
        .then(({ status, body: responseBody }) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(responseBody));
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        });
    });
  }

  private handleRetroRequest(req: IncomingMessage, res: ServerResponse): void {
    this.readJsonBody(req, res, (parsed) => {
      if (!this.retroRequestHandler) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'retro request handler not configured' }));
        return;
      }
      void this.retroRequestHandler
        .execute(parsed)
        .then(({ status, body: responseBody }) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(responseBody));
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        });
    });
  }

  private broadcastSSE(eventType: string, payload: unknown): void {
    const data = JSON.stringify({
      eventType,
      timestamp: new Date().toISOString(),
      payload,
    });
    const message = `data: ${data}\n\n`;

    for (const client of this.sseClients) {
      try {
        client.write(message);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      // Close all SSE clients
      for (const client of this.sseClients) {
        client.end();
      }
      this.sseClients.clear();

      if (!this.server) {
        resolve();
        return;
      }
      this.server.close(() => {
        this.server = null;
        resolve();
      });
    });
  }

  get listening(): boolean {
    return this.server?.listening ?? false;
  }
}
