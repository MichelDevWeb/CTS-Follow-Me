import { z } from 'zod';

const envSchema = z.object({
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  
  // Mapbox
  NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: z.string().min(1),
  
  // Socket.io
  NEXT_PUBLIC_SOCKET_URL: z.string().url().optional().default('http://localhost:3000'),
  
  // App
  NEXT_PUBLIC_APP_URL: z.string().url().optional().default('http://localhost:3000'),
});

const serverEnvSchema = envSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  DATABASE_URL: z.string().min(1).optional(),
});

function getClientConfig() {
  return {
    supabase: {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    },
    mapbox: {
      accessToken: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || '',
    },
    socket: {
      url: process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000',
    },
    app: {
      url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    },
  };
}

function getServerConfig() {
  return {
    ...getClientConfig(),
    supabase: {
      ...getClientConfig().supabase,
      serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    },
    database: {
      url: process.env.DATABASE_URL || '',
    },
  };
}

export const clientConfig = getClientConfig();
export const serverConfig = typeof window === 'undefined' ? getServerConfig() : null;

export type ClientConfig = ReturnType<typeof getClientConfig>;
export type ServerConfig = ReturnType<typeof getServerConfig>;
