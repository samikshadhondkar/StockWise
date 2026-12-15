/* StockWise - inventory frontend. Data comes from the StockWise API (MySQL). */
(function(){
var LOW=15;
var API_BASE=window.STOCKWISE_DATA_API_BASE||'https://stockwise-sigma-six.vercel.app';
var AUTH_API_BASE=String(window.STOCKWISE_AUTH_API_BASE||'').replace(/\/$/,'');
var IC={
dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
account:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c0-4.1 3.1-6.5 7.5-6.5s7.5 2.4 7.5 6.5"/>',
products:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
categories:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
suppliers:'<path d="M2 7h12v9H2zM14 10h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
customers:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M21.5 20c0-2.8-1.7-4.8-4-5.6"/>',
employees:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 17c.4-2 1.8-3 3.5-3s3.1 1 3.5 3M15 9.5h3.5M15 13h3.5"/>',
sales:'<path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
'sale-items':'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
purchases:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
payments:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
warehouses:'<path d="M3 10l9-6 9 6v10H3z"/><path d="M8 20v-6h8v6"/>',
'stock-moves':'<path d="M7 4l-4 4 4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4z"/>',
trash:'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>'};
IC['purchase-orders']='<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>';
function ico(n,s){s=s||17;return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(IC[n]||IC.account)+'</svg>';}
function tableActionIcon(name){return '<span class="table-action-icon" aria-hidden="true">'+ico(name,16)+'</span>';}

/* Field keys are the real MySQL column names. "api" is the table name used by /api/records.
   ro = shown but never edited (calculated by the database); formOnly = only in the form. */
var SCHEMA={
products:{api:'products',label:'Products',pk:'product_id',sub:'Everything on the shelves, with live stock levels.',name:function(r){return r.product_name},cols:[
 {k:'product_name',l:'Product',t:'text',req:1},{k:'category_id',l:'Category',t:'ref',ref:'categories'},{k:'supplier_id',l:'Supplier',t:'ref',ref:'suppliers'},
 {k:'purchase_price',l:'Cost',t:'money'},{k:'selling_price',l:'Price',t:'money'},{k:'quantity',l:'Stock',t:'stock'},
 {k:'status',l:'Status',t:'opts',opts:['ACTIVE','INACTIVE'],def:'ACTIVE'},{k:'description',l:'Description',t:'text',wide:1}]},
categories:{api:'categories',label:'Categories',pk:'category_id',sub:'Aisles, GST rates and category codes.',name:function(r){return r.category_name},cols:[
 {k:'category_name',l:'Category',t:'text',req:1},{k:'category_code',l:'Code',t:'code'},{k:'description',l:'Description',t:'text',wide:1},
 {k:'gst_rate',l:'GST',t:'pct'},{k:'aisle_number',l:'Aisle',t:'text'},{k:'status',l:'Status',t:'opts',opts:['ACTIVE','INACTIVE'],def:'ACTIVE'}]},
suppliers:{api:'suppliers',label:'Suppliers',pk:'supplier_id',sub:'Who you buy from and how to reach them.',name:function(r){return r.supplier_name},cols:[
 {k:'supplier_name',l:'Supplier',t:'text',req:1},{k:'contact_person',l:'Contact',t:'text'},{k:'phone',l:'Phone',t:'tel'},{k:'email',l:'Email',t:'email'},
 {k:'address',l:'Address',t:'text'},{k:'city',l:'City',t:'text'},{k:'registration_date',l:'Registered',t:'date',defNow:1},{k:'status',l:'Status',t:'opts',opts:['ACTIVE','INACTIVE'],def:'ACTIVE'}]},
customers:{api:'customers',label:'Customers',pk:'customer_id',sub:'Retail and trade customers.',name:function(r){return r.customer_name},cols:[
 {k:'customer_name',l:'Customer',t:'text',req:1},{k:'email',l:'Email',t:'email'},{k:'phone',l:'Phone',t:'tel'},{k:'address',l:'Address',t:'text'},{k:'city',l:'City',t:'text'},
 {k:'customer_type',l:'Type',t:'opts',opts:['REGULAR','WHOLESALE','RETAIL'],def:'REGULAR'}]},
employees:{api:'employees',label:'Employees',pk:'employee_id',sub:'Staff directory and payroll basics.',name:function(r){return (r.first_name||'')+' '+(r.last_name||'')},cols:[
 {k:'first_name',l:'First name',t:'text',req:1},{k:'last_name',l:'Last name',t:'text'},{k:'gender',l:'Gender',t:'opts',opts:['MALE','FEMALE','OTHER']},{k:'phone_number',l:'Phone',t:'tel'},
 {k:'email_address',l:'Email',t:'email'},{k:'salary',l:'Salary',t:'money'},{k:'joining_date',l:'Joined',t:'date'},{k:'status',l:'Status',t:'opts',opts:['ACTIVE','INACTIVE'],def:'ACTIVE'}]},
sales:{api:'sales',label:'Sales',pk:'sale_id',sub:'Invoices raised at the counter or by phone.',name:function(r){return r.invoice_number||('Sale #'+r.sale_id)},cols:[
 {k:'invoice_number',l:'Invoice',t:'code'},{k:'customer_id',l:'Customer',t:'ref',ref:'customers'},{k:'employee_id',l:'Employee',t:'ref',ref:'employees'},{k:'warehouse_id',l:'Warehouse',t:'ref',ref:'warehouses'},
 {k:'sale_date',l:'Date',t:'datetime',defNow:1},{k:'subtotal',l:'Subtotal',t:'money'},{k:'discount_amount',l:'Discount',t:'money'},{k:'tax_amount',l:'Tax',t:'money'},{k:'total_amount',l:'Total',t:'money'},
 {k:'sale_status',l:'Status',t:'opts',opts:['DRAFT','COMPLETED','CANCELLED'],def:'COMPLETED'}]},
'sale-items':{api:'sale_items',label:'Sale Items',pk:'sale_item_id',sub:'Line items on each invoice. The line total is worked out by the database.',name:function(r){return r.product_name||('Item #'+r.sale_item_id)},cols:[
 {k:'sale_id',l:'Invoice',t:'ref',ref:'sales',req:1},{k:'product_id',l:'Product',t:'ref',ref:'products',req:1},{k:'product_name',l:'Name',t:'text'},{k:'quantity',l:'Qty',t:'int',req:1},
 {k:'unit_price',l:'Unit price',t:'money'},{k:'discount',l:'Discount',t:'money'},{k:'tax_amount',l:'Tax',t:'money'},{k:'total_amount',l:'Total',t:'money',ro:1}]},
'purchase-orders':{api:'purchases',label:'Purchases',pk:'purchase_id',sub:'Purchase orders placed with suppliers.',name:function(r){return r.purchase_number||('Purchase #'+r.purchase_id)},cols:[
 {k:'purchase_number',l:'Number',t:'code'},{k:'supplier_id',l:'Supplier',t:'ref',ref:'suppliers'},{k:'warehouse_id',l:'Warehouse',t:'ref',ref:'warehouses'},{k:'purchase_date',l:'Date',t:'datetime',defNow:1},
 {k:'subtotal',l:'Subtotal',t:'money'},{k:'discount_amount',l:'Discount',t:'money'},{k:'tax_amount',l:'Tax',t:'money'},{k:'total_amount',l:'Total',t:'money'},
 {k:'purchase_status',l:'Status',t:'opts',opts:['DRAFT','RECEIVED','CANCELLED'],def:'RECEIVED'}]},
purchases:{api:'purchase_items',label:'Purchase Items',pk:'purchase_item_id',sub:'What you bought, at what cost. The line total is worked out by the database.',name:function(r){return 'Purchase item #'+r.purchase_item_id},cols:[
 {k:'purchase_id',l:'Purchase',t:'ref',ref:'purchase-orders',req:1},{k:'product_id',l:'Product',t:'ref',ref:'products',req:1},{k:'quantity',l:'Qty',t:'int',req:1},{k:'unit_cost',l:'Unit cost',t:'money'},
 {k:'discount',l:'Discount',t:'money'},{k:'tax_amount',l:'Tax',t:'money'},{k:'line_total',l:'Line total',t:'money',ro:1}]},
payments:{api:'payments',label:'Payments',pk:'payment_id',sub:'Money received from customers.',name:function(r){return r.transaction_id||('Payment #'+r.payment_id)},cols:[
 {k:'sale_id',l:'Invoice',t:'ref',ref:'sales'},{k:'customer_id',l:'Customer',t:'ref',ref:'customers'},{k:'payment_date',l:'Date',t:'datetime',defNow:1},{k:'payment_amount',l:'Amount',t:'money'},
 {k:'payment_method',l:'Method',t:'opts',opts:['CASH','CARD','UPI','BANK_TRANSFER','OTHER']},{k:'payment_status',l:'Status',t:'opts',opts:['PENDING','COMPLETED','FAILED','REFUNDED'],def:'COMPLETED'},
 {k:'transaction_id',l:'Transaction',t:'code'},{k:'remarks',l:'Remarks',t:'text',wide:1}]},
warehouses:{api:'warehouses',label:'Warehouses',pk:'warehouse_id',sub:'Storage locations and their managers.',name:function(r){return r.warehouse_name},cols:[
 {k:'warehouse_name',l:'Warehouse',t:'text',req:1},{k:'location',l:'Location',t:'text'},{k:'manager_name',l:'Manager',t:'text'},{k:'contact_number',l:'Contact',t:'tel'},
 {k:'capacity',l:'Capacity',t:'int'},{k:'warehouse_status',l:'Status',t:'opts',opts:['ACTIVE','INACTIVE'],def:'ACTIVE'}]},
'stock-moves':{api:'stock_movements',label:'Stock Movements',pk:'transaction_id',noEdit:1,noDelete:1,sub:'A permanent ledger. IN adds stock, OUT removes it, ADJUSTMENT sets the counted quantity.',name:function(r){return 'Movement #'+r.transaction_id},cols:[
 {k:'product_id',l:'Product',t:'ref',ref:'products',req:1},{k:'warehouse_id',l:'Warehouse',t:'ref',ref:'warehouses',req:1},{k:'transaction_type',l:'Type',t:'opts',opts:['IN','OUT','ADJUSTMENT'],def:'IN',req:1},
 {k:'quantity',l:'Quantity',t:'int',req:1,formOnly:1},{k:'quantity_change',l:'Change',t:'int',ro:1},{k:'quantity_after',l:'Stock after',t:'int',ro:1},
 {k:'transaction_date',l:'Date',t:'datetime',ro:1},{k:'remarks',l:'Remarks',t:'text',wide:1}]}
};
var GROUPS=[['Overview',['dashboard']],['Catalog',['products','categories']],['Partners',['suppliers','customers','employees']],
 ['Transactions',['sales','sale-items','purchase-orders','purchases','payments']],['Warehousing',['warehouses','stock-moves']],['Account',['account']]];
var VIEWS=['dashboard','account'].concat(Object.keys(SCHEMA));
function tcols(S){return S.cols.filter(function(c){return !c.formOnly})}
function fcols(S){return S.cols.filter(function(c){return !c.ro})}

/* ---------- data: everything lives in MySQL, reached through /api ---------- */
function emptyDB(){var db={};Object.keys(SCHEMA).forEach(function(k){db[k]=[]});return db}
var DB=emptyDB();
var STORAGE_ERROR='';
function showStorageError(message,error){
 STORAGE_ERROR=message;
 if(error)console.error(message,error);
 var alert=document.getElementById('storage-error');
 if(alert){alert.textContent=message;alert.hidden=false}
}
function clearStorageError(){
 STORAGE_ERROR='';
 var alert=document.getElementById('storage-error');
 if(alert){alert.textContent='';alert.hidden=true}
}
var TOKEN_KEY='stockwise.token';
function getToken(){try{return sessionStorage.getItem(TOKEN_KEY)}catch(e){return null}}
function setToken(t){try{if(t)sessionStorage.setItem(TOKEN_KEY,t);else sessionStorage.removeItem(TOKEN_KEY)}catch(e){}}
function csrfToken(){var m=document.cookie.match(/(?:^|; )csrftoken=([^;]*)/);return m?decodeURIComponent(m[1]):''}
function refreshAccessToken(){
 if(!AUTH_API_BASE)return Promise.reject(new Error('Your session ended. Please sign in again.'));
 return fetch(AUTH_API_BASE+'/api/auth/token/refresh/',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','X-CSRFToken':csrfToken()}}).then(function(res){
  if(!res.ok)throw new Error('Your session ended. Please sign in again.');
  return res.json();
 }).then(function(data){setToken(data.access);return data.access});
}
function api(method,path,body,retried){
 var opts={method:method,headers:{'Content-Type':'application/json'}},t=getToken();
 if(t)opts.headers.Authorization='Bearer '+t;
 if(body!==undefined)opts.body=JSON.stringify(body);
 return fetch(API_BASE+path,opts).then(function(res){
  if(res.status===401&&!retried&&path.indexOf('/api/login')!==0){
   return refreshAccessToken().then(function(){return api(method,path,body,true)}).catch(function(error){setToken(null);showLogin(error.message);throw error});
  }
  return res.text().then(function(text){
   var data=null;try{data=text?JSON.parse(text):null}catch(e){}
   if(res.ok)return data;
   var err=new Error((data&&data.error)||('Request failed ('+res.status+')'));err.status=res.status;
   if(res.status===401&&path.indexOf('/api/login')!==0){setToken(null);showLogin('Your session ended. Please sign in again.')}
   throw err;
  });
 });
}
function loadAll(){
 return api('GET','/api/records?name=all').then(function(data){
  Object.keys(SCHEMA).forEach(function(key){
   var S=SCHEMA[key],rows=data[S.api]||[];
   rows.forEach(function(r){S.cols.forEach(function(c){if(c.t==='datetime'&&typeof r[c.k]==='string')r[c.k]=r[c.k].replace(' ','T')})});
   DB[key]=rows;
  });
 });
}

var $=function(s){return document.querySelector(s)};
var dashboardListeners=[];
function listen(target,event,handler){
 target.addEventListener(event,handler);
 dashboardListeners.push([target,event,handler]);
}
function disposeDashboard(){
 dashboardListeners.forEach(function(entry){entry[0].removeEventListener(entry[1],entry[2])});
 dashboardListeners.length=0;
}
listen(window,'stockwise:dispose-dashboard',disposeDashboard);
document.documentElement.dataset.theme='dark';
listen(document,'click',function(e){
 var toggle=e.target.closest('[data-sidebar-toggle]');if(!toggle)return;
 var shell=$('.shell'),sidebar=$('#sidebar');
 if(!shell||!sidebar)return;
 var hidden=shell.classList.toggle('sidebar-hidden'),label=hidden?'Show sidebar':'Hide sidebar';
 toggle.setAttribute('aria-expanded',String(!hidden));
 toggle.setAttribute('aria-label',label);
 sidebar.setAttribute('aria-hidden','false');
 toggle.focus();
});
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function inr(n){return '₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2})}
function num(n){return Number(n||0).toLocaleString('en-IN')}
function fdate(v){if(!v)return '—';var d=new Date(v);if(isNaN(d))return esc(v);return d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}
function fdt(v){if(!v)return '—';var d=new Date(v);if(isNaN(d))return esc(v);return d.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
function nameOf(ref,id){var S=SCHEMA[ref];var r=DB[ref].filter(function(x){return x[S.pk]==id})[0];return r?S.name(r):null}
function pillClass(v){v=String(v).toLowerCase();if(['active','completed','paid','in','received'].indexOf(v)>-1)return 'good';if(['pending','adjustment','draft'].indexOf(v)>-1)return 'warn';if(['inactive','cancelled','failed','refunded','out'].indexOf(v)>-1)return 'bad';return ''}
var maxQty=function(){return Math.max.apply(null,[1].concat(DB.products.map(function(p){return +p.quantity||0})))};
function activeProducts(){return DB.products.filter(function(p){return String(p.status||'ACTIVE').toUpperCase()!=='INACTIVE'})}
function counted(s){var st=String(s.sale_status).toLowerCase();return st!=='cancelled'&&st!=='draft'}
function nowLocal(t){var d=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString();return t==='datetime'?d.slice(0,16):d.slice(0,10)}

function categoryTag(id,label){
 var categories=DB.categories||[],index=categories.findIndex(function(category){return String(category.category_id)===String(id)}),seed=String(id==null?label:id),hash=0;
 for(var i=0;i<seed.length;i++)hash=(hash*31+seed.charCodeAt(i))%360;
 var hue=index>=0?Math.round(index*360/Math.max(categories.length,1)):hash;
 return '<span class="category-tag" style="--category-hue:'+hue+'">'+esc(label)+'</span>';
}
function cell(c,r){
 var v=r[c.k];
 switch(c.t){
  case 'money':return v===''||v==null?'—':'<span class="num">'+inr(v)+'</span>';
  case 'int':return v===''||v==null?'—':'<span class="num">'+num(v)+'</span>';
  case 'pct':return v===''||v==null?'—':'<span class="num">'+Number(v).toFixed(2)+'%</span>';
  case 'date':return fdate(v);
  case 'datetime':return fdt(v);
  case 'code':return v?'<span class="mono">'+esc(v)+'</span>':'—';
  case 'tel':return v?'<span class="mono">'+esc(v)+'</span>':'—';
  case 'ref':var n=nameOf(c.ref,v);return n?(c.ref==='categories'?categoryTag(v,n):esc(n)):(v?'#'+esc(v):'—');
  case 'opts':return v?'<span class="pill '+pillClass(v)+'">'+esc(v)+'</span>':'—';
  case 'stock':var q=+v||0,w=Math.max(4,Math.round(q/maxQty()*100));
   return '<div class="sq"><div class="t"><div class="f'+(q<=LOW?' low':'')+'" style="width:'+w+'%"></div></div><b>'+q+'</b></div>';
  default:if(c.k==='category_name'&&v)return categoryTag(r.category_id,v);return v?esc(v):'—';
 }
}
function plain(c,r){var v=r[c.k];if(c.t==='ref'){return nameOf(c.ref,v)||String(v||'')}return String(v==null?'':v)}

/* nav */
function buildNav(){
 var h='';GROUPS.forEach(function(g){h+='<div class="grp">'+g[0]+'</div>';g[1].forEach(function(k){
  var lbl=k==='dashboard'?'Dashboard':k==='account'?'My account':SCHEMA[k].label,ct=k==='dashboard'||k==='account'?'':'<span class="ct">'+DB[k].length+'</span>';
  h+='<a href="#'+k+'" data-v="'+k+'" aria-label="'+esc(lbl)+'" title="'+esc(lbl)+'" class="'+(k===view?'on':'')+'"'+(k===view?' aria-current="page"':'')+'>'+ico(k)+'<span>'+lbl+'</span>'+ct+'</a>'})});
 var nav=$('#nav');nav.innerHTML=h;
 var active=nav.querySelector('.on');if(active)active.scrollIntoView({block:'nearest',inline:'nearest'});
}

/* views */
var view='dashboard',state={q:'',sort:null},chartRange='7';
function route(){
 if(!getToken()){showLogin();return}
 var h=(location.hash||'').slice(1);view=VIEWS.indexOf(h)>-1?h:'dashboard';state={q:'',sort:null};render();window.scrollTo(0,0)}

function render(){
 if(view!=='account'&&accountRevealObserver){accountRevealObserver.disconnect();accountRevealObserver=null}
 buildNav();
 if(view==='dashboard')renderDash();else if(view==='account')renderAccount();else renderList();
 updateCarouselControls();
 var app=$('#app');
 app.classList.remove('view-enter');
 void app.offsetWidth;
 app.classList.add('view-enter');
}

function updateCarouselControls(){
 var section=$('.metric-carousel'),carousel=$('#dashboard-metrics');
 if(!section||!carousel)return;
 if(!carousel.dataset.carouselBound){
  carousel.addEventListener('scroll',updateCarouselControls,{passive:true});
  carousel.dataset.carouselBound='true';
 }
 var hasOverflow=carousel.scrollWidth>carousel.clientWidth+2;
 section.classList.toggle('has-overflow',hasOverflow);
 var previous=section.querySelector('[data-carousel-scroll="-1"]'),next=section.querySelector('[data-carousel-scroll="1"]');
 if(previous)previous.disabled=carousel.scrollLeft<=1;
 if(next)next.disabled=carousel.scrollLeft+carousel.clientWidth>=carousel.scrollWidth-1;
}

function topHTML(title,sub,extra){var collapsed=$('.shell').classList.contains('sidebar-hidden');return '<div class="top rise"><div><h1>'+title+'</h1><div class="sub">'+sub+'</div></div><div class="top-actions"><button class="sidebar-toggle" data-sidebar-toggle type="button" aria-controls="sidebar" aria-expanded="'+String(!collapsed)+'" aria-label="'+(collapsed?'Show sidebar':'Hide sidebar')+'"><span class="sidebar-toggle-mark" aria-hidden="true"><span class="sidebar-toggle-emoji">🗂️</span></span></button>'+(extra||'')+'</div></div>'}
var ACCOUNT_KEY='stockwise.account';
var accountTab='profile';
var accountRevealObserver=null;
function defaultAccountData(){
 var name='Visitor',email='Not available';
 try{
  name=sessionStorage.getItem('stockwise.user-name')||name;
  email=sessionStorage.getItem('stockwise.user-email')||email;
 }catch(error){
  showStorageError('Your profile details could not be loaded because browser session storage is unavailable.',error);
 }
 return {
  name:name,email:email,phone:'9876543210',role:'Administrator',store:'Main warehouse',
  lastLogin:'Today, 9:12 am',memberSince:'June 2023',
  stats:{salesRecorded:128,purchasesAdded:54,productsManaged:9,lastLogin:'Today, 9:12 am'},
  settings:{
   stockAlerts:{lowStockThreshold:10,expiryWarningDays:7},
   display:{currency:'INR',dateFormat:'DD MMM YYYY',defaultUnit:'Units',timeZone:'Asia/Kolkata'},
   notifications:{lowStock:true,expiringSoon:true,outOfStock:true,newSale:true,paymentDue:false,dailySummary:false}
  },
  activity:[
   {icon:'products',text:'Added product: Amul Butter 500g',time:'10 min ago'},
   {icon:'sales',text:'Recorded sale #1008',time:'1 hour ago'},
   {icon:'suppliers',text:'Updated supplier: Fresh Farms',time:'Yesterday'},
   {icon:'purchases',text:'Added purchase: Paneer x 40 kg',time:'Yesterday'},
   {icon:'stock-moves',text:'Dismissed low-stock alert: Curd',time:'2 days ago'}
  ],
  sessions:[
   {device:'Chrome on Windows',location:'Pune, India',lastActive:'Active now',current:true},
   {device:'Safari on iPhone',location:'Mumbai, India',lastActive:'Yesterday, 6:40 pm',current:false}
  ]
 };
}
function loadAccountData(){
 var data=defaultAccountData();
 try{
  var stored=localStorage.getItem(ACCOUNT_KEY);
  if(stored){
   var saved=JSON.parse(stored);
   if(!saved||typeof saved!=='object'||Array.isArray(saved))throw new Error('Saved account data has an invalid shape.');
   ['name','email','phone','store','lastLogin','memberSince'].forEach(function(key){
    if(typeof saved[key]==='string')data[key]=saved[key];
   });
   if(saved.stats&&typeof saved.stats==='object'){
    Object.keys(data.stats).forEach(function(key){if(saved.stats[key]!=null)data.stats[key]=saved.stats[key]});
   }
   if(saved.settings&&typeof saved.settings==='object'){
    ['stockAlerts','display','notifications'].forEach(function(group){
     if(saved.settings[group]&&typeof saved.settings[group]==='object'){
      Object.keys(data.settings[group]).forEach(function(key){
       if(typeof saved.settings[group][key]===typeof data.settings[group][key])data.settings[group][key]=saved.settings[group][key];
      });
     }
    });
   }
   if(Array.isArray(saved.activity))data.activity=saved.activity;
   if(Array.isArray(saved.sessions))data.sessions=saved.sessions;
  }
 }catch(error){
  showStorageError('Saved account preferences could not be read. Sample account data is shown for this visit.',error);
 }
 try{
  data.name=sessionStorage.getItem('stockwise.user-name')||data.name;
  data.email=sessionStorage.getItem('stockwise.user-email')||data.email;
 }catch(error){
  showStorageError('Your current sign-in details could not be loaded from browser session storage.',error);
 }
 return data;
}
var account=loadAccountData();
function saveAccountData(){
 try{
  localStorage.setItem(ACCOUNT_KEY,JSON.stringify(account));
  return true;
 }catch(error){
  showStorageError('Account changes could not be saved to this browser.',error);
  return false;
 }
}
function currentUser(){return {name:account.name,email:account.email}}
function dashboardGreeting(){
 var name=currentUser().name;
 if(!name)return null;
 var hour=new Date().getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 return greeting+', '+esc(name);
}
function logOut(){
 try{
  sessionStorage.removeItem('stockwise.user-name');
  sessionStorage.removeItem('stockwise.user-email');
  sessionStorage.removeItem(TOKEN_KEY);
 }catch(error){
  showStorageError('Your session could not be cleared. Please enable browser session storage and try again.',error);
  return;
 }
 window.location.assign('logging-out.html');
}
function accountField(id,label,value,type,attributes){
 return '<div class="fld"><label for="'+esc(id)+'">'+label+'</label><input id="'+esc(id)+'" data-account-field type="'+type+'" value="'+esc(value)+'" aria-describedby="'+esc(id)+'-error" '+(attributes||'')+'><span class="err account-field-error" id="'+esc(id)+'-error" data-error-for="'+esc(id)+'" role="alert" aria-live="polite"></span></div>';
}
function accountSelectField(id,label,value,options){
 var html=options.map(function(option){
  return '<option value="'+esc(option[0])+'"'+(option[0]===value?' selected':'')+'>'+esc(option[1])+'</option>';
 }).join('');
 return '<div class="fld"><label for="'+esc(id)+'">'+label+'</label><select id="'+esc(id)+'" data-account-field aria-describedby="'+esc(id)+'-error">'+html+'</select><span class="err account-field-error" id="'+esc(id)+'-error" data-error-for="'+esc(id)+'" role="alert" aria-live="polite"></span></div>';
}
function accountPanel(title,content,wide,modifier){
 return '<section class="account-panel panel'+(wide?' account-panel-wide':'')+(modifier||'')+'"><h2>'+title+'</h2>'+content+'</section>';
}
function accountTabPanel(id,label,content){
 return '<section class="account-tab-panel" id="account-panel-'+id+'" role="tabpanel" aria-labelledby="account-tab-'+id+'" tabindex="0" data-account-panel="'+id+'"'+(accountTab===id?'':' hidden')+'>'+content+'</section>';
}
function renderAccountProfileTab(){
 var permissions=['Manage products','Manage suppliers','Manage customers','Manage employees','View sales & payments','Change settings'];
 var activity=account.activity.map(function(item){
  var icon=IC[item.icon]?item.icon:'account';
  return '<li class="account-activity-item"><span class="account-activity-icon" aria-hidden="true">'+ico(icon,17)+'</span><span class="account-activity-copy"><strong>'+esc(item.text)+'</strong><time>'+esc(item.time)+'</time></span></li>';
 }).join('');
 var details='<form id="account-profile-form" novalidate><div class="fg">'+
  accountField('account-name','Full name',account.name,'text','autocomplete="name" required')+
  accountField('account-phone','Phone number',account.phone,'tel','autocomplete="tel" inputmode="tel"')+
  accountSelectField('account-store','Store / warehouse',account.store,[['Main warehouse','Main warehouse'],['Pune store','Pune store'],['Mumbai distribution centre','Mumbai distribution centre']])+
  accountField('account-email','Email address',account.email,'email','autocomplete="email" readonly')+
  '</div><div class="account-form-actions"><button class="btn" type="button" data-account-cancel>Cancel</button><button class="btn pri" id="account-profile-save" type="submit">Save changes</button></div></form>';
 var permissionsHtml='<div class="account-permissions">'+permissions.map(function(permission){return '<span class="pill">'+esc(permission)+'</span>'}).join('')+'</div>';
 var activityHtml='<ul class="account-activity">'+activity+'</ul>';
 return '<div class="account-grid">'+
  accountPanel('Personal details',details,false)+
  accountPanel('What an Administrator can do',permissionsHtml,false)+
  accountPanel('Recent activity',activityHtml,true)+
  '</div>';
}
function renderAccountPreferencesTab(){
 var stockAlerts='<div class="fg">'+
  accountField('account-low-stock','Low-stock threshold (units)',account.settings.stockAlerts.lowStockThreshold,'number','min="0" step="1" inputmode="numeric"')+
  accountField('account-expiry-warning','Expiry warning (days before)',account.settings.stockAlerts.expiryWarningDays,'number','min="0" step="1" inputmode="numeric"')+
  '</div>';
 var display='<div class="fg">'+
  accountSelectField('account-currency','Currency',account.settings.display.currency,[['INR','INR (₹)'],['USD','USD ($)'],['EUR','EUR (€)']])+
  accountSelectField('account-date-format','Date format',account.settings.display.dateFormat,[['DD MMM YYYY','DD MMM YYYY'],['DD/MM/YYYY','DD/MM/YYYY'],['MM/DD/YYYY','MM/DD/YYYY']])+
  accountSelectField('account-default-unit','Default unit',account.settings.display.defaultUnit,[['Units','Units'],['Kg','Kg'],['Litres','Litres'],['Packs','Packs']])+
  accountSelectField('account-time-zone','Time zone',account.settings.display.timeZone,[['Asia/Kolkata','Asia/Kolkata'],['UTC','UTC'],['America/New_York','America/New_York']])+
  '</div><div class="account-form-actions"><button class="btn pri" type="submit">Save preferences</button></div>';
 return '<form id="account-preferences-form" class="account-grid" novalidate>'+
  accountPanel('Stock alerts',stockAlerts,false)+
  accountPanel('Display',display,false)+
  '</form>';
}
function renderAccountNotificationsTab(){
 var options=[
  ['lowStock','Low stock','When an item reaches its stock threshold.'],
  ['expiringSoon','Expiring soon','Before products reach their expiry date.'],
  ['outOfStock','Out of stock','When a product has no units remaining.'],
  ['newSale','New sale recorded','When a sale is added to the register.'],
  ['paymentDue','Payment due','When a payment needs attention.'],
  ['dailySummary','Daily summary email','A daily overview of inventory activity.']
 ];
 var toggles=options.map(function(option){
  var checked=account.settings.notifications[option[0]];
  return '<label class="account-notification"><span><strong>'+esc(option[1])+'</strong><small>'+esc(option[2])+'</small></span><input class="account-switch" type="checkbox" role="switch" data-account-notification="'+option[0]+'" aria-label="'+esc(option[1])+'" aria-checked="'+String(checked)+'"'+(checked?' checked':'')+'></label>';
 }).join('');
 return '<div class="account-grid">'+accountPanel('Notification preferences','<div class="account-notifications">'+toggles+'</div>',true)+'</div>';
}
function renderAccountSecurityTab(){
 var sessions=account.sessions.map(function(session){
  return '<li class="account-session-item"><span class="account-session-device">'+ico('account',18)+'</span><span class="account-session-info"><strong>'+esc(session.device)+'</strong><small>'+esc(session.location)+' · '+esc(session.lastActive)+'</small></span>'+(session.current?'<span class="pill good">Current</span>':'')+'</li>';
 }).join('');
 var password='<form id="account-password-form" novalidate><div class="fg">'+
  accountField('account-current-password','Current password','','password','autocomplete="current-password"')+
  accountField('account-new-password','New password','','password','autocomplete="new-password"')+
  accountField('account-repeat-password','Repeat new password','','password','autocomplete="new-password"')+
  '</div><div class="account-password-strength"><div class="account-strength-track"><span id="account-strength-bar" role="progressbar" aria-label="Password strength" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></span></div><div class="account-strength-info"><span id="account-strength-label">Enter a new password</span><span id="account-password-match" aria-live="polite"></span></div></div><div class="account-form-actions"><button class="btn pri" type="submit">Update password</button></div><p class="account-demo-note">Password updates are a frontend-only demo and are not sent or stored.</p></form>';
 var sessionsContent='<ul class="account-sessions">'+sessions+'</ul><button class="btn" type="button" data-account-logout-others>Log out other devices</button>';
 var danger='<div class="account-danger-copy"><p>Export a copy of your account and inventory data, or review the account deletion confirmation.</p><div class="account-danger-actions"><button class="btn" type="button" data-account-export>Export my data</button><button class="btn" type="button" data-account-delete>Delete account</button></div></div>';
 return '<div class="account-grid">'+
  accountPanel('Change password',password,false)+
  accountPanel('Active sessions',sessionsContent,false)+
  accountPanel('Danger zone',danger,true,' account-danger-zone')+
  '</div>';
}
function setupAccountScrollAnimations(root){
 if(accountRevealObserver){accountRevealObserver.disconnect();accountRevealObserver=null}
 if(!root)return;
 var targets=Array.prototype.slice.call(root.querySelectorAll('.account-stat,.account-detail,.account-panel,.account-activity-item'));
 targets.forEach(function(target,index){
  target.classList.add('account-scroll-reveal');
  target.style.setProperty('--account-reveal-delay',Math.min(index%4,3)*65+'ms');
 });
 if(!('IntersectionObserver' in window)){
  targets.forEach(function(target){target.classList.add('is-visible')});
  return;
 }
 accountRevealObserver=new IntersectionObserver(function(entries,observer){
  entries.forEach(function(entry){
   if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}
  });
 },{threshold:.12,rootMargin:'0px 0px -24px 0px'});
 targets.forEach(function(target){if(!target.classList.contains('is-visible'))accountRevealObserver.observe(target)});
}
function setAccountTab(id,focus){
 var tabNames=['profile','preferences','notifications','security'];
 if(tabNames.indexOf(id)<0)return;
 accountTab=id;
 document.querySelectorAll('[data-account-tab]').forEach(function(tab){
  var selected=tab.dataset.accountTab===id;
  tab.setAttribute('aria-selected',String(selected));
  tab.tabIndex=selected?0:-1;
 });
 document.querySelectorAll('[data-account-panel]').forEach(function(panel){panel.hidden=panel.dataset.accountPanel!==id});
 if(focus){var active=document.querySelector('[data-account-tab="'+id+'"]');if(active)active.focus()}
 setupAccountScrollAnimations($('#app'));
}
function renderAccount(){
 var user=currentUser(),name=user.name||'Visitor',email=user.email||'Not available';
 var initial=name.charAt(0).toUpperCase()||'S';
 $('#app').innerHTML=topHTML('My account','Your profile and session details.','<a class="btn pri" href="#dashboard">Back to dashboard</a>')+
  '<section class="account-view panel rise"><div class="account-profile"><div class="account-avatar" aria-hidden="true">'+esc(initial)+'</div><div class="account-profile-copy"><span class="eyebrow">STOCKWISE PROFILE</span><h2>'+esc(name)+'</h2><p>'+esc(email)+'</p><span class="pill good account-role-badge">'+esc(account.role)+'</span></div><span class="account-session"><i></i> Current session</span></div>'+
  '<div class="account-stats" aria-label="Account activity summary">'+
   '<div class="account-stat"><span>Sales recorded</span><strong>'+num(account.stats.salesRecorded)+'</strong></div>'+
   '<div class="account-stat"><span>Purchases added</span><strong>'+num(account.stats.purchasesAdded)+'</strong></div>'+
   '<div class="account-stat"><span>Products managed</span><strong>'+num(account.stats.productsManaged)+'</strong></div>'+
   '<div class="account-stat"><span>Last login</span><strong>'+esc(account.stats.lastLogin)+'</strong></div>'+
  '</div>'+
  '<div class="account-details"><div class="account-detail"><span>Full name</span><strong>'+esc(name)+'</strong></div><div class="account-detail"><span>Email address</span><strong>'+esc(email)+'</strong></div><div class="account-detail"><span>Account type</span><strong>'+esc(account.role)+'</strong></div><div class="account-detail"><span>Last login</span><strong>'+esc(account.lastLogin)+'</strong></div><div class="account-detail"><span>Member since</span><strong>'+esc(account.memberSince)+'</strong></div></div>'+
  '<div class="account-tabs" role="tablist" aria-label="Account settings" aria-orientation="horizontal">'+
   '<button class="account-tab" id="account-tab-profile" role="tab" type="button" data-account-tab="profile" aria-controls="account-panel-profile" aria-selected="true" tabindex="0">Profile</button>'+
   '<button class="account-tab" id="account-tab-preferences" role="tab" type="button" data-account-tab="preferences" aria-controls="account-panel-preferences" aria-selected="false" tabindex="-1">Preferences</button>'+
   '<button class="account-tab" id="account-tab-notifications" role="tab" type="button" data-account-tab="notifications" aria-controls="account-panel-notifications" aria-selected="false" tabindex="-1">Notifications</button>'+
   '<button class="account-tab" id="account-tab-security" role="tab" type="button" data-account-tab="security" aria-controls="account-panel-security" aria-selected="false" tabindex="-1">Security</button>'+
  '</div>'+
  '<div class="account-tab-panels">'+
   accountTabPanel('profile','Profile',renderAccountProfileTab())+
   accountTabPanel('preferences','Preferences',renderAccountPreferencesTab())+
   accountTabPanel('notifications','Notifications',renderAccountNotificationsTab())+
   accountTabPanel('security','Security',renderAccountSecurityTab())+
  '</div>'+
  '<div class="account-actions"><button class="btn" type="button" data-a="logout">Log out</button></div></section>';
 setAccountTab(accountTab,false);
}
function clearAccountErrors(form){
 form.querySelectorAll('.account-field-error').forEach(function(error){
  error.textContent='';
  var field=document.getElementById(error.dataset.errorFor);
  if(field)field.removeAttribute('aria-invalid');
 });
}
function setAccountFieldError(id,message){
 var error=$('#'+id+'-error'),field=$('#'+id);
 if(error)error.textContent=message;
 if(field)field.setAttribute('aria-invalid','true');
}
function saveProfile(form){
 clearAccountErrors(form);
 var name=$('#account-name').value.trim(),phone=$('#account-phone').value.trim(),store=$('#account-store').value,firstInvalid=null;
 if(!name){setAccountFieldError('account-name','Enter your full name.');firstInvalid=$('#account-name')}
 if(phone){
  var digits=phone.replace(/\D/g,'').length;
  if(digits<7||digits>15||!/^\+?[\d()\s-]+$/.test(phone)){
   setAccountFieldError('account-phone','Enter a valid phone number.');firstInvalid=firstInvalid||$('#account-phone');
  }
 }
 if(!store){setAccountFieldError('account-store','Choose a store or warehouse.');firstInvalid=firstInvalid||$('#account-store')}
 if(firstInvalid){firstInvalid.focus();return}
 try{
  sessionStorage.setItem('stockwise.user-name',name);
  sessionStorage.setItem('stockwise.user-email',account.email);
 }catch(error){
  showStorageError('Profile changes could not be saved to the current session.',error);
  return;
 }
 account.name=name;account.phone=phone;account.store=store;
 if(!saveAccountData())return;
 renderAccount();
 var saveButton=$('#account-profile-save');if(saveButton)saveButton.focus();
 toast('Profile saved');
}
function updateSettings(form){
 clearAccountErrors(form);
 var thresholdValue=$('#account-low-stock').value.trim(),expiryValue=$('#account-expiry-warning').value.trim();
 var threshold=Number(thresholdValue),expiry=Number(expiryValue),firstInvalid=null;
 if(!thresholdValue||!Number.isInteger(threshold)||threshold<0){
  setAccountFieldError('account-low-stock','Enter a whole number of 0 or more.');firstInvalid=$('#account-low-stock');
 }
 if(!expiryValue||!Number.isInteger(expiry)||expiry<0){
  setAccountFieldError('account-expiry-warning','Enter a whole number of 0 or more.');firstInvalid=firstInvalid||$('#account-expiry-warning');
 }
 if(firstInvalid){firstInvalid.focus();return}
 account.settings.stockAlerts.lowStockThreshold=threshold;
 account.settings.stockAlerts.expiryWarningDays=expiry;
 account.settings.display.currency=$('#account-currency').value;
 account.settings.display.dateFormat=$('#account-date-format').value;
 account.settings.display.defaultUnit=$('#account-default-unit').value;
 account.settings.display.timeZone=$('#account-time-zone').value;
 if(!saveAccountData())return;
 renderAccount();
 var saveButton=$('#account-preferences-form button[type="submit"]');if(saveButton)saveButton.focus();
 toast('Preferences saved');
}
function updatePasswordIndicators(){
 var input=$('#account-new-password'),repeat=$('#account-repeat-password'),bar=$('#account-strength-bar'),label=$('#account-strength-label'),match=$('#account-password-match');
 if(!input||!repeat||!bar||!label||!match)return;
 var password=input.value,checks=[password.length>=8,password.length>=12,/[a-z]/.test(password),/[A-Z]/.test(password),/\d/.test(password),/[^A-Za-z0-9]/.test(password)],score=Math.round(checks.filter(Boolean).length/6*100);
 var strength=password.length===0?'Enter a new password':score<35?'Weak':score<70?'Fair':score<100?'Good':'Strong';
 bar.style.width=score+'%';bar.setAttribute('aria-valuenow',String(score));bar.dataset.strength=strength.toLowerCase();
 label.textContent=strength;
 match.textContent=repeat.value?(password===repeat.value?'Passwords match':'Passwords do not match'):'';
 match.classList.toggle('is-match',!!repeat.value&&password===repeat.value);
 match.classList.toggle('is-mismatch',!!repeat.value&&password!==repeat.value);
}
function changePassword(form){
 clearAccountErrors(form);
 var current=$('#account-current-password').value,newPassword=$('#account-new-password').value,repeat=$('#account-repeat-password').value,firstInvalid=null;
 if(!current){setAccountFieldError('account-current-password','Enter your current password.');firstInvalid=$('#account-current-password')}
 if(!newPassword){setAccountFieldError('account-new-password','Enter a new password.');firstInvalid=firstInvalid||$('#account-new-password')}
 else if(newPassword.length<8){setAccountFieldError('account-new-password','Use at least 8 characters.');firstInvalid=firstInvalid||$('#account-new-password')}
 if(!repeat){setAccountFieldError('account-repeat-password','Repeat your new password.');firstInvalid=firstInvalid||$('#account-repeat-password')}
 else if(newPassword!==repeat){setAccountFieldError('account-repeat-password','Passwords do not match.');firstInvalid=firstInvalid||$('#account-repeat-password')}
 if(firstInvalid){firstInvalid.focus();return}
 form.reset();updatePasswordIndicators();toast('Password change validated (demo only)');
}
function updateNotification(input){
 var key=input.dataset.accountNotification,previous=account.settings.notifications[key];
 account.settings.notifications[key]=input.checked;
 input.setAttribute('aria-checked',String(input.checked));
 if(!saveAccountData()){
  account.settings.notifications[key]=previous;
  input.checked=previous;input.setAttribute('aria-checked',String(previous));
  return;
 }
 toast('Notification preferences saved');
}
function logoutOtherDevices(){
 var previous=account.sessions;
 var remaining=previous.filter(function(session){return session.current});
 if(remaining.length===previous.length){toast('No other active devices');return}
 account.sessions=remaining;
 if(!saveAccountData()){account.sessions=previous;return}
 renderAccount();toast('Other devices logged out');
}
function exportAccountData(){
 try{
  var blob=new Blob([JSON.stringify({account:account,inventory:DB},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='stockwise-account-data.json';document.body.appendChild(link);link.click();link.remove();
  window.setTimeout(function(){URL.revokeObjectURL(url)},1000);
  toast('Your data export is ready');
 }catch(error){
  showStorageError('Your account data could not be exported.',error);
 }
}
function openAccountDeleteModal(){
 var chat=$('#stock-chat');if(chat.classList.contains('open'))setChatOpen(false);
 modalOpener=document.activeElement;editing=null;
 $('#md').innerHTML='<h3 id="modal-title">Delete account?</h3><p class="account-delete-message">Account deletion is not connected in this frontend demo. Confirming will not delete your profile or inventory data.</p><div class="mf"><button class="btn" data-a="cancel" type="button">Cancel</button><button class="btn pri" data-a="account-delete-confirm" type="button">Delete account</button></div>';
 $('#ov').classList.add('show');
 var cancel=$('#md [data-a="cancel"]');if(cancel)cancel.focus();
}
function confirmAccountDelete(){
 closeModal();toast('Account deletion is not available in this demo');
}

function compactInr(n){
 n=Number(n)||0;
 if(n>=10000000)return '₹'+(n/10000000).toFixed(1)+'Cr';
 if(n>=100000)return '₹'+(n/100000).toFixed(1)+'L';
 if(n>=1000)return '₹'+(n/1000).toFixed(1)+'k';
 return inr(n);
}
function trendChartHTML(range){
 var grouped={};
 DB.sales.filter(counted).forEach(function(s){
  var key=String(s.sale_date||'').slice(0,10),date=new Date(key+'T00:00:00');
  if(key.length!==10||isNaN(date.getTime()))return;
  if(!grouped[key])grouped[key]={date:date,total:0};
  grouped[key].total+=(+s.total_amount||0);
 });
 var days=Object.keys(grouped).sort().map(function(key){return grouped[key]}),limit=range==='all'?days.length:Number(range);
 if(range!=='all'&&days.length){var cutoff=new Date(days[days.length-1].date);cutoff.setDate(cutoff.getDate()-limit+1);days=days.filter(function(d){return d.date>=cutoff})}
 if(!days.length)return '<div class="chart-empty"><span>'+ico('sales',22)+'</span><b>No sales to chart yet</b><small>Recorded invoices will appear here.</small></div>';
 var sum=days.reduce(function(total,d){return total+d.total},0),average=sum/days.length,max=days.reduce(function(v,d){return Math.max(v,d.total)},0);
 var left=52,right=648,top=18,bottom=160,width=right-left,height=bottom-top,scale=max?max*1.14:1;
 function px(i){return days.length===1?left+width/2:left+i*width/(days.length-1)}
 function py(v){return bottom-(v/scale)*height}
 function tick(v){return compactInr(v)}
 var line='',points='';
 days.forEach(function(d,i){var x=px(i),y=py(d.total),xy=x.toFixed(1)+','+y.toFixed(1);
  line+=(i?' L':'M')+xy;
  points+='<circle class="trend-dot" style="--point-index:'+i+'" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="4"><title>'+d.date.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})+': '+inr(d.total)+'</title></circle>';
 });
 var firstX=px(0).toFixed(1),lastX=px(days.length-1).toFixed(1),area=line+' L'+lastX+','+bottom+' L'+firstX+','+bottom+' Z',grid='';
 for(var i=0;i<3;i++){var value=scale*(2-i)/2,y=py(value).toFixed(1);grid+='<line class="chart-gridline" x1="'+left+'" y1="'+y+'" x2="'+right+'" y2="'+y+'"/><text class="chart-y-label" x="'+(left-10)+'" y="'+(+y+4)+'" text-anchor="end">'+tick(value)+'</text>'}
 var labels=[0,Math.floor((days.length-1)/2),days.length-1].filter(function(index,i,array){return array.indexOf(index)===i}).map(function(index){
  var date=days[index].date,label=date.toLocaleDateString('en-IN',{day:'numeric',month:'short'});
  return '<text class="chart-x-label" x="'+px(index).toFixed(1)+'" y="188" text-anchor="'+(index===0?'start':index===days.length-1?'end':'middle')+'">'+label+'</text>';
 }).join('');
 return '<div class="chart-summary"><div><strong>'+compactInr(sum)+'</strong><span>Revenue in selection</span></div><div><strong>'+compactInr(average)+'</strong><span>Average per recorded day</span></div><div><strong>'+num(days.length)+'</strong><span>Days with sales</span></div></div>'+
  '<div class="trend-svg-wrap"><svg class="trend-svg" viewBox="0 0 660 202" role="img" aria-label="Sales revenue trend across '+days.length+' recorded days">'+
  '<defs><linearGradient id="sales-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity=".24"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>'+grid+
  '<path class="trend-area" d="'+area+'"/><path class="trend-line" pathLength="1" d="'+line+'"/>'+points+labels+'</svg></div>'+
  '<div class="chart-footnote"><span><i></i> Daily sales revenue</span><span>Cancelled and draft invoices excluded</span></div>';
}

function renderDash(){
 var P=activeProducts(),units=0,val=0;
 P.forEach(function(p){units+=+p.quantity||0;val+=(+p.quantity||0)*(+p.selling_price||0)});
 var low=P.filter(function(p){return (+p.quantity||0)<=LOW}).sort(function(a,b){return a.quantity-b.quantity});
 var revenue=DB.sales.filter(counted).reduce(function(n,s){return n+(+s.total_amount||0)},0);
 var today=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 var k=[['Sales revenue',revenue,'inr','Across '+DB.sales.length+' recorded invoices','sales'],
  ['Inventory value',val,'inr','At current selling prices','products'],
  ['Units on hand',units,'int','Across '+P.length+' products','products'],
  ['Restock alerts',low.length,'int','At or below '+LOW+' units','products']];
 var kh='';k.forEach(function(x,i){kh+='<a class="kpi holo-card rise'+(x[0]==='Restock alerts'&&x[1]?' warn':'')+'" style="--i:'+(i+1)+'" href="#'+x[4]+'"><div class="l">'+x[0]+'<span class="kpi-mark">'+ico(x[4]==='sales'?'sales':x[0]==='Inventory value'?'products':x[0]==='Units on hand'?'warehouses':'stock-moves',16)+'</span></div><div class="v"><span class="count" data-to="'+x[1]+'" data-f="'+x[2]+'">'+(x[2]==='inr'?inr(x[1]):num(x[1]))+'</span></div><div class="h">'+x[3]+' <span class="kpi-arrow">↗</span></div></a>'});
 var mx=maxQty(),sorted=P.slice().sort(function(a,b){return b.quantity-a.quantity}),bars='';
 sorted.forEach(function(p,i){var q=+p.quantity||0;bars+='<div class="br"><span class="n">'+esc(p.product_name)+'</span><div class="t"><div class="f'+(q<=LOW?' low':'')+'" style="--i:'+i+';width:'+Math.max(3,q/mx*100)+'%"></div></div><span class="q">'+q+' units</span></div>'});
 var cv={};P.forEach(function(p){var n=nameOf('categories',p.category_id)||'Uncategorised';cv[n]=(cv[n]||0)+(+p.quantity||0)*(+p.selling_price||0)});
 var ce=Object.keys(cv).map(function(n){return [n,cv[n]]}).filter(function(e){return e[1]>0}).sort(function(a,b){return b[1]-a[1]}),
  categoryTotal=ce.reduce(function(n,e){return n+e[1]},0),palette=['var(--accent)','var(--good)','var(--warn)','var(--bad)','#A88972','#C9B6A5','#806858','#B77555'],circumference=465.0,offset=0,donutParts='',legend='';
 ce.forEach(function(e,i){
  var length=categoryTotal?e[1]/categoryTotal*circumference:0,color=palette[i%palette.length],dash=Math.max(0,length-3);
  donutParts+='<circle class="donut-segment" cx="100" cy="100" r="74" fill="none" stroke="'+color+'" stroke-width="24" stroke-dasharray="'+dash.toFixed(2)+' '+(circumference-dash).toFixed(2)+'" stroke-dashoffset="'+(-offset).toFixed(2)+'"><title>'+esc(e[0])+': '+inr(e[1])+'</title></circle>';
  legend+='<div class="mix-item"><i style="--mix-color:'+color+'"></i><span>'+esc(e[0])+'</span><b>'+inr(e[1])+'</b><small>'+Math.round(e[1]/(categoryTotal||1)*100)+'%</small></div>';
  offset+=length;
 });
 var donut=ce.length?'<div class="mix-layout"><div class="donut-wrap"><svg class="mix-donut" viewBox="0 0 200 200" role="img" aria-label="Inventory value by category">'+
  '<circle cx="100" cy="100" r="74" fill="none" stroke="var(--surface2)" stroke-width="24"/>'+donutParts+
  '</svg><div class="donut-center"><span>TOTAL VALUE</span><strong>'+compactInr(categoryTotal)+'</strong><small>across '+ce.length+' categories</small></div></div><div class="mix-legend">'+legend+'</div></div>':
  '<div class="chart-empty"><span>'+ico('categories',22)+'</span><b>No inventory value yet</b><small>Add products with stock to see the mix.</small></div>';
 var lh='';low.forEach(function(p){var s=DB.suppliers.filter(function(x){return x.supplier_id==p.supplier_id})[0];
  lh+='<div class="li"><div class="who"><b>'+esc(p.product_name)+'</b><span>'+(s?esc(s.supplier_name)+' · <span class="mono">'+esc(s.phone)+'</span>':'No supplier')+'</span></div><span class="pill warn">'+p.quantity+' left</span></div>'});
 if(!lh)lh='<div class="empty"><div class="big">Everything is well stocked</div>No product is at or below '+LOW+' units.</div>';
 var recent=DB.sales.slice().sort(function(a,b){return new Date(b.sale_date)-new Date(a.sale_date)}).slice(0,5),sh='';
 recent.forEach(function(s,i){var amount=+s.total_amount||0;sh+='<div class="sale-row"><div class="sale-rank">'+('0'+(i+1)).slice(-2)+'</div><div class="sale-info"><b>'+esc(s.invoice_number||'Sale #'+s.sale_id)+'</b><span>'+esc(nameOf('customers',s.customer_id)||'Walk-in customer')+' · '+fdate(s.sale_date)+'</span></div><div class="sale-amount">'+inr(amount)+'</div><div class="sale-track"><i style="width:'+Math.max(6,amount/(+recent[0].total_amount||1)*100)+'%"></i></div></div>'});
 if(!sh)sh='<div class="empty"><div class="big">No sales recorded</div>New invoices will appear here.</div>';
 var mv=DB['stock-moves'].slice().sort(function(a,b){return new Date(b.transaction_date)-new Date(a.transaction_date)}).slice(0,5),mh='';
 mv.forEach(function(m){var chg=Number(m.quantity_change)||0;mh+='<div class="li"><div class="who"><b>'+esc(nameOf('products',m.product_id)||'Product #'+m.product_id)+'</b><span>'+fdate(m.transaction_date)+(m.remarks?' · '+esc(m.remarks):'')+'</span></div><span class="pill '+pillClass(m.transaction_type)+'">'+esc(m.transaction_type)+' '+(chg>0?'+':'')+num(chg)+'</span></div>'});
 if(!mh)mh='<div class="empty"><div class="big">No movements recorded yet</div>Log stock in or out and it will show up here.<br><br><a class="btn" href="#stock-moves" style="text-decoration:none;display:inline-block">Open Stock Movements</a></div>';
 var greeting=dashboardGreeting();
 $('#app').innerHTML=topHTML(greeting||'Your inventory, at a glance',greeting?'Here is your inventory overview for today.':'A clear picture of sales, stock health and what needs your attention.','<div class="date">'+today+'</div>')+
  '<section class="welcome rise" style="--i:1"><div class="welcome-copy"><span class="eyebrow">STOCKWISE OVERVIEW</span><h2>Make every stock decision count.</h2><p>Keep an eye on your inventory and move from insight to action.</p><div class="welcome-actions"><a class="btn light" href="#products">Browse products '+ico('products',15)+'</a><a class="welcome-link" href="#stock-moves">Record stock movement <span>↗</span></a></div></div><div class="welcome-visual" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orb-core">'+ico('dashboard',31)+'</div><span class="orb-tag tag-stock">IN STOCK <b>'+num(units)+'</b></span><span class="orb-tag tag-alert">'+low.length+' NEED ATTENTION</span></div></section>'+
  '<section class="metric-carousel rise" aria-label="Business summary"><div class="metric-carousel-header"><div><span class="eyebrow">QUICK PULSE</span><h2>Business at a glance</h2></div><div class="metric-carousel-controls" role="group" aria-label="Scroll dashboard metrics"><button class="carousel-arrow" type="button" data-carousel-scroll="-1" aria-label="Previous metrics">‹</button><button class="carousel-arrow" type="button" data-carousel-scroll="1" aria-label="Next metrics">›</button></div></div><div class="kpis flex-carousel" id="dashboard-metrics" role="region" aria-label="Key dashboard metrics" aria-roledescription="carousel" tabindex="0">'+kh+'</div></section>'+
  '<div class="dash-section-title"><div><span class="eyebrow">YOUR BUSINESS</span><h2>Inventory insights</h2></div><span class="live-label"><i></i> Updated just now</span></div>'+
  '<div class="grid2 dashboard-grid"><section class="panel sales-chart-panel rise" style="--i:4"><div class="panel-head"><div><span class="chart-overline">REVENUE TREND</span><h2>Sales pulse</h2><div class="ph">Daily revenue · periods end on latest recorded sale</div></div><div class="chart-ranges" role="group" aria-label="Sales chart time range"><button type="button" data-chart-range="7" aria-pressed="'+(chartRange==='7')+'">7D</button><button type="button" data-chart-range="30" aria-pressed="'+(chartRange==='30')+'">30D</button><button type="button" data-chart-range="all" aria-pressed="'+(chartRange==='all')+'">All</button></div></div><div id="sales-chart">'+trendChartHTML(chartRange)+'</div></section>'+
  '<section class="panel rise" style="--i:5"><div class="panel-head"><div><h2>Stock levels</h2><div class="ph">Units on hand per product</div></div><a class="panel-link" href="#products">View all ↗</a></div><div class="bars">'+bars+'</div></section>'+
  '<section class="panel rise" style="--i:6"><div class="panel-head"><div><h2>Sales snapshot</h2><div class="ph">Latest recorded invoices</div></div><a class="panel-link" href="#sales">All sales ↗</a></div><div class="sales-list">'+sh+'</div></section>'+
  '<section class="panel mix-panel rise" style="--i:7"><div class="panel-head"><div><span class="chart-overline">PORTFOLIO BREAKDOWN</span><h2>Inventory mix</h2><div class="ph">Value share by product category</div></div><a class="panel-link" href="#categories">Categories ↗</a></div>'+donut+'</section>'+
  '<section class="panel attention-panel rise" style="--i:8"><div class="panel-head"><div><h2>Needs restocking</h2><div class="ph">Products at or below '+LOW+' units</div></div><span class="pill '+(low.length?'warn':'good')+'">'+low.length+' alerts</span></div><div class="list">'+lh+'</div></section>'+
  '<section class="panel rise" style="--i:9"><div class="panel-head"><div><h2>Recent stock movements</h2><div class="ph">Latest five entries</div></div><a class="panel-link" href="#stock-moves">View log ↗</a></div><div class="list">'+mh+'</div></section></div>';
 countUp();
}
function countUp(){
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 document.querySelectorAll('.count').forEach(function(el){
  var to=+el.dataset.to,inrf=el.dataset.f==='inr',t0=null;
  function step(t){if(t0===null)t0=t;var p=Math.min(1,(t-t0)/900),e=1-Math.pow(1-p,3),v=Math.round(to*e);
   el.textContent=inrf?inr(v):num(v);if(p<1)requestAnimationFrame(step)}
  requestAnimationFrame(step);
 });
}

function rowsFor(key){
 var S=SCHEMA[key],q=state.q.toLowerCase(),rows=DB[key].filter(function(r){
  if(!q)return true;var s=String(r[S.pk])+' '+tcols(S).map(function(c){return plain(c,r)}).join(' ');return s.toLowerCase().indexOf(q)>-1});
 if(state.sort){var c=state.sort.k===S.pk?{k:S.pk,t:'int'}:S.cols.filter(function(x){return x.k===state.sort.k})[0],d=state.sort.dir;
  rows.sort(function(a,b){var x=c.t==='ref'?plain(c,a):a[c.k],y=c.t==='ref'?plain(c,b):b[c.k];
   var nx=parseFloat(x),ny=parseFloat(y),r;if(!isNaN(nx)&&!isNaN(ny)&&c.t!=='ref'&&c.t!=='text'&&c.t!=='tel'&&c.t!=='code')r=nx-ny;else r=String(x==null?'':x).localeCompare(String(y==null?'':y),undefined,{numeric:true});return r*d})}
 return rows;
}
function bodyHTML(key,anim){
 var S=SCHEMA[key],cols=tcols(S),rows=rowsFor(key),highestSale=key==='sales'?highestCompletedSale():null,highestSalary=key==='employees'?highestEmployeeSalary():null;
 if(!rows.length){var none=!DB[key].length;
  return '<tbody><tr><td colspan="'+(cols.length+2)+'"><div class="empty"><div class="big">'+(none?'No '+S.label.toLowerCase()+' yet':'Nothing matches “'+esc(state.q)+'”')+'</div>'+(none?'Add the first record to start tracking it here.':'Try a different word or clear the search.')+'</div></td></tr></tbody>'}
 var h='<tbody'+(anim?' class="anim"':'')+'>';
 rows.forEach(function(r,i){var rowClasses=tableRowClasses(key,r,highestSale,highestSalary),rowTitle=rowClasses.indexOf('row-highest-sale')>-1?' title="Highest completed sale"':rowClasses.indexOf('row-highest-salary')>-1?' title="Highest salary"':'';h+='<tr class="'+rowClasses+'"'+rowTitle+' style="--i:'+i+'"><td class="mono" style="color:var(--muted)">'+esc(r[S.pk])+'</td>';
  cols.forEach(function(c,colIndex){var classes=(colIndex===0?'primary-cell ':'')+((c.t==='money'||c.t==='int'||c.t==='pct')?'r':'');h+='<td'+(classes?' class="'+classes.trim()+'"':'')+'>'+cell(c,r)+'</td>'});
  h+='<td class="act">'+(S.noEdit?'':'<button class="ib" data-a="edit" data-id="'+esc(r[S.pk])+'" type="button" aria-label="Edit record #'+esc(r[S.pk])+'" title="Edit record #'+esc(r[S.pk])+'">'+tableActionIcon('edit')+'</button>')+
   (S.noDelete?'':'<button class="ib del" data-a="del" data-id="'+esc(r[S.pk])+'" type="button" aria-label="Delete record #'+esc(r[S.pk])+'" title="Delete record #'+esc(r[S.pk])+'">'+tableActionIcon('trash')+'</button>')+'</td></tr>'});
 return h+'</tbody>';
}
function highestCompletedSale(){
 var highest=null;
 DB.sales.forEach(function(s){
  if(String(s.sale_status).toLowerCase()!=='completed'||s.total_amount===''||s.total_amount==null)return;
  var amount=+s.total_amount;
  if(isFinite(amount)&&(highest===null||amount>highest))highest=amount;
 });
 return highest;
}
function highestEmployeeSalary(){
 var highest=null;
 DB.employees.forEach(function(employee){
  var value=String(employee.salary==null?'':employee.salary).trim();
  if(!value)return;
  var salary=Number(value);
  if(isFinite(salary)&&(highest===null||salary>highest))highest=salary;
 });
 return highest;
}
function tableRowClasses(key,r,highestSale,highestSalary){
 var classes=[];
 if(key==='sales'&&highestSale!==null&&String(r.sale_status).toLowerCase()==='completed'&&r.total_amount!==''&&r.total_amount!=null&&isFinite(+r.total_amount)&&+r.total_amount===highestSale)classes.push('row-highest-sale');
 var salary=String(r.salary==null?'':r.salary).trim();
 if(key==='employees'&&highestSalary!==null&&salary!==''&&isFinite(Number(salary))&&Number(salary)===highestSalary)classes.push('row-highest-salary');
 return classes.join(' ');
}
function headHTML(key){
 var S=SCHEMA[key],h='<thead><tr>'+headCell(S.pk,'ID',false);
 tcols(S).forEach(function(c,colIndex){h+=headCell(c.k,c.l,c.t==='money'||c.t==='int'||c.t==='pct',colIndex===0)});
 return h+'<th scope="col"><span class="sr-only">Actions</span></th></tr></thead>';
}
function headCell(key,label,right,primary){
 var active=state.sort&&state.sort.k===key,sort=active?(state.sort.dir>0?'ascending':'descending'):'none';
 var buttonLabel='Sort by '+label+(active?' ('+sort+')':'');
 return '<th scope="col" data-k="'+esc(key)+'" aria-sort="'+sort+'" class="'+(right?'r ':'')+(active?'s ':'')+(primary?'primary-col':'')+'"><button class="th-sort" type="button" aria-label="'+esc(buttonLabel)+'">'+esc(label)+'<span class="ar" aria-hidden="true">'+arrow(key)+'</span></button></th>';
}
function arrow(k){return state.sort&&state.sort.k===k?(state.sort.dir>0?'↑':'↓'):'↕'}
function renderList(){
 var S=SCHEMA[view];
 $('#app').innerHTML=topHTML(S.label,S.sub,'<button class="btn pri" data-a="add" type="button">+ Add record</button>')+
  '<div class="toolbar rise" style="--i:1"><div class="search"><input id="q" type="search" aria-label="Search '+esc(S.label.toLowerCase())+'" placeholder="Search '+esc(S.label.toLowerCase())+'" autocomplete="off"><button class="search-button" type="button" data-search-focus aria-label="Focus search for '+esc(S.label.toLowerCase())+'" title="Search '+esc(S.label.toLowerCase())+'">'+ico('search',15)+'</button></div><span class="cnt" id="cnt"></span></div>'+
  '<div class="tw rise" style="--i:2"><table id="tbl" aria-label="'+esc(S.label)+'">'+headHTML(view)+bodyHTML(view,true)+'</table></div>';
 updCount();
}
function updCount(){var c=$('#cnt');if(c){var n=rowsFor(view).length,t=DB[view].length;c.textContent=n===t?t+' record'+(t===1?'':'s'):n+' of '+t+' records'}}
function refreshRows(){var t=$('#tbl');if(!t)return;t.innerHTML=headHTML(view)+bodyHTML(view,false);updCount()}

/* modal */
var editing=null;
var modalOpener=null;
function field(c,val){
 var id='f_'+c.k,v=val==null?'':val,cls='fld'+(c.wide?' wide':''),required=c.req?' required':'',h='<div class="'+cls+'"><label for="'+id+'">'+c.l+'</label>';
 if(c.t==='date')v=String(v).slice(0,10);else if(c.t==='datetime')v=String(v).replace(' ','T').slice(0,16);
 if(c.t==='opts'){h+='<select id="'+id+'"'+required+'><option value="">—</option>'+c.opts.map(function(o){return '<option'+(o===v?' selected':'')+'>'+o+'</option>'}).join('')+'</select>'}
 else if(c.t==='ref'&&DB[c.ref].length){var S=SCHEMA[c.ref];h+='<select id="'+id+'"'+required+'><option value="">—</option>'+DB[c.ref].map(function(r){return '<option value="'+esc(r[S.pk])+'"'+(r[S.pk]==v?' selected':'')+'>'+esc(S.name(r))+'</option>'}).join('')+'</select>'}
 else{var type=c.t==='email'?'email':c.t==='money'||c.t==='pct'||c.t==='int'||c.t==='ref'||c.t==='stock'?'number':c.t==='date'?'date':c.t==='datetime'?'datetime-local':c.t==='tel'?'tel':'text';
  var numeric=['money','pct','int','ref','stock'].indexOf(c.t)>-1,st=numeric?' min="0"'+(c.t==='pct'?' max="100"':'')+' step="'+(c.t==='money'||c.t==='pct'?'0.01':'1')+'"':'';
  h+='<input id="'+id+'" type="'+type+'"'+required+st+' value="'+esc(v)+'">'}
 return h+'</div>';
}
function openModal(id){
 var S=SCHEMA[view],rec=null;
 if(id!=null){rec=DB[view].filter(function(r){return String(r[S.pk])===String(id)})[0]}
 var chat=$('#stock-chat');if(chat.classList.contains('open')){var chatFocused=chat.contains(document.activeElement);setChatOpen(false);if(chatFocused)$('#chat-toggle').focus()}
 modalOpener=document.activeElement;editing=rec;
 var h='<h3 id="modal-title">'+(rec?'Edit':'Add')+' '+S.label.replace(/s$/,'').toLowerCase()+'</h3><div class="fg">';
 fcols(S).forEach(function(c){var v=rec?rec[c.k]:(c.def||'');if(!rec&&c.defNow)v=nowLocal(c.t);h+=field(c,v)});
 h+='</div><div class="err" id="err" role="alert" aria-live="polite"></div><div class="mf"><button class="btn" data-a="cancel" type="button">Cancel</button><button class="btn pri" data-a="save" type="button">Save</button></div>';
 $('#md').innerHTML=h;$('#ov').classList.add('show');
 var f=$('#md input,#md select');if(f)f.focus();
 if(view==='sale-items'||view==='purchases'){var pid=$('#f_product_id');if(pid)pid.addEventListener('change',function(){var p=DB.products.filter(function(x){return x.product_id==pid.value})[0];if(!p)return;
  if(view==='sale-items'){$('#f_product_name').value=p.product_name;$('#f_unit_price').value=p.selling_price}
  else{$('#f_unit_cost').value=p.purchase_price}})}
}
function closeModal(restoreFocus){
 $('#ov').classList.remove('show');
 var opener=modalOpener;modalOpener=null;
 if(restoreFocus!==false&&opener&&opener.isConnected)opener.focus();
}
function toast(t){var e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove('show')},2200)}
function setChatOpen(open){
 var panel=$('#stock-chat'),toggle=$('#chat-toggle');
 panel.classList.toggle('open',open);panel.setAttribute('aria-hidden',String(!open));
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Close inventory assistant':'Open inventory assistant');
 if(open)$('#chat-input').focus();
}
function chatReply(question){
 var q=question.toLowerCase(),P=activeProducts(),low=P.filter(function(p){return (+p.quantity||0)<=LOW}).sort(function(a,b){return a.quantity-b.quantity});
 var units=P.reduce(function(n,p){return n+(+p.quantity||0)},0),value=P.reduce(function(n,p){return n+(+p.quantity||0)*(+p.selling_price||0)},0);
 var sales=DB.sales.filter(counted),revenue=sales.reduce(function(n,s){return n+(+s.total_amount||0)},0);
 if(/help|what can|what do you/.test(q))return 'Try asking about <strong>low stock</strong>, <strong>inventory value</strong>, <strong>sales</strong>, a product name, or a supplier.';
 if(/low|restock|reorder|running out|alerts/.test(q)){
  if(!low.length)return 'Good news — no products are at or below the '+LOW+'-unit restock threshold.';
  return '<strong>'+low.length+' product'+(low.length===1?'':'s')+' need attention</strong><ul class="chat-answer-list">'+low.slice(0,6).map(function(p){return '<li><b>'+esc(p.product_name)+'</b><span>'+num(p.quantity)+' left</span></li>'}).join('')+'</ul>'+(low.length>6?'<a href="#products" data-chat-link>See all '+low.length+' products</a>':'');
 }
 if(/sales|revenue|invoice|sold/.test(q)){
  var recent=DB.sales.slice().sort(function(a,b){return new Date(b.sale_date)-new Date(a.sale_date)})[0];
  return '<strong>Sales snapshot</strong><br>'+inr(revenue)+' across '+num(sales.length)+' recorded invoices.'+(recent?'<br>Latest invoice: '+esc(recent.invoice_number||'Sale #'+recent.sale_id)+' for '+inr(recent.total_amount)+'.':'');
 }
 var product=P.filter(function(p){return q.indexOf(String(p.product_name).toLowerCase())>-1})[0];
 if(product){
  var supplier=DB.suppliers.filter(function(s){return s.supplier_id==product.supplier_id})[0],category=nameOf('categories',product.category_id);
  return '<strong>'+esc(product.product_name)+'</strong><br>'+num(product.quantity)+' units in stock · '+inr(product.selling_price)+' each.'+(category?'<br>Category: '+esc(category)+'.':'')+(supplier?'<br>Supplier: '+esc(supplier.supplier_name)+'.':'');
 }
 if(/value|worth|inventory|stock|units|how many products/.test(q)){
  var top=P.slice().sort(function(a,b){return (+b.quantity||0)-(+a.quantity||0)})[0];
  return '<strong>Inventory snapshot</strong><br>'+num(units)+' units across '+num(P.length)+' products, valued at '+inr(value)+'. '+low.length+' product'+(low.length===1?'':'s')+' '+(low.length===1?'is':'are')+' below the restock threshold.'+(top?'<br>Most in stock: '+esc(top.product_name)+' ('+num(top.quantity)+' units).':'');
 }
 var supplier=DB.suppliers.filter(function(s){return q.indexOf(String(s.supplier_name).toLowerCase())>-1})[0];
 if(supplier){
  var supplied=P.filter(function(p){return p.supplier_id==supplier.supplier_id});
  return '<strong>'+esc(supplier.supplier_name)+'</strong><br>'+esc(supplier.contact_person||'Supplier')+(supplier.phone?' · '+esc(supplier.phone):'')+'<br>Supplies '+(supplied.length?supplied.map(function(p){return esc(p.product_name)}).join(', '):'no products currently listed')+'.';
 }
 return 'I can answer questions using the current inventory, product, supplier, and sales records. Try a product name or ask “Which products need restocking?”';
}
function addChatMessage(text,assistant){
 var messages=$('#chat-messages'),row=document.createElement('div');
 row.className='chat-msg '+(assistant?'assistant':'user');
 if(assistant)row.innerHTML='<span class="chat-avatar small">S</span><div class="chat-bubble">'+text+'</div>';
 else row.innerHTML='<div class="chat-bubble">'+esc(text)+'</div>';
 messages.appendChild(row);messages.scrollTop=messages.scrollHeight;
}
function sendChatMessage(text){
 text=String(text||'').trim();if(!text)return;
 addChatMessage(text,false);addChatMessage(chatReply(text),true);
 $('#chat-prompts').hidden=true;$('#chat-input').value='';
}
function saveModal(){
 var S=SCHEMA[view],rec={},bad='';
 S.cols.forEach(function(c){var el=$('#f_'+c.k);if(!el)return;var v=el.value;
  if(c.req&&!v.trim()&&!bad)bad=c.l+' is required.';
  if(c.t==='email'&&v&&!el.validity.valid&&!bad)bad=c.l+' must be a valid email address.';
  if(['money','pct','int','ref','stock'].indexOf(c.t)>-1&&v!==''){
   var n=Number(v);
   if(!Number.isFinite(n)&&!bad)bad=c.l+' must be a number.';
   else if(n<0&&!bad)bad=c.l+' cannot be negative.';
   else if(['int','ref','stock'].indexOf(c.t)>-1&&!Number.isInteger(n)&&!bad)bad=c.l+' must be a whole number.';
   else if(c.t==='pct'&&n>100&&!bad)bad=c.l+' cannot exceed 100.';
   v=n;
  }
  rec[c.k]=v});
 if(bad){$('#err').textContent=bad;return}
 var btn=$('#md [data-a="save"]');if(btn){btn.disabled=true;btn.textContent='Saving…'}
 var path='/api/records?name='+S.api,message=editing?'Changes saved':'Record added',req;
 if(editing)req=api('PUT',path+'&id='+encodeURIComponent(editing[S.pk]),rec);else req=api('POST',path,rec);
 req.then(function(){return loadAll()}).then(function(){
  closeModal(false);buildNav();renderList();
  var heading=$('#app h1');if(heading){heading.setAttribute('tabindex','-1');heading.focus()}
  toast(message);
 }).catch(function(err){
  if(btn){btn.disabled=false;btn.textContent='Save'}
  var box=$('#err');if(box)box.textContent=err.message;
 });
}

/* sign-in and start-up */
var LOGIN_INPUT='width:100%;box-sizing:border-box;padding:11px 12px;margin-bottom:14px;border-radius:10px;border:1px solid var(--line,#3b2f27);background:var(--surface2,#2a211b);color:inherit;font:inherit';
function showLogin(message){
 var existing=document.getElementById('sw-login');
 if(existing){var old=existing.querySelector('.sw-login-err');if(old&&message)old.textContent=message;return}
 var box=document.createElement('div');box.id='sw-login';
 box.style.cssText='position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.86);padding:20px';
 box.innerHTML='<form novalidate role="dialog" aria-modal="true" aria-labelledby="sw-login-title" style="width:100%;max-width:380px;background:var(--surface,#211a15);color:var(--text,#f4ece4);border:1px solid var(--line,#3b2f27);border-radius:16px;padding:28px;box-shadow:0 24px 60px rgba(0,0,0,.5)">'+
  '<h2 id="sw-login-title" style="margin:0 0 6px;font-size:22px">Sign in to StockWise</h2>'+
  '<p style="margin:0 0 18px;color:var(--muted,#b9a899);font-size:14px">Use your admin account to load your live inventory.</p>'+
  '<label for="sw-user" style="display:block;font-size:13px;margin-bottom:6px">Username</label><input id="sw-user" autocomplete="username" style="'+LOGIN_INPUT+'">'+
  '<label for="sw-pass" style="display:block;font-size:13px;margin-bottom:6px">Password</label><input id="sw-pass" type="password" autocomplete="current-password" style="'+LOGIN_INPUT+'">'+
  '<div class="sw-login-err" role="alert" aria-live="polite" style="min-height:20px;margin-bottom:10px;color:var(--bad,#e5736b);font-size:13px"></div>'+
  '<button class="btn pri" type="submit" style="width:100%">Sign in</button></form>';
 document.body.appendChild(box);
 var form=box.querySelector('form'),err=box.querySelector('.sw-login-err');
 if(message)err.textContent=message;
 box.querySelector('#sw-user').focus();
 form.addEventListener('submit',function(e){
  e.preventDefault();
  var username=form.querySelector('#sw-user').value.trim(),password=form.querySelector('#sw-pass').value,btn=form.querySelector('button');
  if(!username||!password){err.textContent='Enter your username and password.';return}
  btn.disabled=true;btn.textContent='Signing in…';err.textContent='';
  api('POST','/api/login',{username:username,password:password}).then(function(r){
   setToken(r.token);
   var shown=r.user.fullName||r.user.username;
   try{sessionStorage.setItem('stockwise.user-name',shown);if(r.user.email)sessionStorage.setItem('stockwise.user-email',r.user.email)}catch(e2){}
   account.name=shown;if(r.user.email)account.email=r.user.email;
   box.remove();startApp();
  }).catch(function(error){
   btn.disabled=false;btn.textContent='Sign in';err.textContent=error.message;form.querySelector('#sw-pass').value='';
  });
 });
}
function startApp(){
 $('#app').innerHTML='<div class="empty" style="padding:70px 20px"><div class="big">Loading your inventory…</div></div>';
 loadAll().then(function(){route()}).catch(function(err){
  if(err.status===401)return;
  $('#app').innerHTML='<div class="empty" style="padding:70px 20px"><div class="big">Could not load your data</div>'+esc(err.message)+'<br><br><button class="btn pri" type="button" data-a="retry">Try again</button></div>';
 });
}

/* events */
listen(document,'click',function(e){
 var t=e.target.closest('[data-a],th[data-k]');if(!t)return;
 if(t.tagName==='TH'){var k=t.dataset.k;state.sort=state.sort&&state.sort.k===k?{k:k,dir:-state.sort.dir}:{k:k,dir:1};refreshRows();
  var headers=document.querySelectorAll('#tbl th[data-k]');for(var i=0;i<headers.length;i++){if(headers[i].dataset.k===k){headers[i].querySelector('button').focus();break}}return}
 var a=t.dataset.a;
 if(a==='add')openModal();
 else if(a==='edit')openModal(t.dataset.id);
 else if(a==='cancel')closeModal();
 else if(a==='save')saveModal();
 else if(a==='retry')startApp();
 else if(a==='logout')logOut();
 else if(a==='account-delete-confirm')confirmAccountDelete();
 else if(a==='del'){
  if(!t.classList.contains('armed')){
   var deleteLabel=t.getAttribute('aria-label'),deleteTitle=t.title;
   t.classList.add('armed');t.textContent='Sure?';
   t.setAttribute('aria-label','Confirm deletion of record #'+t.dataset.id);t.title='Confirm deletion of record #'+t.dataset.id;
   setTimeout(function(){if(t.isConnected){t.classList.remove('armed');t.innerHTML=tableActionIcon('trash');t.setAttribute('aria-label',deleteLabel);t.title=deleteTitle}},2500);return
  }
  var S=SCHEMA[view];
  t.disabled=true;
  api('DELETE','/api/records?name='+S.api+'&id='+encodeURIComponent(t.dataset.id)).then(function(r){
   return loadAll().then(function(){buildNav();refreshRows();toast(r&&r.archived?'This product has history, so it was marked INACTIVE instead of deleted':'Record deleted')});
  }).catch(function(err){t.disabled=false;toast(err.message)});
 }
});
listen(document,'click',function(e){
 var button=e.target.closest('[data-search-focus]');if(!button)return;
 var input=button.parentElement.querySelector('#q');if(input)input.focus();
});
listen(document,'click',function(e){
 var tab=e.target.closest('[data-account-tab]');
 if(tab){setAccountTab(tab.dataset.accountTab,false);return}
 if(e.target.closest('[data-account-cancel]')){
  var form=$('#account-profile-form');form.reset();clearAccountErrors(form);$('#account-name').focus();return;
 }
 if(e.target.closest('[data-account-logout-others]')){logoutOtherDevices();return}
 if(e.target.closest('[data-account-export]')){exportAccountData();return}
 if(e.target.closest('[data-account-delete]'))openAccountDeleteModal();
});
listen($('#ov'),'mousedown',function(e){if(e.target.id==='ov')closeModal()});
listen(document,'keydown',function(e){
 var tab=e.target.closest&&e.target.closest('[data-account-tab]');
 if(tab){
  var tabs=Array.prototype.slice.call(document.querySelectorAll('[data-account-tab]')),index=tabs.indexOf(tab),next=index;
  if(e.key==='ArrowRight')next=(index+1)%tabs.length;
  else if(e.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
  else if(e.key==='Home')next=0;
  else if(e.key==='End')next=tabs.length-1;
  if(next!==index){e.preventDefault();setAccountTab(tabs[next].dataset.accountTab,true);return}
 }
 var overlay=$('#ov');
 if(overlay.classList.contains('show')){
  if(e.key==='Escape'){e.preventDefault();closeModal();return}
  if(e.key==='Tab'){
   var focusable=Array.prototype.slice.call(document.querySelectorAll('#md input:not([disabled]),#md select:not([disabled]),#md button:not([disabled])'));
   if(!focusable.length){e.preventDefault();return}
   if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable[focusable.length-1].focus()}
   else if(!e.shiftKey&&document.activeElement===focusable[focusable.length-1]){e.preventDefault();focusable[0].focus()}
  }
  return;
 }
 if(e.key==='Escape'&&$('#stock-chat').classList.contains('open')){e.preventDefault();setChatOpen(false);$('#chat-toggle').focus()}
});
listen(document,'input',function(e){
 if(e.target.id==='q'){state.q=e.target.value;refreshRows()}
 if(e.target.matches&&e.target.matches('[data-account-field]')){
  var error=$('#'+e.target.id+'-error');if(error)error.textContent='';
  e.target.removeAttribute('aria-invalid');
 }
 if(e.target.id==='account-new-password'||e.target.id==='account-repeat-password')updatePasswordIndicators();
});
listen(document,'change',function(e){
 if(e.target.matches&&e.target.matches('[data-account-notification]'))updateNotification(e.target);
 if(e.target.matches&&e.target.matches('[data-account-field]')){
  var error=$('#'+e.target.id+'-error');if(error)error.textContent='';
  e.target.removeAttribute('aria-invalid');
 }
});
listen(document,'submit',function(e){
 if(e.target.id==='account-profile-form'){e.preventDefault();saveProfile(e.target)}
 else if(e.target.id==='account-preferences-form'){e.preventDefault();updateSettings(e.target)}
 else if(e.target.id==='account-password-form'){e.preventDefault();changePassword(e.target)}
});
listen(document,'click',function(e){
 var control=e.target.closest('[data-carousel-scroll]');if(!control)return;
 var carousel=$('#dashboard-metrics'),direction=Number(control.dataset.carouselScroll);
 if(!carousel||!Number.isFinite(direction))return;
 var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 carousel.scrollBy({left:Math.max(220,carousel.clientWidth*.82)*direction,behavior:reduced?'auto':'smooth'});
});
listen(document,'pointermove',function(e){
 if(e.pointerType==='touch'||!e.target.closest)return;
 var card=e.target.closest('.holo-card');if(!card)return;
 var bounds=card.getBoundingClientRect(),x=(e.clientX-bounds.left)/bounds.width,y=(e.clientY-bounds.top)/bounds.height;
 card.style.setProperty('--shine-x',(x*100).toFixed(1)+'%');
 card.style.setProperty('--shine-y',(y*100).toFixed(1)+'%');
 card.style.setProperty('--tilt-x',((.5-y)*6).toFixed(2)+'deg');
 card.style.setProperty('--tilt-y',((x-.5)*6).toFixed(2)+'deg');
});
listen(document,'pointerout',function(e){
 var card=e.target.closest&&e.target.closest('.holo-card');if(!card||card.contains(e.relatedTarget))return;
 card.style.setProperty('--tilt-x','0deg');
 card.style.setProperty('--tilt-y','0deg');
});
listen(window,'resize',updateCarouselControls);
listen(document,'click',function(e){
 var button=e.target.closest('[data-chart-range]');if(!button)return;
 chartRange=button.dataset.chartRange;
 document.querySelectorAll('[data-chart-range]').forEach(function(b){b.setAttribute('aria-pressed',String(b===button))});
 $('#sales-chart').innerHTML=trendChartHTML(chartRange);
});
listen($('#chat-toggle'),'click',function(){setChatOpen($('#stock-chat').getAttribute('aria-hidden')==='true')});
listen($('#chat-form'),'submit',function(e){e.preventDefault();sendChatMessage($('#chat-input').value)});
listen(document,'click',function(e){
 var close=e.target.closest('[data-chat="close"]'),prompt=e.target.closest('[data-prompt]'),link=e.target.closest('[data-chat-link]');
 if(close){setChatOpen(false);$('#chat-toggle').focus()}
 else if(prompt){sendChatMessage(prompt.dataset.prompt)}
 else if(link){setChatOpen(false);$('#chat-toggle').focus()}
});
listen(window,'hashchange',route);
if(getToken())startApp();else showLogin();
})();
