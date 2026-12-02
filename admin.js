import { CONFIG } from './config.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const $ = s => document.querySelector(s);
const supabase = CONFIG.supabaseUrl && CONFIG.supabaseAnonKey ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey) : null;
const status = message => { $('#adminStatus').textContent = message; };
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function boot(){
  if(!supabase){status('Supabase is not configured. Add the project URL and public anon key to config.js, then configure authentication and database policies.');return;}
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){status('Please sign in with your authorised owner account from the customer sign-in on the main website, then return here.');return;}
  const {data:profile,error}=await supabase.from('profiles').select('role,full_name').eq('id',session.user.id).single();
  if(error||profile?.role!=='admin'){status('Access denied. This account is not assigned the admin role. Ask the project owner to assign it securely in the Supabase SQL editor.');return;}
  status(`Signed in as ${session.user.email}. Owner access verified.`);$('#adminContent').classList.remove('admin-hidden');loadDashboard();
}
async function loadDashboard(){
  const [{data:products,error:pe},{data:orders,error:oe},{data:messages,error:me}]=await Promise.all([
    supabase.from('products').select('*').order('created_at',{ascending:false}),
    supabase.from('orders').select('id,status,total_amount,fulfillment,created_at,profiles(full_name),order_items(product_name_snapshot,quantity,line_total)').order('created_at',{ascending:false}).limit(30),
    supabase.from('contact_messages').select('id,name,email,message,created_at').order('created_at',{ascending:false}).limit(30)
  ]);
  $('#adminProducts').innerHTML=pe?`Could not load menu: ${esc(pe.message)}`:(products||[]).map(p=>`<article><span><strong>${esc(p.name)}</strong><br>${esc(p.category)} · ₹${esc(p.price)} · ${p.is_available?'Available':'Unavailable'}</span><button class="text-button" data-toggle="${esc(p.id)}" data-value="${!p.is_available}">${p.is_available?'Disable':'Enable'}</button></article>`).join('')||'No menu items yet.';
  $('#adminOrders').innerHTML=oe?`Could not load orders: ${esc(oe.message)}`:(orders||[]).map(o=>`<article><span><strong>#${esc(String(o.id).slice(0,8))}</strong><br>${esc(o.status)} · ${esc(o.fulfillment)} · ${esc(o.profiles?.full_name||'Customer')}<br>${(o.order_items||[]).map(i=>`${esc(i.product_name_snapshot)} × ${esc(i.quantity)}`).join(', ')}</span><strong>₹${esc(o.total_amount)}</strong><select data-order="${esc(o.id)}"><option ${o.status==='pending'?'selected':''}>pending</option><option ${o.status==='accepted'?'selected':''}>accepted</option><option ${o.status==='preparing'?'selected':''}>preparing</option><option ${o.status==='ready'?'selected':''}>ready</option><option ${o.status==='completed'?'selected':''}>completed</option><option ${o.status==='cancelled'?'selected':''}>cancelled</option></select></article>`).join('')||'No customer orders yet.';
  $('#adminMessages').innerHTML=me?`Could not load messages: ${esc(me.message)}`:(messages||[]).map(m=>`<article><span><strong>${esc(m.name)}</strong> · ${esc(m.email)}<br>${esc(m.message)}</span><small>${new Date(m.created_at).toLocaleDateString()}</small></article>`).join('')||'No customer messages yet.';
  document.querySelectorAll('[data-toggle]').forEach(b=>b.addEventListener('click',async()=>{const {error}=await supabase.from('products').update({is_available:b.dataset.value==='true'}).eq('id',b.dataset.toggle);if(error)status(error.message);else loadDashboard();}));
  document.querySelectorAll('[data-order]').forEach(s=>s.addEventListener('change',async()=>{const {error}=await supabase.from('orders').update({status:s.value}).eq('id',s.dataset.order);if(error)status(error.message);else status('Order status updated.');}));
}
$('#productForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={name:f.get('name'),description:f.get('description'),category:f.get('category'),price:Number(f.get('price')),image_url:f.get('image_url')||null,is_available:true};const {error}=await supabase.from('products').insert(payload);if(error)status(error.message);else{e.currentTarget.reset();status('Menu item saved.');loadDashboard();}});
$('#adminSignOut').addEventListener('click',async()=>{if(supabase)await supabase.auth.signOut();location.href='index.html';});
boot();
