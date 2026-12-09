import React,{useEffect,useMemo,useRef,useState} from 'react';
import{createRoot}from'react-dom/client';
import{supabase}from'./supabase';
import{BrowserMultiFormatReader}from'@zxing/browser';
import{PackagePlus,Refrigerator,Snowflake,ShoppingBasket,ChefHat,Search,LogOut,Trash2,Check,Clock,Leaf,Plus,Menu,X,Mail,ArrowRight,Scan,Keyboard,LoaderCircle}from'lucide-react';
import'./style.css';

class AppErrorBoundary extends React.Component{
 constructor(props){super(props);this.state={failed:false}}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(error){console.error('Placard Malin:',error)}
 render(){if(this.state.failed)return <main className="login"><div className="login-card"><div className="brandmark">🥬</div><h1>Un petit souci est survenu.</h1><p className="muted">L’application a rencontré une erreur. Recharge la page pour reprendre.</p><button className="primary full" onClick={()=>window.location.reload()}>Recharger l’application</button></div></main>;return this.props.children}
}
function dateOnly(value){if(!value)return null;const [y,m,d]=value.split('-').map(Number);return new Date(y,m-1,d)}
function expiryInfo(value){const date=dateOnly(value);if(!date)return null;const today=new Date();today.setHours(0,0,0,0);const days=Math.round((date-today)/86400000);if(days<0)return{days,label:'Date dépassée',className:'expired'};if(days===0)return{days,label:"À consommer aujourd’hui",className:'urgent'};if(days<=3)return{days,label:'Dans '+days+' jour'+(days>1?'s':''),className:'urgent'};if(days<=7)return{days,label:'Dans '+days+' jours',className:'soon'};return{days,label:'Dans '+days+' jours',className:'date'}}
const RECIPE_BOOK=[
 {id:'omelette',name:'Omelette anti-gaspi',emoji:'🍳',time:12,ingredients:['œuf','fromage','tomate','oignon'],optional:['herbes','lait'],steps:['Bats les œufs avec un peu de sel et de poivre.','Fais revenir les légumes coupés en petits morceaux.','Verse les œufs, ajoute le fromage et laisse cuire doucement.'],tip:'Parfaite pour utiliser les œufs et les légumes qui attendent.'},
 {id:'pasta-tomato',name:'Pâtes tomates & fromage',emoji:'🍝',time:20,ingredients:['pâte','tomate','fromage'],optional:['oignon','ail','crème'],steps:['Fais cuire les pâtes dans de l’eau bouillante.','Fais revenir les tomates avec l’oignon ou l’ail.','Mélange avec les pâtes et ajoute le fromage.'],tip:'Une recette simple avec les basiques du placard.'},
 {id:'quiche',name:'Quiche vide-frigo',emoji:'🥧',time:35,ingredients:['œuf','lait','fromage','pâte brisée'],optional:['jambon','tomate','courgette','crème'],steps:['Préchauffe le four à 180 °C.','Mélange les œufs, le lait et le fromage.','Ajoute les restes coupés, verse sur la pâte et enfourne 30 minutes.'],tip:'Remplace les légumes selon ce qu’il reste dans ton frigo.'},
 {id:'fried-rice',name:'Riz sauté aux légumes',emoji:'🍚',time:18,ingredients:['riz','œuf','carotte','oignon'],optional:['petits pois','soja','poivron'],steps:['Fais cuire le riz (ou utilise un reste déjà cuit).','Fais revenir les légumes coupés en dés.','Ajoute le riz puis l’œuf battu et mélange jusqu’à cuisson.'],tip:'Idéal pour transformer un reste de riz en repas.'},
 {id:'gratin',name:'Gratin fondant',emoji:'🧀',time:40,ingredients:['pomme de terre','fromage','crème'],optional:['lait','oignon','jambon'],steps:['Préchauffe le four à 190 °C.','Coupe les pommes de terre en fines rondelles.','Dispose dans un plat, ajoute la crème et le fromage puis cuis 35 minutes.'],tip:'Tu peux remplacer les pommes de terre par des pâtes ou des légumes.'},
 {id:'sandwich',name:'Tartines gratinées',emoji:'🥪',time:10,ingredients:['pain','fromage','tomate'],optional:['jambon','champignon','oignon'],steps:['Dépose les ingrédients sur les tranches de pain.','Ajoute le fromage sur le dessus.','Passe sous le gril quelques minutes jusqu’à ce que ce soit doré.'],tip:'Une solution rapide pour finir le pain et les petits restes.'},
 {id:'soup',name:'Soupe de légumes',emoji:'🥣',time:30,ingredients:['carotte','pomme de terre','oignon'],optional:['poireau','courgette','crème'],steps:['Épluche et coupe les légumes.','Couvre d’eau, ajoute un peu de sel et fais cuire 20 minutes.','Mixe et ajoute une cuillère de crème si tu en as.'],tip:'La soupe permet de sauver plusieurs légumes à la fois.'},
 {id:'chicken',name:'Poêlée poulet & légumes',emoji:'🍗',time:25,ingredients:['poulet','carotte','oignon'],optional:['courgette','poivron','riz'],steps:['Coupe le poulet et les légumes en morceaux.','Fais dorer le poulet dans une poêle bien chaude.','Ajoute les légumes et cuis jusqu’à ce que le poulet soit bien cuit à cœur.'],tip:'Adapte les légumes à ton inventaire et vérifie la cuisson du poulet.'},
 {id:'banana',name:'Pancakes à la banane',emoji:'🥞',time:15,ingredients:['banane','œuf','farine'],optional:['lait','levure'],steps:['Écrase la banane dans un bol.','Ajoute l’œuf et la farine, puis mélange.','Fais cuire de petits pancakes dans une poêle légèrement huilée.'],tip:'Parfait pour utiliser des bananes bien mûres.'},
 {id:'salad',name:'Salade composée',emoji:'🥗',time:12,ingredients:['salade','tomate','œuf'],optional:['maïs','thon','concombre','fromage'],steps:['Lave et coupe les légumes.','Fais cuire les œufs durs pendant 9 à 10 minutes.','Assemble le tout et assaisonne selon tes goûts.'],tip:'Une recette modulable selon les produits disponibles.'}
];
const FOOD_ALIASES={'œuf':['oeuf','œufs','oeufs'],'pâte':['pâtes','pate','pates'],'pomme de terre':['pommes de terre','patate','patates'],'tomate':['tomates'],'carotte':['carottes'],'oignon':['oignons'],'fromage':['emmental','gruyère','mozzarella','comté','cheddar'],'crème':['creme','crème fraîche','creme fraiche'],'poulet':['blanc de poulet','escalope de poulet'],'banane':['bananes'],'salade':['laitue'],'pain':['baguette','pain de mie']};
function foodMatches(item,ingredient){const n=item.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const words=[ingredient,...(FOOD_ALIASES[ingredient]||[])].map(x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));return words.some(w=>n.includes(w)||w.includes(n)&&n.length>3)}

function App(){
 const [session,setSession]=useState(null),[email,setEmail]=useState(''),[otp,setOtp]=useState(''),[codeSent,setCodeSent]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [tab,setTab]=useState('stock'),[items,setItems]=useState([]),[lists,setLists]=useState([]),[household,setHousehold]=useState(null);
 const [name,setName]=useState(''),[qty,setQty]=useState('1'),[unit,setUnit]=useState('unité'),[place,setPlace]=useState('pantry'),[date,setDate]=useState(''),[filter,setFilter]=useState('all'),[search,setSearch]=useState('');
 const [recipeCount,setRecipeCount]=useState(3),[selectedRecipe,setSelectedRecipe]=useState(null),[scanOpen,setScanOpen]=useState(false),[barcode,setBarcode]=useState(''),[scanStatus,setScanStatus]=useState(''),[lookingUp,setLookingUp]=useState(false);
 const videoRef=useRef(null),scannerRef=useRef(null),handledScanRef=useRef(false);
 useEffect(()=>{
  if(!('serviceWorker' in navigator))return;
  let refreshing=false;
  const onControllerChange=()=>{if(!refreshing){refreshing=true;window.location.reload()}};
  navigator.serviceWorker.addEventListener('controllerchange',onControllerChange);
  navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).then(reg=>{
   reg.update().catch(()=>{});
   reg.addEventListener('updatefound',()=>{
    const worker=reg.installing;
    if(worker)worker.addEventListener('statechange',()=>{
     if(worker.state==='installed'&&navigator.serviceWorker.controller)worker.postMessage({type:'SKIP_WAITING'});
    });
   });
  }).catch(error=>console.warn('Mise à jour automatique indisponible :',error));
  return()=>navigator.serviceWorker.removeEventListener('controllerchange',onControllerChange);
 },[]);
 useEffect(()=>{supabase.auth.getSession().then(({data})=>setSession(data.session));const{data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(session)load()},[session]);
 async function load(){let{data:hs}=await supabase.from('household_members').select('household_id,households(id,name)').eq('user_id',session.user.id).limit(1).maybeSingle();let hid=hs?.household_id;if(!hid){const{data:h}=await supabase.from('households').insert({name:'Mon foyer',created_by:session.user.id}).select().single();if(h){await supabase.from('household_members').insert({household_id:h.id,user_id:session.user.id,role:'owner'});hid=h.id;}}if(hid){setHousehold(hs?.households||{id:hid,name:'Mon foyer'});const{data}=await supabase.from('pantry_items').select('*').eq('household_id',hid).order('best_before',{ascending:true});setItems(data||[]);const{data:l}=await supabase.from('shopping_lists').select('id,title,shopping_items(*)').eq('household_id',hid).eq('is_archived',false);setLists(l||[])}}
 async function login(e){e.preventDefault();setBusy(true);setNotice('');const{error}=await supabase.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:true}});if(error){setNotice(error.message)}else{setCodeSent(true);setOtp('');setNotice('Un code à 6 chiffres vient de t’être envoyé. Vérifie aussi tes courriers indésirables.')}setBusy(false)}
 async function verifyCode(e){e.preventDefault();if(otp.length!==6)return;setBusy(true);setNotice('');const{error}=await supabase.auth.verifyOtp({email:email.trim().toLowerCase(),token:otp,type:'email'});if(error){setNotice(error.message==='Token has expired or is invalid'?'Code invalide ou expiré. Demande un nouveau code.':error.message)}else{setNotice('Code validé. Connexion en cours…')}setBusy(false)}
 async function changeEmail(){setCodeSent(false);setOtp('');setNotice('')}
 async function lookupBarcode(rawCode){
  const code=String(rawCode||'').replace(/[^0-9]/g,'');
  const knownProducts={'3124480184344':{name:'Orangina classique 33 cl',brand:'Orangina',quantity:'33 cl'}};
  const useProduct=(product)=>{setName(product.name);setQty('1');setUnit('unité');setScanStatus('Produit trouvé : '+product.name+(product.brand?' · '+product.brand:'')+(product.quantity?' · '+product.quantity:''));setScanOpen(false);setTab('stock')};
  if(code.length<8){setScanStatus('Entre un code-barres valide (au moins 8 chiffres).');return}
  if(lookingUp)return;
  setLookingUp(true);setScanStatus('Recherche du produit…');
  try{
   const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+encodeURIComponent(code)+'.json?fields=product_name,product_name_fr,brands,quantity,image_front_url',{headers:{'Accept':'application/json'}});
   if(!response.ok)throw new Error('Le service de recherche est momentanément indisponible.');
   const result=await response.json();
   if(result.status!==1||!result.product){if(knownProducts[code]){useProduct(knownProducts[code]);return}setScanStatus('Produit non référencé. Tu peux saisir son nom dans le champ d’ajout de l’inventaire.');return}
   const product=result.product,productName=product.product_name_fr||product.product_name||'';
   if(!productName){setScanStatus('Code reconnu, mais le nom du produit est indisponible. Saisis-le manuellement.');return}
   const brand=product.brands?product.brands.split(',')[0].trim():'';
   useProduct({name:productName,brand,quantity:product.quantity||''});
  }catch(error){if(knownProducts[code]){useProduct(knownProducts[code])}else{setScanStatus('Recherche impossible pour le moment. Tu peux saisir le nom du produit manuellement.')}}
  finally{setLookingUp(false)}
 }
 useEffect(()=>{
  if(!scanOpen)return;
  handledScanRef.current=false;
  setScanStatus('Démarrage de la caméra arrière…');
  const reader=new BrowserMultiFormatReader();
  let active=true;
  let localControls=null;
  const video=videoRef.current;
  if(video){video.setAttribute('autoplay','');video.setAttribute('playsinline','');video.muted=true}
  const start=async()=>{
   try{
    const constraints={audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}};
    const controls=await reader.decodeFromConstraints(constraints,video,(result,error,streamControls)=>{
     if(streamControls){localControls=streamControls;scannerRef.current=streamControls}
     if(result&&!handledScanRef.current){
      handledScanRef.current=true;
      const code=result.getText();
      setBarcode(code);
      setScanStatus('Code détecté : '+code+' · Recherche du produit…');
      try{localControls?.stop()}catch{}
      lookupBarcode(code);
     }
    });
    if(!localControls)localControls=controls;
    if(active)setScanStatus('Caméra active. Utilise la caméra arrière, rapproche le code-barres à 10–20 cm et garde-le net dans le cadre.');
    if(video){try{await video.play()}catch{}}
   }catch(error){
    console.error('Scanner Placard Malin:',error);
    if(active)setScanStatus('La caméra est ouverte mais la lecture ne démarre pas. Vérifie que le code-barres est net, bien éclairé et entièrement visible. Tu peux aussi saisir le code manuellement.');
   }
  };
  start();
  return()=>{
   active=false;
   try{localControls?.stop()}catch{}
   try{scannerRef.current?.stop()}catch{}
   try{if(typeof reader.reset==='function')reader.reset()}catch{}
  };
 },[scanOpen]);
 async function addItem(e){e.preventDefault();if(!household||!name.trim())return;setBusy(true);const{data,error}=await supabase.from('pantry_items').insert({household_id:household.id,name:name.trim(),quantity:Number(qty)||1,unit,storage_location:place,best_before:date||null}).select().single();if(error)setNotice(error.message);else{setItems(v=>[...v,data]);setName('');setQty('1');setDate('')}setBusy(false)}
 async function removeItem(id){const{error}=await supabase.from('pantry_items').delete().eq('id',id);if(!error)setItems(v=>v.filter(x=>x.id!==id));else setNotice(error.message)}
 async function addListItem(text){let l=lists[0];if(!l){const{data,error}=await supabase.from('shopping_lists').insert({household_id:household.id,title:'Mes courses'}).select().single();if(error){setNotice(error.message);return}l={...data,shopping_items:[]};setLists([l])}const{data,error}=await supabase.from('shopping_items').insert({list_id:l.id,name:text}).select().single();if(error)setNotice(error.message);else setLists(v=>v.map(x=>x.id===l.id?{...x,shopping_items:[...(x.shopping_items||[]),data]}:x))}
 async function addMissingIngredients(names){if(!household||!names.length)return;let list=lists[0];if(!list){const{data,error}=await supabase.from('shopping_lists').insert({household_id:household.id,title:'Mes courses'}).select().single();if(error){setNotice(error.message);return}list={...data,shopping_items:[]}}const rows=names.map(name=>({list_id:list.id,name}));const{data,error}=await supabase.from('shopping_items').insert(rows).select();if(error){setNotice(error.message);return}setLists(current=>{const exists=current.some(x=>x.id===list.id);return exists?current.map(x=>x.id===list.id?{...x,shopping_items:[...(x.shopping_items||[]),...data]}:x):[{...list,shopping_items:data},...current]})}
 async function toggleList(it){const{error}=await supabase.from('shopping_items').update({is_checked:!it.is_checked}).eq('id',it.id);if(!error)setLists(v=>v.map(l=>({...l,shopping_items:l.shopping_items.map(x=>x.id===it.id?{...x,is_checked:!it.is_checked}:x)})))}
 const filtered=useMemo(()=>items.filter(x=>(filter==='all'||x.storage_location===filter)&&x.name.toLowerCase().includes(search.toLowerCase())),[items,filter,search]);
 const expiredItems=items.filter(x=>expiryInfo(x.best_before)?.days<0).sort((a,b)=>a.best_before.localeCompare(b.best_before));
 const priorityItems=items.filter(x=>{const d=expiryInfo(x.best_before)?.days;return d!==undefined&&d!==null&&d>=0&&d<=7}).sort((a,b)=>a.best_before.localeCompare(b.best_before));
 const soon=expiredItems.length+priorityItems.length;
 const formatDate=value=>dateOnly(value)?.toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
 if(!session)return <main className="login"><div className="login-card"><div className="brandmark">🥬</div><p className="eyebrow">MOINS DE GASPILLAGE, PLUS DE BON SENS</p><h1>Placard <em>Malin.</em></h1><p className="muted">Ton frigo, tes placards et tes courses enfin au même endroit.</p>{!codeSent?<form onSubmit={login}><label>Ton adresse e-mail</label><div className="email-input"><Mail size={18}/><input type="email" placeholder="toi@exemple.fr" value={email} onChange={e=>setEmail(e.target.value)} required/></div><button className="primary full" disabled={busy}>{busy?'Envoi…':'Recevoir mon code à 6 chiffres'} <ArrowRight size={18}/></button></form>:<form onSubmit={verifyCode}><label>Code reçu par e-mail</label><div className="email-input"><Mail size={18}/><input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" placeholder="123456" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} required/></div><p className="muted" style={{fontSize:12,margin:'8px 0 0'}}>Saisis les 6 chiffres reçus par e-mail.</p><button className="primary full" disabled={busy||otp.length!==6}>{busy?'Vérification…':'Valider le code'} <ArrowRight size={18}/></button><button type="button" className="text-button" onClick={login} disabled={busy}>Renvoyer un code</button><button type="button" className="text-button" onClick={changeEmail}>Changer d’adresse e-mail</button></form>}{notice&&<p className="notice">{notice}</p>}<small>Connexion sécurisée · Gratuit pour commencer</small></div></main>;
 return <div className="app"><aside className="sidebar"><div className="brand"><span>🥬</span><b>Placard Malin</b></div><div className="side-label">MON ESPACE</div><button className={tab==='stock'?'active':''} onClick={()=>setTab('stock')}><Refrigerator/>Mon inventaire</button><button className={tab==='courses'?'active':''} onClick={()=>setTab('courses')}><ShoppingBasket/>Liste de courses</button><button className={tab==='recettes'?'active':''} onClick={()=>setTab('recettes')}><ChefHat/>Idées recettes</button><div className="sidebar-bottom"><div className="avatar">{session.user.email?.[0]?.toUpperCase()}</div><div className="user-email">{session.user.email}</div><button className="logout" onClick={()=>supabase.auth.signOut()}><LogOut size={17}/> Déconnexion</button></div></aside>
 <main className="content"><header><div><p className="eyebrow">TON PETIT COIN BIEN ORGANISÉ</p><h1>{tab==='stock'?'Mon inventaire':tab==='courses'?'Mes courses':'À cuisiner'}</h1></div><div className="header-right"><span className="household">🏡 {household?.name||'Mon foyer'}</span><button className="mobile-logout" onClick={()=>supabase.auth.signOut()}><LogOut/></button></div></header>
 {tab==='stock'&&<><section className="stats"><div className="stat"><span>Dans mon inventaire</span><b>{items.length}</b><small>produits enregistrés</small></div><div className="stat warning"><span>À surveiller</span><b>{soon}</b><small>{expiredItems.length} dépassé(s) · {priorityItems.length} bientôt</small></div><div className="stat green"><span>Anti-gaspi</span><b>🌱</b><small>chaque aliment compte</small></div></section>
 {soon>0&&<section className="expiry-panel"><div className="expiry-heading"><div><p className="eyebrow">PRIORITÉ ANTI-GASPI</p><h2>À consommer en priorité</h2><p>Vérifie les emballages et pense à utiliser ces produits rapidement.</p></div><span className="expiry-count">{soon} produit(s)</span></div>
 {expiredItems.length>0&&<div className="expiry-group"><h3>⛔ Date dépassée</h3>{expiredItems.map(it=><div className="expiry-row" key={it.id}><div><b>{it.name}</b><small>{it.quantity} {it.unit} · {it.storage_location==='fridge'?'Frigo':it.storage_location==='freezer'?'Congélateur':'Placard'}</small></div><span className="expiry-pill expired">Depuis le {formatDate(it.best_before)}</span></div>)}</div>}
 {priorityItems.length>0&&<div className="expiry-group"><h3>⏳ Dans les 7 prochains jours</h3>{priorityItems.map(it=>{const info=expiryInfo(it.best_before);return <div className="expiry-row" key={it.id}><div><b>{it.name}</b><small>{it.quantity} {it.unit} · {it.storage_location==='fridge'?'Frigo':it.storage_location==='freezer'?'Congélateur':'Placard'}</small></div><span className={'expiry-pill '+info.className}>{info.days===0?'Aujourd’hui':info.days===1?'Demain':'Le '+formatDate(it.best_before)}</span></div>})}</div>}</section>}
 <section className="panel add-panel"><div className="panel-title"><div className="round-icon"><PackagePlus/></div><div><h2>Ajouter un aliment</h2><p>Garde un œil sur ce que tu as à la maison.</p></div><button type="button" className="scan-button" onClick={()=>{setScanOpen(true);setBarcode('');setScanStatus('')}}><Scan size={17}/> Scanner un produit</button></div><form className="add-form" onSubmit={addItem}><input className="name-field" placeholder="Ex. : lait demi-écrémé" value={name} onChange={e=>setName(e.target.value)} required/><input aria-label="Quantité" type="number" min="0.1" step="0.1" value={qty} onChange={e=>setQty(e.target.value)}/><select value={unit} onChange={e=>setUnit(e.target.value)}><option>unité</option><option>g</option><option>kg</option><option>ml</option><option>L</option><option>paquet</option></select><select value={place} onChange={e=>setPlace(e.target.value)}><option value="pantry">Placard</option><option value="fridge">Frigo</option><option value="freezer">Congélateur</option></select><input aria-label="Date limite" type="date" value={date} onChange={e=>setDate(e.target.value)}/><button className="primary" disabled={busy}><Plus size={18}/> Ajouter</button></form></section>
 <section className="inventory"><div className="inventory-head"><div><h2>Ce que j'ai chez moi</h2><p>{filtered.length} produit(s)</p></div><div className="search"><Search size={17}/><input placeholder="Rechercher…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="filters">{[['all','Tout'],['pantry','Placard'],['fridge','Frigo'],['freezer','Congélateur']].map(([v,l])=><button key={v} className={filter===v?'selected':''} onClick={()=>setFilter(v)}>{l}</button>)}</div>{filtered.length===0?<div className="empty"><span>🧺</span><b>Ton inventaire est encore vide</b><p>Ajoute ton premier aliment juste au-dessus.</p></div>:<div className="items">{filtered.map(it=><article className="food" key={it.id}><div className="food-icon">{it.storage_location==='freezer'?'❄️':it.storage_location==='fridge'?'🥛':'🥫'}</div><div className="food-info"><b>{it.name}</b><span>{it.quantity} {it.unit} · {it.storage_location==='fridge'?'Frigo':it.storage_location==='freezer'?'Congélateur':'Placard'}</span>{it.best_before&&<small className={'date '+(expiryInfo(it.best_before)?.className||'')}><Clock size={13}/> {expiryInfo(it.best_before)?.label} · {formatDate(it.best_before)}</small>}</div><button className="icon-btn" title="Supprimer" onClick={()=>removeItem(it.id)}><Trash2 size={17}/></button></article>)}</div>}</section></>}
 {tab==='courses'&&<section className="panel shopping"><div className="panel-title"><div className="round-icon"><ShoppingBasket/></div><div><h2>Ma liste de courses</h2><p>Coche les produits au fur et à mesure.</p></div></div><form onSubmit={e=>{e.preventDefault();const f=e.currentTarget.elements.item; if(f.value.trim()){addListItem(f.value.trim());f.value=''}}}><input name="item" placeholder="Ajouter un produit à acheter…" required/><button className="primary"><Plus size={18}/> Ajouter</button></form>{lists.flatMap(l=>l.shopping_items||[]).map(it=><label className={'list-item '+(it.is_checked?'done':'')} key={it.id}><input type="checkbox" checked={!!it.is_checked} onChange={()=>toggleList(it)}/>{it.name}</label>)}</section>}
 {tab==='recettes'&&<section className="recipes-page"><div className="recipes-intro"><div className="recipe-emoji">👩‍🍳</div><div><p className="eyebrow">TON ASSISTANT ANTI-GASPI</p><h2>Qu’est-ce qu’on cuisine aujourd’hui ?</h2><p>Des idées calculées à partir de ton inventaire, en privilégiant les aliments à consommer rapidement.</p></div></div>
 <div className="recipe-toolbar"><span>🥬 {items.length} produit(s) dans ton inventaire</span><button className="primary" onClick={()=>setRecipeCount(v=>v===3?6:3)}>{recipeCount===3?'Voir plus d’idées':'Voir moins d’idées'}</button></div>
 {items.length===0?<div className="empty"><span>🧺</span><b>Ton inventaire est vide</b><p>Ajoute quelques aliments pour recevoir des idées adaptées.</p><button className="primary" onClick={()=>setTab('stock')}>Ajouter des aliments</button></div>:<div className="recipe-grid">{RECIPE_BOOK.map(recipe=>{const matched=recipe.ingredients.filter(ing=>items.some(it=>foodMatches(it,ing)));const missing=recipe.ingredients.filter(ing=>!matched.includes(ing));const bonus=recipe.optional.filter(ing=>items.some(it=>foodMatches(it,ing)));const score=Math.round((matched.length/recipe.ingredients.length)*100);const urgent=items.some(it=>{const d=expiryInfo(it.best_before)?.days;return d!==undefined&&d!==null&&d<=3&&recipe.ingredients.some(ing=>foodMatches(it,ing))});return {...recipe,matched,missing,bonus,score,urgent}}).filter(r=>r.score>0).sort((a,b)=>(b.score-a.score)+(b.urgent?8:0)-(a.urgent?8:0)).slice(0,recipeCount).map(recipe=><article className="recipe-card" key={recipe.id}><div className="recipe-card-top"><span className="recipe-card-emoji">{recipe.emoji}</span><div><h3>{recipe.name}</h3><small>⏱️ {recipe.time} min · {recipe.score}% des ingrédients disponibles</small></div>{recipe.urgent&&<span className="recipe-priority">Anti-gaspi</span>}</div><div className="recipe-progress"><span style={{width:recipe.score+'%'}}/></div><p className="recipe-ingredients"><b>Tu as :</b> {recipe.matched.join(', ')||'aucun ingrédient principal'}</p>{recipe.bonus.length>0&&<p className="recipe-ingredients"><b>En plus :</b> {recipe.bonus.join(', ')}</p>}{recipe.missing.length>0&&<p className="recipe-missing"><b>À acheter :</b> {recipe.missing.join(', ')}</p>}<button className="recipe-detail-button" onClick={()=>setSelectedRecipe(recipe)}>Voir la recette <ArrowRight size={16}/></button></article>)}</div>}
 {items.length>0&&!RECIPE_BOOK.some(r=>r.ingredients.some(ing=>items.some(it=>foodMatches(it,ing))))&&<div className="empty"><span>🧑‍🍳</span><b>Pas encore de recette correspondante</b><p>Ajoute des ingrédients courants (œufs, pâtes, tomates, riz, légumes…) pour obtenir des idées.</p></div>}
 <p className="recipe-disclaimer">Suggestions automatiques gratuites, sans envoi de tes données à un service externe. Vérifie toujours la fraîcheur des aliments, les allergènes et la cuisson.</p>
 {selectedRecipe&&<div className="scan-backdrop" role="dialog" aria-modal="true"><div className="scan-modal recipe-modal"><div className="scan-modal-head"><div><p className="eyebrow">À TABLE !</p><h2>{selectedRecipe.emoji} {selectedRecipe.name}</h2></div><button className="icon-btn" onClick={()=>setSelectedRecipe(null)} aria-label="Fermer"><X/></button></div><p>⏱️ {selectedRecipe.time} minutes · {selectedRecipe.score}% des ingrédients disponibles</p><h3>Ingrédients</h3><ul>{selectedRecipe.ingredients.map(ing=><li key={ing}>{ing} {selectedRecipe.matched.includes(ing)?'✓':'— à prévoir'}</li>)}{selectedRecipe.optional.map(ing=><li key={ing}>{ing} (facultatif)</li>)}</ul>{selectedRecipe.missing.length>0&&<button className="primary full" onClick={async()=>{await addMissingIngredients(selectedRecipe.missing);setSelectedRecipe(null);setTab('courses')}}>Ajouter les ingrédients manquants aux courses</button>}<h3>Préparation</h3><ol>{selectedRecipe.steps.map((step,i)=><li key={i}>{step}</li>)}</ol><p className="recipe-tip">💡 {selectedRecipe.tip}</p></div></div>}</section>}
 {scanOpen&&<div className="scan-backdrop" role="dialog" aria-modal="true" aria-label="Scanner un produit"><div className="scan-modal"><div className="scan-modal-head"><div><p className="eyebrow">AJOUT RAPIDE</p><h2>Scanner un code-barres</h2></div><button className="icon-btn" onClick={()=>setScanOpen(false)} aria-label="Fermer"><X/></button></div><div className="camera-frame"><video ref={videoRef} muted playsInline/></div><p className="scan-status">{lookingUp?<><LoaderCircle className="spin" size={16}/> </>:null}{scanStatus}</p><div className="manual-scan"><label htmlFor="barcode-input"><Keyboard size={16}/> Ou saisir le code-barres</label><form onSubmit={e=>{e.preventDefault();lookupBarcode(barcode)}}><input id="barcode-input" inputMode="numeric" placeholder="Ex. : 3017620422003" value={barcode} onChange={e=>setBarcode(e.target.value.replace(/[^0-9]/g,'').slice(0,14))}/><button className="primary" disabled={lookingUp||barcode.length<8}>Rechercher</button></form></div><p className="scan-footnote">Recherche via Open Food Facts. Les informations peuvent être incomplètes ; vérifie toujours le produit et sa date sur l'emballage.</p></div></div>}
 <footer>Placard Malin · Fait avec bon sens et un peu de 🌱</footer></main></div>
}
createRoot(document.getElementById('root')).render(<AppErrorBoundary><App/></AppErrorBoundary>);