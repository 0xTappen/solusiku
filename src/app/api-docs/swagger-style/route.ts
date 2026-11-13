import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
export async function GET(){if(process.env.NODE_ENV==="production")return new NextResponse(null,{status:404});try{return new NextResponse(await readFile(path.join(process.cwd(),"node_modules/swagger-ui-dist/swagger-ui.css")),{headers:{"content-type":"text/css; charset=utf-8","cache-control":"public, max-age=86400"}})}catch{return new NextResponse(null,{status:404})}}
