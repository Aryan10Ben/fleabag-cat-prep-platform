import { parsePyqSessionPatch } from "../exam-validation";
import type { CatSection } from "./constants";
type Checkpoint=NonNullable<ReturnType<typeof parsePyqSessionPatch>>;
export type LocalCheckpoint={sessionId:string;userId:string;startedAt:string;version:string;currentIndex:number;savedAt:number;active:boolean;checkpoint:Checkpoint};
export function parseLocalCheckpoint(raw:string|null):LocalCheckpoint|null{
  try{
    if(!raw||raw.length>500000)return null;
    const v=JSON.parse(raw),checkpoint=parsePyqSessionPatch(v?.checkpoint);
    if(!checkpoint||typeof v.sessionId!=="string"||typeof v.userId!=="string"||typeof v.startedAt!=="string"||typeof v.version!=="string"||!Number.isFinite(Date.parse(v.startedAt))||!Number.isFinite(Date.parse(v.version))||!Number.isSafeInteger(v.currentIndex)||v.currentIndex<0||!Number.isSafeInteger(v.savedAt)||typeof v.active!=="boolean")return null;
    return {...v,checkpoint};
  }catch{return null;}
}
export function restoreLocalCheckpoint(local:LocalCheckpoint|null,server:{id:string;userId:string;startedAt:string;updatedAt:string},now=Date.now()){
  if(!local||local.sessionId!==server.id||local.userId!==server.userId||local.startedAt!==server.startedAt||local.version!==server.updatedAt)return null;
  const sectionTimers={...local.checkpoint.sectionTimers};
  const section:CatSection=local.checkpoint.currentSection;
  if(local.active) sectionTimers[section]=Math.max(0,sectionTimers[section]-Math.max(0,Math.floor((now-local.savedAt)/1000)));
  return {...local,checkpoint:{...local.checkpoint,sectionTimers}};
}
/** Same session generation has one submission identity, but a retake changes startedAt. */
export function sessionSubmissionKey(sessionId:string,startedAt:string){
  return sessionId+"_"+Date.parse(startedAt);
}
