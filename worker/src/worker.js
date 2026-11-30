import {apply} from "../../ops.js";

// One Durable Object holds all tables, so every change is applied one at a time (no lost updates).
export class Emerald{
  constructor(ctx){this.ctx=ctx}
  async fetch(req){
    let S=(await this.ctx.storage.get("s"))||{v:0,tables:[],next:1,closed:{n:0,t:0}};
    S.servers=S.servers||[];S.pay=S.pay||{};if(S.commission==null)S.commission=0;
    const day=new Date().toISOString().slice(0,10);
    if(S.day!==day){S.day=day;S.closed={n:0,t:0};S.pay={}}
    if(req.method==="POST"){
      const {op}=await req.json();
      apply(S,op);S.v++;
      await this.ctx.storage.put("s",S);
    }
    return Response.json({...S,build:"servers-2"}); // "build" proves which code version is live
  }
}

export default{
  async fetch(req,env){
    // ALLOWED_ORIGIN = your Pages origin, e.g. https://yourname.github.io (no path)
    const cors={
      "access-control-allow-origin":env.ALLOWED_ORIGIN||"*",
      "access-control-allow-headers":"x-pin,content-type",
      "access-control-allow-methods":"GET,POST,OPTIONS",
      "vary":"origin"
    };
    if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
    const u=new URL(req.url);
    let res;
    try{
      if(!u.pathname.startsWith("/api/"))res=new Response("Not found",{status:404});
      else if(env.STAFF_PIN&&req.headers.get("x-pin")!==env.STAFF_PIN)res=new Response("PIN required",{status:401});
      else res=await env.EMERALD.get(env.EMERALD.idFromName("main")).fetch(req);
    }catch(e){res=new Response("Worker error: "+e.message,{status:500})}
    res=new Response(res.body,res);
    for(const k in cors)res.headers.set(k,cors[k]);
    return res;
  }
};
