const { chromium } = require('playwright-core');
const fs=require('fs');
const ROUTES=['/','/missions','/projects','/teams','/members','/specialroles','/project-dashboard','/marketplace','/vagas','/dominatium','/tribuno','/conselho','/polis-ranking','/credito','/carteira','/eleicoes','/duelos','/configuracoes','/study','/dev-tools','/sales-hub','/research-lab','/videos','/hierarquia','/candidatura','/skills','/comunidade'];
const VIEWS=(process.env.VIEWS?process.env.VIEWS.split(',').map(x=>x.split('x').map(Number)):[[320,640],[375,740],[768,1024],[1024,768],[1280,800]]);
const only=process.argv[2]?process.argv[2].split(','):null;
const shots=process.argv[3]==='shots';

const names=['Maria Fernanda de Albuquerque Cavalcanti','João Pedro','Ana Beatriz Souza Lima','Carlos Eduardo Nascimento de Oliveira','Luiza','Rafael Augusto Pereira Santos'];
const tiers=['Neófito','Escudeiro','Oficial','Centurião','Comandante','Lorde'];
const users=names.map((n,i)=>({id:'u'+i,uid:'u'+i,name:n,tier:tiers[i],xp:1000*(i+1)*37,dracmas:5000*(i+1),status:'AVAILABLE',role:'Desenvolvedor Full Stack Sênior',countryCode:'BR',nationality:'Brasil',techStack:['React','TypeScript','Node.js','Firebase','Tailwind CSS','Python'],activeProject:'Plataforma de Diagnósticos de Engenharia'}));
const projects=['Plataforma de Diagnósticos de Engenharia EngScan','Constructor','AgroViva — Gestão Rural Inteligente','Midas','Orbital','Tyto Academy'].map((t,i)=>({id:'p'+i,title:t,description:'Descrição longa do projeto para testar quebra de linha em telas pequenas, com bastante texto para ocupar várias linhas e verificar truncamento.',status:['ACTIVE','PLANNING','ACTIVE','PAUSED','ACTIVE','ACTIVE'][i],projectType:'Software / Inteligência Artificial',leader:names[i%names.length],techStack:['React','TypeScript','Node.js','Firebase','Tailwind CSS'],members:{u0:'leader',u1:'partner'},healthScore:70+i*4,teamSize:5+i,devsCount:3+i}));
const missions=Array.from({length:6},(_,i)=>({id:'m'+i,title:'Refatorar o núcleo de autenticação da plataforma '+i,description:'Missão com descrição extensa para validar o comportamento dos cards em telas estreitas.',category:'dev',scope:'public',rewardXp:450,rewardDracmas:120,status:'OPEN',minTier:'Neófito'}));
const vagas=Array.from({length:4},(_,i)=>({id:'v'+i,title:'Desenvolvedor(a) Full Stack Pleno '+i,department:'Engenharia',type:'CLT',level:'Pleno',location:'Remoto — Brasil',description:'Vaga com descrição.',status:'open'}));
const J=(o)=>({status:200,contentType:'application/json',body:JSON.stringify(o)});
async function mockApi(p){
 await p.route('**://localhost:3001/**',r=>{
  const u=new URL(r.request().url()); const path=u.pathname;
  if(path.startsWith('/api/projects')) return r.fulfill(J({success:true,projects,data:path==='/api/projects'?projects:[]}));
  if(path.startsWith('/api/missions')) return r.fulfill(J({success:true,data:missions}));
  if(path.startsWith('/api/users')) return r.fulfill(J({success:true,data:users}));
  if(path.startsWith('/api/vagas')) return r.fulfill(J({success:true,data:vagas}));
  if(path.startsWith('/api/economy/transactions')) return r.fulfill(J({success:true,data:Array.from({length:4},(_,i)=>({id:'t'+i,type:i%2?'credit':'debit',amount:120*(i+1),description:'Recompensa da missão de refatoração do núcleo de autenticação',createdAt:new Date().toISOString()}))}));
  if(path.startsWith('/api/economy')) return r.fulfill(J({success:true,data:{balance:125428}}));
  return r.fulfill(J({success:true,data:[]}));
 });
}
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1280,height:800}});
 const p=await ctx.newPage();
 await mockApi(p);
 await p.goto('http://127.0.0.1:5199/login',{waitUntil:'domcontentloaded'});
 await p.fill('input[type=email]','teste@tyto.club'); await p.fill('input[type=password]','senha1234');
 await p.click('button[type=submit]'); await p.waitForTimeout(3500);
 console.log('after login url:',p.url());
 const out=[];
 for(const route of (only||ROUTES)){
  for(const [w,h] of VIEWS){
   await p.setViewportSize({width:w,height:h});
   await p.goto('http://127.0.0.1:5199'+route,{waitUntil:'domcontentloaded'}).catch(()=>{});
   await p.waitForTimeout(1800);
   const r=await p.evaluate(()=>{
    const iw=window.innerWidth, sw=document.documentElement.scrollWidth;
    const bad=[];
    document.querySelectorAll('body *').forEach(el=>{
      const cs=getComputedStyle(el); if(cs.position==='fixed'||cs.display==='none'||cs.visibility==='hidden') return;
      const rc=el.getBoundingClientRect(); if(rc.width===0) return;
      if(rc.right>iw+2||rc.left<-2){
        // ignora descendentes de containers com overflow scroll/hidden
        let a=el.parentElement, clipped=false; while(a&&a!==document.body){const o=getComputedStyle(a); if(/(auto|scroll|hidden|clip)/.test(o.overflowX)){clipped=true;break;} a=a.parentElement;}
        if(!clipped) bad.push((el.tagName.toLowerCase()+'.'+String(el.className).toString().split(' ').slice(0,4).join('.')).slice(0,90)+` w=${Math.round(rc.width)} r=${Math.round(rc.right)}`);
      }
    });
    const clip=[];
    document.querySelectorAll('body *').forEach(el=>{
      const cs=getComputedStyle(el); if(cs.display==='none'||cs.position==='fixed') return;
      if(!/(hidden|clip)/.test(cs.overflowX)||/(auto|scroll)/.test(cs.overflowX)) return;
      if(cs.textOverflow==='ellipsis') return;
      if(el.scrollWidth>el.clientWidth+3 && el.clientWidth>0){
        // ignora ancestral com ellipsis/truncate e elementos decorativos
        if(el.classList.contains('truncate')||el.closest('.truncate')) return;
        if(el.getAttribute('aria-hidden')==='true'||el.tagName==='CANVAS') return;
        if(/^(HTML|BODY)$/.test(el.tagName)) return;
        clip.push((el.tagName.toLowerCase()+'.'+String(el.className).split(' ').slice(0,5).join('.')).slice(0,85)+` cw=${el.clientWidth} sw=${el.scrollWidth}`);
      }
    });
    return {url:location.pathname,iw,sw,over:sw>iw+1,clip:clip.slice(0,5),nclip:clip.length,bad:bad.slice(0,4),nbad:bad.length,text:document.body.innerText.slice(0,60).replace(/\n/g,' ')};
   });
   out.push({route,w,...r});
   if(shots && (w===375||w===768)) await p.screenshot({path:`shots/${route.replace(/\//g,'_')||'_root'}_${w}.png`,fullPage:true});
  }
 }
 fs.writeFileSync('audit.json',JSON.stringify(out,null,1));
 for(const o of out) if(o.over||o.nbad||o.nclip) console.log(`${o.route} @${o.w}: sw=${o.sw} nbad=${o.nbad} nclip=${o.nclip}`, o.bad.slice(0,1).join(' | '), '||', o.clip.slice(0,3).join(' | '));
 await b.close();
})();
