export function parseDatabaseUrl(prismaUrl?: string): string {
  if (!prismaUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  if (prismaUrl.startsWith('postgresql://') || prismaUrl.startsWith('postgres://')) {
    return prismaUrl;
  }

  if (prismaUrl.startsWith('prisma+postgres://')) {
    try {
      const url = new URL(prismaUrl);
      const apiKey = url.searchParams.get('api_key');
      
      if (apiKey) {
        const decoded = Buffer.from(apiKey, 'base64').toString('utf-8');
        const config = JSON.parse(decoded);
        
        if (config.databaseUrl) {
          return config.databaseUrl;
        }
      }
    } catch (error) {
      console.warn('Failed to parse Prisma connection string, using as-is:', error);
    }
  }

  return prismaUrl;
}

