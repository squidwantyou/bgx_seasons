import {
  seasonsActionSchema,
  seasonsCatalog,
  seasonsDefaultOptions,
  seasonsOptionsSchema,
  type SeasonsAction,
  type SeasonsGameView,
  type SeasonsOptions,
} from '@bgx/seasons/protocol/seasons';
import type { GamePlugin } from '@bgx/game-kit/server';
import { seasons, type SeasonsState } from './engine.js';

/** 四季物语插件：目录信息 + 动作校验 + 引擎。 */
export const plugin: GamePlugin<
  SeasonsState,
  SeasonsGameView,
  SeasonsAction,
  SeasonsOptions
> = {
  ...seasons,
  meta: seasonsCatalog,
  actionType: (action) => action.type,
  actionSchema: seasonsActionSchema,
  optionSchema: seasonsOptionsSchema,
  defaultOptions: seasonsDefaultOptions,
};

export default plugin;
