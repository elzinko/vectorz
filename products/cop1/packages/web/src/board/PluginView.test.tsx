import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { PluginView } from './PluginView.js';
import type { ProjectConfig } from './configModel.js';

afterEach(cleanup);

const config = (over: Partial<ProjectConfig> = {}): ProjectConfig => ({
  releaseGate: true,
  github: 'coupé (100 % local)',
  integration: 'local-squash',
  root: '/Users/moi/vectorz',
  file: '.vectorz/config.yml',
  ...over,
});

/** Ce que dit la ligne de réglage `lab` : sa valeur et son geste. */
function row(lab: string): HTMLElement {
  return screen.getByText(lab, { selector: '.lab' }).closest('.srow') as HTMLElement;
}

const chips = (lab: string): (string | null)[] => Array.from(row(lab).querySelectorAll('.chip')).map((c) => c.textContent);

describe('PluginView — la page du plugin GitHub', () => {
  it('l’en-tête dit « GitHub » et son état : coupé, activé ou partiel', () => {
    const { rerender } = render(<PluginView config={config()} />);
    expect(screen.getByRole('heading', { level: 2, name: 'GitHub' })).toBeTruthy();
    expect(screen.getByText('coupé', { selector: '.chip' })).toBeTruthy();

    rerender(<PluginView config={config({ github: 'branché (PR, CI, revue Codex)' })} />);
    expect(screen.getByText('activé', { selector: '.chip' })).toBeTruthy();

    rerender(<PluginView config={config({ github: 'PR on · CI off · revue Codex on' })} />);
    expect(screen.getByText('partiel', { selector: '.chip' })).toBeTruthy();
  });

  it('une ligne par réglage publié, dans l’ordre de la maquette, avec sa valeur', () => {
    render(<PluginView config={config({ github: 'PR on · CI off · revue Codex on' })} />);
    const labs = Array.from(document.querySelectorAll('.srow .lab')).map((e) => e.textContent);
    expect(labs).toEqual(['Pull requests', 'Tests GitHub', 'Revue Codex', 'Intégration sans PR']);
    expect(row('Pull requests').querySelector('.chip')?.textContent).toBe('oui');
    expect(row('Tests GitHub').querySelector('.chip')?.textContent).toBe('non');
    expect(chips('Intégration sans PR')).toEqual(['local', 'squash']);
  });

  it('chaque capacité propose son geste ; le clic montre la commande sans rien exécuter', async () => {
    render(<PluginView config={config({ github: 'PR on · CI off · revue Codex on' })} />);
    expect(row('Pull requests').querySelector('button.btn')?.textContent).toBe('non');
    await userEvent.click(row('Pull requests').querySelector('button.btn') as HTMLElement);
    expect(row('Pull requests').textContent).toContain('ezk config github pr off');
    expect(row('Tests GitHub').querySelector('button.btn')?.textContent).toBe('oui');
    await userEvent.click(row('Tests GitHub').querySelector('button.btn') as HTMLElement);
    expect(row('Tests GitHub').textContent).toContain('ezk config github ci on');
  });

  it('le plugin entier : « Activer » quand il est coupé, la commande est montrée', async () => {
    render(<PluginView config={config()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Activer' }));
    expect(document.querySelector('.vh [role="status"]')?.textContent).toContain('ezk config github on');
  });

  it('un plugin partiel offre Activer et Désactiver', () => {
    render(<PluginView config={config({ github: 'PR on · CI off · revue Codex on' })} />);
    const head = document.querySelector('.vh') as HTMLElement;
    expect(Array.from(head.querySelectorAll('button.btn')).map((b) => b.textContent)).toEqual(['Activer', 'Désactiver']);
  });

  it('l’intégration sans PR n’a aucun geste : elle dit le fichier et la clé', () => {
    render(<PluginView config={config({ integration: 'push-ff' })} />);
    const r = row('Intégration sans PR');
    expect(chips('Intégration sans PR')).toEqual(['push', 'avance rapide']);
    expect(r.querySelector('button.btn')).toBeNull();
    expect(r.querySelector('.ibtn')?.getAttribute('title')).toContain('.vectorz/config.yml, clé integration');
  });

  it('un réglage non publié reste « non publié » et n’offre aucun geste', () => {
    render(<PluginView config={config({ github: 'à définir', integration: undefined })} />);
    expect(row('Pull requests').textContent).toContain('non publié');
    expect(row('Intégration sans PR').textContent).toContain('non publié');
    expect(document.querySelectorAll('button.btn')).toHaveLength(0);
  });
});
