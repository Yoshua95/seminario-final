const text = (value) => typeof value === 'string' ? value.trim() : '';

// Presentation only. A sealed agreement takes precedence over the original
// request; historical operations without an agreement retain their route.
export function operationDeliveryPresentation(originalRoute, agreement) {
 const original = typeof originalRoute === 'string' ? originalRoute : '';
 const mode = agreement?.agreed_mode;
 if (!['home', 'pickup'].includes(mode)) return {route:original,modeLabel:null,destination:null};
 const modeLabel = mode === 'home' ? 'Envío a domicilio' : 'Retiro en el depósito del operador';
 const place = mode === 'home' ? agreement.delivery_address : (agreement.pickup_snapshot ?? agreement.pickup_summary);
 const destination = [text(place?.city), text(place?.province), 'Argentina'].filter(Boolean).join(', ');
 const knownPlace = text(place?.city) || text(place?.province);
 const origin = original.includes('→') ? original.split('→')[0].trim() : '';
 const target = `${modeLabel} · ${knownPlace ? destination : 'Destino pendiente de revisión'}`;
 return {route:origin ? `${origin} → ${target}` : target,modeLabel,destination:knownPlace ? destination : null};
}
