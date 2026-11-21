export function createOfferSeenStore(storage:{getItem:(key:string)=>Promise<string|null>;setItem:(key:string,value:string)=>Promise<unknown>},namespace?:string):{
inspect:(account:string,cargo:string,ids:string[]|undefined,count?:number)=>Promise<number>;
acknowledge:(account:string,cargo:string,ids:string[]|undefined,count?:number)=>Promise<unknown>;
};
export function loadOfferVisit<T>(load:()=>Promise<T>,acknowledge:(result:T)=>Promise<unknown>):Promise<T>;
