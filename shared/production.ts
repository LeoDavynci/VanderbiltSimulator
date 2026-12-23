// Classification for analytics only. Authentication and moderation are independent.
export function productionOrigin(origin: string | null): boolean {
  if (!origin) return false;
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === "https:" && hostname.includes(".") &&
      !/(^|\.)(localhost|local|test|invalid)\.?$|^[\d.]+$/i.test(hostname);
  } catch {
    return false;
  }
}

export function productionGame(build: boolean, deployment: string, origin: string, configured?: string): boolean {
  if (!build || !productionOrigin(origin)) return false;
  if (deployment) return deployment === "production" && (!configured || origin === configured);
  return origin === configured;
}
