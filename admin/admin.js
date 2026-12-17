let token=localStorage.getItem('adminToken'),editingId=null,allOrders=[];
if(token)showDashboard();
const $e=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function dlg({title,msg='',icon='fa-circle-info',cls='info',ok='OK',cancel='Cancel',danger=false,showCancel=false}){
 return new Promise(res=>{
  let bd=document.getElementById('luxeDialogBackdrop');if(!bd){bd=document.createElement('div');bd.id='luxeDialogBackdrop';bd.className='luxe-dialog-backdrop';document.body.appendChild(bd);}
  bd.innerHTML=`<div class="luxe-dialog"><div class="luxe-dialog-icon ${danger?'danger':cls}"><i class="fa-solid ${icon}"></i></div><h3 style="font-size:17px;font-weight:700;margin-bottom:6px">${esc(title)}</h3><p style="font-size:13.5px;color:#6e6e73;margin:6px 0 12px;line-height:1.5">${esc(msg)}</p><div class="luxe-dialog-actions">${showCancel?`<button class="luxe-dialog-btn cancel" data-a="0">${esc(cancel)}</button>`:''}<button class="luxe-dialog-btn ${danger?'danger':'primary'}" data-a="1">${esc(ok)}</button></div></div>`;
  requestAnimationFrame(()=>bd.classList.add('show'));
  const close=v=>{bd.classList.remove('show');setTimeout(()=>{bd.innerHTML='';res(v);},200);};
  bd.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();close(b.dataset.a==='1');});bd.onclick=e=>{if(e.target===bd)close(false);};
 });
}
const alertOk=(t,m)=>dlg({title:t,msg:m,icon:'fa-circle-check',cls:'success'});
const alertErr=(t,m)=>dlg({title:t,msg:m,icon:'fa-circle-exclamation',cls:'danger',danger:true,ok:'Got it'});
const confirmDlg=(t,m,ok='Yes')=>dlg({title:t,msg:m,icon:'fa-triangle-exclamation',cls:'danger',danger:true,ok,cancel:'Cancel',showCancel:true});
const sync=()=>{try{const bc=new BroadcastChannel('luxe_store_sync');bc.postMessage({});bc.close();}catch{}};
async function api(url,m='GET',body=null,form=false){
 const h={'Authorization':'Bearer '+token};if(!form)h['Content-Type']='application/json';
 const r=await fetch(url,{method:m,cache:'no-store',headers:h,body:form?body:(body?JSON.stringify(body):null)});
 if(r.status===401){logout();throw new Error('Unauthorized');}
 const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Error');return d;
}
async function adminLogin(e){
 if(e && e.preventDefault) e.preventDefault();

 // ─── Bulletproof field reading ───
 const emailEl = document.getElementById('a-email');
 const passEl = document.getElementById('a-pass');
 if(!emailEl || !passEl){ return await alertErr('Error', 'Login form not found. Refresh page.'); }

 // Trick 1: focus/blur forces browser autofill to commit to .value
 emailEl.focus();
 const emailRaw = emailEl.value || emailEl.getAttribute('value') || '';
 emailEl.blur();
 passEl.focus();
 const passRaw = passEl.value || passEl.getAttribute('value') || '';
 passEl.blur();

 // Trick 2: FormData fallback (works with form + autofill)
 let emailFd = '', passFd = '';
 const form = document.getElementById('loginForm');
 if(form){
  try{
   const fd = new FormData(form);
   emailFd = String(fd.get('email') || '');
   passFd = String(fd.get('password') || '');
  }catch{}
 }

 // Pick whichever has content
 const email = (emailRaw || emailFd || '').trim().toLowerCase();
 const password = (passRaw || passFd || '');

 // Debug log (visible in browser console F12)
 console.log('[adminLogin] DEBUG:', {
  emailRaw, emailFd, finalEmail: email,
  passRawLen: (passRaw||'').length, passFdLen: (passFd||'').length,
  finalPassLen: password.length
 });

 if(!email || !password){
  return await alertErr('Missing',
   'Email or password is empty.\n\n' +
   'DEBUG: email="' + email + '" password length=' + password.length + '\n\n' +
   'Please type both fields manually (do not rely on browser autofill).'
  );
 }

 const submitBtn = document.querySelector('#loginForm button[type="submit"]');
 if(submitBtn){ submitBtn.disabled = true; submitBtn.textContent = 'Signing in...'; }

 try{
  const r = await fetch('/api/admin/login', {
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({ email, password })
  });
  const d = await r.json().catch(() => ({}));
  console.log('[adminLogin] Response:', r.status, d);
  if(r.ok && d.token){
   localStorage.setItem('adminToken', d.token);
   location.reload();
   return;
  }
  let msg = d.error || ('HTTP ' + r.status);
  if(r.status === 401){
   msg = 'Invalid email or password.\n\nTry: admin@shop.com / admin123\n\nIf you set ADMIN_EMAIL/ADMIN_PASSWORD env vars on Render, redeploy after saving them.';
  }
  await alertErr('Login Failed', msg);
 }catch(err){
  await alertErr('Connection Error', 'Cannot reach server: ' + (err.message || 'network error'));
 }
 if(submitBtn){ submitBtn.disabled = false; submitBtn.textContent = 'Sign In'; }
}
const logout=()=>{localStorage.removeItem('adminToken');location.reload();};
async function showDashboard(){
 $e('loginScreen').style.display='none';$e('dashboard').style.display='block';
 await Promise.allSettled([loadStats(),loadOrders(),loadLogs(),loadProducts(),loadReviews(),loadCustomers(),loadSettings()]);
 const m=document.querySelector('.admin-main');if(m&&!document.querySelector('.admin-credit')){const c=document.createElement('div');c.className='admin-credit';c.innerHTML='LuxeStore Admin • Designed & Developed by <b>Mahedi Hassan Anik</b>';m.appendChild(c);}
}
function switchTab(tab,el){document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));el.classList.add('active');document.querySelectorAll('.tab-content').forEach(c=>c.style.display='none');$e('tab-'+tab).style.display='block';if(tab==='payments')loadLogs();}
const goToSettings=()=>switchTab('settings',[...document.querySelectorAll('.tab')].find(t=>t.textContent.includes('Settings')));
function timeAgo(iso){const d=Math.floor((Date.now()-new Date(iso).getTime())/1000);if(d<60)return 'just now';if(d<3600)return Math.floor(d/60)+'m ago';if(d<86400)return Math.floor(d/3600)+'h ago';return Math.floor(d/86400)+'d ago';}
function ageClass(iso){const d=Math.floor((Date.now()-new Date(iso).getTime())/1000);if(d<3600)return 'fresh';if(d<86400)return 'mid';return 'old';}

async function loadStats(){
 const s=await api('/api/admin/stats');
 $e('statsBox').innerHTML=`<div class="stat-box"><div class="stat-icon"><i class="fa-solid fa-coins"></i></div><h4>Total Sales</h4><p>৳${Number(s.sales).toFixed(0)}</p></div><div class="stat-box"><div class="stat-icon"><i class="fa-solid fa-circle-check"></i></div><h4>Paid Sales</h4><p>৳${Number(s.paid_sales||0).toFixed(0)}</p></div><div class="stat-box"><div class="stat-icon" style="background:#fff3cd;color:#856404"><i class="fa-solid fa-hourglass-half"></i></div><h4>Awaiting Verify</h4><p>${s.pending_payments||0}</p></div><div class="stat-box"><div class="stat-icon" style="background:#e3f9e5;color:#1b7a34"><i class="fa-solid fa-bell"></i></div><h4>New Orders</h4><p>${s.new_orders||0}</p></div>`;
 const nb=$e('newOrdersBanner');if(nb){const n=s.new_orders||0;nb.classList.toggle('show',n>0);if(n>0)nb.innerHTML=`<i class="fa-solid fa-bell"></i> You have <strong>${n}</strong> new order${n>1?'s':''} waiting to review`;}
 const b=$e('smtpBanner'),ok=$e('smtpOkBanner');if(s.email_configured){b.classList.remove('show');ok.classList.add('show');ok.querySelector('span').textContent=`Email delivery ready (${s.email_provider==='brevo'?'Brevo API':'SMTP'})`;}else{b.classList.add('show');ok.classList.remove('show');}
}
async function loadLogs(){try{const logs=await api('/api/admin/payment-logs');$e('paymentLogsList').innerHTML=logs.length?logs.map(l=>`<div class="item-card"><div class="item-title">${esc(l.status)} — ৳${Number(l.amount||0).toFixed(0)}</div><div class="item-meta"><b>Method:</b> ${esc((l.method||'').toUpperCase())} • ${esc(l.message||'')}<br>${new Date(l.created_at).toLocaleString()}</div></div>`).join(''):'<p style="color:#6e6e73;font-size:13px">No logs.</p>';}catch{$e('paymentLogsList').innerHTML='<p>Failed.</p>';}}
async function loadOrders(){allOrders=await api('/api/admin/orders');renderOrders();}
function renderOrders(){
 const f=$e('orderFilter')?.value||'all',q=($e('orderSearch')?.value||'').toLowerCase().trim();
 const list=allOrders.filter(o=>{
  if(f==='new'&&!o.is_new)return false;
  if(f!=='all'&&f!=='new'&&o.status!==f)return false;
  if(q&&!((o.customer_name||'')+' '+(o.customer_phone||'')+' '+o.id+' '+(o.payment_ref||'')).toLowerCase().includes(q))return false;
  return true;
 });
 if(!list.length){$e('ordersList').innerHTML='<p style="color:#6e6e73;font-size:13px">No orders.</p>';return;}
 $e('ordersList').innerHTML=list.map(o=>{
  const paid=o.payment_status==='paid',pend=o.payment_status==='pending_verification';
  const pb=paid?'<span class="pay-badge">PAID</span>':(pend?'<span class="pay-badge pending">VERIFY PAYMENT</span>':'<span class="pay-badge cod">COD</span>');
  const isNew=o.is_new===true,age=timeAgo(o.created_at),ac=ageClass(o.created_at);
  const newBadge=isNew?'<span class="new-badge">NEW</span>':'';
  const delBadge=o.delivery_free?'<span class="delivery-badge">FREE DELIVERY</span>':`<span class="delivery-badge paid">DEL: ৳${o.delivery_charge||0}</span>`;
  const steps=['pending','confirmed','shipped','delivered'],ci=steps.indexOf(o.status);
  const mt=o.status==='cancelled'?'<div class="order-mini-timeline"><div class="omt-step cancelled" style="flex:1"><div class="omt-dot"></div>Cancelled</div></div>':`<div class="order-mini-timeline">${steps.map((s,i)=>`<div class="omt-step ${i<ci?'done':(i===ci?'active':'')}"><div class="omt-dot"></div>${s}</div>`).join('')}</div>`;
  return `<div class="item-card ${isNew?'is-new':''}"><div class="item-top"><div><div class="item-title">Order #${o.id} — ৳${o.total} ${pb}${newBadge}${delBadge}</div><div class="item-meta"><span class="order-age ${ac}" title="${new Date(o.created_at).toLocaleString()}"><i class="fa-solid fa-clock"></i> ${age}</span> · <b>${esc(o.customer_name)}</b> (${esc(o.customer_phone)})<br>${esc(o.customer_address)}, ${esc(o.city)}</div></div><span class="badge-status ${esc(o.status)}">${esc(o.status)}</span></div><div class="item-meta"><b>Payment:</b> ${esc(o.payment_label||(o.payment_method||'').toUpperCase())} ${o.payment_ref?'• Ref: '+esc(o.payment_ref):''} ${o.txn_id?'• Txn: '+esc(o.txn_id):''}</div>${mt}<div class="item-actions"><select class="status-select" onchange="updateStatus(${o.id},this.value)">${['pending','confirmed','shipped','delivered','cancelled'].map(s=>`<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`).join('')}</select>${pend?`<button class="btn-sm btn-green" onclick="verifyPay(${o.id})"><i class="fa-solid fa-check"></i> Verify Payment</button>`:''}<button class="btn-sm btn-blue" onclick="viewOrder(${o.id})"><i class="fa-solid fa-eye"></i> Invoice</button><button class="btn-sm btn-red" onclick="delOrder(${o.id})"><i class="fa-solid fa-trash"></i> Delete</button></div></div>`;
 }).join('');
}
async function verifyPay(id){if(!await confirmDlg('Verify Payment?','Confirm payment received. Order marks as PAID.'))return;try{await api('/api/admin/orders/'+id+'/verify-payment','POST');await Promise.all([loadOrders(),loadStats(),loadLogs()]);sync();alertOk('Verified',`Order #${id} paid.`);}catch(e){alertErr('Failed',e.message);}}
async function viewOrder(id){
 try{await api('/api/admin/orders/'+id+'/mark-read','POST');}catch{}
 const o=await api('/api/admin/orders/'+id);
 const delFree=o.delivery_free===true;
 $e('orderModalBody').innerHTML=`<h2 style="font-size:18px;margin-bottom:10px">Invoice #${o.id}</h2><div style="background:#f5f5f7;padding:12px;border-radius:12px;font-size:13px;line-height:1.6;margin-bottom:12px"><b>Name:</b> ${esc(o.customer_name)} (${esc(o.customer_phone)})<br><b>Address:</b> ${esc(o.customer_address)}, ${esc(o.city)}<br><b>Payment:</b> ${esc(o.payment_label||o.payment_method)} — ${o.payment_status}<br>${o.txn_id?'<b>TrxID:</b> '+esc(o.txn_id)+'<br>':''}<b>Placed:</b> ${timeAgo(o.created_at)} <small style="color:#86868b">(${new Date(o.created_at).toLocaleString()})</small></div><div class="table-wrap"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #ddd">Item</th><th style="border-bottom:1px solid #ddd">Qty</th><th style="text-align:right;border-bottom:1px solid #ddd">Subtotal</th></tr>${(o.items||[]).map(i=>`<tr><td style="padding:6px;border-bottom:1px solid #eee">${esc(i.name)}</td><td style="text-align:center;border-bottom:1px solid #eee">${i.qty}</td><td style="text-align:right;border-bottom:1px solid #eee">৳${i.price*i.qty}</td></tr>`).join('')}</table></div><div style="margin-top:10px;text-align:right;font-size:13px;line-height:1.7">Subtotal: ৳${o.subtotal}<br>Discount: -৳${o.discount||0}<br>Delivery: ${delFree?'<span style="color:#1b7a34;font-weight:700">FREE</span>':'৳'+o.delivery_charge}<br><b style="font-size:16px">Total: ৳${o.total}</b></div><div class="delivery-control"><label>Adjust delivery charge for this order</label><div class="delivery-control-row"><input type="number" id="editDel_${o.id}" value="${o.delivery_charge||0}" min="0" step="1"><button onclick="saveDelivery(${o.id})">Update</button></div><small style="display:block;margin-top:6px;color:#86868b;font-size:11px">Set 0 for free delivery — total updates automatically</small></div><button onclick="window.print()" class="btn-primary" style="margin-top:12px">Print Invoice</button>`;
 $e('orderModal').style.display='flex';
 try{await loadOrders();await loadStats();}catch{}
}
async function saveDelivery(id){const el=document.getElementById('editDel_'+id);if(!el)return;const charge=Math.max(0,Number(el.value)||0);try{const r=await api('/api/admin/orders/'+id+'/delivery','POST',{delivery_charge:charge});await Promise.all([loadOrders(),loadStats()]);sync();await alertOk('Updated',`Delivery charge set to ${charge===0?'FREE':'৳'+charge}. Total: ৳${r.order?.total||0}`);await viewOrder(id);}catch(e){alertErr('Failed',e.message);}}
async function markAllRead(){const newCount=allOrders.filter(o=>o.is_new).length;if(!newCount)return alertOk('All clear','No new orders to mark.');if(!await confirmDlg('Mark all as read?',`${newCount} new order(s) will lose the NEW badge.`))return;try{const r=await api('/api/admin/orders/mark-all-read','POST');await Promise.all([loadOrders(),loadStats()]);sync();alertOk('Done',`${r.count} order(s) marked as read.`);}catch(e){alertErr('Failed',e.message);}}
const closeOrderModal=()=>$e('orderModal').style.display='none';
async function updateStatus(id,st){try{await api('/api/admin/orders/'+id,'PUT',{status:st});await Promise.all([loadOrders(),loadStats(),loadProducts()]);sync();alertOk('Updated',`Order #${id}: ${st}`);}catch(e){alertErr('Failed',e.message);loadOrders();}}
async function delOrder(id){if(!await confirmDlg('Delete Order?','Stock will be restored.'))return;try{await api('/api/admin/orders/'+id,'DELETE');await Promise.all([loadOrders(),loadStats(),loadProducts()]);sync();alertOk('Deleted','Order removed.');}catch(e){alertErr('Failed',e.message);}}

async function loadProducts(){const ps=await api('/api/admin/products');$e('productList').innerHTML=ps.length?ps.map(p=>`<div class="item-card"><div class="prod-row"><div class="prod-thumb" style="background:${p.image?'#f5f5f7':esc(p.color||'#f5f5f7')}">${p.image?`<img src="${esc(p.image)}">`:`<i class="fa-solid ${esc(p.icon||'fa-box')}"></i>`}</div><div class="prod-info"><div class="prod-name">${esc(p.name)} ${p.isNew?'<span style="font-size:10px;background:#1d1d1f;color:#fff;padding:2px 6px;border-radius:980px">NEW</span>':''}</div><div class="prod-sub">${esc(p.category||'General')} • ৳${p.price} • Stock: ${p.stock}${p.images&&p.images.length?` • ${p.images.length} images`:''}</div></div><div class="item-actions" style="margin-top:0"><button class="btn-sm btn-blue" onclick="editProduct(${p.id})"><i class="fa-solid fa-pen"></i></button><button class="btn-sm btn-red" onclick="delProduct(${p.id})"><i class="fa-solid fa-trash"></i></button></div></div></div>`).join(''):'<p style="color:#6e6e73;font-size:13px">No products.</p>';}
async function saveProduct(btn){
 const name=$e('p-name').value.trim(),category=$e('p-category').value.trim()||'General',price=$e('p-price').value,stock=$e('p-stock').value,description=$e('p-desc').value.trim(),isNew=$e('p-isNew').checked;
 if(name.length<2)return alertErr('Validation','Enter name');if(!price||Number(price)<=0)return alertErr('Validation','Enter price');if(stock===''||Number(stock)<0)return alertErr('Validation','Enter stock');
 const fd=new FormData();fd.append('name',name);fd.append('category',category);fd.append('price',price);fd.append('stock',stock);fd.append('description',description);fd.append('isNew',isNew?'true':'false');
 const imgs=$e('p-images').files||[];for(const f of imgs)fd.append('images',f);
 btn.disabled=true;btn.textContent='Saving...';
 try{if(editingId){await api('/api/admin/products/'+editingId,'PUT',fd,true);await alertOk('Updated','Product updated.');}else{await api('/api/admin/products','POST',fd,true);await alertOk('Created','Product added.');}cancelEdit();await Promise.all([loadProducts(),loadStats()]);sync();}catch(e){alertErr('Failed',e.message);}
 btn.disabled=false;btn.textContent='Save Product';
}
async function editProduct(id){
 const ps=await api('/api/admin/products'),p=ps.find(x=>x.id===id);if(!p)return;
 editingId=id;$e('productFormTitle').textContent='Edit Product';
 $e('p-name').value=p.name||'';$e('p-category').value=p.category||'';$e('p-price').value=p.price||'';$e('p-stock').value=p.stock??'';$e('p-desc').value=p.description||'';$e('p-isNew').checked=!!p.isNew;$e('p-images').value='';
 const imgs=p.images||[];$e('p-existing-images').innerHTML=imgs.length?imgs.map((u,i)=>`<div class="prod-image-item"><img src="${u}"><button class="prod-image-remove" onclick="removeProdImage(${p.id},${i})" type="button">✕</button></div>`).join(''):'<div style="font-size:11px;color:#86868b">No images yet — upload below</div>';
 $e('cancelEditBtn').style.display='block';document.querySelector('.form-panel').scrollIntoView({behavior:'smooth'});
}
async function removeProdImage(id,idx){if(!await confirmDlg('Remove image?','This image will be deleted.'))return;try{await api('/api/admin/products/'+id+'/remove-image','POST',{index:idx});await loadProducts();await editProduct(id);}catch(e){alertErr('Failed',e.message);}}
function cancelEdit(){editingId=null;$e('productFormTitle').textContent='Add Product';['p-name','p-category','p-price','p-stock','p-desc','p-images'].forEach(i=>$e(i).value='');$e('p-isNew').checked=false;$e('p-existing-images').innerHTML='';$e('cancelEditBtn').style.display='none';}
async function delProduct(id){if(!await confirmDlg('Delete Product?','Product & reviews removed.'))return;try{await api('/api/admin/products/'+id,'DELETE');await Promise.all([loadProducts(),loadStats(),loadReviews()]);sync();alertOk('Deleted','Product removed.');}catch(e){alertErr('Failed',e.message);}}

async function loadReviews(){const rs=await api('/api/admin/reviews');$e('reviewsList').innerHTML=rs.length?rs.map(r=>`<div class="item-card"><div class="item-title">${esc(r.customer_name)} — <span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span></div><div class="item-meta"><b>Product:</b> ${esc(r.product_name)} • ${new Date(r.created_at).toLocaleDateString()}</div>${r.comment?`<div class="item-meta" style="margin-top:4px">${esc(r.comment)}</div>`:''}<div class="item-actions"><button class="btn-sm btn-red" onclick="delReview(${r.id})"><i class="fa-solid fa-trash"></i> Delete</button></div></div>`).join(''):'<p style="color:#6e6e73;font-size:13px">No reviews.</p>';}
async function delReview(id){if(!await confirmDlg('Delete Review?','Removed permanently.'))return;try{await api('/api/admin/reviews/'+id,'DELETE');await loadReviews();sync();alertOk('Deleted','Review removed.');}catch(e){alertErr('Failed',e.message);}}

async function loadCustomers(){const cs=await api('/api/admin/users');$e('customersList').innerHTML=cs.length?cs.map(u=>`<div class="item-card"><div class="item-title">${esc(u.name)}</div><div class="item-meta">${esc(u.email)}<br><b>Orders:</b> ${u.order_count} • <b>Spent:</b> ৳${Number(u.total_spent).toFixed(0)}</div><div class="item-actions"><button class="btn-sm btn-red" onclick="delCustomer(${u.id})"><i class="fa-solid fa-trash"></i> Delete</button></div></div>`).join(''):'<p style="color:#6e6e73;font-size:13px">No customers.</p>';}
async function delCustomer(id){if(!await confirmDlg('Delete Customer?','Account removed; orders kept.'))return;try{await api('/api/admin/users/'+id,'DELETE');await Promise.all([loadCustomers(),loadStats()]);sync();alertOk('Deleted','Customer removed.');}catch(e){alertErr('Failed',e.message);}}

async function loadSettings(){
 const s=await api('/api/admin/settings');
 ['site_name','currency_symbol','hero_kicker','hero_title','hero_subtitle','bkash_number','nagad_number','rocket_number','free_delivery_threshold','dhaka_charge','outside_charge','coupon_code','coupon_percent','brevo_sender_email','brevo_sender_name','delivery_mode'].forEach(f=>{const el=$e('s-'+f);if(el)el.value=s[f]??'';});
 const bk=$e('s-brevo_api_key');if(bk){bk.value='';bk.placeholder=s.brevo_api_key_set?('Saved: '+s.brevo_key_preview):'xkeysib-...';}
 $e('brevoStatusBox').innerHTML=s.email_provider==='brevo'?`<span style="color:#1b7a34;font-weight:600">✓ Brevo API active</span>`+(s.env_brevo_present?' · env present':'')+` · From: ${esc(s.brevo_sender_email||'')}`:(s.brevo_api_key_set?'<span style="color:#856404;font-weight:600">Key saved</span>':'<span>Not configured</span>');
 const b=$e('smtpBanner'),ok=$e('smtpOkBanner');if(s.email_configured){b.classList.remove('show');ok.classList.add('show');ok.querySelector('span').textContent=`Email delivery ready (${s.email_provider==='brevo'?'Brevo API':'SMTP'})`;}else{b.classList.add('show');ok.classList.remove('show');}
}
async function saveSettings(btn){
 const body={};['site_name','currency_symbol','hero_kicker','hero_title','hero_subtitle','bkash_number','nagad_number','rocket_number','free_delivery_threshold','dhaka_charge','outside_charge','coupon_code','coupon_percent','brevo_sender_email','brevo_sender_name','delivery_mode'].forEach(f=>{const el=$e('s-'+f);if(el)body[f]=el.value;});
 const bk=$e('s-brevo_api_key');if(bk&&bk.value.trim())body.brevo_api_key=bk.value.trim();
 btn.disabled=true;btn.textContent='Saving...';
 try{await api('/api/admin/settings','POST',body);await Promise.all([loadSettings(),loadStats()]);sync();await alertOk('Saved','Settings updated.');}catch(e){alertErr('Failed',e.message);}
 btn.disabled=false;btn.textContent='Save Settings';
}
async function testEmail(btn){const to=prompt('Send test email to:','');if(!to)return;btn.disabled=true;btn.textContent='Sending...';try{const r=await api('/api/admin/test-email','POST',{to});await alertOk('Sent',r.message);}catch(e){alertErr('Failed',e.message);}btn.disabled=false;btn.textContent='Send Test Email';}
async function clearBrevoKey(btn){if(!await confirmDlg('Clear Brevo Key?','OTP emails will stop.'))return;try{await api('/api/admin/settings','POST',{clear_brevo_key:true});await Promise.all([loadSettings(),loadStats()]);await alertOk('Cleared','Brevo key removed.');}catch(e){alertErr('Failed',e.message);}}
