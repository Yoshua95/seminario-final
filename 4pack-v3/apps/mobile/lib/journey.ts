export type Place = { name: string; lat: number; lon: number; level?:'city'|'country' };
// Approximate city centres, not geocoding or device/GPS positions.
const cities: Array<Place & { aliases: string[] }> = [
  { name: "Shenzhen", lat: 22.5, lon: 114.1, aliases: ["shenzhen","深圳"] },
  {
    name: "Guangzhou",
    lat: 23.1,
    lon: 113.3,
    aliases: ["guangzhou", "canton","广州"],
  },
  { name: "Shanghai", lat: 31.2, lon: 121.5, aliases: ["shanghai", "shangai","上海"] },
  {name:'Hangzhou',lat:30.27,lon:120.15,aliases:['hangzhou','杭州']},
  {name:'Ningbo',lat:29.87,lon:121.55,aliases:['ningbo','宁波']},
  { name: "Hong Kong", lat: 22.3, lon: 114.2, aliases: ["hong kong"] },
  {
    name: "Buenos Aires",
    lat: -34.6,
    lon: -58.4,
    aliases: ["buenos aires", "caba"],
  },
  { name: "Córdoba", lat: -31.4, lon: -64.2, aliases: ["cordoba"] },
  { name: "Miami", lat: 25.8, lon: -80.2, aliases: ["miami"] },
];
export function resolvePlace(text?: unknown): Place | null {
  // Milestones such as "Oferta adjudicada" legitimately have no location.
  // The map must omit an unknown point rather than crash the home screen.
  if (typeof text !== "string" || !text.trim()) return null;
  const value = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const city=cities.find((c) => c.aliases.some((a) => value.includes(a)));
  if(city)return {...city,level:'city'};
  if(value.includes('china')||value.includes('中国')||/\bcn\b/.test(value))return {name:'China',lat:35.86,lon:104.2,level:'country'};
  if(value.includes('argentina')||/\bar\b/.test(value))return {name:'Argentina',lat:-38.4,lon:-63.6,level:'country'};
  return null;
}
export function resolveRoute(route?: unknown) {
  if (typeof route !== "string") return null;
  const parts = route.split("→");
  if (parts.length !== 2) return null;
  const origin = resolvePlace(parts[0]),
    destination = resolvePlace(parts[1]);
  return origin && destination ? { origin, destination } : null;
}
export function preAwardRoute(route?:string){
 const resolved=resolveRoute(route);
 if(resolved?.destination.level==='country'&&['China','Shenzhen','Guangzhou','Shanghai','Hangzhou','Ningbo','Hong Kong'].includes(resolved.origin.name))return 'China → Argentina';
 return route;
}
export function homeAction(
  operation: { id: string; awardedAt?: string } | null,
  cargo: { id: string; createdAt?: string;offerCount?:number } | null,
) {
  if (
    cargo &&
    ((cargo.offerCount??0)>0||!operation ||
      Date.parse(cargo.createdAt ?? "") > Date.parse(operation.awardedAt ?? ""))
  )
    return { label: "Comparar ofertas", kind: "offers" as const, id: cargo.id };
  if (operation)
    return {
      label: "Ver seguimiento",
      kind: "tracking" as const,
      id: operation.id,
    };
  if (cargo)
    return { label: "Comparar ofertas", kind: "offers" as const, id: cargo.id };
  return { label: "Publicar carga", kind: "publish" as const, id: null };
}
export const categories = [
  "Indumentaria y textiles",
  "Marroquinería",
  "Electrónica",
  "Hogar",
  "Repuestos",
  "Otro",
];
