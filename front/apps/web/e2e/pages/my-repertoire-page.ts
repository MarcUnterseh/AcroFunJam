import { expect, type Locator, type Page } from '@playwright/test';

export const myRepertoirePath = '/je-sais-faire';

export type PracticeRole = 'base' | 'flyer';

/** A row as the page presents it: « pose Bird », « transition Throne → Bird », « transition Ninja Star (Star → Star) ». */
export type PresentedRow = { element: string; base: boolean; flyer: boolean };

/** A transition row: its group « Depuis … », its label (« Vers Throne », « Ninja Star, vers Star ») and its boxes. */
export type PresentedTransition = PresentedRow & { from: string; label: string; designation: string };

/** « Vers Throne » → Throne; « Ninja Star, vers Star » → Ninja Star and Star. */
const readLabel = (label: string): { name: string | null; to: string } => {
  const named = /^(.+), vers (.+)$/.exec(label);
  if (named) return { name: named[1]!, to: named[2]! };
  return { name: null, to: label.replace(/^Vers /, '') };
};

/**
 * Page object of « Ce que je sais faire » (docs/design/ecrans/15b-ce-que-je-sais-faire.md): selectors by role and
 * accessible name; the groups « Depuis … » are read through their h3 and the list right after it.
 */
export class MyRepertoirePage {
  constructor(private readonly page: Page) {}

  get main(): Locator {
    return this.page.getByRole('main');
  }

  get title(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Ce que je sais faire', exact: true });
  }

  get boxes(): Locator {
    return this.main.getByRole('checkbox', { name: /^Je sais faire / });
  }

  get searchField(): Locator {
    return this.main.getByRole('searchbox', { name: 'Rechercher une pose ou une transition' });
  }

  section(title: string): Locator {
    return this.main.getByRole('region', { name: title, exact: true });
  }

  view(label: string): Locator {
    return this.main.getByRole('radio', { name: label, exact: true });
  }

  box(item: string, role: PracticeRole): Locator {
    return this.main.getByRole('checkbox', { name: `Je sais faire ${item} en ${role}`, exact: true });
  }

  /** The row of a pose, by its name. */
  poseRow(name: string): Locator {
    return this.section('Poses')
      .getByRole('listitem')
      .filter({ has: this.page.getByRole('link', { name, exact: true }) });
  }

  /** The row of a transition, by its start pose and its label under « Depuis … ». */
  transitionRow(from: string, label: string): Locator {
    return this.group(from)
      .getByRole('listitem')
      .filter({ has: this.page.getByRole('link', { name: label, exact: true }) });
  }

  /** The list of the group « Depuis … »: the list right after its title. */
  group(from: string): Locator {
    return this.section('Transitions')
      .getByRole('heading', { level: 3, name: `Depuis ${from}`, exact: true })
      .locator('xpath=following-sibling::ul[1]');
  }

  /** Opens the page, and waits until its body is shown (boxes, or a message without any). */
  async open(query = ''): Promise<void> {
    await this.page.goto(`${myRepertoirePath}${query}`);
    await this.expectLoaded();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.title).toBeVisible();
    await expect(this.searchField.or(this.main.getByRole('alert')).first()).toBeVisible();
  }

  async isOpen(): Promise<boolean> {
    return this.page.url().startsWith('http') && new URL(this.page.url()).pathname === myRepertoirePath;
  }

  async presentedPoses(): Promise<PresentedRow[]> {
    const section = this.section('Poses');
    if ((await section.count()) === 0) return [];
    const rows: PresentedRow[] = [];
    for (const row of await section.getByRole('listitem').all()) {
      const name = (await row.getByRole('link').first().innerText()).trim();
      rows.push({
        element: `pose ${name}`,
        base: await this.box(name, 'base').isChecked(),
        flyer: await this.box(name, 'flyer').isChecked(),
      });
    }
    return rows;
  }

  async presentedTransitions(): Promise<PresentedTransition[]> {
    const section = this.section('Transitions');
    if ((await section.count()) === 0) return [];
    const rows: PresentedTransition[] = [];
    for (const title of await section.getByRole('heading', { level: 3 }).all()) {
      const from = (await title.innerText()).trim().replace(/^Depuis /, '');
      const list = title.locator('xpath=following-sibling::ul[1]');
      for (const row of await list.getByRole('listitem').all()) {
        const label = (await row.getByRole('link').first().innerText()).trim();
        const { name, to } = readLabel(label);
        const spoken = name ? `la transition ${name}` : `la transition de ${from} vers ${to}`;
        rows.push({
          from,
          label,
          designation: name ?? `${from} → ${to}`,
          element: name ? `transition ${name} (${from} → ${to})` : `transition ${from} → ${to}`,
          base: await this.box(spoken, 'base').isChecked(),
          flyer: await this.box(spoken, 'flyer').isChecked(),
        });
      }
    }
    return rows;
  }
}
