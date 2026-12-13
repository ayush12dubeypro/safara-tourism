import { env } from '../../config/env.js';
import { DemoTravelProvider } from './providers/demo/DemoTravelProvider.js';
import { HandoffTravelProvider } from './providers/handoff/HandoffTravelProvider.js';
import { AuthorizedTravelProvider } from './providers/authorized/AuthorizedTravelProvider.js';

export function createTravelProvider() {
  if (env.bookingMode === 'authorized_api') return new AuthorizedTravelProvider();
  if (env.bookingMode === 'handoff') return new HandoffTravelProvider();
  return new DemoTravelProvider();
}
