const OWNER_WHATSAPP='919405250250'; // owner's number with country code, digits only
const KEY='classicVillaEnquiries';
const $=s=>document.querySelector(s);
$('#year').textContent=new Date().getFullYear();

const nav=$('#nav'),toggle=$('#menuToggle');
const setMenu=open=>{nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',open)};
toggle.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));

// Booking form -> WhatsApp
const form=$('#bookingForm'),msg=$('#formMessage'),ci=form.elements.checkin,co=form.elements.checkout;
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const nextDay=s=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+1);return iso(d)};
const nice=s=>new Date(s+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
ci.min=iso(new Date());co.min=nextDay(ci.min);
ci.addEventListener('change',()=>{if(!ci.value)return;co.min=nextDay(ci.value);if(co.value&&co.value<co.min)co.value=''});

function fail(field,text){msg.className='form-message error';msg.textContent=text;field.setAttribute('aria-invalid','true');field.focus();}

const validPhone=p=>{const n=p.replace(/\D/g,'').length;return n>=10&&n<=13};

// Saves the enquiry on this device and returns the pre-filled WhatsApp link
function prepareEnquiry(d){
  const nights=Math.round((new Date(d.checkout)-new Date(d.checkin))/864e5);
  const text=['*New booking enquiry - Classic Villa*','',
    `Name: ${d.name}`,`Phone: ${d.phone}`,`Check-in: ${nice(d.checkin)}`,`Check-out: ${nice(d.checkout)}`,
    `Nights: ${nights}`,`Guests: ${d.guests}`,`Stay: ${d.room}`,
    d.message?`Message: ${d.message}`:null,'','Please confirm availability and tariff.'].filter(x=>x!==null).join('\n');
  try{
    const all=JSON.parse(localStorage.getItem(KEY)||'[]');
    all.push({...d,id:Date.now().toString(36),createdAt:new Date().toISOString(),status:'New'});
    localStorage.setItem(KEY,JSON.stringify(all));
  }catch(err){/* storage blocked: WhatsApp still opens */}
  return waLink(text);
}
const waLink=text=>`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(text)}`;

form.addEventListener('submit',e=>{
  e.preventDefault();
  [...form.elements].forEach(f=>f.removeAttribute('aria-invalid'));
  const d=Object.fromEntries(new FormData(form));
  d.name=d.name.trim();d.phone=d.phone.trim();d.message=d.message.trim();
  if(!d.name)return fail(form.elements.name,'Please enter your name.');
  if(!validPhone(d.phone))return fail(form.elements.phone,'Please enter a valid mobile number.');
  if(!d.checkin||d.checkin<ci.min)return fail(ci,'Please choose a check-in date from today onwards.');
  if(!d.checkout||d.checkout<=d.checkin)return fail(co,'Please choose a check-out date after check-in.');
  if(!(Number(d.guests)>=1))return fail(form.elements.guests,'Please enter the number of guests.');
  const url=prepareEnquiry(d);
  msg.className='form-message';
  msg.textContent='Almost done! Press Send in WhatsApp to deliver your enquiry. ';
  const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.textContent='WhatsApp did not open? Tap here.';
  msg.appendChild(link);
  const win=window.open(url,'_blank');
  if(win)win.opener=null;else location.href=url;
});

// Booking bar under the hero fills in the enquiry form
const bar=$('#bookbar'),bi=bar.elements.checkin,bo=bar.elements.checkout;
bi.min=ci.min;bo.min=co.min;
bi.addEventListener('change',()=>{if(!bi.value)return;bo.min=nextDay(bi.value);if(bo.value&&bo.value<bo.min)bo.value=''});
bar.addEventListener('submit',e=>{
  e.preventDefault();
  ['checkin','checkout','guests'].forEach(n=>form.elements[n].value=bar.elements[n].value);
  co.min=nextDay(ci.value);
  $('#booking').scrollIntoView();
  form.elements.name.focus({preventScroll:true});
});

// Chat assistant: answers common questions and takes a booking enquiry
const panel=$('#chatPanel'),log=$('#chatBody'),chips=$('#chips'),input=$('#chatText'),launch=$('#chatLaunch');
const MENU=['Book a stay','Tariff','Location','Rooms','Amenities','Contact owner'];
let flow=null,greeted=false;

function bubble(text,who,link){
  const b=document.createElement('div');b.className='bubble '+who;b.textContent=text;
  if(link){const a=document.createElement('a');a.href=link.url;a.target='_blank';a.rel='noopener';a.textContent=link.label;b.append(document.createElement('br'),a);}
  log.appendChild(b);log.scrollTop=log.scrollHeight;
}
function setChips(list){chips.replaceChildren(...list.map(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);return b;}));log.scrollTop=log.scrollHeight;}
function openChat(open){
  panel.classList.toggle('open',open);launch.setAttribute('aria-expanded',open);
  if(open&&!greeted){greeted=true;bubble('Namaste! Welcome to Classic Villa. Ask me about the stay, or choose an option below.','bot');setChips(MENU);}
}
launch.onclick=()=>openChat(!panel.classList.contains('open'));
$('#chatClose').onclick=()=>openChat(false);

const STEPS=[
  {key:'checkin',ask:'What is your check-in date?',type:'date'},
  {key:'checkout',ask:'And your check-out date?',type:'date'},
  {key:'guests',ask:'How many guests?',type:'number'},
  {key:'name',ask:'Your name, please?',type:'text'},
  {key:'phone',ask:'Your mobile number?',type:'tel'}];
function askStep(){
  const s=STEPS[flow.i];
  input.type=s.type;input.placeholder=s.type==='date'?'':'Type your answer…';
  if(s.type==='date')input.min=s.key==='checkin'?ci.min:nextDay(flow.data.checkin);
  bubble(s.ask,'bot');setChips(['Cancel']);
}
function endFlow(){flow=null;input.type='text';input.removeAttribute('min');input.placeholder='Type your question…';setChips(MENU);}
function flowReply(v){
  const s=STEPS[flow.i];
  const bad={
    checkin:!/^\d{4}-\d\d-\d\d$/.test(v)||v<ci.min,
    checkout:!/^\d{4}-\d\d-\d\d$/.test(v)||v<=flow.data.checkin,
    guests:!/^\d{1,2}$/.test(v)||Number(v)<1||Number(v)>50,
    name:v.length<2,
    phone:!validPhone(v)}[s.key];
  if(bad){bubble('That does not look right. Please try again, or tap Cancel.','bot');return;}
  flow.data[s.key]=v;
  if(++flow.i<STEPS.length)return askStep();
  const d={...flow.data,room:'Entire 3 BHK Villa',message:''};
  bubble(`Your enquiry is ready:\n${nice(d.checkin)} to ${nice(d.checkout)}\n${d.guests} guest(s)\n${d.name}, ${d.phone}\n\nTap below, then press Send in WhatsApp.`,'bot',{url:prepareEnquiry(d),label:'Send on WhatsApp'});
  endFlow();
}

// First matching topic wins. Facts only: anything unconfirmed goes to the owner.
const TOPICS=[
  [/\b(wi-?fi|internet|food|meals?|breakfast|lunch|dinner|kitchen|cook|pool|parking|hot water|geyser|ac|air.?con\w*|pets?|dogs?|alcohol|bonfire|check.?in|check.?out|timings?|cancel\w*|refunds?|advance|payment|upi|capacity|extra bed|how many (people|guests))\b/i,null],
  [/\b(price|rates?|cost|tariff|charges?|rent|how much|kitna|kiti)\b/i,'Tariff depends on your dates and group size. The owner will share the current rate.'],
  [/\b(where|location|address|map|directions?|reach|kahan|kuthe)\b/i,'We are at Tekvali Village, on the Mahabaleshwar–Medha Road, Satara, Maharashtra.',{url:'https://maps.app.goo.gl/yRejhwMqygBD4yYe7',label:'Open Google Maps'}],
  [/\b(rooms?|bed ?rooms?|bhk|photos?|gallery|pictures?)\b/i,'It is a 3 BHK villa booked as a whole, with a living and dining area. See the Rooms and Gallery sections for photos.'],
  [/\b(amenit\w*|facilit\w*|garden|veranda|tv|television)\b/i,'You get a wrap-around veranda, garden seating, a living room with TV, a dining area and a lit garden path.'],
  [/\b(near\w*|visit|sightseeing|places|explore|lake|point|fort)\b/i,'Popular around Mahabaleshwar: Venna Lake, Arthur’s Seat, Mapro Garden, Pratapgad Fort, Tapola and Old Mahabaleshwar.'],
  [/\b(contact|phone|number|call|owner|whats ?app)\b/i,'Your host is Santosh Dhebe: +91 94052 50250 (call or WhatsApp).'],
  [/^(hi|hello|hey|namaste|namaskar)\b/i,'Hello! How can I help with your stay?'],
  [/\b(thanks?|thank you|dhanyavad)\b/i,'You are welcome. We hope to host you soon!']];

function reply(q){
  if(/^book|\b(book|booking|reserve|reservation|availab\w*)\b/i.test(q)&&!/cancel|refund|advance|payment/i.test(q)){flow={i:0,data:{}};bubble('Happy to help. I will take a few details for the owner.','bot');return askStep();}
  const hit=TOPICS.find(t=>t[0].test(q));
  const ask={url:waLink(`Hello, I have a question about Classic Villa: ${q}`),label:'Ask the owner on WhatsApp'};
  if(!hit||hit[1]===null)return bubble('The owner can confirm that for you.','bot',ask);
  const needsOwner=hit[1].startsWith('Tariff');
  bubble(hit[1],'bot',hit[2]||(needsOwner?ask:null));
}
function send(raw){
  const q=raw.trim();if(!q)return;
  bubble(flow&&input.type==='date'&&q!=='Cancel'?nice(q):q,'user');
  if(flow){if(/^cancel$/i.test(q)){endFlow();return bubble('No problem. What else can I help with?','bot');}return flowReply(q);}
  reply(q);
}
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();const v=input.value;input.value='';send(v);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.classList.contains('open'))openChat(false);});

// Photo viewer
const photos=[...document.querySelectorAll('img[data-zoom]')];
const box=$('#photoLightbox'),big=$('#lightboxImage'),caption=$('#lightboxCaption');let index=0;
function show(i){index=(i+photos.length)%photos.length;big.src=photos[index].src;big.alt=caption.textContent=photos[index].alt;box.classList.add('open');box.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');}
function hide(){box.classList.remove('open');box.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');}
photos.forEach((im,i)=>{
  const target=im.closest('.shot')||im;
  target.style.cursor='zoom-in';
  if(target===im){im.tabIndex=0;im.setAttribute('role','button');im.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(i);}});}
  target.addEventListener('click',()=>show(i));
});
$('#lightboxClose').onclick=hide;$('#lightboxPrev').onclick=()=>show(index-1);$('#lightboxNext').onclick=()=>show(index+1);
box.addEventListener('click',e=>{if(e.target===box)hide();});
document.addEventListener('keydown',e=>{if(!box.classList.contains('open'))return;if(e.key==='Escape')hide();if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1);});
