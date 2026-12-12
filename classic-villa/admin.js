const KEY='classicVillaEnquiries';
const $=s=>document.querySelector(s);
const STATUSES=['New','Contacted','Confirmed','Cancelled'];
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const nice=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'-';

let list=[];
function load(){
  try{list=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){list=[]}
  list.forEach((x,i)=>{x.id=x.id||`old${i}`;if(!STATUSES.includes(x.status))x.status='New';});
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(list))}catch(e){alert('This browser blocked saving the change.')}}

function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,cls,href){const a=el(href?'a':'button',text,'btn btn-sm '+cls);if(href){a.href=href;a.target='_blank';a.rel='noopener'}else a.type='button';return a;}
const overlaps=x=>list.some(y=>y!==x&&y.status==='Confirmed'&&x.checkin<y.checkout&&y.checkin<x.checkout);

function card(x){
  const item=el('article','','enq');item.dataset.status=x.status;
  const info=el('div');
  info.append(el('h3',x.name),
    el('p',`${nice(x.checkin)} → ${nice(x.checkout)} · ${x.guests} guest(s) · ${x.phone}`));
  if(x.message)info.append(el('p',`“${x.message}”`));
  if(x.status!=='Cancelled'&&overlaps(x))info.append(el('p','⚠ These dates overlap a confirmed booking.','warn'));
  const select=el('select');select.setAttribute('aria-label','Status for '+x.name);
  STATUSES.forEach(s=>select.add(new Option(s,s,false,s===x.status)));
  select.onchange=()=>{x.status=select.value;save();render();};

  let phone=String(x.phone).replace(/\D/g,'').replace(/^0+/,'');if(phone.length===10)phone='91'+phone;
  const reply=`Hello ${x.name}, thank you for your enquiry about Classic Villa for ${nice(x.checkin)} to ${nice(x.checkout)}.`;
  const actions=el('div','','actions');
  const del=button('Delete','btn-danger');
  del.onclick=()=>{if(confirm(`Delete the enquiry from ${x.name}?`)){list=list.filter(y=>y!==x);save();render();}};
  actions.append(button('Reply on WhatsApp','btn-wa',`https://wa.me/${phone}?text=${encodeURIComponent(reply)}`),
    button('Call','btn-light',`tel:+${phone}`),del);
  item.append(info,select,actions);return item;
}

function render(){
  const today=iso(new Date()),count=s=>list.filter(x=>x.status===s).length;
  $('#sTotal').textContent=list.length;$('#sNew').textContent=count('New');$('#sConfirmed').textContent=count('Confirmed');
  $('#sUpcoming').textContent=list.filter(x=>x.status==='Confirmed'&&x.checkin>=today).length;
  const q=$('#search').value.trim().toLowerCase(),f=$('#filter').value;
  const rows=list.filter(x=>(!f||x.status===f)&&`${x.name} ${x.phone}`.toLowerCase().includes(q)).reverse();
  const box=$('#enquiries');box.replaceChildren(...rows.map(card));
  if(!rows.length)box.append(el('div',list.length?'No enquiries match your search.':'No enquiries yet. Requests submitted on this browser will appear here.','empty'));
}

$('#exportBtn').onclick=()=>{
  if(!list.length)return alert('There are no enquiries to export yet.');
  const cols=['createdAt','name','phone','checkin','checkout','guests','status','message'];
  // prefix formula characters so spreadsheet apps treat guest input as text
  const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`};
  const csv='﻿'+[cols,...list.map(x=>cols.map(c=>x[c]))].map(r=>r.map(cell).join(',')).join('\n');
  const a=el('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='classic-villa-enquiries.csv';a.click();URL.revokeObjectURL(a.href);
};
$('#search').oninput=render;$('#filter').onchange=render;
window.addEventListener('storage',()=>{load();render();});
$('#today').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
load();render();
