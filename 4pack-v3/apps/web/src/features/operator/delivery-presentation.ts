import {operationDeliveryPresentation} from '@4pack/domain';
import type {Snapshot} from './types';
export function agreedOperationRoute(data:Snapshot,operationId:string){
 const op=data.operations.find(o=>o.id===operationId),cargo=data.cargos.find(c=>c.id===op?.cargo_id);
 return operationDeliveryPresentation(`${cargo?.origin??'Origen'} → ${cargo?.destination??'Destino'}`,data.destinationAgreements?.find(a=>a.operation_id===operationId)?.content).route;
}
