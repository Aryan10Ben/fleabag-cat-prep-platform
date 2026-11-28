type TelemetryEvent={event:"api_request";route:string;method:string;status:number;durationMs:number;severity:"info"|"warn"|"error"};
/** Deliberately exclude request URL, user identity, request bodies, tokens and exception messages. */
export function apiEvent(route:string,method:string,status:number,durationMs:number):TelemetryEvent{
  return {event:"api_request",route,method,status,durationMs:Math.max(0,Math.round(durationMs)),severity:status>=500?"error":status>=400||durationMs>=1000?"warn":"info"};
}
export async function observeApi<T extends Response>(route:string,method:string,operation:()=>Promise<T>):Promise<T>{
  const start=performance.now();
  try{
    const response=await operation();
    const event=apiEvent(route,method,response.status,performance.now()-start);
    if(event.severity==="error")console.error(JSON.stringify(event));
    else if(event.severity==="warn")console.warn(JSON.stringify(event));
    return response;
  }catch(error){
    console.error(JSON.stringify(apiEvent(route,method,500,performance.now()-start)));
    throw error;
  }
}
