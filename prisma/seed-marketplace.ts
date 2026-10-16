import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

const db = new PrismaClient();
const prefix = 'demo-market-v1-';
const id = (kind: string, n: number) => `${prefix}${kind}-${n}`;
const first = ['Aditya','Bagas','Citra','Dewi','Eka','Farhan','Gita','Hana','Indra','Jihan','Kevin','Laras','Mira','Naufal','Oki','Putri','Raka','Salsa','Tegar','Wulan'];
const last = ['Pradana','Kusuma','Wijaya','Permata','Saputra','Lestari','Mahendra','Utami','Prasetyo','Anggraini','Nugraha','Pertiwi','Santoso','Wibowo','Kartika','Ramadhan','Anindita','Setiawan','Wardani','Firmansyah','Pangestu','Kurniawan','Safitri','Hidayat','Nirmala'];
const cities = ['Bandung','Surabaya','Yogyakarta','Semarang','Malang','Solo','Denpasar','Makassar','Medan','Palembang','Bogor','Depok','Bekasi','Tangerang','Padang','Balikpapan','Pontianak','Mataram','Manado','Pekanbaru'];
const specialties = [
 ['Frontend Developer','Web Development','React,TypeScript,CSS','antarmuka web responsif'],
 ['Backend Developer','Web Development','Node.js,PostgreSQL,REST API','API dan sistem operasional'],
 ['Full Stack Developer','Web Development','Next.js,Prisma,PostgreSQL','aplikasi bisnis terpadu'],
 ['Mobile Developer','Mobile App','Flutter,Dart,Firebase','aplikasi pelanggan mobile'],
 ['UI/UX Designer','UI/UX Design','Figma,Prototyping,User Research','desain alur layanan digital'],
 ['Security Analyst','Cybersecurity','OWASP,Linux,Burp Suite','asesmen keamanan aplikasi'],
 ['Network Engineer','Network & Server','MikroTik,TCP/IP,VLAN','jaringan kantor dan cabang'],
 ['DevOps Engineer','Network & Server','Docker,Linux,CI/CD','deployment dan pemantauan server'],
 ['Data Analyst','Data & AI','Python,SQL,Power BI','laporan analitik operasional'],
 ['Database Administrator','Database','PostgreSQL,SQL,Backup','optimasi dan pemulihan database'],
 ['QA Engineer','QA & Testing','Playwright,Postman,Test Planning','pengujian aplikasi bisnis'],
 ['ERP Developer','Web Development','Odoo,Python,PostgreSQL','integrasi stok dan akuntansi'],
 ['WordPress Developer','Web Development','WordPress,PHP,WooCommerce','katalog dan toko online'],
 ['Integration Engineer','Web Development','REST API,Node.js,n8n','otomasi administrasi bisnis'],
 ['IT Support Specialist','IT Support','Windows,Linux,Troubleshooting','pemeliharaan perangkat kantor'],
 ['Machine Learning Engineer','Data & AI','Python,scikit-learn,Pandas','prototipe prediksi permintaan'],
];
const industries = ['Kafe','Restoran','Laundry','Retail','Bengkel','Klinik','Pendidikan','Logistik','Pertanian','Fashion','Percetakan','Wisata','Penginapan','Konstruksi','Konsultan'];
const brands = ['Teras','Ruang','Taman','Lumbung','Pojok','Rimba','Pelita','Cakrawala','Bumi','Puspa','Langit','Sagara','Aksara','Embun','Binar','Lentera','Mentari','Pijar','Simpul','Serambi'];
let state = 20261015;
const rand = () => { state = (Math.imul(1664525,state)+1013904223)>>>0; return state/4294967296; };
async function main(){
 if(process.env.NODE_ENV==='production' || process.env.ALLOW_DEMO_SEED!=='true') throw Error('Development only. Set ALLOW_DEMO_SEED=true explicitly.');
 // Passwords are intentionally undisclosed: generated demo identities cannot be used as shared login accounts.
 const passwordHash=await bcrypt.hash(randomBytes(48).toString('hex'),10);
 for(let i=0;i<500;i++){
  const spec=specialties[i%specialties.length]; const years=i%5===0?0:1+Math.floor(rand()*10);
  const name=`${first[i%20]} ${last[Math.floor(i/20)]}`; const city=cities[(i*7)%cities.length];
  const rate=(60+years*25+Math.floor(rand()*30))*1000;
  await db.user.upsert({where:{id:id('talent',i)},update:{},create:{id:id('talent',i),email:`talent.${i}@demo.solusiku.example`,passwordHash,name,role:'TALENT',city,isVerified:false,talentProfile:{create:{id:id('profile',i),title:spec[0],category:spec[1],experienceYears:years,hourlyRate:rate,rating:0,reviewCount:0,completedProjects:0,totalEarnings:0,availabilityStatus:i%7===0?'BUSY':'AVAILABLE',education:years===0?'Lulusan baru bidang teknologi informasi':'Pendidikan bidang teknologi informasi',bio:`[DEMO] ${name}, ${spec[0]} di ${city}. Fokus pada ${spec[3]} untuk ${industries[i%industries.length].toLowerCase()}. ${years===0?'Membangun portofolio melalui proyek latihan.':`${years} tahun pengalaman teknis dalam skenario profil fiktif.`} Pendekatan: ${['dokumentasi kebutuhan sebelum implementasi','pengujian bertahap dan serah terima terdokumentasi','prioritas aksesibilitas dan kemudahan perawatan','validasi kebutuhan bersama pemilik usaha'][i%4]}.`}}}});
  for(const name of spec[2].split(',')){
   const skill=await db.skill.upsert({where:{name},update:{},create:{name,category:spec[1]}});
   await db.talentSkill.upsert({where:{talentProfileId_skillId:{talentProfileId:id('profile',i),skillId:skill.id}},update:{},create:{id:`${id('skill',i)}-${skill.id}`,talentProfileId:id('profile',i),skillId:skill.id,yearsOfExp:years,proficiency:years<2?'BEGINNER':years<6?'INTERMEDIATE':'EXPERT'}});
  }
  for(let j=0;j<2;j++){
   const n=i*2+j;
   await db.portfolio.upsert({where:{id:id('portfolio',n)},update:{},create:{id:id('portfolio',n),talentProfileId:id('profile',i),title:`Studi kasus ${spec[3]} — ${industries[(i+j)%15]}`,description:`[DEMO] Proyek latihan mandiri ${name}; bukan pekerjaan klien atau bukti transaksi. ${j===0?'Pemetaan kebutuhan, rancangan awal, dan pengujian skenario utama.':'Iterasi fitur, dokumentasi penggunaan, dan evaluasi hasil pengujian.'} Konteks: usaha ${industries[(i+j)%15]} di ${city}.`,category:spec[1],tags:spec[2]}});
   if(n<750) await db.service.upsert({where:{id:id('service',n)},update:{},create:{id:id('service',n),slug:id('service',n),talentProfileId:id('profile',i),title:`${j===0?'Implementasi':'Evaluasi'} ${spec[3]} untuk ${industries[(i+j)%15]}`,description:`[DEMO] Layanan fiktif ${name}. Ruang lingkup: ${spec[3]}, dokumentasi, pengujian dan sesi serah terima. Kebutuhan akhir disepakati sebelum pekerjaan.`,category:spec[1],startingPrice:rate*(j===0?24:12),deliveryDays:7+(i%5)*3,revisionCount:2,features:'Analisis kebutuhan,Dokumentasi,Pengujian,Serah terima'}});
  }
 }
 for(let i=0;i<300;i++){
  const industry=industries[i%15];const company=`${industry} ${brands[Math.floor(i/15)]} ${cities[i%20]}`;
  await db.user.upsert({where:{id:id('client',i)},update:{},create:{id:id('client',i),email:`business.${i}@demo.solusiku.example`,passwordHash,name:`${first[(i+9)%20]} ${last[Math.floor(i/20)]}`,role:'CLIENT',city:cities[i%20],isVerified:false,businessProfile:{create:{id:id('business',i),companyName:company,industry,city:cities[i%20],companySize:i%4===0?'11-50':'1-10',description:`[DEMO] ${company} merupakan identitas usaha fiktif untuk demonstrasi marketplace. Kebutuhan IT: ${specialties[i%16][3]}. Operasional mencakup ${['pencatatan pesanan dan pelanggan','persediaan dan laporan penjualan','penjadwalan layanan dan administrasi','koordinasi cabang dan tim lapangan'][i%4]}.`}}}});
 }
 for(let i=0;i<600;i++){
  const client=i%250; const spec=specialties[i%16];const base=(3+Math.floor(rand()*18))*1000000;
  await db.project.upsert({where:{id:id('project',i)},update:{},create:{id:id('project',i),slug:id('project',i),clientId:id('client',client),title:`${spec[3][0].toUpperCase()+spec[3].slice(1)} — ${industries[client%15]} ${brands[Math.floor(client/15)]} / tahap ${Math.floor(i/250)+1}`,description:`[DEMO] Kebutuhan usaha fiktif di ${cities[client%20]}. Tujuan: ${spec[3]}. Keahlian: ${spec[2]}. Deliverable: implementasi sesuai kebutuhan, hasil pengujian, panduan pengguna, dan sesi serah terima. Proposal harus menjelaskan ruang lingkup, asumsi, serta rencana pengerjaan. Tidak ada transaksi nyata.`,category:spec[1],budgetMin:base,budgetMax:base+5000000,estimatedDuration:`${2+i%5}-${4+i%5} minggu`,status:'OPEN',complexityLevel:i%4===0?'ENTRY':i%4===3?'EXPERT':'INTERMEDIATE'}});
 }
 console.log('Demo dataset counts',Object.fromEntries(await Promise.all(['user','talentProfile','businessProfile','service','portfolio','project'].map(async model=>[model,await (db[model as 'user'] as typeof db.user).count()]))));
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
