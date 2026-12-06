// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';

/** Turns the reveal's pages with Enter until the action menu shows up. */
async function readReveal(user: ReturnType<typeof userEvent.setup>) {
  for (let i = 0; i < 10 && !screen.queryByRole('menu'); i++) {
    await user.keyboard('{Enter}');
  }
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
  window.localStorage.clear();
});

describe('App', () => {
  it('opens on the home screen with the three modes', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /personality test/i })).toBeInTheDocument();
    const modes = within(screen.getByRole('radiogroup'));
    expect(modes.getByRole('radio', { name: 'Classic (8 questions)' })).toBeChecked();
    expect(modes.getByRole('radio', { name: 'Full (24 questions)' })).toBeInTheDocument();
    const allStars = modes.getByRole('radio', { name: 'All-Stars (24 questions)' });
    expect(allStars).toHaveAccessibleDescription(/same test, with 335 possible Pokémon/);
    // A decorative line sets it apart from the games' two tests.
    expect(allStars.previousElementSibling).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('plays a classic game to the reveal with the keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.keyboard('{Enter}'); // Classic

    for (let i = 0; i < 20 && screen.queryByRole('progressbar'); i++) {
      if (screen.queryByRole('radio', { name: 'Boy.' })) break;
      await user.keyboard('{ArrowDown}{Enter}');
    }
    expect(
      screen.getByRole('radiogroup', { name: 'Are you a boy or a girl?' }),
    ).toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('status', { name: '' })).toHaveTextContent(/Result: \w+ nature/);
    expect(window.location.search).toMatch(/^\?r=[A-Za-z]+-male$/);
    await readReveal(user);
    const menu = within(screen.getByRole('menu', { name: 'What next?' }));
    expect(menu.getByRole('menuitem', { name: 'Score details' })).toHaveFocus();
    await user.keyboard('{Enter}');
    const scores = screen.getByRole('dialog', { name: 'Score details' });
    expect(within(scores).getByRole('table')).toBeInTheDocument();
    expect(within(scores).getByRole('button', { name: 'Back' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(menu.getByRole('menuitem', { name: 'Score details' })).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}{Enter}'); // Play again
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('names the game of each question and can hide it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.keyboard('{Enter}');
    expect(screen.getByText(/^From /)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hide game' }));
    expect(screen.queryByText(/^From /)).not.toBeInTheDocument();
    expect(window.localStorage.getItem('pmd-test.game-badge')).toBe('false');
    expect(screen.getByRole('button', { name: 'Show game' })).toBeInTheDocument();
  });

  it('keeps the credits folded until asked', async () => {
    const user = userEvent.setup();
    render(<App />);
    const credits = screen.getByText('Credits & legal');
    expect(screen.getByText(/CC BY-NC 4\.0/)).not.toBeVisible();
    await user.click(credits);
    expect(screen.getByText(/CC BY-NC 4\.0/)).toBeVisible();
  });

  it('opens a shared result straight on the reveal', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?r=Quiet-female');
    render(<App />);
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('Result: Quiet nature.');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('You will be a Chikorita!');
    await readReveal(user);
    expect(screen.getByRole('menuitem', { name: 'Take the test' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Score details' })).not.toBeInTheDocument();
  });

  it('switches to French and remembers it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'FR, Passer en français' }));
    expect(screen.getByRole('heading', { name: /test de personnalité/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Classique (8 questions)' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr');
    expect(window.localStorage.getItem('pmd-test.locale')).toBe('"fr"');
    await user.click(screen.getByRole('button', { name: 'EN, Switch to English' }));
    expect(document.documentElement.lang).toBe('en');
  });

  it('plays in French up to a French reveal', async () => {
    window.localStorage.setItem('pmd-test.locale', '"fr"');
    const user = userEvent.setup();
    render(<App />);
    await user.keyboard('{Enter}');
    for (let i = 0; i < 20 && !screen.queryByRole('radio', { name: 'Une fille.' }); i++) {
      await user.keyboard('{Enter}');
    }
    expect(
      screen.getByRole('radiogroup', { name: 'Êtes-vous un garçon ou une fille\u00a0?' }),
    ).toBeInTheDocument();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(/Résultat\s*: type \S+\./);
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(/Vous serez un \S+/);
  });

  it('opens a shared All-Stars result with its portrait and tier', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?r=Relaxed-female-slowpoke');
    render(<App />);
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('You will be a Slowpoke!');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('Rarity: Uncommon');
    await readReveal(user);
    expect(screen.getByRole('figure')).toHaveTextContent('SlowpokeRelaxed natureRarity: Uncommon');
    expect(screen.getByRole('figure').querySelector('img')).toHaveAttribute(
      'src',
      '/portraits/every/slowpoke.png',
    );
    expect(window.location.search).toBe('?r=Relaxed-female-slowpoke');
  });

  it('ignores a malformed shared result', () => {
    window.history.replaceState(null, '', '/?r=Grumpy-male');
    render(<App />);
    expect(screen.getByRole('heading', { name: /personality test/i })).toBeInTheDocument();
  });
});
