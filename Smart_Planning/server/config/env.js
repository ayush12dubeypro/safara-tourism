try {
  process.loadEnvFile?.(new URL('../../.env', import.meta.url));
} catch {
  /* .env is optional; shell env variables remain active */
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3001),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  bookingMode: process.env.BOOKING_MODE || 'demo',
  providers: {
    trains: {
      enabled: process.env.RAIL_PROVIDER_ENABLED === 'true',
      searchUrl: process.env.RAIL_SEARCH_URL || '',
      revalidateUrl: process.env.RAIL_REVALIDATE_URL || '',
      checkoutUrl: process.env.RAIL_CHECKOUT_URL || '',
      apiKey: process.env.RAIL_API_KEY || '',
      clientId: process.env.RAIL_CLIENT_ID || '',
      clientSecret: process.env.RAIL_CLIENT_SECRET || '',
    },
    flights: {
      enabled: process.env.FLIGHT_PROVIDER_ENABLED === 'true',
      searchUrl: process.env.FLIGHT_SEARCH_URL || '',
      revalidateUrl: process.env.FLIGHT_REVALIDATE_URL || '',
      checkoutUrl: process.env.FLIGHT_CHECKOUT_URL || '',
      apiKey: process.env.FLIGHT_API_KEY || '',
    },
    buses: {
      enabled: process.env.BUS_PROVIDER_ENABLED === 'true',
      searchUrl: process.env.BUS_SEARCH_URL || '',
      revalidateUrl: process.env.BUS_REVALIDATE_URL || '',
      checkoutUrl: process.env.BUS_CHECKOUT_URL || '',
      apiKey: process.env.BUS_API_KEY || '',
    },
    hotels: {
      enabled: process.env.HOTEL_PROVIDER_ENABLED === 'true',
      searchUrl: process.env.HOTEL_SEARCH_URL || '',
      revalidateUrl: process.env.HOTEL_REVALIDATE_URL || '',
      checkoutUrl: process.env.HOTEL_CHECKOUT_URL || '',
      apiKey: process.env.HOTEL_API_KEY || '',
    },
  },
};

export function isDemoMode() {
  return env.bookingMode === 'demo';
}
