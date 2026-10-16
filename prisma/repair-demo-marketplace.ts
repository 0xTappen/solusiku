import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'node:fs';
import { demoProjectContent, assertDemoText } from './demo-project-content';
const db = new PrismaClient();
async function main() {
 if (process.env.NODE_ENV === 'production') throw Error('Demo repair cannot run in production');
 const apply = process.argv.includes('--apply');
 const backup = process.env.DEMO_REPAIR_BACKUP;
 if (apply && !backup) throw Error('DEMO_REPAIR_BACKUP path is required before applying');
 const records = await db.project.findMany({where:{id:{startsWith:'demo-market-v1-project-'}},include:{client:{include:{businessProfile:true}},proposals:true,contracts:true,milestones:true,conversations:true}});
 const eligible = records.filter(p => /^demo-market-v1-project-\d+$/.test(p.id) && p.slug===p.id && p.description.startsWith('[DEMO]') && p.clientId.startsWith('demo-market-v1-client-') && p.client.email.endsWith('@demo.solusiku.example') && p.status==='OPEN' && !p.selectedTalentId && !p.contracts.length && !p.milestones.length && !p.conversations.length && p.proposals.every(v=>v.id.startsWith('demo-market-v1-proposal-')));
 const changes = eligible.map(p=>({id:p.id,content:demoProjectContent(Number(p.id.split('-').at(-1)),p.client.businessProfile!.companyName,p.client.businessProfile?.city||p.client.city||'Indonesia')}));
 for(const change of changes) assertDemoText(change.content);
 console.log(JSON.stringify({mode:apply?'apply':'dry-run',found:records.length,eligible:eligible.length,skipped:records.length-eligible.length,samples:changes.slice(0,3)},null,2));
 if(!apply)return;
 // Backup only fields this repair changes. Never store passwords or private account fields.
 writeFileSync(backup!,JSON.stringify(eligible.map(p=>({id:p.id,title:p.title,description:p.description,category:p.category,budgetMin:p.budgetMin,budgetMax:p.budgetMax,estimatedDuration:p.estimatedDuration,aiSuggestedStack:p.aiSuggestedStack,createdAt:p.createdAt})),null,2),{encoding:'utf8',flag:'wx'});
 await db.$transaction(async tx=>{
  for(const change of changes) {
   await tx.project.update({where:{id:change.id},data:change.content});
   const index=Number(change.id.split('-').at(-1));
   for(let j=0;j<index%6;j++) {
    const talentId=`demo-market-v1-talent-${(index*7+j*17)%500}`;
    const talent=await tx.user.findFirst({where:{id:talentId,role:'TALENT',email:{endsWith:'@demo.solusiku.example'}},select:{id:true}});
    if(!talent)continue;
    await tx.proposal.upsert({where:{projectId_talentId:{projectId:change.id,talentId}},update:{},create:{id:`demo-market-v1-proposal-${index}-${j}`,projectId:change.id,talentId,coverLetter:'[DEMO] Proposal fiktif: analisis kebutuhan, implementasi bertahap, pengujian penerimaan, dan dokumentasi serah terima. Tidak ada kesepakatan atau pembayaran nyata.',proposedBudget:change.content.budgetMin+j*250000,proposedDuration:change.content.estimatedDuration,status:'PENDING',createdAt:new Date(change.content.createdAt.getTime()+86400000+j*3600000)}});
   }
  }
 },{timeout:120000});
 console.log(`Updated ${changes.length} isolated demo projects; user projects and transactions untouched.`);
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
