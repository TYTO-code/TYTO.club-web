(async()=>{
 const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'teste@tyto.club',password:'senha1234',displayName:'Dayvid Teste'})});
 const j=await r.json(); const uid=j.localId; console.log('uid',uid);
 const f=(v)=>typeof v==='string'?{stringValue:v}:typeof v==='boolean'?{booleanValue:v}:Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
 const fields=Object.fromEntries(Object.entries({uid,name:'Dayvid Teste',email:'teste@tyto.club',tier:'Oficial',xp:1200000,dracmas:125428,admin:true,countryCode:'BR',nationality:'Brasil',status:'AVAILABLE',locale:'pt',conselheiro:true,dominatium:true,role:'member'}).map(([k,v])=>[k,f(v)]));
 const d=await fetch(`http://127.0.0.1:8080/v1/projects/demo-tyto/databases/(default)/documents/users/${uid}`,{method:'PATCH',headers:{'content-type':'application/json',Authorization:'Bearer owner'},body:JSON.stringify({fields})});
 console.log('doc',d.status);
})();
