/** Destructive fixtures must never target a remote database, including production. */
export function assertLocalSeedDatabase(env:Record<string,string|undefined>){
  if(env.VERCEL||env.NODE_ENV==="production")throw new Error("Refusing destructive seed in production/deployment environment");
  for(const key of ["DATABASE_URL","DIRECT_URL"]){
    const raw=env[key];
    if(!raw&&key==="DIRECT_URL")continue;
    let url:URL;
    try{url=new URL(raw??"");}catch{throw new Error("Refusing seed: invalid local database configuration");}
    if(!["postgresql:","postgres:"].includes(url.protocol)||!["localhost","127.0.0.1","[::1]"].includes(url.hostname)||url.searchParams.has("host"))throw new Error("Refusing destructive seed against a non-local database");
  }
}
