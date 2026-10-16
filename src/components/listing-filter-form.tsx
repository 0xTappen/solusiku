"use client";
import { useRef, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
export function ListingFilterForm({children,className}:{children:ReactNode;className?:string}) {
 const router=useRouter();const pathname=usePathname();const timer=useRef<ReturnType<typeof setTimeout>|null>(null);const [pending,startTransition]=useTransition();
 function navigate(form:HTMLFormElement){if(timer.current)clearTimeout(timer.current);const params=new URLSearchParams();for(const [key,value] of new FormData(form))if(typeof value==='string'&&value.trim())params.set(key,value.trim());params.set('page','1');startTransition(()=>router.push(`${pathname}?${params.toString()}`,{scroll:false}));}
 return <form method="GET" className={className} aria-busy={pending} onSubmit={event=>{event.preventDefault();navigate(event.currentTarget)}} onChange={event=>{const form=event.currentTarget;const target=event.target;if(timer.current)clearTimeout(timer.current);if(target instanceof HTMLInputElement&&(target.type==='text'||target.type==='search'))timer.current=setTimeout(()=>navigate(form),450);else navigate(form)}}>{children}<span role="status" className="text-sm text-slate-500 md:col-span-12">{pending?'Memuat hasil...':''}</span></form>;
}
