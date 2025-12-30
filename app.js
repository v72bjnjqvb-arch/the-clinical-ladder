
const COURSES = window.__COURSES__ || [];
const $ = (id)=>document.getElementById(id);

function toast(msg){
  const t = document.querySelector('.toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 1800);
}
function getStore(){
  try{ return JSON.parse(localStorage.getItem('tcl_store')||'{}'); }catch(e){ return {}; }
}
function setStore(obj){ localStorage.setItem('tcl_store', JSON.stringify(obj)); }
function initStore(){
  const s = getStore();
  if(!s.user){
    s.user = { name:"Demo User", role:"Foundation Dentist", points:420, purchased:["RS220"], completed:["PD050"], wishlist:["CB101"], cpdHours: 14 };
  }
  if(!s.activity) s.activity = [];
  setStore(s);
  return s;
}
function courseById(id){ return COURSES.find(c=>c.id===id); }

function renderCourses(list){
  const grid = $('courseGrid');
  if(!grid) return;
  grid.innerHTML = "";
  list.forEach(c=>{
    const div = document.createElement('div');
    div.className="course";
    const price = c.price===0 ? "Free" : "£"+c.price;
    div.innerHTML = `
      <div class="course-top">
        <div>
          <div class="course-title">${c.title}</div>
          <div class="small">${c.provider} • ${c.format} • ${c.location}</div>
          <div class="badges">
            <span class="badge">${c.category}</span>
            <span class="badge">${c.cpd} hrs CPD</span>
            <span class="badge">${c.price===0 ? "Free" : "Paid"}</span>
            <span class="badge">★ ${c.rating} (${c.reviews})</span>
          </div>
        </div>
        <div class="course-price">
          <div class="price">${price}</div>
          <div class="small">${c.discount}</div>
        </div>
      </div>
      <hr class="hr"/>
      <div class="row" style="justify-content:space-between">
        <div class="small">For: ${c.role.slice(0,2).join(", ")}${c.role.length>2?"…":""}</div>
        <div class="row" style="justify-content:flex-end">
          <a class="btn" href="course.html?id=${encodeURIComponent(c.id)}">View</a>
          <button class="btn" onclick="addWishlist('${c.id}')">Wishlist</button>
        </div>
      </div>
    `;
    grid.appendChild(div);
  });
  if($('resultsCount')) $('resultsCount').textContent = `${list.length} course${list.length===1?'':'s'} shown`;
}

function filterCourses(){
  const q = ($('q')?.value||"").toLowerCase().trim();
  const cat = $('cat')?.value || "All";
  const fmt = $('fmt')?.value || "All";
  const typ = $('typ')?.value || "All";
  const list = COURSES.filter(c=>{
    const matchesQ = !q || c.title.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q);
    const matchesCat = cat==="All" || c.category===cat;
    const matchesFmt = fmt==="All" || c.format===fmt;
    const matchesTyp = typ==="All" || (typ==="Free" ? c.price===0 : c.price>0);
    return matchesQ && matchesCat && matchesFmt && matchesTyp;
  });
  renderCourses(list);
}

function addWishlist(id){
  const s = getStore();
  if(!s.user.wishlist.includes(id)) s.user.wishlist.push(id);
  s.activity.unshift({ts:new Date().toISOString(), action:"wishlist_add", id});
  setStore(s);
  toast("Added to wishlist");
}

function renderCourseDetail(){
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const c = courseById(id);
  if(!c) return;
  $('cTitle').textContent = c.title;
  $('cMeta').textContent = `${c.provider} • ${c.category} • ${c.format} • ${c.location}`;
  $('cBadges').innerHTML = `
    <span class="badge">${c.tags[0] || "All levels"}</span>
    <span class="badge">${c.cpd} hrs CPD</span>
    <span class="badge">${c.price===0 ? "Free" : "Paid"}</span>
    <span class="badge">★ ${c.rating} (${c.reviews})</span>
  `;
  $('cPrice').textContent = c.price===0 ? "Free" : "£"+c.price;
  $('cDiscount').textContent = c.discount;

  const s = getStore();
  const inWish = s.user.wishlist.includes(id);
  $('wishBtn').textContent = inWish ? "Wishlisted" : "Add to wishlist";
  $('wishBtn').disabled = inWish;

  $('refBtn').textContent = c.price===0 ? "Go to free course" : "Continue to provider";
}

function wishlistAddCurrent(){
  const params = new URLSearchParams(location.search);
  addWishlist(params.get("id"));
  renderCourseDetail();
}

function referralClick(){
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const s = getStore();
  s.activity.unshift({ts:new Date().toISOString(), action:"referral_click", id});
  setStore(s);
  toast("Referral click tracked (demo)");
  setTimeout(()=>location.href="checkout.html?id="+encodeURIComponent(id), 600);
}

function renderCheckout(){
  const params = new URLSearchParams(location.search);
  const c = courseById(params.get("id"));
  if(!c) return;
  $('coTitle').textContent = c.title;
  $('coProvider').textContent = c.provider;
  $('coPrice').textContent = c.price===0 ? "Free" : "£"+c.price;
  $('coDiscount').textContent = c.discount;

  const s = getStore();
  $('coPoints').textContent = s.user.points || 0;
  $('coSave').textContent = (s.user.points||0) >= 500 ? "Eligible: £50 off tier" : "Earn points to unlock discounts";
}

function confirmBooking(){
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const c = courseById(id);
  const s = getStore();

  if(!s.user.purchased.includes(id)) s.user.purchased.push(id);
  const gained = Math.round(120 + (c.cpd*35));
  s.user.points = (s.user.points||0) + gained;
  s.user.cpdHours = (s.user.cpdHours||0) + c.cpd;
  s.activity.unshift({ts:new Date().toISOString(), action:"purchase_saved_demo", id, points:gained});
  setStore(s);

  location.href = "dashboard.html?highlight="+encodeURIComponent(id);
}

function renderDashboard(){
  const s = getStore();
  $('uName').textContent = s.user.name;
  $('uRole').textContent = s.user.role;
  $('uPts').textContent = s.user.points;
  if($('uHours')) $('uHours').textContent = (s.user.cpdHours||0) + "h";

  const purchased = s.user.purchased.map(courseById).filter(Boolean);
  const wishlist = s.user.wishlist.map(courseById).filter(Boolean);
  const completed = s.user.completed.map(courseById).filter(Boolean);

  function renderTable(el, list){
    if(!el) return;
    el.innerHTML = list.map(c=>`
      <tr>
        <td><a href="course.html?id=${c.id}">${c.title}</a><div class="small">${c.provider}</div></td>
        <td>${c.category}</td>
        <td>${c.cpd}h</td>
        <td>${c.price===0?"Free":"£"+c.price}</td>
      </tr>
    `).join("") || `<tr><td colspan="4" class="small">Nothing here yet.</td></tr>`;
  }
  renderTable($('purchasedT'), purchased);
  renderTable($('wishlistT'), wishlist);
  renderTable($('completedT'), completed);

  if($('recent')){
    $('recent').innerHTML = (s.activity||[]).slice(0,8).map(r=>{
      const c = courseById(r.id);
      const when = new Date(r.ts).toLocaleString();
      const label = r.action.replaceAll("_"," ");
      const extra = r.points ? ` • +${r.points} pts` : "";
      return `<div class="small">• ${when}: ${label} — ${c?c.title:r.id}${extra}</div>`;
    }).join("") || `<div class="small">No activity yet.</div>`;
  }

  if(window.renderRings){ window.renderRings(); }
}

function resetDemo(){
  localStorage.removeItem('tcl_store');
  initStore();
  toast("Demo reset");
  setTimeout(()=>location.href="index.html", 700);
}

window.TCL = { initStore, filterCourses, renderCourseDetail, wishlistAddCurrent, referralClick, renderCheckout, confirmBooking, renderDashboard, resetDemo };



/* App Store dashboard: animated rings */
window.renderRings = function(){
  const s = JSON.parse(localStorage.getItem('tcl_store')||'{}');
  const pts = (s.user?.points)||0;
  const hrs = (s.user?.cpdHours)||0;
  const goalPts = 1000, goalHrs = 20;
  const pct1 = Math.min(1, pts/goalPts);
  const pct2 = Math.min(1, hrs/goalHrs);
  const pct3 = Math.min(1, (s.user?.purchased?.length||0)/6);

  const rings = [
    {label:"Points",    sub:`${pts} / ${goalPts}`,                  pct:pct1, color:"#0a84ff"},
    {label:"CPD Hours", sub:`${hrs}h / ${goalHrs}h`,                pct:pct2, color:"#34c759"},
    {label:"Courses",   sub:`${(s.user?.purchased?.length||0)} / 6`, pct:pct3, color:"#ff2d55"},
  ];

  const el = document.getElementById('ringsArea');
  if(!el) return;

  const R = 38; // bigger
  const C = 2*Math.PI*R;

  el.innerHTML = `<div class="rings">` + rings.map((r,i)=>{
    const id = `ring_${i}`;
    return `
      <div class="ring-card">
        <svg class="ring-svg" viewBox="0 0 120 120" aria-hidden="true">
          <circle class="ring-bg" cx="60" cy="60" r="${R}"></circle>
          <circle id="${id}" class="ring-progress" cx="60" cy="60" r="${R}"
            stroke="${r.color}" stroke-dasharray="${C}" stroke-dashoffset="${C}"
            transform="rotate(-90 60 60)"></circle>
        </svg>
        <div>
          <div class="ring-label">${r.label}</div>
          <div class="ring-sub">${r.sub}</div>
        </div>
      </div>
    `;
  }).join('') + `</div>`;

  // Animate after paint
  requestAnimationFrame(()=>{
    rings.forEach((r,i)=>{
      const off = C - (C * r.pct);
      const node = document.getElementById(`ring_${i}`);
      if(node) node.style.strokeDashoffset = String(off);
    });
  });
};

// Extra safety: if someone lands directly on dashboard, render rings after DOM ready
document.addEventListener('DOMContentLoaded', ()=>{
  if(document.getElementById('ringsArea') && window.renderRings){
    // If the dashboard table content hasn't rendered yet, rings will still appear.
    setTimeout(()=>window.renderRings(), 50);
  }
});
