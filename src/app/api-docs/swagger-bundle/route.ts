import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
export async function GET(){
 if(process.env.NODE_ENV==="production") return NextResponse.json({success:false,error:{code:"NOT_FOUND",message:"Not found"}},{status:404});
 try{return new NextResponse(await readFile(path.join(process.cwd(),"node_modules/swagger-ui-dist/swagger-ui-bundle.js")),{headers:{"content-type":"application/javascript; charset=utf-8","cache-control":"public, max-age=86400"}})}catch{return NextResponse.json({success:false,error:{code:"DOCS_UNAVAILABLE",message:"Swagger UI assets are unavailable."}},{status:404})}
}
