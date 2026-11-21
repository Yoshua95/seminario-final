// Local UI references only. No authorization decisions or offer writes.
export async function loadOfferVisit(load, acknowledge) {
  const result=await load();
  // Storage failure must not hide a successfully loaded offer list.
  // The prior reference remains in place, so a later visit can retry.
  try {await acknowledge(result);} catch {}
  return result;
}
export function createOfferSeenStore(storage, namespace = '4pack:offers-seen:v1') {
  const queues = new Map();
  const key = (account, cargo) => `${namespace}:${encodeURIComponent(account)}:${encodeURIComponent(cargo)}`;
  const serialize = (k, task) => {
    const next = (queues.get(k) ?? Promise.resolve()).catch(() => {}).then(task);
    queues.set(k, next);
    void next.finally(() => { if (queues.get(k) === next) queues.delete(k); }).catch(() => {});
    return next;
  };
  const snapshot = (offerIds, count) => ({
    ids: Array.isArray(offerIds) ? [...new Set(offerIds.filter(id => typeof id === 'string'))] : null,
    count: Math.max(0, count ?? offerIds?.length ?? 0),
  });
  const parse = raw => {try {const v=JSON.parse(raw);return v && Array.isArray(v.ids) && Number.isFinite(v.count) ? v : v && v.ids === null && Number.isFinite(v.count) ? v : null;} catch {return null;}};
  return {
    inspect(account, cargo, ids, count) {
      if (!account || !cargo) return Promise.reject(Error('Missing offer reference scope'));
      const k=key(account,cargo), current=snapshot(ids,count);
      return serialize(k,async()=>{
        const previous=parse(await storage.getItem(k));
        if(!previous) {await storage.setItem(k,JSON.stringify(current));return 0;}
        if(current.ids && previous.ids) {const seen=new Set(previous.ids);return current.ids.filter(id=>!seen.has(id)).length;}
        return Math.max(0,current.count-previous.count);
      });
    },
    acknowledge(account,cargo,ids,count) {
      if (!account || !cargo) return Promise.reject(Error('Missing offer reference scope'));
      const k=key(account,cargo);
      return serialize(k,()=>storage.setItem(k,JSON.stringify(snapshot(ids,count))));
    },
  };
}
