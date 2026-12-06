// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App.tsx';

/** Turns the reveal's pages with Enter until the action buttons show up. */
async function readReveal(user: ReturnType<typeof userEvent.setup>) {
  for (
    let i = 0;
    i < 10 && !screen.queryByRole('button', { name: /play again|take the test/i });
    i++
  ) {
    await user.keyboard('{Enter}');
  }
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('opens on the home screen with both modes', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /personality test/i })).toBeInTheDocument();
    const modes = within(screen.getByRole('radiogroup'));
    expect(modes.getByRole('radio', { name: 'Classic (8 questions)' })).toBeChecked();
    expect(modes.getByRole('radio', { name: 'Full (24 questions)' })).toBeInTheDocument();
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
    expect(screen.getByRole('button', { name: 'Score details' })).toBeInTheDocument();
  });

  it('opens a shared result straight on the reveal', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?r=Quiet-female');
    render(<App />);
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('Result: Quiet nature.');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('You will be a Chikorita!');
    await readReveal(user);
    expect(screen.getByRole('button', { name: 'Take the test' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Score details' })).not.toBeInTheDocument();
  });

  it('ignores a malformed shared result', () => {
    window.history.replaceState(null, '', '/?r=Grumpy-male');
    render(<App />);
    expect(screen.getByRole('heading', { name: /personality test/i })).toBeInTheDocument();
  });
});
