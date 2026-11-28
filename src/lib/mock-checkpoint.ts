import type { MockAnswerState } from "../types/exam";
export const MOCK_SECTIONS=["VARC","LRDI","QUANT"] as const;
export type MockSection=typeof MOCK_SECTIONS[number];
export type MockCheckpoint={key:string;savedAt:number;secondsLeft:number;sectionTimers:Record<MockSection,number>;sectionIndex:number;currentIndex:number;answers:Record<string,MockAnswerState>;warning:MockSection|null};
export function restoreMockCheckpoint(raw:string|null,ids:string[],duration:number,full:boolean,now=Date.now()):MockCheckpoint|null{
  try{
    if(!raw||raw.length>500000)return null;
    const v=JSON.parse(raw),integer=(n:unknown,min:number,max:number)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=max;
    if(!v||typeof v.key!=="string"||!/^[a-zA-Z0-9_-]{16,128}$/.test(v.key)||!integer(v.savedAt,0,Number.MAX_SAFE_INTEGER)||!integer(v.secondsLeft,0,duration)||!integer(v.sectionIndex,0,2)||!integer(v.currentIndex,0,Math.max(0,ids.length-1))||!v.answers||typeof v.answers!=="object"||Object.keys(v.answers).length!==ids.length)return null;
    const sectionTimers:Record<MockSection,number>={VARC:0,LRDI:0,QUANT:0};
    for(const sec of MOCK_SECTIONS){const n=v.sectionTimers?.[sec];if(!integer(n,0,2400))return null;sectionTimers[sec]=n;}
    if(v.warning!==null&&!MOCK_SECTIONS.includes(v.warning))return null;
    const answers:Record<string,MockAnswerState>={};
    for(const id of ids){
      const a=v.answers[id];if(!a||!(a.selectedOptionId===null||typeof a.selectedOptionId==="string")||typeof a.titaAnswer!=="string"||a.titaAnswer.length>2048||typeof a.isMarkedReview!=="boolean"||typeof a.visited!=="boolean")return null;
      answers[id]={selectedOptionId:a.selectedOptionId,titaAnswer:a.titaAnswer,isMarkedReview:a.isMarkedReview,visited:a.visited};
    }
    const elapsed=Math.max(0,Math.floor((now-v.savedAt)/1000));
    const section=MOCK_SECTIONS[v.sectionIndex];
    let secondsLeft=v.secondsLeft as number;
    if(!v.warning){if(full)sectionTimers[section]=Math.max(0,sectionTimers[section]-elapsed);else secondsLeft=Math.max(0,secondsLeft-elapsed);}
    return {key:v.key,savedAt:now,secondsLeft,sectionTimers,sectionIndex:v.sectionIndex,currentIndex:v.currentIndex,answers,warning:v.warning};
  }catch{return null;}
}
