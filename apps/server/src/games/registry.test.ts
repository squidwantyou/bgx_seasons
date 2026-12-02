import { describe, expect, it } from 'vitest';
import { listGames, registerGame } from './registry.js';
import type { AnyGamePlugin } from './types.js';

function fake(id: string, order?: number): AnyGamePlugin {
  return { meta: { id, name: id, tagline: '', minPlayers: 2, maxPlayers: 2, order } } as AnyGamePlugin;
}

describe('catalog order from host B2', () => {
  it('sorts by priority, default 100, then stable game id', () => {
    registerGame(fake('zeta'));
    registerGame(fake('seasons', 0));
    registerGame(fake('alpha'));
    registerGame(fake('reversi', 5));
    expect(listGames().map((game) => game.id)).toEqual(['seasons', 'reversi', 'alpha', 'zeta']);
  });
});
