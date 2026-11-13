"use client";
import { useEffect } from "react";
export default function ApiDocs(){
 useEffect(()=>{
  const script=document.createElement("script");
  script.src="/api-docs/swagger-bundle";
  script.onload=()=>{
   const ui=(window as Window & {SwaggerUIBundle?: (config:Record<string,unknown>)=>unknown}).SwaggerUIBundle;
   ui?.({url:"/api/v1/mobile/openapi",dom_id:"#swagger-ui",docExpansion:"list",supportedSubmitMethods:location.hostname==="localhost"?["get","post","patch","delete"]:[],deepLinking:true});
  };
  document.body.appendChild(script);
  return()=>{script.remove()};
 },[]);
 return <><link rel="stylesheet" href="/api-docs/swagger-style"/><main><div id="swagger-ui"/></main></>;
}

