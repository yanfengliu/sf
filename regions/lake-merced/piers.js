import { DECKS } from '../../src/world/ponds/decks.js';
import { walkway } from '../../src/world/assets/landmarks/timber.js';

export const footbridge = (ctx, near) => walkway(ctx, near, DECKS.merced, 'Lake Merced footbridge', { seed: 3 });
export const pierNorth = (ctx, near) => walkway(ctx, near, DECKS.pierNorth, 'fishing pier', { seed: 5 });
export const pierWest = (ctx, near) => walkway(ctx, near, DECKS.pierWest, 'fishing pier', { seed: 7 });
export const gangway = (ctx, near) => walkway(ctx, near, DECKS.gangway, 'boat dock', { seed: 9 });
export const rowers = (ctx, near) => walkway(ctx, near, DECKS.rowers, 'rowers dock', { seed: 11 });
export const pierSouth = (ctx, near) => { walkway(ctx, near, DECKS.pierSouth, 'fishing pier', { seed: 13 }); walkway(ctx, near, DECKS.southGangway, 'gangway to the pier', { seed: 15 }); };
