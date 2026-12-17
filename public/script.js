let products=[],categories=[],activeCategory='All',settings={},currentUser=null;
let cart=JSON.parse(localStorage.getItem('luxe_cart')||'[]');
let wishlist=JSON.parse(localStorage.getItem('luxe_wish')||'[]');
let authToken=localStorage.getItem('luxe_token')||null;
let currentProductId=null,selectedRating=5;
let filters={newOnly:false,stockOnly:false,wishOnly:false,sort:'featured'};
let currentPage=1;const PER_PAGE=8;
let pendingReg=null,otpTimer=null,otpCooldown=0,smtpConfigured=null;
const REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
let checkoutState={step:1,customer:{name:'',phone:'',address:'',city:'Dhaka'},coupon:'',deliveryArea:'dhaka',paymentMethod:'',methodPayload:{},subtotal:0,discount:0,delivery:0,total:0};
let paymentRunning=false,payState=null;
const $=id=>document.getElementById(id);
const fmt=n=>(settings.currency_symbol||'৳')+Number(n||0).toLocaleString('en-US');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const SVG_MAP={
 'fa-mobile-screen-button':`<svg viewBox="0 0 120 200" class="p-svg"><rect x="22" y="8" width="76" height="184" rx="20" fill="rgba(29,29,31,.06)" stroke="currentColor" stroke-width="3"/><rect x="30" y="22" width="60" height="148" rx="10" fill="rgba(0,113,227,.09)"/><rect x="46" y="12" width="28" height="5" rx="2.5" fill="currentColor" opacity=".45"/><circle cx="60" cy="181" r="4" fill="currentColor" opacity=".7"/></svg>`,
 'fa-laptop':`<svg viewBox="0 0 240 160" class="p-svg"><rect x="46" y="20" width="148" height="96" rx="10" fill="rgba(29,29,31,.06)" stroke="currentColor" stroke-width="3"/><rect x="56" y="30" width="128" height="76" rx="5" fill="rgba(0,113,227,.08)"/><path d="M20 126h200l-16 18H36z" fill="rgba(29,29,31,.12)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`,
 'fa-clock':`<svg viewBox="0 0 120 200" class="p-svg"><rect x="42" y="4" width="36" height="46" rx="13" fill="rgba(29,29,31,.08)" stroke="currentColor" stroke-width="3"/><rect x="30" y="48" width="60" height="104" rx="22" fill="rgba(29,29,31,.05)" stroke="currentColor" stroke-width="3"/><rect x="38" y="58" width="44" height="84" rx="14" fill="rgba(255,159,10,.12)"/><rect x="42" y="150" width="36" height="46" rx="13" fill="rgba(29,29,31,.08)" stroke="currentColor" stroke-width="3"/><circle cx="100" cy="92" r="7" fill="rgba(29,29,31,.18)" stroke="currentColor" stroke-width="2.5"/></svg>`,
 'fa-ear-listen':`<svg viewBox="0 0 180 160" class="p-svg"><circle cx="58" cy="60" r="26" fill="rgba(52,199,89,.12)" stroke="currentColor" stroke-width="3"/><rect x="62" y="70" width="12" height="64" rx="6" fill="rgba(29,29,31,.1)" stroke="currentColor" stroke-width="2.5"/><circle cx="122" cy="60" r="26" fill="rgba(52,199,89,.12)" stroke="currentColor" stroke-width="3"/><rect x="106" y="70" width="12" height="64" rx="6" fill="rgba(29,29,31,.1)" stroke="currentColor" stroke-width="2.5"/></svg>`,
 'fa-tablet-screen-button':`<svg viewBox="0 0 170 210" class="p-svg"><rect x="18" y="14" width="134" height="182" rx="16" fill="rgba(29,29,31,.05)" stroke="currentColor" stroke-width="3"/><rect x="28" y="28" width="114" height="146" rx="6" fill="rgba(124,58,237,.08)"/><circle cx="85" cy="185" r="4" fill="currentColor" opacity=".7"/></svg>`,
 'fa-headphones':`<svg viewBox="0 0 180 180" class="p-svg"><path d="M36 108V84a54 54 0 01108 0v24" fill="none" stroke="currentColor" stroke-width="4"/><rect x="26" y="98" width="30" height="56" rx="14" fill="rgba(29,29,31,.09)" stroke="currentColor" stroke-width="3"/><rect x="124" y="98" width="30" height="56" rx="14" fill="rgba(29,29,31,.09)" stroke="currentColor" stroke-width="3"/></svg>`,
 'fa-shoe-prints':`<svg viewBox="0 0 200 150" class="p-svg"><path d="M28 92c0-22 18-38 42-38 18 0 28 8 42 16 16 8 34 10 50 16 10 4 14 10 14 18 0 12-10 20-26 20H42c-8 0-14-6-14-14z" fill="rgba(255,59,48,.1)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M34 110h128" stroke="currentColor" stroke-width="2.5" opacity=".45"/></svg>`,
 'fa-vest':`<svg viewBox="0 0 180 180" class="p-svg"><path d="M56 26l34 12 34-12 22 22-12 34-8-4v66H54v-66l-8 4-12-34z" fill="rgba(0,113,227,.08)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M90 38v106" stroke="currentColor" stroke-width="2.5" opacity=".45"/></svg>`
};
function pVisual(p,lg){
 const photos=(p.images&&p.images.length)?p.images:(p.image?[p.image]:[]);
 if(photos.length)return `<img src="${esc(photos[0])}" alt="${esc(p.name||'')}" loading="lazy">`;
 const svg=SVG_MAP[p.icon]||`<i class="fa-solid ${esc(p.icon||'fa-box-open')}" style="font-size:56px;color:#1d1d1f"></i>`;
 return lg?`<div class="svg-wrap">${svg.replace('class="p-svg"','class="p-svg lg"')}</div>`:`<div class="svg-wrap">${svg}</div>`;
}
function pBg(p){return p.image?'#f5f5f7':(p.color||'linear-gradient(145deg,#fff,#eef2f7)');}
function openModal(id){$(id)?.classList.add('show');document.body.classList.add('modal-open');}
function closeModal(id){$(id)?.classList.remove('show');if(!document.querySelector('.modal-overlay.show')&&!$('cartOverlay')?.classList.contains('show'))document.body.classList.remove('modal-open');}

async function init(){
 const els=document.querySelectorAll('.reveal');
 if(REDUCED||!('IntersectionObserver' in window))els.forEach(e=>e.classList.add('in'));
 else{const io=new IntersectionObserver(en=>{en.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{threshold:.08});els.forEach(e=>io.observe(e));}
 try{
  const [s,p,c,st]=await Promise.all([fetch('/api/settings').then(r=>r.json()),fetch('/api/products').then(r=>r.json()),fetch('/api/categories').then(r=>r.json()),fetch('/api/auth/smtp-status').then(r=>r.json()).catch(()=>({configured:false}))]);
  settings=s||{};products=Array.isArray(p)?p:[];categories=Array.isArray(c)?c:[];smtpConfigured=!!(st&&st.configured);
  healCart();applySettings();renderCategories();renderFeatured();renderProducts();updateBadges();
  if(authToken)refreshUser();
 }catch{showToast('Failed to load. Refresh.');}
}

function healCart(){const map=new Map(products.map(p=>[p.id,p]));let ch=false;cart=cart.filter(i=>{const p=map.get(i.id);if(!p||p.stock<=0){ch=true;return false;}if(i.qty>p.stock){i.qty=p.stock;ch=true;}i.name=p.name;i.price=p.price;i.image=p.image||'';i.icon=p.icon||'fa-box-open';i.images=p.images||[];return true;});if(ch)saveCart();}
function applySettings(){
 const site=String(settings.site_name||'LuxeStore').replace(/\s+Store$/i,'').trim();
 if($('brandName'))$('brandName').textContent=site;
 if($('navSiteName'))$('navSiteName').textContent='Official Store';
 if($('footerCopy'))$('footerCopy').textContent=`Copyright © ${new Date().getFullYear()} ${site}. All rights reserved.`;
 document.title=site+' — Store';
 if(settings.hero_kicker&&document.querySelector('.hero-kicker'))document.querySelector('.hero-kicker').textContent=settings.hero_kicker;
 if(settings.hero_title)$('heroTitle').textContent=settings.hero_title;
 if(settings.hero_subtitle)$('heroSubtitle').textContent=settings.hero_subtitle;
 const fp=products.find(p=>p.name===settings.hero_title)||products[0];
 if(fp){if($('heroDeviceName'))$('heroDeviceName').textContent=fp.name;if($('heroDevicePrice'))$('heroDevicePrice').textContent=fmt(fp.price);if($('heroDeviceVisual'))$('heroDeviceVisual').innerHTML=pVisual(fp,true);}
}
async function refreshUser(){try{const r=await fetch('/api/auth/me',{headers:{Authorization:'Bearer '+authToken}});if(r.ok)currentUser=await r.json();else logoutSilent();}catch{logoutSilent();}}
function logoutSilent(){localStorage.removeItem('luxe_token');authToken=null;currentUser=null;}
function scrollToTop(e){if(e)e.preventDefault();window.scrollTo({top:0,behavior:REDUCED?'auto':'smooth'});}
function scrollToSection(id,e){if(e)e.preventDefault();$(id)?.scrollIntoView({behavior:REDUCED?'auto':'smooth',block:'start'});}

function renderCategories(){const w=$('categoryPills');if(!w)return;w.innerHTML=['All',...categories].map(c=>`<button class="pill-btn ${c===activeCategory?'active':''}" onclick="filterCategory('${esc(c)}')">${esc(c)}</button>`).join('');}
function filterCategory(c){activeCategory=c;currentPage=1;renderCategories();renderProducts();}
function renderFeatured(){
 const w=$('featuredCarousel');if(!w)return;
 const feat=products.filter(p=>p.isNew).slice(0,5),list=feat.length?feat:products.slice(0,5);
 w.innerHTML=list.map(p=>`<div class="featured-slide" onclick="openProduct(${p.id})"><div class="fs-visual" style="background:${esc(pBg(p))}">${pVisual(p)}</div><div class="fs-body"><div class="fs-cat">${esc(p.category||'Featured')}</div><div class="fs-name">${esc(p.name)}</div><div class="fs-price">${fmt(p.price)}</div><button class="cta fs-cta" ${p.stock<=0?'disabled':''} onclick="event.stopPropagation();addToCart(${p.id})">${p.stock>0?'Add to Bag':'Out of Stock'}</button></div></div>`).join('');
}
function toggleFilter(t){if(t==='new')filters.newOnly=!filters.newOnly;if(t==='stock')filters.stockOnly=!filters.stockOnly;if(t==='wish')filters.wishOnly=!filters.wishOnly;$('chipNew')?.classList.toggle('active',filters.newOnly);$('chipStock')?.classList.toggle('active',filters.stockOnly);$('chipWish')?.classList.toggle('active',filters.wishOnly);currentPage=1;renderProducts();}
function toggleWishlistView(){filters.wishOnly=!filters.wishOnly;currentPage=1;$('chipWish')?.classList.toggle('active',filters.wishOnly);renderProducts();scrollToSection('products');}
function sortProducts(v){filters.sort=v;currentPage=1;renderProducts();}
function toggleWish(id,e){if(e)e.stopPropagation();if(wishlist.includes(id)){wishlist=wishlist.filter(x=>x!==id);showToast('Removed from Wishlist');}else{wishlist.push(id);showToast('Saved to Wishlist');}localStorage.setItem('luxe_wish',JSON.stringify(wishlist));updateBadges();renderProducts();}

function renderProducts(){
 const grid=$('productsGrid');if(!grid)return;
 let list=activeCategory==='All'?products.slice():products.filter(p=>p.category===activeCategory);
 if(filters.newOnly)list=list.filter(p=>p.isNew);
 if(filters.stockOnly)list=list.filter(p=>p.stock>0);
 if(filters.wishOnly)list=list.filter(p=>wishlist.includes(p.id));
 if(filters.sort==='price_asc')list.sort((a,b)=>a.price-b.price);
 else if(filters.sort==='price_desc')list.sort((a,b)=>b.price-a.price);
 else if(filters.sort==='rating')list.sort((a,b)=>(b.avg_rating||0)-(a.avg_rating||0));
 const total=list.length,totalPages=Math.max(1,Math.ceil(total/PER_PAGE));
 if(currentPage>totalPages)currentPage=totalPages;if(currentPage<1)currentPage=1;
 const pageItems=list.slice((currentPage-1)*PER_PAGE,currentPage*PER_PAGE);
 if(!total){grid.innerHTML='<p style="grid-column:1/-1;text-align:center;color:#6e6e73;padding:40px">No products match your filters.</p>';renderPagination(0,0);return;}
 grid.innerHTML=pageItems.map(p=>{
  const bg=pBg(p),rating=p.review_count>0?`<div class="product-rating"><i class="fa-solid fa-star"></i> ${p.avg_rating} <span>(${p.review_count})</span></div>`:'<div class="product-rating"><span>No reviews yet</span></div>';
  const out=p.stock<=0,low=p.stock>0&&p.stock<=5;
  const stock=out?'<span class="stock-pill out">Out of Stock</span>':(low?`<span class="stock-pill low">Only ${p.stock} left</span>`:'<span class="stock-pill">In Stock</span>');
  const isW=wishlist.includes(p.id);
  return `<div class="product-card" onclick="openProduct(${p.id})">${p.isNew?'<span class="product-badge-new">New</span>':''}<button class="wish-btn ${isW?'active':''}" onclick="toggleWish(${p.id},event)"><i class="${isW?'fa-solid':'fa-regular'} fa-heart"></i></button><div class="product-thumb" style="background:${esc(bg)}">${pVisual(p)}</div><div class="product-info"><div class="product-cat">${esc(p.category||'General')}</div><div class="product-name">${esc(p.name)}</div>${rating}${stock}<div class="product-price">${fmt(p.price)}</div>${out?'':`<div class="product-actions"><button class="cta" onclick="event.stopPropagation();addToCart(${p.id})">Add to Bag</button></div>`}</div></div>`;
 }).join('');
 renderPagination(totalPages,total);
}
function renderPagination(tp,total){
 const w=$('pagination');if(!w)return;if(tp<=1){w.innerHTML='';return;}
 const nav=(l,p,i,dis)=>`<button class="page-btn page-nav" ${dis?'disabled':''} onclick="goToPage(${p})"><i class="fa-solid ${i}"></i> ${l}</button>`;
 let html=nav('Prev',currentPage-1,'fa-chevron-left',currentPage===1);
 const nums=[];for(let i=1;i<=tp;i++){if(i===1||i===tp||(i>=currentPage-1&&i<=currentPage+1))nums.push(i);else if(nums[nums.length-1]!=='…')nums.push('…');}
 nums.forEach(n=>{html+=n==='…'?'<span class="page-ellipsis">…</span>':`<button class="page-btn ${n===currentPage?'active':''}" onclick="goToPage(${n})">${n}</button>`;});
 html+=nav('Next',currentPage+1,'fa-chevron-right',currentPage===tp);
 w.innerHTML=`<div class="pagination-info">Page ${currentPage} of ${tp} • ${total} products</div><div class="pagination-controls">${html}</div>`;
}
function goToPage(n){currentPage=n;renderProducts();$('products')?.scrollIntoView({behavior:REDUCED?'auto':'smooth',block:'start'});}

function openProduct(id){
 const p=products.find(x=>x.id===id);if(!p)return;currentProductId=id;selectedRating=5;
 const photos=(p.images&&p.images.length)?p.images:(p.image?[p.image]:[]);
 let galleryHtml;
 if(photos.length){
  galleryHtml=`<div class="gallery"><div class="gallery-main"><img src="${esc(photos[0])}" id="galMainImg" alt="${esc(p.name)}"></div>${photos.length>1?`<div class="gal-count">1 / ${photos.length}</div><div class="gallery-thumbs">${photos.map((u,i)=>`<button class="gal-thumb ${i===0?'active':''}" onclick="setGalImg(${i},this)"><img src="${esc(u)}" alt=""></button>`).join('')}</div>`:''}</div>`;
 }else{galleryHtml=`<div class="prod-hero-fallback" style="background:${esc(pBg(p))}">${pVisual(p,true)}</div>`;}
 $('productModalBody').innerHTML=`${galleryHtml}<div class="product-cat">${esc(p.category||'General')}</div><h2 style="font-size:22px;font-weight:700;margin:6px 0">${esc(p.name)}</h2><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${p.review_count>0?`<div class="product-rating"><i class="fa-solid fa-star"></i> ${p.avg_rating} <span>(${p.review_count} reviews)</span></div>`:'<span style="color:#86868b;font-size:13px">No reviews yet</span>'}</div><div style="font-size:24px;font-weight:700;margin-bottom:12px">${fmt(p.price)}</div>${p.description?`<p style="color:#6e6e73;font-size:14px;line-height:1.55;margin-bottom:14px">${esc(p.description)}</p>`:''}<div style="font-size:13px;color:${p.stock>0?'#34c759':'#ff3b30'};font-weight:600;margin-bottom:14px">${p.stock>0?`In Stock (${p.stock})`:'Out of stock'}</div><div style="display:flex;gap:10px">${p.stock>0?`<button class="cta btn-block" onclick="addToCart(${p.id},true)">Add to Bag</button>`:''}<button class="f-input" style="width:auto;padding:10px 16px" onclick="toggleWish(${p.id});closeModal('productModal')">${wishlist.includes(p.id)?'♥ Saved':'♡ Save'}</button></div><hr style="border:0;border-top:1px solid rgba(0,0,0,.08);margin:20px 0 14px"><h3 style="font-size:16px;font-weight:700;margin-bottom:10px">Reviews</h3><div id="productReviews" style="max-height:180px;overflow-y:auto;margin-bottom:14px">Loading...</div><div style="background:#f5f5f7;padding:14px;border-radius:16px"><div style="font-size:13px;font-weight:600;margin-bottom:6px">Write a Review</div><div class="star-input" id="starInput">${[1,2,3,4,5].map(n=>`<i class="fa-solid fa-star ${n<=selectedRating?'active':''}" data-r="${n}" onclick="setRating(${n})"></i>`).join('')}</div><input class="f-input" id="revName" placeholder="Your name" style="margin-top:8px" value="${currentUser?esc(currentUser.name):''}"><textarea class="f-input" id="revComment" placeholder="Share your experience..." style="margin-top:8px"></textarea><button class="cta btn-block" style="margin-top:10px" onclick="submitReview(this)">Post Review</button></div>`;
 openModal('productModal');loadReviews(id);
}
function setGalImg(i,el){const p=products.find(x=>x.id===currentProductId);if(!p)return;const photos=(p.images&&p.images.length)?p.images:(p.image?[p.image]:[]);if(!photos[i])return;const mi=$('galMainImg');if(mi)mi.src=photos[i];document.querySelectorAll('.gal-thumb').forEach(t=>t.classList.remove('active'));if(el)el.classList.add('active');const c=document.querySelector('.gal-count');if(c)c.textContent=`${i+1} / ${photos.length}`;}
function setRating(n){selectedRating=n;document.querySelectorAll('#starInput i').forEach(i=>i.classList.toggle('active',Number(i.dataset.r)<=n));}
async function loadReviews(id){try{const rv=await fetch(`/api/products/${id}/reviews`).then(r=>r.json());const w=$('productReviews');if(!w)return;w.innerHTML=rv.length?rv.map(r=>`<div style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,.06)"><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600"><span>${esc(r.customer_name)}</span><span style="color:#86868b;font-weight:400">${new Date(r.created_at).toLocaleDateString()}</span></div><div style="color:#ff9f0a">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>${r.comment?`<p style="font-size:13px;color:#6e6e73;margin-top:4px">${esc(r.comment)}</p>`:''}</div>`).join(''):'<p style="color:#86868b;font-size:13px">No reviews yet.</p>';}catch{$('productReviews').innerHTML='<p>Failed to load.</p>';}}
async function submitReview(btn){const name=($('revName').value||'').trim(),comment=($('revComment').value||'').trim();if(name.length<2)return showToast('Enter name');btn.disabled=true;btn.textContent='Posting...';try{const res=await fetch(`/api/products/${currentProductId}/reviews`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer_name:name,rating:selectedRating,comment})});const d=await res.json();if(!res.ok)throw new Error(d.error||'Failed');$('revComment').value='';showToast('Review posted!');loadReviews(currentProductId);products=await fetch('/api/products').then(r=>r.json());renderProducts();}catch(e){showToast(e.message);}btn.disabled=false;btn.textContent='Post Review';}

function addToCart(id,closeAfter){const p=products.find(x=>x.id===id);if(!p)return;if(p.stock<=0)return showToast('Out of stock');const ex=cart.find(x=>x.id===id);if(ex){if(ex.qty+1>p.stock)return showToast(`Only ${p.stock} left`);ex.qty++;}else cart.push({id:p.id,name:p.name,price:p.price,qty:1,image:p.image||'',icon:p.icon||'fa-box-open',color:p.color||'',images:p.images||[]});saveCart();updateBadges();showToast(`${p.name} added`);if(closeAfter)closeModal('productModal');if($('cartOverlay')?.classList.contains('show'))renderCart();}
const saveCart=()=>localStorage.setItem('luxe_cart',JSON.stringify(cart));
function updateBadges(){const ct=cart.reduce((s,i)=>s+i.qty,0),cb=$('cartBadge');if(cb){if(ct>0){cb.classList.add('show');cb.textContent=ct>99?'99+':ct;}else cb.classList.remove('show');}const wb=$('wishBadge');if(wb){if(wishlist.length>0){wb.classList.add('show');wb.textContent=wishlist.length;}else wb.classList.remove('show');}}
function changeQty(id,d){const it=cart.find(x=>x.id===id);if(!it)return;const p=products.find(x=>x.id===id),nq=it.qty+d;if(nq<=0)return removeFromCart(id);if(p&&nq>p.stock)return showToast(`Only ${p.stock} left`);it.qty=nq;saveCart();renderCart();updateBadges();}
function removeFromCart(id){cart=cart.filter(x=>x.id!==id);saveCart();renderCart();updateBadges();}
function openCart(){renderCart();$('cartOverlay').classList.add('show');document.body.classList.add('modal-open');}
function closeCart(){$('cartOverlay').classList.remove('show');if(!document.querySelector('.modal-overlay.show'))document.body.classList.remove('modal-open');}
function totals(){const sub=cart.reduce((s,i)=>s+i.price*i.qty,0),th=Number(settings.free_delivery_threshold||100000);const dh=Number(settings.dhaka_charge||60),out=Number(settings.outside_charge||120);const mode=settings.delivery_mode||'auto';const area=checkoutState.deliveryArea==='outside'?'outside':'dhaka';let del=0;if(mode==='free_all')del=0;else if(mode==='paid_all')del=area==='outside'?out:dh;else del=(sub>=th||sub===0)?0:(area==='outside'?out:dh);return {sub,th,dh,out,del,mode};}
function renderCart(){
 const body=$('cartBody'),foot=$('cartFoot'),sw=$('freeShipWrap');if(!body||!foot)return;
 const {sub,th}=totals();
 if(sw){if(!cart.length)sw.innerHTML='';else if(sub>=th)sw.innerHTML='<div style="font-weight:600;color:#1b7a34">✓ Free delivery unlocked</div><div class="free-ship-bar"><div class="free-ship-fill" style="width:100%"></div></div>';else{const rem=th-sub,pct=Math.min(100,Math.round(sub/th*100));sw.innerHTML=`<div>Add <b>${fmt(rem)}</b> more for free delivery</div><div class="free-ship-bar"><div class="free-ship-fill" style="width:${pct}%"></div></div>`;}}
 if(!cart.length){body.innerHTML='<div class="cart-empty"><i class="fa-solid fa-bag-shopping"></i><p style="font-weight:600;color:#1d1d1f;margin-bottom:4px">Your Bag is empty.</p></div>';foot.innerHTML='';return;}
 body.innerHTML=cart.map(i=>`<div class="cart-item"><div class="cart-item-thumb" style="background:${esc(pBg(i))}">${pVisual(i)}</div><div class="cart-item-info"><div class="cart-item-name">${esc(i.name)}</div><div class="cart-item-price">${fmt(i.price)}</div><div class="qty-control"><button class="qty-btn" onclick="changeQty(${i.id},-1)"><i class="fa-solid fa-minus"></i></button><span class="qty-val">${i.qty}</span><button class="qty-btn" onclick="changeQty(${i.id},1)"><i class="fa-solid fa-plus"></i></button></div></div><button class="cart-remove" onclick="removeFromCart(${i.id})"><i class="fa-solid fa-trash"></i></button></div>`).join('');
 foot.innerHTML=`<div class="cart-total-row"><span>Subtotal</span><span>${fmt(sub)}</span></div><button class="cta btn-block" onclick="startCheckout()">Check Out Securely</button>`;
}

function handleAccountClick(){if(currentUser){$('authBody').innerHTML=`<div style="text-align:center"><div style="width:58px;height:58px;border-radius:50%;background:#1d1d1f;color:#fff;display:grid;place-items:center;font-size:22px;font-weight:700;margin:0 auto 12px">${esc((currentUser.name||'U')[0].toUpperCase())}</div><h3 class="modal-title" style="margin-bottom:4px">${esc(currentUser.name)}</h3><p style="color:#86868b;font-size:13px;margin-bottom:14px">${esc(currentUser.email)}</p><div class="verified-badge"><i class="fa-solid fa-circle-check"></i> Email Verified</div></div><button class="cta btn-block" onclick="closeModal('authModal');openOrders()">My Orders</button><button class="f-input" style="margin-top:10px;text-align:center" onclick="closeModal('authModal');openTrack()">Track Order</button><button class="f-input" style="margin-top:10px;text-align:center;color:#ff3b30" onclick="logout();closeModal('authModal')">Sign Out</button>`;openModal('authModal');}else openAuth('login');}
function logout(){logoutSilent();showToast('Signed out');}
function openAuth(tab='login'){renderAuth(tab);openModal('authModal');}
function renderAuth(tab){
 const note=smtpConfigured===false?'<div class="smtp-hint"><b>Email not configured.</b> Set Brevo API key in /admin → Settings.</div>':'';
 $('authBody').innerHTML=tab==='login'?`<h3 class="modal-title">Sign in</h3><p style="color:#86868b;font-size:13.5px;text-align:center;margin-bottom:16px">Use your account</p><div class="tabs"><button class="tab-btn active" onclick="renderAuth('login')">Sign In</button><button class="tab-btn" onclick="renderAuth('register')">Create Account</button></div><label class="f-label">Email</label><input class="f-input" id="loginEmail" type="email" placeholder="you@example.com"><label class="f-label">Password</label><input class="f-input" id="loginPass" type="password" placeholder="••••••••"><button class="cta btn-block" style="margin-top:16px" onclick="doLogin(this)">Sign In</button>`:`<h3 class="modal-title">Create Account</h3><p style="color:#86868b;font-size:13.5px;text-align:center;margin-bottom:16px">Verify your email with a 6-digit code</p>${note}<div class="tabs"><button class="tab-btn" onclick="renderAuth('login')">Sign In</button><button class="tab-btn active" onclick="renderAuth('register')">Create Account</button></div><label class="f-label">Full Name</label><input class="f-input" id="regName" placeholder="John Doe"><label class="f-label">Email</label><input class="f-input" id="regEmail" type="email" placeholder="you@example.com"><label class="f-label">Password (6+ chars)</label><input class="f-input" id="regPass" type="password" placeholder="At least 6 chars"><button class="cta btn-block" style="margin-top:16px" onclick="sendOTP(this)">Send Email Verification Code</button>`;
}
async function doLogin(btn){const email=($('loginEmail').value||'').trim().toLowerCase(),password=$('loginPass').value||'';if(!email||!password)return showToast('Enter email & password');btn.disabled=true;btn.textContent='Signing in...';try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Failed');authToken=d.token;currentUser=d.user;localStorage.setItem('luxe_token',d.token);closeModal('authModal');showToast(`Welcome, ${d.user.name}`);}catch(e){showToast(e.message);}btn.disabled=false;btn.textContent='Sign In';}
async function sendOTP(btn){const name=($('regName').value||'').trim(),email=($('regEmail').value||'').trim().toLowerCase(),password=$('regPass').value||'';if(name.length<2)return showToast('Enter name');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return showToast('Valid email');if(password.length<6)return showToast('Password 6+ chars');btn.disabled=true;btn.textContent='Sending...';try{const r=await fetch('/api/auth/send-otp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Failed');pendingReg={name,email,password};startCool();renderOTP();}catch(e){showToast(e.message);}btn.disabled=false;btn.textContent='Send Email Verification Code';}
function startCool(){otpCooldown=60;if(otpTimer)clearInterval(otpTimer);otpTimer=setInterval(()=>{otpCooldown--;const el=$('otpResendBtn');if(el){if(otpCooldown>0){el.disabled=true;el.textContent=`Resend (${otpCooldown}s)`;}else{el.disabled=false;el.textContent='Resend Code';clearInterval(otpTimer);}}else clearInterval(otpTimer);},1000);}
function renderOTP(){$('authBody').innerHTML=`<h3 class="modal-title">Check your email</h3><p style="color:#86868b;font-size:13.5px;text-align:center;margin-bottom:8px">Code sent to <b>${esc(pendingReg.email)}</b></p><div class="otp-boxes" id="otpBoxes">${[0,1,2,3,4,5].map(i=>`<input maxlength="1" inputmode="numeric" data-i="${i}" oninput="this.value=this.value.replace(/\\D/g,'');if(this.value&&this.dataset.i<5)document.querySelectorAll('#otpBoxes input')[+this.dataset.i+1].focus()" onkeydown="if(event.key==='Backspace'&&!this.value&&this.dataset.i>0)document.querySelectorAll('#otpBoxes input')[+this.dataset.i-1].focus()">`).join('')}</div><button class="cta btn-block" onclick="verifyOTP(this)">Verify & Create Account</button><button class="f-input" id="otpResendBtn" style="margin-top:10px;text-align:center" onclick="resendOTP(this)" disabled>Resend (60s)</button>`;setTimeout(()=>document.querySelector('#otpBoxes input')?.focus(),120);}
async function resendOTP(btn){if(!pendingReg)return;btn.disabled=true;try{await fetch('/api/auth/send-otp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:pendingReg.email})});showToast('Code sent');startCool();}catch{showToast('Error');}}
async function verifyOTP(btn){const otp=[...document.querySelectorAll('#otpBoxes input')].map(i=>i.value).join('');if(otp.length!==6)return showToast('Enter 6 digits');btn.disabled=true;btn.textContent='Verifying...';try{const vr=await fetch('/api/auth/verify-otp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:pendingReg.email,otp})});const vd=await vr.json();if(!vr.ok)throw new Error(vd.error);const rr=await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:pendingReg.name,email:pendingReg.email,password:pendingReg.password,verifyToken:vd.verifyToken})});const rd=await rr.json();if(!rr.ok)throw new Error(rd.error);authToken=rd.token;currentUser=rd.user;localStorage.setItem('luxe_token',rd.token);closeModal('authModal');showToast(`Welcome, ${rd.user.name}`);}catch(e){showToast(e.message);}btn.disabled=false;btn.textContent='Verify & Create Account';}

function startCheckout(){
 if(!currentUser){closeCart();showToast('Please sign in');openAuth('login');return;}
 if(!cart.length)return showToast('Bag is empty');
 let saved={};try{saved=JSON.parse(localStorage.getItem('luxe_customer')||'{}');}catch{}
 checkoutState={step:1,customer:{name:saved.name||currentUser.name||'',phone:saved.phone||'',address:saved.address||'',city:saved.city||'Dhaka'},coupon:'',deliveryArea:'dhaka',paymentMethod:'',methodPayload:{},subtotal:0,discount:0,delivery:0,total:0};
 closeCart();renderCheckoutStep(1,false);openModal('checkoutModal');
}
function updateCoTotals(){
 const {sub}=totals(),code=String(checkoutState.coupon||'').trim().toUpperCase();
 const cfgC=String(settings.coupon_code||'LUXE10').toUpperCase(),cfgP=Math.min(100,Math.max(0,Number(settings.coupon_percent)||0));
 let disc=(code&&cfgP>0&&code===cfgC)?Math.round(sub*cfgP)/100:0;
 const th=Number(settings.free_delivery_threshold||100000),dh=Number(settings.dhaka_charge||60),out=Number(settings.outside_charge||120);
 const mode=settings.delivery_mode||'auto';
 let del=0;
 if(mode==='free_all')del=0;
 else if(mode==='paid_all')del=checkoutState.deliveryArea==='outside'?out:dh;
 else del=(sub-disc)>=th?0:(checkoutState.deliveryArea==='outside'?out:dh);
 if(sub===0)del=0;
 checkoutState.subtotal=sub;checkoutState.discount=disc;checkoutState.delivery=del;checkoutState.total=Math.max(0,sub-disc+del);
}
function renderCheckoutStep(step,isBack){
 checkoutState.step=step;updateCoTotals();
 const titles=['Personal Details','Delivery Area','Payment Method','Review & Confirm'];
 const dots=[1,2,3,4].map(i=>`<div class="co-progress-step"><div class="co-progress-dot ${i<step?'done':(i===step?'active':'')}">${i<step?'<i class="fa-solid fa-check" style="font-size:10px"></i>':i}</div><div class="co-progress-line ${i<step?'done':''}"></div></div>`).join('');
 let body='';
 if(step===1){
  const c=checkoutState.customer;
  body=`<p class="co-step-sub">Where should we deliver your order?</p><div class="co-field"><label class="f-label">Full Name</label><input class="co-input" id="coName" value="${esc(c.name)}" placeholder="Your name"></div><div class="co-field"><label class="f-label">Phone (11 digits)</label><input class="co-input" id="coPhone" inputmode="numeric" maxlength="11" value="${esc(c.phone)}" placeholder="01XXXXXXXXX"><div class="co-input-hint" id="coPhoneHint">Format: 01XXXXXXXXX</div></div><div class="co-field-row"><div class="co-field"><label class="f-label">City</label><input class="co-input" id="coCity" value="${esc(c.city)}" placeholder="Dhaka"></div><div class="co-field"><label class="f-label">Coupon (optional)</label><input class="co-input" id="coCoupon" value="${esc(checkoutState.coupon)}" placeholder="${esc(settings.coupon_code||'LUXE10')}" style="text-transform:uppercase"></div></div><div class="co-field"><label class="f-label">Address</label><textarea class="co-input" id="coAddress" placeholder="House, road, area...">${esc(c.address)}</textarea></div><div class="co-actions"><button class="cta btn-block" onclick="checkoutNext()">Continue to Delivery</button></div>`;
 }else if(step===2){
  const area=checkoutState.deliveryArea,th=Number(settings.free_delivery_threshold||100000),free=((checkoutState.subtotal-checkoutState.discount)>=th)||settings.delivery_mode==='free_all';
  body=`<p class="co-step-sub">Choose your delivery area.</p><div class="co-option-grid"><button class="co-option ${area==='dhaka'?'selected':''}" onclick="setArea('dhaka')"><div class="co-option-check"><i class="fa-solid fa-check"></i></div><i class="fa-solid fa-city"></i><div class="co-option-label">Inside Dhaka</div><div class="co-option-sub">${free?'Free':fmt(settings.dhaka_charge||60)}</div></button><button class="co-option ${area==='outside'?'selected':''}" onclick="setArea('outside')"><div class="co-option-check"><i class="fa-solid fa-check"></i></div><i class="fa-solid fa-map-location-dot"></i><div class="co-option-label">Outside Dhaka</div><div class="co-option-sub">${free?'Free':fmt(settings.outside_charge||120)}</div></button></div><div class="co-summary"><div class="co-summary-row"><span>Subtotal</span><span>${fmt(checkoutState.subtotal)}</span></div>${checkoutState.discount>0?`<div class="co-summary-row"><span>Discount</span><span class="discount">-${fmt(checkoutState.discount)}</span></div>`:''}<div class="co-summary-row"><span>Delivery</span><span>${checkoutState.delivery===0?'Free':fmt(checkoutState.delivery)}</span></div><div class="co-summary-row total"><span>Total</span><span>${fmt(checkoutState.total)}</span></div></div><div class="co-actions"><button class="co-btn-back" onclick="checkoutBack()">Back</button><button class="cta" onclick="checkoutNext()">Continue to Payment</button></div>`;
 }else if(step===3){
  const m=checkoutState.paymentMethod,tot=checkoutState.total;
  let info='';
  if(['bkash','nagad','rocket'].includes(m)){
   const num=settings[m+'_number']||'N/A',ico=m==='bkash'?'fa-mobile-screen-button':(m==='nagad'?'fa-wallet':'fa-bolt');
   info=`<div class="co-brand-info brand-${m}"><div class="co-brand-head"><i class="fa-solid ${ico}"></i> ${m.toUpperCase()} Payment</div><div class="co-brand-amount">${fmt(tot)}</div><div class="co-brand-text">Send to:<br><strong>${esc(num)}</strong> <button type="button" class="copy-num-btn" onclick="copyText('${esc(num)}')">Copy</button><br>Then enter sender phone & TrxID below.</div></div><div class="co-field-row"><div class="co-field"><label class="f-label">Sender Phone</label><input class="co-input" id="coSenderPhone" inputmode="numeric" maxlength="11" placeholder="01XXXXXXXXX" value="${esc(checkoutState.methodPayload.sender_phone||'')}"></div><div class="co-field"><label class="f-label">Transaction ID</label><input class="co-input" id="coTxn" placeholder="e.g. 8N7X9K2M" style="text-transform:uppercase" value="${esc(checkoutState.methodPayload.txn_id||'')}"></div></div>`;
  }else if(m==='cod'){
   info=`<div class="co-brand-info brand-cod"><div class="co-brand-head"><i class="fa-solid fa-hand-holding-dollar"></i> Cash on Delivery</div><div class="co-brand-text">Pay in cash when your order arrives.</div></div><div class="co-field"><label class="f-label">Confirm Phone</label><input class="co-input" id="coCodPhone" inputmode="numeric" maxlength="11" placeholder="01XXXXXXXXX" value="${esc(checkoutState.methodPayload.cod_phone||'')}"></div>`;
  }
  body=`<p class="co-step-sub">Choose how you'd like to pay.</p><div class="co-option-grid">${[['bkash','bKash','fa-mobile-screen-button'],['nagad','Nagad','fa-wallet'],['rocket','Rocket','fa-bolt'],['cod','Cash on Delivery','fa-hand-holding-dollar']].map(([k,l,i])=>`<button class="co-option ${m===k?'selected':''}" onclick="setPayMethod('${k}')"><div class="co-option-check"><i class="fa-solid fa-check"></i></div><i class="fa-solid ${i}"></i><div class="co-option-label">${l}</div></button>`).join('')}</div>${info}<div class="co-summary"><div class="co-summary-row"><span>Total</span><span>${fmt(tot)}</span></div></div><div class="co-actions"><button class="co-btn-back" onclick="checkoutBack()">Back</button><button class="cta" onclick="checkoutNext()">Continue to Review</button></div>`;
 }else if(step===4){
  const c=checkoutState.customer,m=checkoutState.paymentMethod,ml={bkash:'bKash',nagad:'Nagad',rocket:'Rocket',cod:'Cash on Delivery'}[m]||m;
  body=`<p class="co-step-sub">Review your order before placing.</p><div class="co-review-block"><div class="co-review-block-head"><span class="co-review-block-title">Shipping</span><button class="co-review-edit" onclick="checkoutGoTo(1)">Edit</button></div><div class="co-review-content"><b>${esc(c.name)}</b><small>${esc(c.phone)}</small><small>${esc(c.address)}, ${esc(c.city)}</small></div></div><div class="co-review-block"><div class="co-review-block-head"><span class="co-review-block-title">Delivery</span><button class="co-review-edit" onclick="checkoutGoTo(2)">Edit</button></div><div class="co-review-content">${checkoutState.deliveryArea==='outside'?'Outside Dhaka':'Inside Dhaka'}<small>${checkoutState.delivery===0?'Free delivery':fmt(checkoutState.delivery)}</small></div></div><div class="co-review-block"><div class="co-review-block-head"><span class="co-review-block-title">Payment</span><button class="co-review-edit" onclick="checkoutGoTo(3)">Edit</button></div><div class="co-review-content">${esc(ml)}${checkoutState.methodPayload.txn_id?`<small>TrxID: ${esc(checkoutState.methodPayload.txn_id)}</small>`:''}</div></div><div class="co-review-block"><div class="co-review-block-head"><span class="co-review-block-title">Items (${cart.reduce((s,i)=>s+i.qty,0)})</span></div><div>${cart.map(i=>`<div class="co-review-items"><b>${esc(i.name)}</b> × ${i.qty} — ${fmt(i.price*i.qty)}</div>`).join('')}</div></div><div class="co-summary"><div class="co-summary-row"><span>Subtotal</span><span>${fmt(checkoutState.subtotal)}</span></div>${checkoutState.discount>0?`<div class="co-summary-row"><span>Discount</span><span class="discount">-${fmt(checkoutState.discount)}</span></div>`:''}<div class="co-summary-row"><span>Delivery</span><span>${checkoutState.delivery===0?'Free':fmt(checkoutState.delivery)}</span></div><div class="co-summary-row total"><span>Total</span><span>${fmt(checkoutState.total)}</span></div></div><div class="co-actions"><button class="co-btn-back" onclick="checkoutBack()">Back</button><button class="cta" onclick="checkoutPlaceOrder(this)"><i class="fa-solid fa-lock"></i> Place Order</button></div>`;
 }
 $('checkoutBody').innerHTML=`<div class="co-progress">${dots}</div><div class="co-step-heading">Step ${step} of 4</div><div class="co-step-title">${titles[step-1]}</div><div class="co-body ${isBack?'back':''}">${body}</div>`;
 const ph=$('coPhone');if(ph)ph.addEventListener('input',()=>{ph.value=ph.value.replace(/\D/g,'').slice(0,11);const h=$('coPhoneHint');if(h){if(/^01[3-9]\d{8}$/.test(ph.value)){h.textContent='✓ Valid phone';ph.classList.add('valid');}else{h.textContent='Format: 01XXXXXXXXX';ph.classList.remove('valid');}}});
}
function checkoutNext(){
 const s=checkoutState.step;
 if(s===1){
  const name=($('coName').value||'').trim(),phone=($('coPhone').value||'').trim(),city=($('coCity').value||'').trim(),address=($('coAddress').value||'').trim(),coupon=($('coCoupon').value||'').trim().toUpperCase();
  if(name.length<2)return showToast('Enter full name');if(!/^01[3-9]\d{8}$/.test(phone))return showToast('Enter valid 11-digit phone');if(city.length<2)return showToast('Enter city');if(address.length<4)return showToast('Enter address');
  checkoutState.customer={name,phone,city,address};checkoutState.coupon=coupon;
  try{localStorage.setItem('luxe_customer',JSON.stringify(checkoutState.customer));}catch{}
  renderCheckoutStep(2,false);
 }else if(s===2){renderCheckoutStep(3,false);}
 else if(s===3){
  const m=checkoutState.paymentMethod;if(!m)return showToast('Select payment method');
  if(['bkash','nagad','rocket'].includes(m)){
   const txn=($('coTxn')?.value||'').trim().toUpperCase(),sender=($('coSenderPhone')?.value||'').trim();
   if(!/^[A-Z0-9]{6,20}$/.test(txn))return showToast('Valid TrxID required');if(!/^01[3-9]\d{8}$/.test(sender))return showToast('Valid sender phone');
   checkoutState.methodPayload={txn_id:txn,sender_phone:sender};
  }else if(m==='cod'){
   const cp=($('coCodPhone')?.value||'').trim();if(cp!==checkoutState.customer.phone)return showToast('Phone mismatch');checkoutState.methodPayload={cod_confirm:true,cod_phone:cp};
  }
  renderCheckoutStep(4,false);
 }
}
function checkoutBack(){if(checkoutState.step>1)renderCheckoutStep(checkoutState.step-1,true);}
function checkoutGoTo(s){renderCheckoutStep(s,true);}
function setArea(a){checkoutState.deliveryArea=a;renderCheckoutStep(2,false);}
function setPayMethod(m){checkoutState.paymentMethod=m;renderCheckoutStep(3,false);}
function copyText(t){navigator.clipboard?.writeText(t).then(()=>showToast('Copied!')).catch(()=>showToast('Copy: '+t));}
function checkoutPlaceOrder(){if(paymentRunning)return;closeModal('checkoutModal');runPaymentFlow({customer:checkoutState.customer,method:checkoutState.paymentMethod,methodPayload:checkoutState.methodPayload,coupon:checkoutState.coupon,delivery_area:checkoutState.deliveryArea,totalPreview:checkoutState.total});}

function closePaymentModal(){if(!paymentRunning)closeModal('paymentProcessModal');}
function renderPay(){
 const b=$('paymentProcessBody');if(!b||!payState)return;
 const st=payState.step,th=payState.theme,mn=th.name;
 if(payState.error){
  b.innerHTML=`<div class="pay-page-head"><span class="pay-page-step">Step ${st} of 5</span><button class="pay-page-close" onclick="closePaymentModal();startCheckout()"><i class="fa-solid fa-xmark"></i></button></div><div class="pay-progress-bar"><div class="pay-progress-fill" style="width:${Math.max(10,(st-1)*20)}%"></div></div><div class="pay-stage"><h3 class="pay-stage-title">Payment interrupted</h3><p class="pay-stage-sub">${esc(payState.error)}</p></div><div class="pay-error-box"><div class="pay-error-box-msg">Please try again.</div><button class="cta btn-block" onclick="closePaymentModal();startCheckout()">Back to Checkout</button></div>`;return;
 }
 if(st===1){
  const q=cart.reduce((s,i)=>s+i.qty,0),tot=payState.totalPreview||0;
  b.innerHTML=`<div class="pay-page-head"><span class="pay-page-step">Step 1 of 5</span><button class="pay-page-close" disabled><i class="fa-solid fa-xmark"></i></button></div><div class="pay-progress-bar"><div class="pay-progress-fill" style="width:20%"></div></div><div class="pay-stage"><div class="bag-anim"><i class="fa-solid fa-bag-shopping"></i><span class="bag-count">${q}</span></div><h3 class="pay-stage-title">Checking your bag</h3><p class="pay-stage-sub">${q} item${q>1?'s':''} • ${fmt(tot)}</p><div class="pay-loader"><span></span><span></span><span></span></div></div>`;return;
 }
 if(st===2){
  const amt=payState.intent?payState.intent.total:payState.totalPreview,l4=(payState.methodPayload.sender_phone||'').slice(-4)||'COD';
  b.innerHTML=`<div class="pay-page-head"><span class="pay-page-step">Step 2 of 5</span><button class="pay-page-close" disabled><i class="fa-solid fa-xmark"></i></button></div><div class="pay-progress-bar"><div class="pay-progress-fill" style="width:40%"></div></div><div class="pay-stage"><div class="brand-card"><div class="brand-card-top"><span class="brand-badge">${esc(mn)}</span><span class="brand-secure"><i class="fa-solid fa-lock"></i> Secure</span></div><div class="brand-amount">${fmt(amt)}</div><div class="brand-card-bottom"><span>${payState.method==='cod'?'Cash on Delivery':'•••• '+l4}</span><span>••••</span></div></div><h3 class="pay-stage-title">Securing payment</h3><p class="pay-stage-sub">${payState.intent?'Intent created':'Creating encrypted session'}</p><div class="pay-loader"><span></span><span></span><span></span></div></div>`;return;
 }
 if(st===3){
  const amt=payState.intent?payState.intent.total:payState.totalPreview,txn=payState.methodPayload.txn_id||'';
  b.innerHTML=`<div class="pay-page-head"><span class="pay-page-step">Step 3 of 5</span><button class="pay-page-close" disabled><i class="fa-solid fa-xmark"></i></button></div><div class="pay-progress-bar"><div class="pay-progress-fill" style="width:60%"></div></div><div class="pay-stage"><div class="txn-display"><div class="txn-label">${payState.method==='cod'?'Confirming':'Transaction ID'}</div><div class="txn-value" id="txnTyping">${payState.method==='cod'?'COD Confirmed':'<span class="txn-cursor"></span>'}</div><div class="txn-status"><i class="fa-solid fa-shield-halved"></i> ${payState.method==='cod'?'Phone verified':'Checking TrxID & duplicates'}</div></div><h3 class="pay-stage-title">Verifying payment</h3><p class="pay-stage-sub">${fmt(amt)} • ${esc(mn)}</p><div class="pay-loader"><span></span><span></span><span></span></div></div>`;
  if(payState.method!=='cod'&&txn){const el=$('txnTyping');if(el){let i=0;const t=setInterval(()=>{if(i>=txn.length){clearInterval(t);return;}const cur=el.querySelector('.txn-cursor');el.insertBefore(document.createTextNode(txn[i++]),cur);},70);}}
  return;
 }
 if(st===4){
  const amt=payState.intent?payState.intent.total:payState.totalPreview;
  b.innerHTML=`<div class="pay-page-head"><span class="pay-page-step">Step 4 of 5</span><button class="pay-page-close" disabled><i class="fa-solid fa-xmark"></i></button></div><div class="pay-progress-bar"><div class="pay-progress-fill" style="width:80%"></div></div><div class="pay-stage"><div class="pkg-anim"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M50 12L82 28V72L50 88L18 72V28Z" fill="rgba(0,113,227,.08)"/><path d="M50 12V50M18 28L50 44L82 28M50 50L18 72M50 50L82 72"/></svg></div><h3 class="pay-stage-title">Creating your order</h3><p class="pay-stage-sub">${fmt(amt)} • Reserving stock</p><div class="pay-loader"><span></span><span></span><span></span></div></div>`;return;
 }
 if(st===5){
  const c=payState.complete||{},r=c.receipt||{},o=c.order||{};
  const paid=r.status==='paid',pend=r.status==='pending_verification',bc=paid?'paid':(pend?'pending':'cod'),sl=paid?'PAID':(pend?'AWAITING VERIFICATION':'PAY ON DELIVERY');
  b.innerHTML=`<div class="pay-page-head"><span class="pay-page-step">Step 5 of 5</span><button class="pay-page-close" onclick="closePaymentModal()"><i class="fa-solid fa-xmark"></i></button></div><div class="pay-progress-bar"><div class="pay-progress-fill" style="width:100%"></div></div><div class="pay-stage"><div class="success-burst"><div class="burst-ring"></div><div class="burst-ring d1"></div><div class="burst-ring d2"></div><div class="success-circle"><svg viewBox="0 0 64 64"><path class="sm-check" d="M20 33.5l8 8 16-17"/></svg></div></div><h3 class="pay-stage-title">Order confirmed!</h3><p class="pay-stage-sub">Order #${esc(c.orderId||'')} • ${esc(mn)}</p><span class="pay-success-badge ${bc}">${esc(sl)}</span><div class="pay-stage-amount">${fmt(r.amount!=null?r.amount:(o.total||0))}</div></div><div class="receipt-card"><div class="receipt-row"><span>Payment Reference</span><b>${esc(r.ref||'')}</b></div><div class="receipt-row"><span>Method Detail</span><b>${esc(r.label||o.payment_label||'')}</b></div>${r.txn_id?`<div class="receipt-row"><span>Transaction ID</span><b>${esc(r.txn_id)}</b></div>`:''}<div class="receipt-row"><span>Amount</span><b>${fmt(r.amount!=null?r.amount:(o.total||0))}</b></div><div class="receipt-row"><span>Secure Hash</span><b>${esc(r.secure_hash||'')}</b></div></div>${pend?'<p class="pay-stage-sub" style="margin-top:10px">We will verify your TrxID shortly.</p>':''}<div class="pay-actions"><button class="cta ghost" onclick="closePaymentModal();openTrackWith(${c.orderId},'${esc((o.customer_phone||'').slice(-4))}')">Track Order</button><button class="cta" onclick="closePaymentModal();">Continue</button></div>`;return;
 }
}
async function runPaymentFlow(ctx){
 paymentRunning=true;
 const themes={bkash:{name:'bKash',cls:'brand-bkash'},nagad:{name:'Nagad',cls:'brand-nagad'},rocket:{name:'Rocket',cls:'brand-rocket'},cod:{name:'Cash on Delivery',cls:'brand-cod'}};
 payState={...ctx,step:1,theme:themes[ctx.method]||themes.cod,intent:null,verify:null,complete:null,error:null};
 const pbox=document.querySelector('.pay-box');
 if(pbox){pbox.classList.remove('brand-bkash','brand-nagad','brand-rocket','brand-cod');pbox.classList.add(payState.theme.cls);}
 $('paymentProcessModal').classList.add('show');document.body.classList.add('modal-open');
 renderPay();await wait(REDUCED?100:700);
 try{
  payState.step=2;renderPay();await wait(REDUCED?100:350);
  const ir=await fetch('/api/payment/initiate',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+authToken},body:JSON.stringify({cart:cart.map(i=>({id:i.id,qty:i.qty})),customer:payState.customer,payment_method:payState.method,delivery_area:payState.delivery_area,coupon_code:payState.coupon})});
  const id=await ir.json();if(!ir.ok||!id.intent_id)throw new Error(id.error||'Initiate failed');
  payState.intent=id;renderPay();await wait(REDUCED?100:700);
  payState.step=3;renderPay();await wait(REDUCED?100:350);
  const vr=await fetch('/api/payment/verify',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+authToken},body:JSON.stringify({intent_id:payState.intent.intent_id,signature:payState.intent.signature,txn_id:payState.methodPayload.txn_id||'',sender_phone:payState.methodPayload.sender_phone||'',cod_confirm:payState.method==='cod'})});
  const vd=await vr.json();if(!vr.ok||!vd.confirm_token)throw new Error(vd.error||'Verify failed');
  payState.verify=vd;await wait(REDUCED?100:700);
  payState.step=4;renderPay();await wait(REDUCED?100:350);
  const cr=await fetch('/api/payment/complete',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+authToken},body:JSON.stringify({intent_id:payState.intent.intent_id,confirm_token:payState.verify.confirm_token,idempotency_key:'idem_'+Date.now()+'_'+Math.random().toString(36).slice(2,8)})});
  const cd=await cr.json();if(!cr.ok||!cd.success)throw new Error(cd.error||'Complete failed');
  payState.complete=cd;renderPay();await wait(REDUCED?100:700);
  cart=[];saveCart();updateBadges();
  fetch('/api/products').then(r=>r.json()).then(p=>{products=p;renderProducts();renderFeatured();healCart();updateBadges();});
  payState.step=5;renderPay();paymentRunning=false;
 }catch(err){payState.error=err.message||'Payment failed';renderPay();paymentRunning=false;}
}
function openTrackWith(id,l4){closeModal('paymentProcessModal');openTrack();$('trackId').value=id;$('trackPhone').value=l4;trackOrder(document.querySelector('#trackModal button.cta'));}
async function openOrders(){if(!currentUser){showToast('Sign in first');openAuth('login');return;}$('ordersBody').innerHTML='<p style="text-align:center;padding:30px;color:#86868b">Loading...</p>';openModal('ordersModal');try{const os=await fetch('/api/my-orders',{headers:{Authorization:'Bearer '+authToken}}).then(r=>r.json());if(!os.length){$('ordersBody').innerHTML='<h3 class="modal-title">My Orders</h3><p style="text-align:center;padding:30px;color:#86868b">No orders yet.</p>';return;}$('ordersBody').innerHTML='<h3 class="modal-title">My Orders</h3>'+os.map(o=>`<div class="order-card"><div class="order-top"><span class="order-id">Order #${o.id}</span><span class="order-status ${esc(o.status)}">${esc(o.status)}</span></div><div class="order-meta"><b>Total:</b> ${fmt(o.total)} • <b>Items:</b> ${o.items.length}<br><b>Payment:</b> ${esc(o.payment_label||o.payment_method)} ${o.payment_ref?'• Ref: '+esc(o.payment_ref):''}<br><b>Date:</b> ${new Date(o.created_at).toLocaleString()}</div></div>`).join('');}catch{$('ordersBody').innerHTML='<p style="text-align:center;color:#ff3b30">Failed.</p>';}}
function openTrack(){$('trackResult').innerHTML='';$('trackId').value='';$('trackPhone').value='';openModal('trackModal');}
async function trackOrder(btn){const id=($('trackId').value||'').trim(),ph=($('trackPhone').value||'').trim();if(!id||ph.length<4)return showToast('Enter Order ID & last 4 phone digits');btn.disabled=true;btn.textContent='Tracking...';try{const r=await fetch(`/api/orders/track/${id}?phone=${encodeURIComponent(ph)}`),d=await r.json();if(!r.ok)throw new Error(d.error||'Not found');$('trackResult').innerHTML=`<div class="order-card"><div class="order-top"><span class="order-id">Order #${d.id}</span><span class="order-status ${esc(d.status)}">${esc(d.status)}</span></div><div class="order-meta"><b>Customer:</b> ${esc(d.customer_name)}<br><b>Total:</b> ${fmt(d.total)}<br><b>Payment:</b> ${esc(d.payment_label||d.payment_method)}<br><b>Items:</b> ${d.items.map(i=>esc(i.name)+' × '+i.qty).join(', ')}</div><div class="timeline">${(d.timeline||[]).map((t,i)=>`<div class="timeline-step ${i===(d.timeline||[]).length-1?'current':'done'}"><b>${esc(t.label||t.status)}</b><span>${new Date(t.at).toLocaleString()}</span></div>`).join('')}</div></div>`;}catch(e){$('trackResult').innerHTML=`<p style="color:#ff3b30;font-size:13px">${esc(e.message)}</p>`;}btn.disabled=false;btn.textContent='Track Order';}
function openSearch(){$('searchInput').value='';$('searchResults').innerHTML='';openModal('searchModal');setTimeout(()=>$('searchInput')?.focus(),120);}
function doSearch(q){const s=(q||'').trim().toLowerCase(),w=$('searchResults');if(!s){w.innerHTML='';return;}const m=products.filter(p=>(p.name+' '+(p.category||'')+' '+(p.description||'')).toLowerCase().includes(s));w.innerHTML=m.length?m.slice(0,6).map(p=>`<div style="display:flex;justify-content:space-between;padding:11px 0;border-bottom:1px solid rgba(0,0,0,.06);cursor:pointer" onclick="closeModal('searchModal');openProduct(${p.id})"><span style="font-size:14px;font-weight:500">${esc(p.name)}</span><span style="font-size:13px;color:#6e6e73">${fmt(p.price)}</span></div>`).join(''):'<p style="color:#86868b;font-size:13px;text-align:center">No results.</p>';}
function showToast(m){const t=$('toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('show'),2500);}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!paymentRunning){['productModal','authModal','checkoutModal','ordersModal','trackModal','searchModal','paymentProcessModal'].forEach(closeModal);closeCart();}});
init();
