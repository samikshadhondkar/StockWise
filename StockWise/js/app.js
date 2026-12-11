/* StockWise - inventory frontend. Data is held in the browser (localStorage). */
(function(){
var LOW=15;
var IC={
dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
account:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c0-4.1 3.1-6.5 7.5-6.5s7.5 2.4 7.5 6.5"/>',
products:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
categories:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
suppliers:'<path d="M2 7h12v9H2zM14 10h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
customers:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M21.5 20c0-2.8-1.7-4.8-4-5.6"/>',
employees:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 17c.4-2 1.8-3 3.5-3s3.1 1 3.5 3M15 9.5h3.5M15 13h3.5"/>',
dairy:'<path d="M8 3h8l-1 4 2 2v11a1 1 0 01-1 1H8a1 1 0 01-1-1V9l2-2z"/><path d="M7 12h10"/>',
sales:'<path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
'sale-items':'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
purchases:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
payments:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
warehouses:'<path d="M3 10l9-6 9 6v10H3z"/><path d="M8 20v-6h8v6"/>',
'stock-moves':'<path d="M7 4l-4 4 4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4z"/>',
trash:'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>'};
function ico(n,s){s=s||17;return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+IC[n]+'</svg>';}
function tableActionIcon(name){return '<span class="table-action-icon" aria-hidden="true">'+ico(name,16)+'</span>';}

var SCHEMA={
products:{label:'Products',pk:'product_id',sub:'Everything on the shelves, with live stock levels.',name:function(r){return r.product_name},cols:[
 {k:'product_name',l:'Product',t:'text',req:1},{k:'category_id',l:'Category',t:'ref',ref:'categories'},{k:'supplier_id',l:'Supplier',t:'ref',ref:'suppliers'},
 {k:'price',l:'Price',t:'money'},{k:'quantity',l:'Stock',t:'stock'},{k:'description',l:'Description',t:'text',wide:1}]},
categories:{label:'Categories',pk:'category_id',sub:'Aisles, GST rates and category codes.',name:function(r){return r.category_name},cols:[
 {k:'category_name',l:'Category',t:'text',req:1},{k:'category_code',l:'Code',t:'code'},{k:'description',l:'Description',t:'text',wide:1},
 {k:'gst_rate',l:'GST',t:'pct'},{k:'aisle_number',l:'Aisle',t:'int'},{k:'status',l:'Status',t:'opts',opts:['Active','Inactive'],def:'Active'},{k:'created_date',l:'Created',t:'date'}]},
dairy:{label:'Dairy Products',pk:'Product_ID',sub:'Perishables with purchase price, selling price and expiry.',name:function(r){return r.Product_Name},cols:[
 {k:'Product_Name',l:'Product',t:'text',req:1},{k:'Category_ID',l:'Category',t:'ref',ref:'categories'},{k:'Supplier_ID',l:'Supplier',t:'ref',ref:'suppliers'},
 {k:'Purchase_Price',l:'Purchase',t:'money'},{k:'Selling_Price',l:'Selling',t:'money'},{k:'Quantity',l:'Qty',t:'int'},{k:'Expiry_Date',l:'Expiry',t:'expiry'}]},
suppliers:{label:'Suppliers',pk:'supplier_id',sub:'Who you buy from and how to reach them.',name:function(r){return r.supplier_name},cols:[
 {k:'supplier_name',l:'Supplier',t:'text',req:1},{k:'contact_person',l:'Contact',t:'text'},{k:'phone',l:'Phone',t:'tel'},{k:'email',l:'Email',t:'email'},
 {k:'address',l:'Address',t:'text'},{k:'city',l:'City',t:'text'},{k:'registration_date',l:'Registered',t:'date'}]},
customers:{label:'Customers',pk:'customer_id',sub:'Retail and trade customers.',name:function(r){return r.customer_name},cols:[
 {k:'customer_name',l:'Customer',t:'text',req:1},{k:'email',l:'Email',t:'email'},{k:'phone',l:'Phone',t:'tel'},{k:'address',l:'Address',t:'text'},{k:'city',l:'City',t:'text'},{k:'customer_type',l:'Type',t:'text'}]},
employees:{label:'Employees',pk:'Employee_ID',sub:'Staff directory and payroll basics.',name:function(r){return (r.First_Name||'')+' '+(r.Last_Name||'')},cols:[
 {k:'First_Name',l:'First name',t:'text',req:1},{k:'Last_Name',l:'Last name',t:'text'},{k:'Gender',l:'Gender',t:'opts',opts:['Male','Female','Other']},{k:'Phone_Number',l:'Phone',t:'tel'},
 {k:'Email_Address',l:'Email',t:'email'},{k:'Salary',l:'Salary',t:'money'},{k:'Joining_Date',l:'Joined',t:'date'}]},
sales:{label:'Sales',pk:'sale_id',sub:'Invoices raised at the counter or by phone.',name:function(r){return r.invoice_number||('Sale #'+r.sale_id)},cols:[
 {k:'invoice_number',l:'Invoice',t:'code'},{k:'customer_id',l:'Customer',t:'ref',ref:'customers'},{k:'employee_id',l:'Employee',t:'ref',ref:'employees'},{k:'warehouse_id',l:'Warehouse',t:'ref',ref:'warehouses'},
 {k:'sale_date',l:'Date',t:'datetime'},{k:'subtotal',l:'Subtotal',t:'money'},{k:'discount_amount',l:'Discount',t:'money'},{k:'tax_amount',l:'Tax',t:'money'},{k:'total_amount',l:'Total',t:'money'},
 {k:'sale_status',l:'Status',t:'opts',opts:['Completed','Pending','Cancelled'],def:'Completed'}]},
'sale-items':{label:'Sale Items',pk:'Sale_Item_ID',sub:'Line items on each invoice.',name:function(r){return r.Product_Name},cols:[
 {k:'Sales_ID',l:'Invoice',t:'ref',ref:'sales'},{k:'Product_ID',l:'Product',t:'ref',ref:'products'},{k:'Product_Name',l:'Name',t:'text'},{k:'Quantity',l:'Qty',t:'int'},
 {k:'Unit_Price',l:'Unit price',t:'money'},{k:'Discount',l:'Discount',t:'money'},{k:'Total_Amount',l:'Total',t:'money'}]},
purchases:{label:'Purchase Items',pk:'purchase_item_id',sub:'What you bought, at what cost.',name:function(r){return 'Purchase #'+r.purchase_id},cols:[
 {k:'purchase_id',l:'Purchase',t:'int'},{k:'product_id',l:'Product',t:'ref',ref:'products'},{k:'quantity',l:'Qty',t:'int'},{k:'unit_cost',l:'Unit cost',t:'money'},
 {k:'discount',l:'Discount',t:'money'},{k:'tax_amount',l:'Tax',t:'money'},{k:'line_total',l:'Line total',t:'money'}]},
payments:{label:'Payments',pk:'Payment_ID',sub:'Money received from customers.',name:function(r){return r.Transaction_ID||('Payment #'+r.Payment_ID)},cols:[
 {k:'Customer_id',l:'Customer',t:'ref',ref:'customers'},{k:'Payment_Date',l:'Date',t:'date'},{k:'Payment_Amount',l:'Amount',t:'money'},
 {k:'Payment_Method',l:'Method',t:'opts',opts:['Cash','UPI','Card','Bank Transfer']},{k:'Payment_Status',l:'Status',t:'opts',opts:['Paid','Pending','Failed'],def:'Paid'},
 {k:'Transaction_ID',l:'Transaction',t:'code'},{k:'Remarks',l:'Remarks',t:'text',wide:1}]},
warehouses:{label:'Warehouses',pk:'WarehouseID',sub:'Storage locations and their managers.',name:function(r){return r.WarehouseName},cols:[
 {k:'WarehouseName',l:'Warehouse',t:'text',req:1},{k:'Location',l:'Location',t:'text'},{k:'ManagerName',l:'Manager',t:'text'},{k:'ContactNumber',l:'Contact',t:'tel'},
 {k:'Capacity',l:'Capacity',t:'int'},{k:'WarehouseStatus',l:'Status',t:'opts',opts:['Active','Inactive'],def:'Active'}]},
'stock-moves':{label:'Stock Movements',pk:'TransactionID',sub:'Stock in, out and adjustments. IN and OUT update product stock.',name:function(r){return 'Movement #'+r.TransactionID},cols:[
 {k:'ProductID',l:'Product',t:'ref',ref:'products'},{k:'WarehouseID',l:'Warehouse',t:'ref',ref:'warehouses'},{k:'TransactionType',l:'Type',t:'opts',opts:['IN','OUT','TRANSFER','ADJUSTMENT'],def:'IN'},
 {k:'Quantity',l:'Qty',t:'int'},{k:'TransactionDate',l:'Date',t:'date'},{k:'Remarks',l:'Remarks',t:'text',wide:1}]}
};
var GROUPS=[['Overview',['dashboard']],['Catalog',['products','categories','dairy']],['Partners',['suppliers','customers','employees']],
 ['Transactions',['sales','sale-items','purchases','payments']],['Warehousing',['warehouses','stock-moves']],['Account',['account']]];
var VIEWS=['dashboard','account'].concat(Object.keys(SCHEMA));

function seed(){
 var P=[[101,'Laptop',1,1,55000,20,'HP Laptop'],[102,'Mouse',2,2,500,50,'Wireless Mouse'],[103,'Keyboard',2,2,1200,30,'USB Keyboard'],[104,'Monitor',3,3,12000,15,'LED Monitor'],
 [105,'Printer',3,1,8500,10,'Laser Printer'],[106,'Headphones',4,4,1500,25,'Bluetooth Headphones'],[107,'Webcam',4,3,2200,18,'HD Webcam'],[108,'Pendrive',5,5,700,40,'64GB Pendrive'],[109,'Router',5,4,2500,12,'WiFi Router']];
 var C=[[1,'Dairy','DAI01','Milk, butter, cheese and dairy products',5,1],[2,'Snacks','SNK01','Chips, biscuits and packaged snacks',12,2],[3,'Beverages','BEV01','Soft drinks, juices and bottled water',12,3],
 [4,'Personal Care','PER01','Shampoo, soap and personal hygiene products',18,4],[5,'Cleaning','CLN01','Detergents and household cleaning products',18,5],[6,'Fruits','FRT01','Fresh seasonal fruits',0,6],
 [7,'Vegetables','VEG01','Fresh vegetables and greens',0,7],[8,'Bakery','BAK01','Bread, cakes and bakery products',5,8],[9,'Frozen Foods','FRZ01','Frozen food and ready to cook items',12,9],
 [10,'Staples','STP01','Rice, pulses, flour and cooking essentials',5,10]];
 var S=[[1,'Fresh Dairy Distributors','Amit Shah','9988776655','freshdairy@example.com','12 Market Road','Mumbai'],[2,'Snack World Traders','Rohan Mehta','9876543211','snackworld@example.com','15 Wholesale Street','Thane'],
 [3,'Beverage Supply Co','Neha Patil','9876543212','beverage@example.com','22 Station Road','Navi Mumbai'],[4,'Care Products Agency','Priya Nair','9876543213','careproducts@example.com','18 Central Avenue','Mumbai'],
 [5,'Clean Home Suppliers','Karan Joshi','9876543214','cleanhome@example.com','25 Industrial Area','Thane'],[6,'Green Farm Produce','Suresh Pawar','9876543215','greenfarm@example.com','Farm Road','Nashik'],
 [7,'Fresh Vegetable Mart','Anita More','9876543216','freshveg@example.com','Vegetable Market','Pune'],[8,'Bake House Wholesale','Rahul Kulkarni','9876543217','bakehouse@example.com','Bakery Lane','Mumbai'],
 [9,'Frozen Food Traders','Pooja Singh','9876543218','frozenfoods@example.com','10 Cold Storage Road','Thane'],[10,'Grain & Staples Supply','Vijay Deshmukh','9876543219','grainstaples@example.com','30 Grain Market','Navi Mumbai'],
 [11,'Test Supplier','Test Person','9876543220','testsupplier@example.com','Test Road','Mumbai']];
 var db={};Object.keys(SCHEMA).forEach(function(k){db[k]=[]});
 db.products=P.map(function(r){return {product_id:r[0],product_name:r[1],category_id:r[2],supplier_id:r[3],price:r[4],quantity:r[5],description:r[6]}});
 db.categories=C.map(function(r){return {category_id:r[0],category_name:r[1],category_code:r[2],description:r[3],gst_rate:r[4],aisle_number:r[5],status:'Active',created_date:''}});
 db.suppliers=S.map(function(r){return {supplier_id:r[0],supplier_name:r[1],contact_person:r[2],phone:r[3],email:r[4],address:r[5],city:r[6],registration_date:''}});

 db.customers=[[1,'Nidhi','nidhi@gmail.com','9876543210','Sector 10','Panvel','Regular'],[2,'Janhavi','janhavi@gmail.com','9876543211','Sector 5','Thane','Wholesale'],
 [3,'samiksha','sam@gmail.com','9876543212','Sector 2','Mumbai','Regular'],[4,'sumera','sumera@gmail.com','9876543213','Sector 8','Navi Mumbai','Regular'],
 [5,'samar','samar@gmail.com','9876543214','Sector 12','Pune','Wholesale'],[6,'om','om@gmail.com','9876543215','Sector 4','Nashik','Regular'],
 [7,'arya','arya@gmail.com','9876543216','Sector 7','Mumbai','Wholesale'],[8,'siddhi','siddhi@gmail.com','9876543217','Sector 9','Panvel','Regular'],
 [9,'srushti','srushti@gmail.com','9876543218','Sector 3','Thane','Regular'],[10,'tanvi','tanvi@gmail.com','9876543219','Sector 6','Pune','Wholesale']]
 .map(function(r){return {customer_id:r[0],customer_name:r[1],email:r[2],phone:r[3],address:r[4],city:r[5],customer_type:r[6]}});
 db.employees=[[1,'Sumera','Bijle','Female','9876543210','Sumera@gmail.com',25000,'2024-01-15'],[2,'Samiksha','Dhondkar','Female','9876543211','Samiksha@gmail.com',30000,'2024-02-10'],
 [3,'Omkar','Birajdar','Male','9876543212','Omkar@gmail.com',28000,'2024-03-05'],[4,'Nidhi','Sadaye','Female','9876543213','Nidhi@gmail.com',32000,'2024-04-20'],
 [5,'Samar','Sawant','Male','9876543214','Samar@gmail.com',27000,'2024-05-12'],[6,'Jnhavi','Sonawane','Female','9876543215','Janhavi@gmail.com',35000,'2024-06-18'],
 [7,'Rohan','xyz','Male','9876543216','Rohan@gmail.com',29000,'2024-07-22'],[8,'xyz','abc','Female','9876543217','xyzabc@gmail.com',31000,'2024-08-14'],
 [9,'Aarav','Sharma','Male','9876543218','Aarav@gmail.com',32000,'2024-09-10'],[10,'Anjali','Verma','Female','9876543219','Anjali@gmail.com',34000,'2024-10-15']]
 .map(function(r){return {Employee_ID:r[0],First_Name:r[1],Last_Name:r[2],Gender:r[3],Phone_Number:r[4],Email_Address:r[5],Salary:r[6],Joining_Date:r[7]}});
 db.dairy=[[1,'Amul Milk',1,1,25,30,50,'2026-12-15'],[2,'Amul Butter',1,2,45,55,40,'2027-03-10'],[3,'Milky-Mist Cheese',1,1,80,95,30,'2027-04-20'],
 [4,'Amul Paneer',1,3,90,110,25,'2026-12-10'],[5,'Mother Dairy Curd',1,2,30,40,35,'2026-12-05'],[6,'Amul Cream',1,1,60,75,20,'2026-12-20'],
 [7,'Amul Ghee',1,3,250,280,10,'2027-08-15'],[8,'Mother Dairy Lassi',1,2,20,30,35,'2026-12-08'],[9,'Amul Chocolate Milk',1,1,35,45,40,'2026-12-25'],
 [10,'Mother Dairy Cheese',1,2,100,120,30,'2027-05-15']]
 .map(function(r){return {Product_ID:r[0],Product_Name:r[1],Category_ID:r[2],Supplier_ID:r[3],Purchase_Price:r[4],Selling_Price:r[5],Quantity:r[6],Expiry_Date:r[7]}});
 db.purchases=[[1,1,1,10,500,50,855,5805],[2,1,2,5,1200,100,1070,6970],[3,2,3,20,150,100,520,3420],[4,2,4,8,750,200,1040,6840],[5,3,5,15,300,150,765,5115],
 [6,3,6,10,900,200,1600,10400],[7,4,7,25,80,100,350,2250],[8,4,8,12,450,100,940,6240],[9,5,9,6,1500,300,1620,10320],[10,5,10,30,100,150,495,3345]]
 .map(function(r){return {purchase_item_id:r[0],purchase_id:r[1],product_id:r[2],quantity:r[3],unit_cost:r[4],discount:r[5],tax_amount:r[6],line_total:r[7]}});
 db.sales=[[1,1,1,1,'2026-01-05T10:30','INV001',5000,200,864,5664],[2,2,2,1,'2026-01-06T11:15','INV002',3000,100,522,3422],[3,3,3,2,'2026-01-07T12:00','INV003',7500,500,1260,8260],
 [4,4,4,2,'2026-01-08T14:20','INV004',4200,200,720,4720],[5,5,5,1,'2026-01-09T15:10','INV005',6000,300,1026,6726],[6,6,6,3,'2026-01-10T10:45','INV006',2500,100,432,2832],
 [7,7,7,3,'2026-01-11T13:30','INV007',8000,500,1350,8850],[8,8,8,2,'2026-01-12T16:00','INV008',3500,150,603,3953],[9,9,9,1,'2026-01-13T11:30','INV009',9000,500,1530,10030],
 [10,10,10,3,'2026-01-14T17:00','INV010',4500,200,774,5074]]
 .map(function(r){return {sale_id:r[0],customer_id:r[1],employee_id:r[2],warehouse_id:r[3],sale_date:r[4],invoice_number:r[5],subtotal:r[6],discount_amount:r[7],tax_amount:r[8],total_amount:r[9],sale_status:'Completed'}});
 return db;
}
var KEY='stockwise.db.v2';
var STORAGE_ERROR='';
var STORAGE_WRITE_BLOCKED=false;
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
function load(){
 var saved;
 try{saved=localStorage.getItem(KEY)}catch(error){
  STORAGE_WRITE_BLOCKED=true;
  showStorageError('Browser storage is unavailable. Inventory changes may not be saved.',error);
  return seed();
 }
 if(saved===null)return seed();
 var o;
 try{o=JSON.parse(saved)}catch(error){
  STORAGE_WRITE_BLOCKED=true;
  showStorageError('Saved inventory data could not be read. Showing starter inventory.',error);
  return seed();
 }
 if(!o||!Array.isArray(o.products)){
  STORAGE_WRITE_BLOCKED=true;
  showStorageError('Saved inventory data is incomplete. Showing starter inventory.');
  return seed();
 }
 Object.keys(SCHEMA).forEach(function(k){if(!Array.isArray(o[k]))o[k]=[]});
 return o;
}
function save(){
 if(STORAGE_WRITE_BLOCKED)return false;
 try{localStorage.setItem(KEY,JSON.stringify(DB));clearStorageError();return true}catch(error){
  STORAGE_WRITE_BLOCKED=true;
  showStorageError('Changes could not be saved to this browser. They will be lost when this page closes.',error);
  return false;
 }
}
var DB=load();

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
function pillClass(v){v=String(v).toLowerCase();if(['active','completed','paid','in'].indexOf(v)>-1)return 'good';if(['pending','adjustment'].indexOf(v)>-1)return 'warn';if(['inactive','cancelled','failed'].indexOf(v)>-1)return 'bad';return ''}
var maxQty=function(){return Math.max.apply(null,[1].concat(DB.products.map(function(p){return +p.quantity||0})))};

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
  case 'expiry':if(!v)return '—';var d=new Date(v),days=Math.ceil((d-new Date())/864e5);
   var cls=days<0?'bad':days<=30?'warn':'good',txt=days<0?'Expired':days<=30?days+' days left':'Fresh';
   return fdate(v)+' <span class="pill '+cls+'">'+txt+'</span>';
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
function route(){var h=(location.hash||'').slice(1);view=VIEWS.indexOf(h)>-1?h:'dashboard';state={q:'',sort:null};render();window.scrollTo(0,0)}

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
 DB.sales.filter(function(s){return String(s.sale_status).toLowerCase()!=='cancelled'}).forEach(function(s){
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
  '<div class="chart-footnote"><span><i></i> Daily sales revenue</span><span>Cancelled invoices excluded</span></div>';
}

function renderDash(){
 var P=DB.products,units=0,val=0;
 P.forEach(function(p){units+=+p.quantity||0;val+=(+p.quantity||0)*(+p.price||0)});
 var low=P.filter(function(p){return (+p.quantity||0)<=LOW}).sort(function(a,b){return a.quantity-b.quantity});
 var revenue=DB.sales.filter(function(s){return String(s.sale_status).toLowerCase()!=='cancelled'}).reduce(function(n,s){return n+(+s.total_amount||0)},0);
 var today=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 var k=[['Sales revenue',revenue,'inr','Across '+DB.sales.length+' recorded invoices','sales'],
  ['Inventory value',val,'inr','At current selling prices','products'],
  ['Units on hand',units,'int','Across '+P.length+' products','products'],
  ['Restock alerts',low.length,'int','At or below '+LOW+' units','products']];
 var kh='';k.forEach(function(x,i){kh+='<a class="kpi holo-card rise'+(x[0]==='Restock alerts'&&x[1]?' warn':'')+'" style="--i:'+(i+1)+'" href="#'+x[4]+'"><div class="l">'+x[0]+'<span class="kpi-mark">'+ico(x[4]==='sales'?'sales':x[0]==='Inventory value'?'products':x[0]==='Units on hand'?'warehouses':'stock-moves',16)+'</span></div><div class="v"><span class="count" data-to="'+x[1]+'" data-f="'+x[2]+'">'+(x[2]==='inr'?inr(x[1]):num(x[1]))+'</span></div><div class="h">'+x[3]+' <span class="kpi-arrow">↗</span></div></a>'});
 var mx=maxQty(),sorted=P.slice().sort(function(a,b){return b.quantity-a.quantity}),bars='';
 sorted.forEach(function(p,i){var q=+p.quantity||0;bars+='<div class="br"><span class="n">'+esc(p.product_name)+'</span><div class="t"><div class="f'+(q<=LOW?' low':'')+'" style="--i:'+i+';width:'+Math.max(3,q/mx*100)+'%"></div></div><span class="q">'+q+' units</span></div>'});
 var cv={};P.forEach(function(p){var n=nameOf('categories',p.category_id)||'Uncategorised';cv[n]=(cv[n]||0)+(+p.quantity||0)*(+p.price||0)});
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
 var mv=DB['stock-moves'].slice().reverse().slice(0,5),mh='';
 mv.forEach(function(m){mh+='<div class="li"><div class="who"><b>'+esc(nameOf('products',m.ProductID)||'Product #'+m.ProductID)+'</b><span>'+fdate(m.TransactionDate)+(m.Remarks?' · '+esc(m.Remarks):'')+'</span></div><span class="pill '+pillClass(m.TransactionType)+'">'+esc(m.TransactionType)+' '+m.Quantity+'</span></div>'});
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
  if(!q)return true;var s=String(r[S.pk])+' '+S.cols.map(function(c){return plain(c,r)}).join(' ');return s.toLowerCase().indexOf(q)>-1});
 if(state.sort){var c=state.sort.k===S.pk?{k:S.pk,t:'int'}:S.cols.filter(function(x){return x.k===state.sort.k})[0],d=state.sort.dir;
  rows.sort(function(a,b){var x=c.t==='ref'?plain(c,a):a[c.k],y=c.t==='ref'?plain(c,b):b[c.k];
   var nx=parseFloat(x),ny=parseFloat(y),r;if(!isNaN(nx)&&!isNaN(ny)&&c.t!=='ref'&&c.t!=='text'&&c.t!=='tel'&&c.t!=='code')r=nx-ny;else r=String(x==null?'':x).localeCompare(String(y==null?'':y),undefined,{numeric:true});return r*d})}
 return rows;
}
function bodyHTML(key,anim){
 var S=SCHEMA[key],rows=rowsFor(key),highestSale=key==='sales'?highestCompletedSale():null,highestSalary=key==='employees'?highestEmployeeSalary():null;
 if(!rows.length){var none=!DB[key].length;
  return '<tbody><tr><td colspan="'+(S.cols.length+2)+'"><div class="empty"><div class="big">'+(none?'No '+S.label.toLowerCase()+' yet':'Nothing matches “'+esc(state.q)+'”')+'</div>'+(none?'Add the first record to start tracking it here.':'Try a different word or clear the search.')+'</div></td></tr></tbody>'}
 var h='<tbody'+(anim?' class="anim"':'')+'>';
 rows.forEach(function(r,i){var rowClasses=tableRowClasses(key,r,highestSale,highestSalary),rowTitle=rowClasses.indexOf('row-highest-sale')>-1?' title="Highest completed sale"':rowClasses.indexOf('row-highest-salary')>-1?' title="Highest salary"':'';h+='<tr class="'+rowClasses+'"'+rowTitle+' style="--i:'+i+'"><td class="mono" style="color:var(--muted)">'+esc(r[S.pk])+'</td>';
  S.cols.forEach(function(c,colIndex){var classes=(colIndex===0?'primary-cell ':'')+((c.t==='money'||c.t==='int'||c.t==='pct')?'r':'');h+='<td'+(classes?' class="'+classes.trim()+'"':'')+'>'+cell(c,r)+'</td>'});
  h+='<td class="act"><button class="ib" data-a="edit" data-id="'+esc(r[S.pk])+'" type="button" aria-label="Edit record #'+esc(r[S.pk])+'" title="Edit record #'+esc(r[S.pk])+'">'+tableActionIcon('edit')+'</button><button class="ib del" data-a="del" data-id="'+esc(r[S.pk])+'" type="button" aria-label="Delete record #'+esc(r[S.pk])+'" title="Delete record #'+esc(r[S.pk])+'">'+tableActionIcon('trash')+'</button></td></tr>'});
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
  var value=String(employee.Salary==null?'':employee.Salary).trim();
  if(!value)return;
  var salary=Number(value);
  if(isFinite(salary)&&(highest===null||salary>highest))highest=salary;
 });
 return highest;
}
function tableRowClasses(key,r,highestSale,highestSalary){
 var classes=[];
 if(key==='dairy'&&r.Expiry_Date){var expiry=new Date(r.Expiry_Date);if(!isNaN(expiry.getTime())&&Math.ceil((expiry-new Date())/864e5)<0)classes.push('row-expired')}
 if(key==='sales'&&highestSale!==null&&String(r.sale_status).toLowerCase()==='completed'&&r.total_amount!==''&&r.total_amount!=null&&isFinite(+r.total_amount)&&+r.total_amount===highestSale)classes.push('row-highest-sale');
 var salary=String(r.Salary==null?'':r.Salary).trim();
 if(key==='employees'&&highestSalary!==null&&salary!==''&&isFinite(Number(salary))&&Number(salary)===highestSalary)classes.push('row-highest-salary');
 return classes.join(' ');
}
function headHTML(key){
 var S=SCHEMA[key],h='<thead><tr>'+headCell(S.pk,'ID',false);
 S.cols.forEach(function(c,colIndex){h+=headCell(c.k,c.l,c.t==='money'||c.t==='int'||c.t==='pct',colIndex===0)});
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
 if(c.t==='opts'){h+='<select id="'+id+'"'+required+'><option value="">—</option>'+c.opts.map(function(o){return '<option'+(o===v?' selected':'')+'>'+o+'</option>'}).join('')+'</select>'}
 else if(c.t==='ref'&&DB[c.ref].length){var S=SCHEMA[c.ref];h+='<select id="'+id+'"'+required+'><option value="">—</option>'+DB[c.ref].map(function(r){return '<option value="'+esc(r[S.pk])+'"'+(r[S.pk]==v?' selected':'')+'>'+esc(S.name(r))+'</option>'}).join('')+'</select>'}
 else{var type=c.t==='email'?'email':c.t==='money'||c.t==='pct'||c.t==='int'||c.t==='ref'||c.t==='stock'?'number':c.t==='date'||c.t==='expiry'?'date':c.t==='datetime'?'datetime-local':c.t==='tel'?'tel':'text';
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
 S.cols.forEach(function(c){var v=rec?rec[c.k]:(c.def||'');if(!rec&&c.t==='date'&&(c.k==='TransactionDate'||c.k==='Payment_Date'))v=new Date().toISOString().slice(0,10);h+=field(c,v)});
 h+='</div><div class="err" id="err" role="alert" aria-live="polite"></div><div class="mf"><button class="btn" data-a="cancel" type="button">Cancel</button><button class="btn pri" data-a="save" type="button">Save</button></div>';
 $('#md').innerHTML=h;$('#ov').classList.add('show');
 var f=$('#md input,#md select');if(f)f.focus();
 if(view==='sale-items'){var pid=$('#f_Product_ID');if(pid)pid.addEventListener('change',function(){var p=DB.products.filter(function(x){return x.product_id==pid.value})[0];if(p){$('#f_Product_Name').value=p.product_name;$('#f_Unit_Price').value=p.price}})}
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
 var q=question.toLowerCase(),P=DB.products,low=P.filter(function(p){return (+p.quantity||0)<=LOW}).sort(function(a,b){return a.quantity-b.quantity});
 var units=P.reduce(function(n,p){return n+(+p.quantity||0)},0),value=P.reduce(function(n,p){return n+(+p.quantity||0)*(+p.price||0)},0);
 var sales=DB.sales.filter(function(s){return String(s.sale_status).toLowerCase()!=='cancelled'}),revenue=sales.reduce(function(n,s){return n+(+s.total_amount||0)},0);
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
  return '<strong>'+esc(product.product_name)+'</strong><br>'+num(product.quantity)+' units in stock · '+inr(product.price)+' each.'+(category?'<br>Category: '+esc(category)+'.':'')+(supplier?'<br>Supplier: '+esc(supplier.supplier_name)+'.':'');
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
 var S=SCHEMA[view],rec={},bad='',message;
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
 if(editing){Object.keys(rec).forEach(function(k){editing[k]=rec[k]});message='Changes saved'}
 else{var mx=0;DB[view].forEach(function(r){if(+r[S.pk]>mx)mx=+r[S.pk]});rec[S.pk]=mx+1;
  if(view==='stock-moves'){var p=DB.products.filter(function(x){return x.product_id==rec.ProductID})[0],q=+rec.Quantity||0;
   if(p){if(rec.TransactionType==='IN')p.quantity=(+p.quantity||0)+q;else if(rec.TransactionType==='OUT')p.quantity=Math.max(0,(+p.quantity||0)-q)}}
  DB[view].push(rec);message='Record added'}
 var persisted=save();
 closeModal(false);buildNav();renderList();
 var heading=$('#app h1');if(heading){heading.setAttribute('tabindex','-1');heading.focus()}
 toast(persisted?message:message+'; changes could not be saved locally.');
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
 else if(a==='logout')logOut();
 else if(a==='account-delete-confirm')confirmAccountDelete();
 else if(a==='del'){
  if(!t.classList.contains('armed')){
   var deleteLabel=t.getAttribute('aria-label'),deleteTitle=t.title;
   t.classList.add('armed');t.textContent='Sure?';
   t.setAttribute('aria-label','Confirm deletion of record #'+t.dataset.id);t.title='Confirm deletion of record #'+t.dataset.id;
   setTimeout(function(){if(t.isConnected){t.classList.remove('armed');t.innerHTML=tableActionIcon('trash');t.setAttribute('aria-label',deleteLabel);t.title=deleteTitle}},2500);return
  }
  var S=SCHEMA[view];  DB[view]=DB[view].filter(function(r){return String(r[S.pk])!==t.dataset.id});
  var persisted=save();buildNav();refreshRows();toast(persisted?'Record deleted':'Record deleted for this visit only; changes could not be saved locally.');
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
route();
})();
