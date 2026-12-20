(function(){
"use strict";
var PAGE=24,page=1,shown=24,color="all",favOnly=false,gridObs=null,gridTimer=null;
function txt(n){var w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);var a=[];while(w.nextNode()){var p=w.currentNode.parentNode;if(p&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName))a.push(w.currentNode);}return a;}
function rename(root){txt(root).forEach(function(t){var v=t.nodeValue;if(!v)return;
 v=v.replace(/Crocs dès 139 DH/g,"Sabots Style Crocs dès 129 DH").replace(/dès 139 DH/g,"dès 129 DH")
 .replace(/139 à 179 DH/g,"129 DH et plus selon le modèle").replace(/129-279 DH/g,"129 DH et plus")
 .replace(/\bCrocs\b(?!\s*®)/g,"Sabots Style Crocs").replace(/Sabots Style Sabots Style Crocs/g,"Sabots Style Crocs")
 .replace(/Pointures 24 à 45/g,"Pointures selon chaque modèle")
 .replace(/Sabots Style Crocs Style/g,"Sabots Style Crocs")
 .replace(/dès 129 DH/g,"dès 119 DH").replace(/129 DH et plus/g,"119 DH et plus")
 .replace(/(\d)\s*DH\b/g,"$1 DH"); /* v9.5: "179DH" -> "179 DH" everywhere, idempotent */
 if(v!==t.nodeValue)t.nodeValue=v;});
 if(root.querySelectorAll)root.querySelectorAll("[title],[aria-label],[placeholder],[alt]").forEach(function(n){
  ["title","aria-label","placeholder","alt"].forEach(function(a){var v=n.getAttribute(a);if(!v)return;
   var nv=v.replace(/\bCrocs\b(?!\s*®)/g,"Sabots Style Crocs").replace(/Sabots Style Sabots Style Crocs/g,"Sabots Style Crocs");
   if(nv!==v)n.setAttribute(a,nv);});});
 document.title=document.title.replace(/\bCrocs\b/g,"Sabots Style Crocs").replace("Sabots Style Sabots","Sabots");}
function killEnglishFaq(){document.querySelectorAll("h1,h2,h3").forEach(function(h){
 if(/frequently asked questions/i.test(h.textContent)){var s=h.closest("section")||h.parentElement;if(s)s.remove();}});}
function lazy(){document.querySelectorAll("img").forEach(function(i,idx){if(idx>2&&i.loading!=="lazy")i.loading="lazy";if(i.decoding!=="async")i.decoding="async";});}
function cards(){return Array.prototype.slice.call(document.querySelectorAll("#catGrid article.card"));}
function norm(v){return (v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
var SYN={marron:["marron","brun","cafe"],beige:["beige","creme","camel"],bleu:["bleu","marine"],gris:["gris","kaki","olive"]};
function cardColors(c){var a=[c.getAttribute("data-name")||""];
 c.querySelectorAll("[data-color],.color-dot").forEach(function(d){a.push(d.getAttribute("data-color")||"",d.getAttribute("title")||"",d.getAttribute("aria-label")||"");});
 return norm(a.join(" "));}
function matchColor(c){if(favOnly&&!c.classList.contains("f14-is-fav")&&!c.querySelector('.fav-btn.sel,.fav-btn[aria-pressed="true"]'))return false; if(color==="all")return true;
 var hay=cardColors(c),terms=SYN[color]||[color];
 return terms.some(function(t){return hay.indexOf(t)>-1;});}
var expanding=false,expandExhausted=false,expandLastCount=-1,desiredSort="";
/* v35: sort is session-page state only — never restored after reload
   (test bug: old sort persisted and confused the next visit). */
try{sessionStorage.removeItem("f9Sort");}catch(e){}
function setDesiredSort(v){desiredSort=v||"";try{sessionStorage.removeItem("f9Sort");}catch(e){}}
function sortCompare(mode){return function(a,b){
 if(mode==="price-asc")return cardPrice(a)-cardPrice(b);
 if(mode==="price-desc")return cardPrice(b)-cardPrice(a);
 if(mode==="name")return (a.getAttribute("data-name")||"").localeCompare(b.getAttribute("data-name")||"","fr");
 return 0;};}
function resetExpand(){expandExhausted=false;expandLastCount=-1;}
function expand(){var btn=document.getElementById("loadMoreBtn");
 if(!btn||btn.hidden||expanding||expandExhausted)return false;
 var count=cards().length;
 if(count===expandLastCount){expandExhausted=true;return false;} /* native load-more adds nothing (e.g. 26 wallets): stop, pager can hide AFFICHER PLUS */
 expandLastCount=count;
 expanding=true;btn.click();expanding=false;return true;}
var sortSig="";
function cardPrice(c){var el=c.querySelector(".card-price .p")||c.querySelector(".card-price");
 var m=el&&el.textContent.replace(/[^0-9]/g," ").trim().split(/\s+/)[0];return parseFloat(m)||0;}
function sortCards(){var grid=document.getElementById("catGrid"),sel=document.getElementById("sortSel");
 if(!grid||!sel)return;if(desiredSort&&sel.value!==desiredSort)sel.value=desiredSort;var mode=sel.value,cs=cards();
 if(mode==="featured"){if(sortSig){sortSig="";cs.forEach(function(c){c.style.removeProperty("order");});}return;}
 var sorted=cs.slice().sort(sortCompare(mode));
 sorted.forEach(function(c,i){var v=String(i+1);
  if(c.style.getPropertyValue("order")!==v||c.style.getPropertyPriority("order")!=="important")
   c.style.setProperty("order",v,"important");}); /* v9.4: !important visual order survives tidy.js regrouping + native rerenders */
 grid.querySelectorAll(".model-sep").forEach(function(n){
  if(n.style.getPropertyValue("order")!=="9999")n.style.setProperty("order","9999","important");});
 var sig=mode+"|"+sorted.map(function(c){return c.getAttribute("data-pid")||"";}).join(",");
 if(sig===sortSig)return; /* DOM already reordered for this set: no mutation loop with tidy */
 sortSig=sig;
 grid.querySelectorAll(".model-sep").forEach(function(n){n.remove();});
 sorted.forEach(function(c){grid.appendChild(c);});}
var applyTimer=null;
function scheduleApply(ms){clearTimeout(applyTimer);applyTimer=setTimeout(applyPage,ms||420);}
function nativeTotal(){var el=document.getElementById("catCount");
 var m=el&&el.textContent.replace(/[^0-9]/g," ").trim().split(/\s+/)[0];
 var n=parseInt(m,10);return isNaN(n)?0:n;}
function applyPage(){var grid=document.getElementById("catGrid");if(!grid)return;
 pruneEmptyFilters();adornCards();sortCards();
 var sel=document.getElementById("sortSel"),mode=desiredSort||(sel?sel.value:"featured");
 var cs=cards().filter(function(c){return c.style.display!=="none";});
 var vis=cs.filter(matchColor);
 if(mode&&mode!=="featured")vis=vis.slice().sort(sortCompare(mode)); /* paging slices the sorted set, not DOM/tidy order */
 var filtering=(color!=="all"||favOnly);
 /* v35: sorting must be GLOBAL. Previously only the rendered subset
    (24, then 48 after AFFICHER PLUS) was sorted, so 139/149 DH cards
    appeared before cheaper 129 DH cards still unrendered. Expand the
    whole native catalogue before paging whenever a sort is active. */
 var sorting=!!(mode&&mode!=="featured");
 var total=(filtering||sorting)?vis.length:Math.max(vis.length,nativeTotal());
 /* Expand native catalogue only as far as needed: all of it for colour/fav
    filtering or sorting (fix9-side), otherwise just enough for the shown
    window. Re-apply on a timer after the native rerender so the pager is
    rebuilt (and AFFICHER PLUS hides) even if observers are coalesced. */
 var btn=document.getElementById("loadMoreBtn");
 var need=(filtering||sorting)?Infinity:Math.min(shown,total||shown);
 if(btn&&!btn.hidden&&cards().length<need){
  var grew=false,guard=0;
  while(guard++<12&&btn&&!btn.hidden&&cards().length<need){
   if(!expand())break;grew=true;
   btn=document.getElementById("loadMoreBtn");}
  if(grew){scheduleApply(450);return;}
 }
 if((filtering||sorting)&&btn&&!btn.hidden&&!expandExhausted){scheduleApply(450);return;}
 sortCards(); /* rerender may have replaced cards since first pass */
 cs=favOnly?cards():cards().filter(function(c){return c.style.display!=="none";});
 vis=cs.filter(matchColor);
 if(favOnly)vis.forEach(function(c){if(c.style.display==="none")c.style.removeProperty("display");});
 if(mode&&mode!=="featured")vis=vis.slice().sort(sortCompare(mode));
 total=(filtering||sorting)?vis.length:Math.max(vis.length,nativeTotal());
 var pages=Math.max(1,Math.ceil(total/PAGE));if(page>pages)page=pages;
 cards().forEach(function(c){c.classList.add("f9-page-hidden");});
 vis.slice(0,shown).forEach(function(c){c.classList.remove("f9-page-hidden");});
 var old=document.querySelector(".f9-pager");if(old)old.remove();
 var nav=document.createElement("nav");nav.className="f9-pager";nav.setAttribute("aria-label","Pagination du catalogue");
 var info=document.createElement("span");info.className="f9-page-info";
 info.textContent=total?(Math.min(shown,total)+" / "+total+" produit"+(total>1?"s":"")):(favOnly?"Aucun favori pour le moment":"Aucun produit trouvé");
 nav.appendChild(info);
 if(shown<total){var more=document.createElement("button");more.type="button";more.className="f9-more";
  more.textContent="AFFICHER PLUS";
  more.onclick=function(){shown+=PAGE;resetExpand();applyPage();scheduleApply(500);};
  nav.insertBefore(more,nav.children[1]||null);}
 grid.after(nav);buildColorOptions();}
var COLORS=["noir","blanc","beige","gris","bleu","rouge","vert","rose","marron","camel","olive","bordeaux","orange","menthe","cafe","brun","kaki","marine","creme"];
function buildColorOptions(){var sel=document.querySelector(".f9-color select");if(!sel)return;
 var cs=cards();if(!cs.length)return;
 var present=COLORS.filter(function(col){var terms=SYN[col]||[col];
  return cs.some(function(c){var hay=cardColors(c);
   return terms.some(function(t){return hay.indexOf(t)>-1;});});});
 var sig=present.join(",");
 if(sel.dataset.sig===sig)return;sel.dataset.sig=sig;
 sel.innerHTML='<option value="all">Toutes</option>'+present.map(function(c){
  return '<option value="'+c+'">'+c[0].toUpperCase()+c.slice(1)+"</option>";}).join("");
 sel.value=present.indexOf(color)>-1?color:"all";if(sel.value==="all")color="all";}
function pruneEmptyFilters(){
 /* v9.4: no empty/decorative filter accordions (COLLECTION, FERMETURE,
    HAUTEUR, LARGEUR, TECHNOLOGIE, CARACTERISTIQUES, empty GENRE/TYPE).
    Real groups are only hidden while they have no options, and reappear
    if native JS populates them later. */
 document.querySelectorAll("#produits aside.filters .f9-deco").forEach(function(g){g.remove();});
 document.querySelectorAll("#produits aside.filters .f-group").forEach(function(g){
  if(g.classList.contains("f9-color"))return;
  var opts=g.querySelectorAll(".f-opt,select,input[type=checkbox],input[type=radio]");
  var empty=opts.length===0;
  if(empty!==g.classList.contains("f9-empty-filter"))g.classList.toggle("f9-empty-filter",empty);});
 /* 119 DH (Platform Charms) price option, sidebar + mobile select */
 var mp=document.getElementById("mPriceSel");
 if(mp&&!mp.querySelector('option[value="119"]')){
  var o=document.createElement("option");o.value="119";o.textContent="119 DH";
  var ref=mp.querySelector('option[value="129"]');if(ref)mp.insertBefore(o,ref);else mp.appendChild(o);}
 var allBtn=document.querySelector('[data-price-filter="all"]');
 if(allBtn&&!document.querySelector('[data-price-filter="119"]')){
  var b=document.createElement("button");b.type="button";b.className="f-opt";
  b.setAttribute("data-price-filter","119");
  b.innerHTML='<span class="dot"></span>119 DH';
  b.onclick=function(){var m=document.getElementById("mPriceSel");
   if(m){m.value="119";m.dispatchEvent(new Event("change",{bubbles:true}));}};
  allBtn.after(b);}
}
function colorFilter(){if(document.querySelector(".f9-color"))return;
 var bar=document.querySelector("#produits .filters");if(!bar)return;
 var d=document.createElement("div");d.className="f-group f9-color";
 d.innerHTML='<div class="f-title">Couleur <i>⌄</i></div><label><select aria-label="Filtrer par couleur"><option value="all">Toutes</option></select></label>'+
 '<button type="button" class="f9-reset">Réinitialiser</button>';
 d.querySelector("select").onchange=function(e){color=e.target.value;page=1;shown=PAGE;resetExpand();applyPage();};
 d.querySelector(".f9-reset").onclick=function(){color="all";page=1;shown=PAGE;setFav(false);
  d.querySelector("select").value="all";
  var ws=document.getElementById("wsFReset");if(ws)ws.click();
  var main=document.getElementById("resetFilters");if(main)main.click();
  setTimeout(applyPage,400);};
 bar.appendChild(d);buildColorOptions();}
function footer(){if(document.querySelector(".f9-disclaimer"))return;
 var f=document.querySelector("footer")||document.body;var d=document.createElement("div");
 d.innerHTML='<nav class="f9-footer-links"><a href="#faq">CGV</a><a href="#faq">Retours & échange</a>'+
 '<a href="https://wa.me/212708787459">Contact WhatsApp</a>'+
 '<a href="https://www.instagram.com/wantedstore.ma/">Instagram</a>'+
 '<a href="https://www.tiktok.com/@wanted.style.ma">TikTok</a></nav>'+
 '<p class="f9-disclaimer">Sabots Style Crocs dès 119 DH • Portefeuilles 129 DH. Non affilié à Crocs®. Avis clients affichés uniquement s’ils sont réels.</p>';
 f.appendChild(d);}
function setFav(on){on=!!on;
 /* v12: explicit destination state, never toggle-by-proxy. Bottom nav /
    sidebar "Favoris" always means ON, Home/category/reset always OFF,
    only the header heart toggles. This fixes the inverted favoris. */
 var changed=favOnly!==on;favOnly=on;
 document.body.classList.toggle("f14-fav-only",on); /* v14: CSS hides non-favorites instantly, even while catalogue expands/rerenders */
 var h=document.querySelector(".f9-heart");
 if(h){h.classList.toggle("sel",on);h.setAttribute("aria-pressed",on?"true":"false");}
 document.querySelectorAll('.f9-app-bottomnav button[data-act="fav"],.f10-side nav button[data-a="fav"]').forEach(function(b){b.classList.toggle("on",on);});
 if(!on){var fb=document.querySelector('.f9-app-bottomnav button[data-act="fav"].on');
  if(fb){fb.classList.remove("on");
   var hb=document.querySelector('.f9-app-bottomnav button[data-act="home"]');
   if(hb)hb.classList.add("on");}}
 page=1;shown=PAGE;resetExpand();applyPage();} /* v13: re-apply even if unchanged, kills desync */
window.__f9SetFav=setFav;
window.__f9FavOn=function(){return favOnly;};
function cleanup(){
 document.querySelectorAll("#wsFilterBar,.v104-bottom-nav,.cat-quick,#produits .chips,#audienceChips,#chipsList,#produits .f-note,#produits .tiles,#produits .trust,#produits .price-pills,.f9-hero-cta,.f9-trust,#catGrid .model-sep").forEach(function(n){if(n.style.getPropertyValue("display")!=="none"||n.style.getPropertyPriority("display")!=="important")n.style.setProperty("display","none","important");});
 var crumbs=document.querySelectorAll("#produits .crumb");crumbs.forEach(function(n,i){if(i>0)n.remove();});
 var grid=document.getElementById("catGrid");
 if(grid)Array.prototype.slice.call(grid.children).forEach(function(n){
  if(!n.classList.contains("card")&&!n.classList.contains("empty")&&!n.classList.contains("model-sep"))n.remove();});
 var crumb=document.querySelector("#produits .crumb");
 if(crumb&&!crumb.dataset.f9){crumb.dataset.f9="1";
  crumb.innerHTML='<a href="#top">Accueil</a><span class="sep">›</span><b class="f9-crumb-cat">Chaussures</b>';}
 document.querySelectorAll("#produits .f-group .f-title").forEach(function(t){
  if(t.dataset.f9)return;t.dataset.f9="1";
  t.addEventListener("click",function(){var g=t.parentElement;
   if(window.innerWidth<=760)g.classList.toggle("f9-open");
   else g.classList.toggle("f9-closed");});});
 var icons=document.querySelector("header.nav .nav-icons");
 if(icons&&!icons.querySelector(".f9-heart")){
  var a=document.createElement("a");a.className="icon-btn f9-heart";a.href="#produits";
  a.setAttribute("aria-label","Favoris");a.setAttribute("aria-pressed","false");a.addEventListener("click",function(e){e.preventDefault();setFav(!favOnly);
  var sec=document.getElementById("produits");if(sec)sec.scrollIntoView({behavior:"smooth"});});
  a.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.6 3.5 7 5.4 5 7.9 5c1.7 0 3.2.9 4.1 2.3C12.9 5.9 14.4 5 16.1 5c2.5 0 4.4 2 4.4 4.6 0 3.6-3.5 6.9-8.5 10.9Z"/></svg>';
  var cart=document.getElementById("cartFab");
  if(cart)icons.insertBefore(a,cart);else icons.appendChild(a);}
}

function exactBrief(){
 /* header menu exact, existing links/functions kept */
 var nav=document.querySelector("header.nav .nav-links");
 if(nav&&!nav.dataset.f9exact){nav.dataset.f9exact="1";
  var map=[["nouvelle-collection","NOUVEAUTÉS"],["homme","HOMME"],["femme","FEMME"],["bundles","COLLABS"]];
  var keep=[];
  map.forEach(function(m){var a=nav.querySelector('[data-tile="'+m[0]+'"],[data-audience="'+m[0]+'"]');
   if(a){a.textContent=m[1];keep.push(a);}});
  var store=document.getElementById("navCatalogue");
  if(store){store.textContent="STORE";keep.push(store);}
  Array.prototype.slice.call(nav.children).forEach(function(a){
   if(keep.indexOf(a)<0)a.style.setProperty("display","none","important");});
  keep.forEach(function(a){nav.appendChild(a);});}
 /* header search toggles the one catalogue search */
 var sIcon=document.querySelector('header.nav .nav-icons a[aria-label*="Rechercher"]');
 if(sIcon&&!sIcon.dataset.f9exact){sIcon.dataset.f9exact="1";
  sIcon.addEventListener("click",function(){document.body.classList.toggle("f9-search-open");
   setTimeout(function(){var i=document.getElementById("catSearch");if(i)i.focus();},80);});}
 /* filters: exact labels/order, real groups kept, decorative collapsed rows added */
 var aside=document.querySelector("#produits .shop>aside.filters");
 if(aside&&!aside.dataset.f9exact){aside.dataset.f9exact="1";
  var rename={"Pour qui":["GENRE",6],"Catégorie":["TYPE DE PRODUIT",1],"Pointure":["TAILLE",2],"Prix":["ACHETER PAR PRIX",4]};
  aside.querySelectorAll(".f-group").forEach(function(g){
   var t=g.querySelector(".f-title");if(!t)return;
   var key=t.textContent.replace(/[+⌄^]/g,"").trim();
   if(g.classList.contains("f9-color")){t.innerHTML="COULEUR <i>⌄</i>";g.style.order=3;}
   else if(rename[key]){t.innerHTML=rename[key][0]+" <i>⌄</i>";g.style.order=rename[key][1];
    if(rename[key][0]!=="GENRE")g.classList.add("f9-closed");}
   if(!t.dataset.f9)t.addEventListener("click",function(){g.classList.toggle("f9-closed");});});
  pruneEmptyFilters();} /* v9.4: decorative empty filters removed, not created */
 /* cards: colour count under name, no duplicate badges */
 document.querySelectorAll("#catGrid article.card").forEach(function(card){
  var body=card.querySelector(".card-body"),h3=body&&body.querySelector("h3");
  if(h3&&!body.querySelector(".f9-color-count")){
   var n=card.querySelectorAll(".color-dot").length||1;
   var d=document.createElement("div");d.className="f9-color-count";
   d.textContent=n+(n>1?" Couleurs":" Couleur");h3.after(d);}
  var badges=card.querySelectorAll(".badge");
  if(badges.length>1)badges.forEach(function(b,i){if(i>0)b.style.display="none";});
  badges.forEach(function(b){if(/TOP VENTE/i.test(b.textContent))b.textContent="BEST SELLER";});});
 /* mobile categories HOMME / FEMME, existing tile images */
 var shop=document.querySelector("#produits .shop");
 if(shop&&!document.querySelector(".f9-mobile-cats")){
  var tiles=document.querySelectorAll("#catTiles .tile img");
  var img1=tiles[1]?tiles[1].src:"",img2=tiles[0]?tiles[0].src:"";
  var d=document.createElement("div");d.className="f9-mobile-cats";
  d.innerHTML='<div class="f9-cat-block"><img alt="" src="'+img1+'"><span>HOMME</span><button type="button" data-f9-aud="homme">ACHETER</button></div>'+
   '<div class="f9-cat-block"><img alt="" src="'+img2+'"><span>FEMME</span><button type="button" data-f9-aud="femme">ACHETER</button></div>';
  shop.before(d);
  d.querySelectorAll("[data-f9-aud]").forEach(function(b){b.onclick=function(){
   var a=document.querySelector('header.nav [data-audience="'+b.dataset.f9Aud+'"]');
   if(a)a.click();shop.scrollIntoView({behavior:"smooth"});};});}
 /* footer: À PROPOS + newsletter (no fake backend: local thanks only) */
 var foot=document.querySelector("footer .foot-grid");
 if(foot&&!foot.querySelector(".f9-news")){
  var first=foot.children[0];
  if(first&&!first.querySelector(".f9-about")){var hh=document.createElement("h4");
   hh.className="f9-about";hh.textContent="À PROPOS DE NOUS";first.prepend(hh);}
  var n=document.createElement("div");n.className="fcol f9-news";
  n.innerHTML='<h4>SOYEZ LE PREMIER INFORMÉ</h4><p>Inscrivez-vous pour recevoir les nouveautés WANTED STYLE.</p>'+
   '<form class="f9-news-form"><input type="email" required placeholder="E-mail" aria-label="E-mail">'+
   '<button type="submit" aria-label="S’inscrire">→</button></form><p class="f9-news-ok" hidden>Merci !</p>';
  foot.appendChild(n);
  n.querySelector("form").onsubmit=function(e){e.preventDefault();
   n.querySelector(".f9-news-ok").hidden=false;e.target.reset();};}
}
var lastOpen={id:"",at:0};
document.addEventListener("click",function(e){
 var card=e.target.closest&&e.target.closest("#catGrid article.card");
 if(!card||e.target.closest(".fav-btn,.color-dot,.f9-app-bag,.f19-add,.f19-sizes,[data-open],[data-buy],[data-add],[data-share]"))return;
 var open=card.querySelector("[data-open]");if(!open)return;
 var id=open.getAttribute("data-open"),now=Date.now();
 if(lastOpen.id===id&&now-lastOpen.at<800)return; /* sheet opens once, not twice */
 lastOpen={id:id,at:now};open.click();});


function productPage(){var m=document.getElementById("productModal");if(!m)return;
 var grid=m.querySelector(".modal-grid"),body=m.querySelector(".modal-body");if(!grid||!body)return;
 if(!grid.querySelector(".f8-crumb")){var c=document.createElement("div");c.className="f8-crumb";
  c.textContent="Chaussures et sabots  ›  Sabots  ›  WANTED STYLE";grid.prepend(c);}
 if(!body.querySelector(".f8-brand")){var b=document.createElement("div");b.className="f8-brand";
  b.innerHTML='<span>● WANTED STYLE</span><span class="code"></span>';
  var over=document.getElementById("modalCat");if(over)over.after(b);else body.prepend(b);}
 /* real reviews only: show stars only if summary visible with count */
 var sum=document.getElementById("reviewsSummary"),title=document.getElementById("modalTitle");
 var stars=body.querySelector(".f8-stars");
 if(sum&&sum.style.display!=="none"&&/avis/.test(sum.textContent)){
  if(!stars&&title){stars=document.createElement("div");stars.className="f8-stars";title.after(stars);}
  if(stars){var sh="★★★★★<span>"+sum.textContent.replace(/\s+/g," ").trim()+"</span>";if(stars.innerHTML!==sh)stars.innerHTML=sh;} /* guard: no mutation loop */
 }else if(stars)stars.remove();
 /* labels */
 var cl=document.querySelector("#modalColorWrap .size-label");
 if(cl&&cl.dataset.f8!=="1"){cl.dataset.f8="1";cl.textContent="Couleur";}
 var sl=document.querySelector("#modalSizeWrap .size-label");
 if(sl&&sl.dataset.f8!=="1"){sl.dataset.f8="1";sl.textContent="Pointure • EU";}
 /* +more thumb */
 var thumbs=document.getElementById("galThumbs");
 if(thumbs&&thumbs.children.length>4&&!thumbs.querySelector(".f8-more")){
  var more=document.createElement("button");more.type="button";more.className="gal-thumb f8-more";
  more.textContent="+"+(thumbs.children.length-4)+" more";
  more.onclick=function(){var img=document.getElementById("modalImg");if(img)img.click();};
  thumbs.appendChild(more);}
 /* actions row: Add to cart + heart, order options preserved below */
 var add=document.getElementById("modalAdd"),fav=document.getElementById("modalFav");
 if(add&&fav&&!body.querySelector(".f8-actions")){
  var row=document.createElement("div");row.className="f8-actions";
  var opts=body.querySelector(".order-options");
  if(opts)opts.before(row);else body.appendChild(row);
  add.textContent="🛍  Ajouter au panier";row.appendChild(add);row.appendChild(fav);
  var d=document.createElement("p");d.className="f8-delivery";
  d.textContent="🚚 Livraison offerte à Laâyoune • Paiement à la livraison";row.after(d);}
}
function adornCards(){
 document.querySelectorAll("#catGrid article.card").forEach(function(card){
  var ph=card.querySelector(".ph")||card;
  if(!card.querySelector(".fav-btn")){
   var h=document.createElement("button");h.type="button";h.className="fav-btn";
   h.setAttribute("data-fav",card.getAttribute("data-pid")||"");
   h.setAttribute("aria-label","Favoris");h.setAttribute("aria-pressed","false");
   h.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.6 3.5 7 5.4 5 7.9 5c1.7 0 3.2.9 4.1 2.3C12.9 5.9 14.4 5 16.1 5c2.5 0 4.4 2 4.4 4.6 0 3.6-3.5 6.9-8.5 10.9Z"/></svg>';
   h.onclick=function(e){e.stopPropagation();h.classList.toggle("sel");
    h.setAttribute("aria-pressed",h.classList.contains("sel")?"true":"false");};
   ph.appendChild(h);}
  var bags=card.querySelectorAll(".f9-app-bag");
  bags.forEach(function(b,i){if(i>0)b.remove();});
  var bag=card.querySelector(".f9-app-bag");
  if(!bag){bag=document.createElement("button");bag.type="button";bag.className="f9-app-bag";
   bag.setAttribute("aria-label","Choisir la pointure");bag.title="Choisir la pointure";bag.textContent="🛍";ph.appendChild(bag);}
  if(!bag.dataset.f92){bag.dataset.f92="1";
   bag.onclick=function(e){e.preventDefault();e.stopPropagation();
    var add=card.querySelector("[data-add]"),open=card.querySelector("[data-open]");
    if(add){add.click();return;}
    if(open)open.click();
    /* v9.6: bag = choose size first, made explicit: hint + pulse + focus sizes */
    setTimeout(function(){var w=document.getElementById("modalSizeWrap");if(!w)return;
     if(!w.querySelector(".f9-size-hint")){var h=document.createElement("p");
      h.className="f9-size-hint";h.textContent="Choisissez votre pointure, puis Ajouter au panier";
      w.prepend(h);}
     w.classList.remove("f9-size-pulse");void w.offsetWidth;w.classList.add("f9-size-pulse");
     w.scrollIntoView({behavior:"smooth",block:"center"});
     var first=w.querySelector(".size:not([disabled]),button:not([disabled])");
     if(first)first.focus({preventScroll:true});},380);};}
  card.querySelectorAll(".fav-btn").forEach(function(b,i){if(i>0)b.remove();});
  var heart=card.querySelector(".fav-btn");
  if(heart){
   if(heart.parentElement!==ph)ph.appendChild(heart); /* sibling of image button, never nested/hidden inside it */
   if(!heart.classList.contains("f9-card-heart"))heart.classList.add("f9-card-heart");
   if(heart.hidden)heart.hidden=false;
   /* v9.5: collection.css hides .fav-btn with 2-ID specificity
      (#produits #catGrid .card .fav-btn{display:none!important}), which beat
      the v9.4 overlay selector. Inline !important + higher-specificity CSS
      (see fix9.css v9.5) win. Writes guarded: no observer loop. */
   [["display","grid"],["visibility","visible"],["opacity","1"],
    ["position","absolute"],["top","10px"],["right","10px"],["z-index","20"],
    ["pointer-events","auto"]].forEach(function(kv){
     if(heart.style.getPropertyValue(kv[0])!==kv[1]||
        heart.style.getPropertyPriority(kv[0])!=="important")
      heart.style.setProperty(kv[0],kv[1],"important");});
   if(!heart.querySelector("svg"))heart.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.6 3.5 7 5.4 5 7.9 5c1.7 0 3.2.9 4.1 2.3C12.9 5.9 14.4 5 16.1 5c2.5 0 4.4 2 4.4 4.6 0 3.6-3.5 6.9-8.5 10.9Z"/></svg>';
   if(!heart.getAttribute("aria-label"))heart.setAttribute("aria-label","Favoris");
  }
  /* v9.6: kids cards show their size tranche (24-29 / 30-35), no more
     identical-looking duplicates */
  var body=card.querySelector(".card-body"),szEl=card.querySelector(".v58-sizes");
  if(body&&szEl&&!body.querySelector(".f9-size-range")){
   var nums=(szEl.textContent.match(/\d+/g)||[]).map(Number);
   var nm=(card.getAttribute("data-name")||"")+" "+(body.querySelector("h3")?body.querySelector("h3").textContent:"");
   if(nums.length&&(Math.max.apply(null,nums)<=35||/kids|enfant|teddy|spider|naruto/i.test(nm))){
    var r=document.createElement("div");r.className="f9-size-range";
    r.textContent="Pointures "+Math.min.apply(null,nums)+"–"+Math.max.apply(null,nums);
    var cc=body.querySelector(".f9-color-count"),h3=body.querySelector("h3");
    if(cc)cc.after(r);else if(h3)h3.after(r);else body.appendChild(r);}}
 });}
function dedupe(){
 /* product cards: same product must appear once in the grid */
 var seen={},grid=document.getElementById("catGrid");
 if(grid)Array.prototype.slice.call(grid.querySelectorAll("article.card")).forEach(function(c){
  var key=c.getAttribute("data-pid")||c.getAttribute("data-slug")||
   ((c.getAttribute("data-name")||"")+"|"+((c.querySelector("img")||{}).src||""));
  if(!key)return;
  if(seen[key])c.remove();else seen[key]=1;});
 /* product sheet: only one modal, one of each injected block */
 var modals=document.querySelectorAll("#productModal");
 modals.forEach(function(m,i){if(i>0)m.remove();});
 [".f8-crumb",".f8-brand",".f8-stars",".f8-actions",".f8-delivery",".f9-pager",
  ".f9-heart",".f9-color",".f9-mobile-cats",".f9-disclaimer",".f9-footer-links"]
 .forEach(function(sel){document.querySelectorAll(sel).forEach(function(n,i){
   if(i>0)n.remove();});});
 /* order product list: no duplicate options */
 document.querySelectorAll("select").forEach(function(sel){
  var byText={},byVal={},val=sel.value;
  Array.prototype.slice.call(sel.options).forEach(function(o){
   var t=o.textContent.replace(/\s+/g," ").trim().toLowerCase();
   if(!o.value||!t)return;
   if(byText[t]||byVal[o.value])o.remove(); /* same name+price or same value = duplicate option */
   else{byText[t]=1;byVal[o.value]=1;}});
  if(val)sel.value=val;});
 document.querySelectorAll("datalist").forEach(function(dl){var seen={};
  Array.prototype.slice.call(dl.options).forEach(function(o){
   var k=(o.value||"").toLowerCase();if(k&&seen[k])o.remove();else seen[k]=1;});});
 /* duplicate filter buttons within a group */
 document.querySelectorAll("#produits .f-group").forEach(function(g){var seen={};
  g.querySelectorAll(".f-opt").forEach(function(b){
   var k=Array.prototype.slice.call(b.attributes).filter(function(a){return /^data-.*filter/.test(a.name);})
    .map(function(a){return a.name+"="+a.value;}).join("|")||b.textContent.trim();
   if(seen[k])b.remove();else seen[k]=1;});});
 /* duplicate colour/size chips in product sheet (keep selected) */
 ["#modalColors .color-chip","#modalSizes .size"].forEach(function(sel){var seen={};
  document.querySelectorAll(sel).forEach(function(b){
   var k=b.textContent.replace(/\s+/g," ").trim().toLowerCase();
   if(seen[k]&&!b.classList.contains("sel"))b.remove();
   else if(seen[k]&&seen[k].classList&&!seen[k].classList.contains("sel")){seen[k].remove();seen[k]=b;}
   else seen[k]=b;});});
 /* duplicate gallery thumbnails (same image) */
 var gt=document.getElementById("galThumbs");
 if(gt){var gseen={};Array.prototype.slice.call(gt.children).forEach(function(t){
   var img=t.querySelector("img");if(!img)return;
   var k=(img.getAttribute("src")||"").split("?")[0];
   if(k&&gseen[k])t.remove();else gseen[k]=1;});}
 /* duplicate similar-product cards + duplicate footer/nav links */
 document.querySelectorAll("#similarGrid,#modalSimilar,.similar").forEach(function(box){var seen={};
  box.querySelectorAll("[data-pid],[data-open]").forEach(function(c){
   var k=c.getAttribute("data-pid")||c.getAttribute("data-open");
   var card=c.closest("article")||c;
   if(k&&seen[k]&&card!==seen[k])card.remove();else if(k)seen[k]=card;});});
 document.querySelectorAll("footer,header.nav").forEach(function(box){var seen={};
  box.querySelectorAll("a[href]").forEach(function(a){
   if(a.closest("#mobileMenu"))return; /* v9.7: menu panel links are intentional clones */
   var k=a.getAttribute("href")+"|"+a.textContent.replace(/\s+/g," ").trim().toLowerCase();
   if(a.textContent.trim()&&seen[k])a.remove();else seen[k]=1;});});
 document.querySelectorAll("#catGrid article.card").forEach(function(card){
  card.querySelectorAll(".f9-app-bag").forEach(function(n,i){if(i>0)n.remove();});
  [".card-actions","[data-open]","[data-buy]"].forEach(function(sel){
   card.querySelectorAll(sel).forEach(function(n,i){if(i>0)n.remove();});});});
 /* v9.5: Produits Populaires once, no duplicate pop cards */
 document.querySelectorAll(".f9-app-popular").forEach(function(n,i){if(i>0)n.remove();});
 document.querySelectorAll(".f9-app-pop-row").forEach(function(row){var seen={};
  row.querySelectorAll(".f9-app-pop-card").forEach(function(m){
   var img=m.querySelector("img"),nm=m.querySelector(".n");
   var k=m.getAttribute("data-open")||
    ((nm?nm.textContent.trim().toLowerCase():"")+"|"+(img?(img.getAttribute("src")||"").split("?")[0]:""));
   if(k&&seen[k])m.remove();else if(k)seen[k]=1;});});
 document.querySelectorAll("#catGrid article.card .card-body").forEach(function(body){
  body.querySelectorAll(".f9-color-count,.f9-size-range").forEach(function(n,i,all){});
  [".f9-color-count",".f9-size-range"].forEach(function(sel){body.querySelectorAll(sel).forEach(function(n,i){if(i>0)n.remove();});});});
}

function fix96(){
 /* v9.6 breadcrumb + title follow the active category (catCount scope) */
 var cc=document.getElementById("catCount"),label="Chaussures";
 if(cc){var m=cc.textContent.split("—")[1];if(m){m=m.trim();
  if(m&&!/toutes/i.test(m))label=m;}}
 var crumbB=document.querySelector("#produits .crumb .f9-crumb-cat");
 if(crumbB&&crumbB.textContent!==label)crumbB.textContent=label;
 /* v9.7: visible title is collection.css h1::before "Collection", not
    #heroTitle1 — drive it via data-f9-cat so ENFANTS shows ENFANTS. */
 var title=label==="Chaussures"?"COLLECTION":label.toUpperCase();
 var t1=document.getElementById("heroTitle1");
 if(t1&&t1.textContent.trim()!==title)t1.textContent=title;
 var h1=document.querySelector("main .coll-head h1");
 if(h1){var slug=label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  if(h1.dataset.f9Cat!==slug)h1.dataset.f9Cat=slug;}
 /* v9.6 footer: no duplicate links (same visible text, keep first) */
 document.querySelectorAll("footer").forEach(function(f){var seen={};
  f.querySelectorAll("a[href]").forEach(function(a){
   var k=a.textContent.replace(/\s+/g," ").trim().toLowerCase();
   if(!k)return;
   if(seen[k])a.remove();else seen[k]=1;});});
}
function mobileMenu97(){
 /* v9.7 hamburger: native panel clones had no click handlers (cloneNode drops
    listeners) and dedupe() deleted them as header duplicates, so the button
    opened an empty panel. Rebuild once: panel links trigger the ORIGINAL
    nav link (which has the native category handler), then close. */
 var header=document.querySelector("header.nav");if(!header)return;
 var navIn=header.querySelector(".nav-in"),links=header.querySelector(".nav-links");
 if(!navIn||!links)return;
 var panel=document.getElementById("mobileMenu");
 if(!panel){panel=document.createElement("nav");panel.id="mobileMenu";
  panel.setAttribute("aria-label","Menu mobile");header.appendChild(panel);}
 if(panel.dataset.f97!=="1"||!panel.querySelector("a")){
  panel.dataset.f97="1";panel.innerHTML="";
  var seen={};
  links.querySelectorAll("a").forEach(function(orig){
   var key=(orig.getAttribute("data-tile")||orig.getAttribute("data-audience")||"")+"|"+orig.textContent.trim().toLowerCase();
   if(seen[key])return;seen[key]=1;
   var c=orig.cloneNode(true);c.removeAttribute("id");
   c.classList.add("f9-menu-link");
   c.style.removeProperty("display");
   c.addEventListener("click",function(ev){ev.preventDefault();
    panel.classList.remove("open");
    var b=document.getElementById("mobileMenuBtn");
    if(b){b.setAttribute("aria-expanded","false");b.textContent="☰";}
    orig.click();});
   panel.appendChild(c);});
 }
 var btn=document.getElementById("mobileMenuBtn");
 if(!btn){btn=document.createElement("button");btn.id="mobileMenuBtn";btn.type="button";
  btn.setAttribute("aria-label","Menu");btn.setAttribute("aria-expanded","false");
  btn.textContent="☰";navIn.insertBefore(btn,navIn.firstChild);}
 if(btn.dataset.f97!=="1"){
  /* clone-replace strips the native toggle so ours is the only handler */
  var fresh=btn.cloneNode(true);fresh.dataset.f97="1";
  fresh.setAttribute("aria-controls","mobileMenu");
  btn.replaceWith(fresh);btn=fresh;
  btn.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();
   var open=panel.classList.toggle("open");
   btn.setAttribute("aria-expanded",open?"true":"false");
   btn.textContent=open?"✕":"☰";});
 }
 if(!document.documentElement.dataset.f97menu){
  document.documentElement.dataset.f97menu="1";
  document.addEventListener("click",function(ev){
   var p=document.getElementById("mobileMenu");
   if(!p||!p.classList.contains("open"))return;
   if(ev.target.closest&&ev.target.closest("#mobileMenu,#mobileMenuBtn"))return;
   p.classList.remove("open");
   var b=document.getElementById("mobileMenuBtn");
   if(b){b.setAttribute("aria-expanded","false");b.textContent="☰";}});
  document.addEventListener("keydown",function(ev){
   if(ev.key!=="Escape")return;
   var p=document.getElementById("mobileMenu");
   if(p)p.classList.remove("open");
   var b=document.getElementById("mobileMenuBtn");
   if(b){b.setAttribute("aria-expanded","false");b.textContent="☰";}});
 }
}
function run(){dedupe();productPage();rename(document.body);killEnglishFaq();lazy();cleanup();colorFilter();footer();exactBrief();adornCards();pruneEmptyFilters();fix96();mobileMenu97();dedupe();watchGrid();
 if(desiredSort){var ss=document.getElementById("sortSel");
  if(ss&&ss.value!==desiredSort){ss.value=desiredSort;ss.dispatchEvent(new Event("change",{bubbles:true}));}}
 applyPage();scheduleApply(900);document.body.classList.add("f9-ready");}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
/* v9.3 observer-loop fix: debounce (setTimeout, not queueMicrotask), disconnect while
   applying so our own DOM writes cannot retrigger us, ignore our own injected UI
   (countdown ticks every second inside .f9-app), and back off if external rerenders
   keep firing. Previously queueMicrotask + an unconditional textContent write in
   cleanup() looped forever and froze the page. */
var f93Applying=false,f93Timer=null,f93RunTimes=[];
function f93IgnoredNode(n){
 if(!n)return true;
 if(n.nodeType===3)n=n.parentElement;
 if(!n||n.nodeType!==1)return true;
 return !!(n.closest&&n.closest(".f9-app,.f9-app-bottomnav,.f9-pager,.f9-disclaimer,.f9-footer-links"));
}
function f93Relevant(records){
 return records.some(function(r){
  if(f93IgnoredNode(r.target))return false;
  var nodes=Array.prototype.slice.call(r.addedNodes).concat(Array.prototype.slice.call(r.removedNodes));
  if(nodes.length&&nodes.every(f93IgnoredNode))return false;
  return true;});
}
var f93Observer=new MutationObserver(function(records){
 if(f93Applying||!f93Relevant(records))return;
 clearTimeout(f93Timer); /* debounce: coalesce rerender bursts into one run */
 var now=Date.now();
 f93RunTimes=f93RunTimes.filter(function(t){return now-t<5000;});
 var delay=f93RunTimes.length>10?1500:300; /* circuit-breaker backoff */
 f93Timer=setTimeout(function(){
  if(f93Applying)return;
  f93Applying=true;f93RunTimes.push(Date.now());
  f93Observer.disconnect(); /* guard: our own mutations are not observed */
  try{dedupe();rename(document.body);killEnglishFaq();lazy();cleanup();colorFilter();exactBrief();productPage();adornCards();pruneEmptyFilters();fix96();mobileMenu97();sortCards();dedupe();}
  catch(e){if(window.console)console.warn("fix9 observer",e);}
  finally{
   f93Observer.takeRecords(); /* drain anything queued */
   f93Applying=false;
   f93Observer.observe(document.body,{childList:true,subtree:true});
  }
 },delay);
});
f93Observer.observe(document.body,{childList:true,subtree:true});
function watchGrid(){var grid=document.getElementById("catGrid");
 if(!grid||gridObs)return;
 gridObs=new MutationObserver(function(){clearTimeout(gridTimer);
  gridTimer=setTimeout(function(){colorFilter();applyPage();},250); /* v9.3 debounce */});
 gridObs.observe(grid,{childList:true});}
document.addEventListener("click",function(e){
 if(e.target.closest("#resetFilters,.f9-reset,#wsFReset")){setDesiredSort("");sortSig="";
  /* v10.1 favoris reset: native reset must also leave favorites-only
     mode and clear colour, heart, bottom-nav and sidebar states */
  color="all";page=1;shown=PAGE;resetExpand();setFav(false);
  var cs=document.querySelector(".f9-color select");if(cs)cs.value="all";
  setTimeout(applyPage,400);}
 if(e.target.closest(".f9-pager,.f9-color,#loadMoreBtn"))return;
 if(e.target.closest("#produits .toolbar,#produits .chips,#produits aside,#resetFilters")){
  page=1;shown=PAGE;resetExpand();setTimeout(applyPage,400);}});
document.addEventListener("input",function(e){
 if(e.target.id==="catSearch"){page=1;shown=PAGE;resetExpand();setTimeout(applyPage,450);}});
document.addEventListener("change",function(e){
 if(/^(sortSel|mPriceSel|mSizeSel|wsFCouleur|wsFPointure|wsFRemise)$/.test(e.target.id||"")){
  page=1;shown=PAGE;resetExpand();
  if(e.target.id==="sortSel"){sortSig="";setDesiredSort(e.target.value==="featured"?"":e.target.value);
   setTimeout(applyPage,120);scheduleApply(700);setTimeout(applyPage,1600);} /* survive native/tidy stabilisation rerenders */
  else setTimeout(applyPage,400);}});
watchGrid();setTimeout(watchGrid,800);
})();
/* ===== v9 mobile app design (e-Ville reference) ===== */
(function(){
"use strict";
function el(html){var d=document.createElement("div");d.innerHTML=html;return d.firstElementChild;}
function cardData(c){var img=c.querySelector("img"),h=c.querySelector("h3"),p=c.querySelector(".card-price .p")||c.querySelector(".price,.card-price,[class*=price]"),o=c.querySelector("[data-open]");
 var price=p?p.textContent.replace(/\s+/g," ").trim().replace(/(\d)\s*DH\b/g,"$1 DH"):"";
 var m=price.match(/\d[\d ]*DH/);if(m)price=m[0]; /* v9.5: current price only, no old-price/delivery text glued on */
 return {img:img?img.src:"",name:h?h.textContent.trim():"",price:price,open:o?o.getAttribute("data-open"):""};}
function openProduct(id){var b=document.querySelector('#catGrid [data-open="'+id+'"]');if(b)b.click();}
var slideIdx=0,slideTimer=null;
function buildApp(){
 var sec=document.getElementById("produits");if(!sec||document.querySelector(".f9-app"))return;
 var cards=Array.prototype.slice.call(document.querySelectorAll("#catGrid article.card"));
 if(cards.length<3)return; /* wait for catalogue render, observer retries */
 var heroes=cards.filter(function(c){return /mind sport|platform charms|nouvelle/i.test(c.textContent);}).slice(0,4);
 if(heroes.length<2)heroes=cards.slice(0,4);
 var app=el('<div class="f9-app"></div>');
 /* search */
 var search=el('<div class="f9-app-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Rechercher un produit..." aria-label="Rechercher un produit"><button type="button" class="f9-app-filter" aria-label="Filtres">⚙</button></div>');
 search.querySelector("input").addEventListener("input",function(e){
  var cs=document.getElementById("catSearch");if(!cs)return;
  cs.value=e.target.value;cs.dispatchEvent(new Event("input",{bubbles:true}));});
 search.querySelector(".f9-app-filter").onclick=function(){
  var f=document.querySelector("#produits aside.filters");
  if(f){f.classList.toggle("f9-app-filters-open");f.scrollIntoView({behavior:"smooth"});}};
 app.appendChild(search);
 /* hero slider, real products */
 var hero=el('<div class="f9-app-hero"></div>');
 heroes.forEach(function(c,i){var d=cardData(c);
  var s=el('<div class="f9-app-slide'+(i===0?" on":"")+'"><div class="f9-app-hero-txt"><h2></h2><p>Livraison offerte à Laâyoune • Paiement à la livraison</p><button type="button">Commander</button></div><img alt=""><span class="f9-app-arrow">→</span></div>');
  s.querySelector("h2").textContent=d.name;s.querySelector("img").src=d.img;
  s.querySelector("button").onclick=function(){var b=document.querySelector('#catGrid [data-buy="'+d.open+'"]');if(b)b.click();else openProduct(d.open);};
  s.querySelector(".f9-app-arrow").onclick=function(){showSlide(slideIdx+1);};
  hero.appendChild(s);});
 var dots=el('<div class="f9-app-dots"></div>');
 heroes.forEach(function(c,i){var b=document.createElement("button");b.type="button";
  b.setAttribute("aria-label","Produit "+(i+1));if(i===0)b.className="on";
  b.onclick=function(){showSlide(i);};dots.appendChild(b);});
 function showSlide(i){var slides=hero.querySelectorAll(".f9-app-slide");
  slideIdx=(i+slides.length)%slides.length;
  slides.forEach(function(s,j){s.classList.toggle("on",j===slideIdx);});
  dots.querySelectorAll("button").forEach(function(b,j){b.classList.toggle("on",j===slideIdx);});
  clearInterval(slideTimer);slideTimer=setInterval(function(){showSlide(slideIdx+1);},5000);}
 slideTimer=setInterval(function(){showSlide(slideIdx+1);},5000);
 app.appendChild(hero);app.appendChild(dots);
 /* categories, real filters */
 var cats=[["👨","Homme","audience","homme"],["👩","Femme","audience","femme"],["🧒","Enfants","audience","enfants"]]; /* v11: only these three */
 var catSec=el('<div class="f9-app-sec" id="f9AppCats"><div class="f9-app-sec-head"><h3>Catégories</h3><button type="button" class="f9-app-all">Tout voir</button></div><div class="f9-app-cats"></div></div>');
 var row=catSec.querySelector(".f9-app-cats");
 cats.forEach(function(c){var b=el('<button type="button" class="f9-app-cat"><span class="f9-app-cat-ico">'+c[0]+'</span><span>'+c[1]+'</span></button>');
  b.onclick=function(){row.querySelectorAll(".f9-app-cat").forEach(function(x){x.classList.remove("sel");});
   b.classList.add("sel");
   var t=document.querySelector('header.nav [data-'+c[2]+'="'+c[3]+'"]')||document.querySelector('[data-'+c[2]+'="'+c[3]+'"]');
   if(t)t.click();
   var g=document.getElementById("catGrid");if(g)g.scrollIntoView({behavior:"smooth"});};
  row.appendChild(b);});
 catSec.querySelector(".f9-app-all").onclick=function(){
  var t=document.getElementById("navCatalogue");if(t)t.click();};
 app.appendChild(catSec);
 /* deal of the day + countdown to midnight */
 var deal=el('<div class="f9-app-sec-head f9-app-deal"><h3>Offre du Jour</h3><span class="f9-app-timer" aria-label="Temps restant">-- : -- : --</span><button type="button" class="f9-app-all">Tout voir</button></div>');
 deal.querySelector(".f9-app-all").onclick=function(){var t=document.getElementById("navCatalogue");if(t)t.click();};
 app.appendChild(deal);
 function tick(){var now=new Date(),end=new Date(now);end.setHours(24,0,0,0);
  var s=Math.max(0,Math.floor((end-now)/1000));
  var p=function(n){return (n<10?"0":"")+n;};
  var t=deal.querySelector(".f9-app-timer");
  if(t)t.textContent=p(Math.floor(s/3600))+" : "+p(Math.floor(s%3600/60))+" : "+p(s%60);}
 tick();setInterval(tick,1000);
 var shop=sec.querySelector(".shop");
 if(shop)shop.before(app);else sec.querySelector(".wrap").appendChild(app);
 /* popular strip, real products, click opens sheet */
 if(!document.querySelector(".f9-app-popular")){
  var pop=el('<div class="f9-app-sec f9-app-popular"><div class="f9-app-sec-head"><h3>Produits Populaires</h3><button type="button" class="f9-app-all">Tout voir</button></div><div class="f9-app-pop-row"></div></div>');
  var prow=pop.querySelector(".f9-app-pop-row");
  var popSeen={},popCards=[];
  cards.forEach(function(c){if(popCards.length>=8)return;var d=cardData(c);
   var base=d.name.split("—")[0].trim().toLowerCase(); /* one colour per model: no near-duplicates */
   var k=d.open+"|"+base+"|"+(d.img||"").split("?")[0];
   if(!d.open||popSeen[d.open]||popSeen[base]||popSeen[k])return;
   popSeen[d.open]=1;popSeen[base]=1;popSeen[k]=1;popCards.push(d);});
  popCards.forEach(function(d){
   var m=el('<button type="button" class="f9-app-pop-card"><img alt=""><span class="n"></span><span class="p"></span></button>');
   m.setAttribute("data-open",d.open);
   m.querySelector("img").src=d.img;m.querySelector(".n").textContent=d.name;
   m.querySelector(".p").textContent=d.price;
   m.onclick=function(){openProduct(d.open);};prow.appendChild(m);});
  pop.querySelector(".f9-app-all").onclick=function(){var t=document.getElementById("navCatalogue");if(t)t.click();};
  var pager=document.querySelector(".f9-pager");
  if(pager)pager.after(pop);else if(shop)shop.after(pop);}
 /* bottom nav mobile */
 if(!document.querySelector(".f9-app-bottomnav")){
  var nav=el('<nav class="f9-app-bottomnav" aria-label="Navigation mobile">'+
   '<button type="button" data-act="home" class="on"><span>⌂</span>Home</button>'+
   '<button type="button" data-act="cats"><span>▦</span>Catégories</button>'+
   '<button type="button" data-act="fav"><span>♡</span>Favoris</button>'+
   '<button type="button" data-act="orders"><span>🛍</span>Commandes</button>'+
   '<button type="button" data-act="account"><span>👤</span>Compte</button></nav>');
  nav.querySelectorAll("button").forEach(function(b){b.onclick=function(){
   nav.querySelectorAll("button").forEach(function(x){x.classList.remove("on");});b.classList.add("on");
   var a=b.dataset.act;
   if(a==="home")window.scrollTo({top:0,behavior:"smooth"});
   else if(a==="cats"){var c=document.getElementById("f9AppCats");if(c)c.scrollIntoView({behavior:"smooth"});}
   else if(a==="fav"){if(window.__f9SetFav)window.__f9SetFav(true);else{var h=document.querySelector(".f9-heart");if(h)h.click();}var sec=document.getElementById("produits");if(sec)sec.scrollIntoView({behavior:"smooth"});}
   else if(a==="orders"){var cf=document.getElementById("cartFab");if(cf)cf.click();}
   else if(a==="account"){var af=document.getElementById("accountFab");if(af)af.click();}};});
  document.body.appendChild(nav);}

 /* bag button removed v9.1: COMMANDER is the single order button */
}
var tries=0;var iv=setInterval(function(){buildApp();
 if(document.querySelector(".f9-app")||++tries>20)clearInterval(iv);},600);
new MutationObserver(function(){if(!document.querySelector(".f9-app"))buildApp();})
 .observe(document.body,{childList:true});
})();

/* ===== v9.2 persistent mobile bottom nav ===== */
(function(){
"use strict";
function ensure(){
 if(document.querySelector(".f9-app-bottomnav"))return;
 var nav=document.createElement("nav");nav.className="f9-app-bottomnav";
 nav.setAttribute("aria-label","Navigation mobile");
 nav.innerHTML='<button type="button" data-act="home" class="on"><span>⌂</span>Home</button>'+
  '<button type="button" data-act="cats"><span>▦</span>Catégories</button>'+
  '<button type="button" data-act="fav"><span>♡</span>Favoris</button>'+
  '<button type="button" data-act="orders"><span>🛍</span>Commandes</button>'+
  '<button type="button" data-act="account"><span>👤</span>Compte</button>';
 nav.querySelectorAll("button").forEach(function(b){b.onclick=function(){
  nav.querySelectorAll("button").forEach(function(x){x.classList.remove("on");});b.classList.add("on");
  var a=b.dataset.act;
  if(a==="home")window.scrollTo({top:0,behavior:"smooth"});
  else if(a==="cats"){var c=document.getElementById("f9AppCats")||document.getElementById("produits");if(c)c.scrollIntoView({behavior:"smooth"});}
  else if(a==="fav"){if(window.__f9SetFav)window.__f9SetFav(true);else{var h=document.querySelector(".f9-heart");if(h)h.click();}var sec=document.getElementById("produits");if(sec)sec.scrollIntoView({behavior:"smooth"});}
  else if(a==="orders"){var cf=document.getElementById("cartFab");if(cf)cf.click();}
  else if(a==="account"){var af=document.getElementById("accountFab");if(af)af.click();}};});
 document.body.appendChild(nav);}
ensure();
new MutationObserver(function(){ensure();}).observe(document.body,{childList:true});
setInterval(ensure,1500);
})();

/* ===== v9.8 simple card flow: image = product, COMMANDER = order,
   close = back to the exact same scroll position =====
   Why the page jumped down after COMMANDER: the order form is moved
   into the sheet, so the page gets shorter and the scroll collapses;
   only the product ✕ restored scroll, other close paths did not.
   Fix: remember scrollY before opening, restore it on ANY close. */
(function(){
"use strict";
try{if("scrollRestoration" in history)history.scrollRestoration="manual";}catch(e){}
var savedY=null,wasOpen=false,restoreTimers=[];
function modal(){return document.getElementById("productModal");}
function sheet(){return document.getElementById("orderSheet");}
function isOpen(){
 var m=modal(),s=sheet();
 return !!((m&&m.classList.contains("open"))||(s&&!s.hidden));}
function restore(){
 if(savedY===null)return;
 var y=savedY;
 restoreTimers.forEach(clearTimeout);restoreTimers=[];
 [0,60,180,420].forEach(function(t){
  restoreTimers.push(setTimeout(function(){
   if(isOpen())return; /* reopened meanwhile: keep new position */
   if(document.activeElement&&document.activeElement.blur)
    try{document.activeElement.blur();}catch(e){}
   document.body.style.overflow="";
   window.scrollTo(0,y);
  },t));});
 restoreTimers.push(setTimeout(function(){savedY=null;},600));}
function onChange(){
 var open=isOpen();
 if(open&&!wasOpen&&savedY===null)savedY=window.pageYOffset;
 if(!open&&wasOpen){
  /* closed: clean product hash without scrolling, then go back */
  if(/^#produit\//.test(location.hash)){
   try{history.replaceState(null,"",location.pathname+location.search+"#produits");}catch(e){}}
  restore();}
 wasOpen=open;}
/* remember position BEFORE native handlers open modal/sheet.
   Clicks inside an already-open modal (Commander/WhatsApp there)
   keep the original catalogue position. */
document.addEventListener("click",function(e){
 if(isOpen())return;
 var t=e.target;
 if(t.closest&&t.closest("[data-open],[data-nc-open],[data-buy],.f9-app-bag"))
  savedY=window.pageYOffset;
},true);
function watch(){
 var m=modal(),s=sheet();
 if(m)new MutationObserver(onChange).observe(m,{attributes:true,attributeFilter:["class"]});
 if(s)new MutationObserver(onChange).observe(s,{attributes:true,attributeFilter:["hidden"]});
 wasOpen=isOpen();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",watch);
else watch();
})();

/* ===== v10 dashboard design (OPULENT reference, real data only) ===== */
(function(){
"use strict";
function el(h){var d=document.createElement("div");d.innerHTML=h;return d.firstElementChild;}
function cards(){return Array.prototype.slice.call(document.querySelectorAll("#catGrid article.card"));}
function price(c){var p=c.querySelector(".card-price .p");var m=p?p.textContent.replace(/\s/g,"").match(/\d+/):null;return m?+m[0]:0;}
function data(c){var img=c.querySelector("img"),h=c.querySelector("h3"),o=c.querySelector("[data-open]"),old=c.querySelector(".card-price .old,.card-price s,.card-price del");
 return {img:img?img.src:"",name:h?h.textContent.trim():"",price:price(c),old:old?old.textContent.replace(/\s+/g," ").trim():"",open:o?o.getAttribute("data-open"):""};}
function clickId(id){var e=document.getElementById(id);if(e)e.click();}
function build(){
 if(document.querySelector(".f10-dash"))return;
 var sec=document.getElementById("produits");if(!sec)return;
 var cs=cards();if(cs.length<3)return;
 /* sidebar desktop */
 var side=el('<aside class="f10-side" aria-label="Menu"><div class="f10-side-top"><strong>WANTED<br>STYLE</strong><button type="button" class="f10-collapse" aria-label="Réduire le menu">«</button></div>'+
 '<div class="f10-side-search"><input type="search" placeholder="Search" aria-label="Rechercher"></div><nav>'+
 '<button type="button" data-a="home">⌂ Accueil</button><button type="button" data-a="cat" class="on">▦ Catalogue</button>'+
 '<button type="button" data-a="orders">🛍 Commandes</button><button type="button" data-a="fav">♡ Favoris</button>'+
 '<button type="button" data-a="account">👤 Compte</button><a href="https://wa.me/212708787459" target="_blank" rel="noopener">💬 WhatsApp</a>'+
 '<button type="button" data-a="help">? Aide</button></nav>'+
 '<div class="f10-side-user"><span class="f10-ava">WS</span><span><b>WANTED STYLE</b><small>0708787459</small></span></div></aside>');
 side.querySelector(".f10-collapse").onclick=function(){document.body.classList.toggle("f10-collapsed");};
 side.querySelector("input").addEventListener("input",function(e){var i=document.getElementById("catSearch");if(i){i.value=e.target.value;i.dispatchEvent(new Event("input",{bubbles:true}));}});
 side.querySelectorAll("nav button").forEach(function(b){b.onclick=function(){
  side.querySelectorAll("nav button").forEach(function(x){x.classList.remove("on");});b.classList.add("on");
  var a=b.dataset.a;
  if(a==="home")window.scrollTo({top:0,behavior:"smooth"});
  else if(a==="cat"){clickId("navCatalogue");sec.scrollIntoView({behavior:"smooth"});}
  else if(a==="orders")clickId("cartFab");
  else if(a==="fav"){if(window.__f9SetFav)window.__f9SetFav(true);else{var h=document.querySelector(".f9-heart");if(h)h.click();}var sec=document.getElementById("produits");if(sec)sec.scrollIntoView({behavior:"smooth"});}
  else if(a==="account")clickId("accountFab");
  else if(a==="help"){var f=document.querySelector("footer");if(f)f.scrollIntoView({behavior:"smooth"});}};});
 document.body.appendChild(side);document.body.classList.add("f10-on");
 /* dashboard */
 var dash=el('<section class="f10-dash" aria-label="Tableau de bord">'+
 '<div class="f10-welcome"><div><h2>Bienvenue chez WANTED STYLE</h2><p>Livraison offerte à Laâyoune • Paiement à la livraison</p></div>'+
 '<div class="f10-welcome-r"><span class="f10-ava">WS</span><button type="button" class="f10-cart" aria-label="Panier">🛍<b class="f10-cart-n">0</b></button>'+
 '<button type="button" class="f10-order">Commander</button></div></div>'+
 '<div class="f10-grid"><div class="f10-stats">'+
 '<div class="f10-card f10-stat"><span class="f10-ico g">▦</span><div><small>Produits</small><b class="f10-n-products">–</b></div><span class="f10-mini"><i style="height:40%"></i><i style="height:70%"></i><i style="height:55%"></i><i style="height:90%"></i></span></div>'+
 '<div class="f10-card f10-stat"><span class="f10-ico r">♡</span><div><small>Favoris</small><b class="f10-n-fav">0</b></div><span class="f10-mini"><i style="height:60%"></i><i style="height:35%"></i><i style="height:80%"></i><i style="height:50%"></i></span></div>'+
 '<div class="f10-card f10-stat"><span class="f10-ico o">🛍</span><div><small>Panier</small><b class="f10-n-cart">0</b></div><span class="f10-mini"><i style="height:30%"></i><i style="height:55%"></i><i style="height:45%"></i><i style="height:75%"></i></span></div></div>'+
 '<div class="f10-card f10-chart"><div class="f10-chart-head"><h3>Catalogue</h3><div class="f10-tabs"><button type="button" data-t="models" class="on">Modèles</button><button type="button" data-t="prices">Prix</button></div></div>'+
 '<div class="f10-chart-nums"><span><small>Produits affichés</small><b class="f10-n-shown">–</b></span><span><small>Prix dès</small><b class="f10-n-min">–</b></span><span><small>Prix max</small><b class="f10-n-max">–</b></span></div>'+
 '<div class="f10-bars"></div></div></div>'+
 '<div class="f10-grid2"><div class="f10-pop"><div class="f10-sec-head"><h3>Produits Populaires</h3><select class="f10-sort" aria-label="Trier"><option value="">Trier : Populaire</option><option value="price-asc">Prix croissant</option><option value="price-desc">Prix décroissant</option></select></div><div class="f10-pop-row"></div></div>'+
 '<div class="f10-card f10-orders"><div class="f10-sec-head"><h3>Commander</h3></div>'+
 '<a class="f10-orow" href="https://wa.me/212708787459" target="_blank" rel="noopener"><span class="f10-ava">WA</span><span><b>WhatsApp</b><small>0708787459 • Réponse rapide</small></span><span>›</span></a>'+
 '<a class="f10-orow" href="https://www.instagram.com/wantedstore.ma" target="_blank" rel="noopener"><span class="f10-ava">IG</span><span><b>Instagram</b><small>@wantedstore.ma</small></span><span>›</span></a>'+
 '<button type="button" class="f10-orow f10-myorders"><span class="f10-ava">🛍</span><span><b>Mes commandes</b><small>Voir mon panier et commander</small></span><span>›</span></button></div></div></section>');
 dash.querySelector(".f10-order").onclick=function(){sec.scrollIntoView({behavior:"smooth"});var g=document.getElementById("catGrid");if(g)setTimeout(function(){g.scrollIntoView({behavior:"smooth"});},300);};
 dash.querySelector(".f10-cart").onclick=function(){clickId("cartFab");};
 dash.querySelector(".f10-myorders").onclick=function(){clickId("cartFab");};
 dash.querySelector(".f10-sort").onchange=function(e){var s=document.getElementById("sortSel");if(s&&e.target.value){s.value=e.target.value;s.dispatchEvent(new Event("change",{bubbles:true}));}};
 /* popular: 3 unique real models */
 var seen={},pop=[];
 cs.forEach(function(c){if(pop.length>=3)return;var d=data(c);var base=d.name.split("—")[0].trim().toLowerCase();
  if(!d.open||seen[base])return;seen[base]=1;pop.push(d);});
 var prow=dash.querySelector(".f10-pop-row");
 pop.forEach(function(d){
  var disc=d.old&&parseInt(d.old.replace(/\D/g,""))>d.price?Math.round((1-d.price/parseInt(d.old.replace(/\D/g,"")))*100):0;
  var m=el('<div class="f10-card f10-pop-card">'+(disc?'<span class="f10-badge">-'+disc+'%</span>':"")+'<button type="button" class="f10-pop-img"><img alt=""></button><b class="n"></b><div class="f10-pop-foot"><span class="p"></span><button type="button" class="f10-blue-bag" aria-label="Choisir la pointure">🛍</button></div></div>');
  m.querySelector("img").src=d.img;m.querySelector(".n").textContent=d.name;
  m.querySelector(".p").textContent=d.price+" DH"+(d.old?"  "+d.old:"");
  function open(){var b=document.querySelector('#catGrid [data-open="'+d.open+'"]');if(b)b.click();}
  m.querySelector(".f10-pop-img").onclick=open;m.querySelector(".f10-blue-bag").onclick=open;
  prow.appendChild(m);});
 /* chart real counts */
 function bars(mode){
  var groups={};
  if(mode==="prices"){cs.forEach(function(c){var p=price(c);var k=p<130?"<130":p<160?"130–159":p<200?"160–199":"200+";groups[k]=(groups[k]||0)+1;});}
  else cs.forEach(function(c){var n=(c.querySelector("h3")||{}).textContent||"";var k=/mind/i.test(n)?"Mind":/platform/i.test(n)?"Platform":/classic/i.test(n)?"Classic":/kids|enfant/i.test(n)?"Kids":/portefeuille/i.test(n)?"Portefeuilles":"Autres";groups[k]=(groups[k]||0)+1;});
  var keys=Object.keys(groups),max=Math.max.apply(null,keys.map(function(k){return groups[k];}).concat([1]));
  var box=dash.querySelector(".f10-bars");box.innerHTML="";
  keys.forEach(function(k,i){var b=el('<div class="f10-bar"><span class="f10-bar-v"></span><i></i><small></small></div>');
   b.querySelector("i").style.height=Math.max(12,Math.round(groups[k]/max*100))+"%";
   if(groups[k]===max)b.classList.add("on");
   b.querySelector(".f10-bar-v").textContent=groups[k];b.querySelector("small").textContent=k;box.appendChild(b);});}
 bars("models");
 dash.querySelectorAll(".f10-tabs button").forEach(function(b){b.onclick=function(){
  dash.querySelectorAll(".f10-tabs button").forEach(function(x){x.classList.remove("on");});b.classList.add("on");bars(b.dataset.t);};});
 /* real numbers, refreshed */
 function nums(){
  var cc=document.getElementById("catCount");var m=cc?cc.textContent.match(/\d+/):null;
  var shown=m?m[0]:cs.length;
  var prices=cs.map(price).filter(function(p){return p>0;});
  var fav=document.querySelectorAll("#catGrid .fav-btn.sel").length;
  var badge=document.querySelector("#cartFab .cart-count,#cartFab b,#cartFab span");
  var cartN=badge?(badge.textContent.match(/\d+/)||["0"])[0]:"0";
  function set(sel,v){var e=dash.querySelector(sel);if(e&&e.textContent!==String(v))e.textContent=v;}
  set(".f10-n-products",shown);set(".f10-n-shown",shown);set(".f10-n-fav",fav);
  set(".f10-n-cart",cartN);set(".f10-cart-n",cartN);
  if(prices.length){set(".f10-n-min",Math.min.apply(null,prices)+" DH");set(".f10-n-max",Math.max.apply(null,prices)+" DH");}}
 nums();setInterval(nums,2000);
 var app=sec.querySelector(".f9-app"),shop=sec.querySelector(".shop");
 if(app)app.after(dash);else if(shop)shop.before(dash);
 var oldPop=document.querySelector(".f9-app-popular");if(oldPop)oldPop.style.display="none";
}
var tries=0,iv=setInterval(function(){build();if(document.querySelector(".f10-dash")||++tries>25)clearInterval(iv);},600);
})();

/* ===== v12 one-line categories, no duplicate filters, favoris explicit =====
   Categories: Tout / Homme / Femme / Enfants / Portefeuilles, ONE line,
   horizontal scroll on phone (never wraps into 3 rows of pills).
   Filters: ONE system per screen — phone/tablet: toolbar selects
   Prix + Pointure + Couleur + Trier (sidebar hidden); desktop: sidebar
   Taille + Couleur + Prix (toolbar selects hidden). Couleur select is
   moved between the two, never duplicated.
   Favoris: explicit ON from Favoris buttons, OFF from Home/category/
   reset (see setFav in main IIFE) — no more inverted toggle. */
(function(){
"use strict";
var KEEP=["tout","homme","femme","enfants","portefeuilles"];
function hide(n){if(n.style.getPropertyValue("display")!=="none")n.style.setProperty("display","none","important");}
function simplify(){
 var bar=document.getElementById("v70Cats");
 if(bar){
  bar.querySelectorAll("button[data-v70cat]").forEach(function(b){
   if(KEEP.indexOf(b.getAttribute("data-v70cat"))<0)hide(b);
   else if(b.style.getPropertyValue("display")==="none")b.style.removeProperty("display");});
  /* DOM order = Tout Homme Femme Enfants Portefeuilles (guarded) */
  var want=KEEP.map(function(k){return bar.querySelector('button[data-v70cat="'+k+'"]');}).filter(Boolean);
  var cur=Array.prototype.slice.call(bar.querySelectorAll("button[data-v70cat]"))
   .filter(function(b){return KEEP.indexOf(b.getAttribute("data-v70cat"))>-1;});
  if(want.length&&want.some(function(b,i){return cur[i]!==b;}))
   want.forEach(function(b){bar.appendChild(b);});
 }
 /* duplicate category blocks: circles + HOMME/FEMME ACHETER cards */
 document.querySelectorAll("#f9AppCats,.f9-mobile-cats").forEach(hide);
 /* short filter titles only */
 document.querySelectorAll("#produits aside.filters .f-title").forEach(function(t){
  if(/ACHETER PAR PRIX/.test(t.textContent)&&t.dataset.v12!=="1"){
   t.dataset.v12="1";t.innerHTML="PRIX <i>⌄</i>";}});
 placeColor();
}
function placeColor(){
 var wrap=document.querySelector(".f9-color");if(!wrap)return;
 var mobile=true; /* v13: colour select lives in toolbar, sidebar pills removed */
 var mf=document.querySelector("#produits .toolbar .m-filters");
 var aside=document.querySelector("#produits .shop>aside.filters");
 if(mobile&&mf&&wrap.parentElement!==mf){
  wrap.classList.add("v12-color-in-toolbar");
  var lab=wrap.querySelector(".f-title");
  if(lab)lab.innerHTML="Couleur";
  mf.appendChild(wrap);
 }else if(!mobile&&aside&&wrap.parentElement!==aside){
  wrap.classList.remove("v12-color-in-toolbar");
  var lab2=wrap.querySelector(".f-title");
  if(lab2)lab2.innerHTML="COULEUR <i>⌄</i>";
  aside.appendChild(wrap);
 }
}
function exitFav(){if(window.__f9SetFav)window.__f9SetFav(false);}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 /* leaving Favoris via Home / logo / catalogue / category / Tout voir */
 if(t.closest('.f9-app-bottomnav button[data-act="home"],.f9-app-bottomnav button[data-act="cats"],.f10-side [data-a="home"],.f10-side [data-a="cat"],header.nav .logo,#navCatalogue,.f9-app-all,#v70Cats button')){
  var wasFav=window.__f9FavOn&&window.__f9FavOn();
  exitFav();
  if(wasFav&&t.closest('.f9-app-bottomnav button[data-act="home"],header.nav .logo'))
   setTimeout(function(){window.scrollTo({top:0,behavior:"smooth"});},60);}
 /* bottom-nav Catégories scrolls to the one-line category bar
    (the old circles section is hidden as a duplicate) */
 var cats=t.closest('.f9-app-bottomnav button[data-act="cats"]');
 if(cats){
  e.stopPropagation();
  var nav=cats.closest(".f9-app-bottomnav");
  if(nav)nav.querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===cats);});
  var bar=document.getElementById("v70Cats")||document.getElementById("produits");
  if(bar)bar.scrollIntoView({behavior:"smooth",block:"start"});}
 /* header search icon focuses the ONE visible search, no duplicate bar */
 var sIcon=t.closest('header.nav .nav-icons a[aria-label*="Rechercher"]');
 if(sIcon){
  e.preventDefault();e.stopPropagation();
  var inp=(window.innerWidth>1024&&document.querySelector(".f10-side-search input"))
   ||document.querySelector(".f9-app-search input");
  if(inp){inp.scrollIntoView({behavior:"smooth",block:"center"});
   setTimeout(function(){inp.focus();},350);}}
},true);
window.addEventListener("resize",placeColor);
simplify();setInterval(simplify,1000);
})();

/* ===== v14 favoris bulletproof + professional clean =====
   Root cause: filtering relied only on applyPage(), which early-returns
   while expanding the native catalogue (loadMore clicks + rerenders), so
   Favoris showed the whole catalogue. Fix: body.f14-fav-only CSS hides
   every card not marked .f14-is-fav immediately; marking is by product id,
   persisted in localStorage and re-synced from red hearts, so rerenders,
   category changes and reloads cannot lose favorites. Sidebar/bottom-nav
   Favoris clicks are intercepted in capture phase: always ON, once. */
(function(){
"use strict";
var KEY="ws_fav_ids_v14";
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"[]");}catch(e){return[];}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
var favIds=load();
function pid(c){var b=c.querySelector("[data-fav]");return c.getAttribute("data-pid")||(b?b.getAttribute("data-fav"):"")||"";}
function session(){try{var c=JSON.parse(localStorage.getItem("ws_client_session_v1")||"null");
 var u=c&&(c.client||c.profile||c);return u&&(u.id||u.email||u.phone)?u:null;}catch(e){return null;}}
function paintHeart(h,on){if(!h)return;
 if(h.classList.contains("sel")!==on)h.classList.toggle("sel",on);
 if(h.getAttribute("aria-pressed")!==(on?"true":"false"))h.setAttribute("aria-pressed",on?"true":"false");}
function toast22(msg){var t=document.getElementById("toast");if(!t)return;
 t.textContent=msg;t.classList.add("show");
 clearTimeout(t.__f22);t.__f22=setTimeout(function(){t.classList.remove("show");},2600);}
function accountFavs(){var u=session();
 return u&&Array.isArray(u.favorites)?u.favorites:[];}
function mark(){
 /* v22: native toggleFavorite() refuses guests ("Connectez-vous…" +
    opens register), so the heart looked dead. Guests: local list is
    the truth, paint hearts from it (native rerenders render them
    un-selected).
    v24: logged in, the truth is the UNION of the local list and the
    account favorites. The old sync deleted every local favorite the
    account did not contain (guest hearts added before login, admin
    session on the owner's phone) — Favoris then showed NOTHING.
    Never delete here; removals happen only on a heart tap below. */
 var changed=false,logged=!!session();
 accountFavs().forEach(function(id){
  if(id&&favIds.indexOf(id)<0){favIds.push(id);changed=true;}});
 document.querySelectorAll("#catGrid article.card").forEach(function(c){
  var id=pid(c);if(!id)return;
  paintHeart(c.querySelector(".fav-btn"),favIds.indexOf(id)>-1);
 });
 if(changed)save(favIds);
 document.querySelectorAll("#catGrid article.card").forEach(function(c){
  var on=favIds.indexOf(pid(c))>-1;
  if(on!==c.classList.contains("f14-is-fav"))c.classList.toggle("f14-is-fav",on);
 });
 /* modal heart reflects the union list (guest or logged in) */
 {var mh=document.getElementById("modalFav");
  var m=(location.hash||"").match(/#produit\/([^/?#]+)/);
  if(mh&&m){var mon=favIds.indexOf(decodeURIComponent(m[1]))>-1;
   paintHeart(mh,mon);
   var mt=document.getElementById("modalFavTxt");
   if(mt){var want=mon?"Dans vos favoris — toucher pour retirer":"Ajouter aux favoris";
    if(mt.textContent!==want)mt.textContent=want;}}}
 var on=window.__f9FavOn&&window.__f9FavOn();
 if(document.body.classList.contains("f14-fav-only")!==!!on)
  document.body.classList.toggle("f14-fav-only",!!on);
 /* empty state */
 var grid=document.getElementById("catGrid"),empty=document.querySelector(".f14-fav-empty");
 if(on&&grid&&favIds.length===0){
  if(!empty){empty=document.createElement("div");empty.className="f14-fav-empty";
   empty.innerHTML="<b>Aucun favori pour le moment</b><span>Touchez le cœur sur un produit pour l'ajouter ici.</span>";
   grid.after(empty);}
  empty.style.display="flex";
 }else if(empty)empty.style.display="none";
}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 /* heart: remember id locally too (after native toggle settles) */
 var heart=t.closest("#catGrid .fav-btn");
 if(heart&&!session()){ /* guest: toggle locally, never open register */
  e.preventDefault();e.stopPropagation();
  var card0=heart.closest("article.card"),id0=card0?pid(card0):heart.getAttribute("data-fav");
  if(!id0)return;
  var i0=favIds.indexOf(id0),nowOn=i0<0;
  if(nowOn)favIds.push(id0);else favIds.splice(i0,1);
  save(favIds);paintHeart(heart,nowOn);mark();
  toast22(nowOn?"Ajouté à vos favoris":"Retiré de vos favoris");
  if(window.__f9FavOn&&window.__f9FavOn()&&window.__f9SetFav)
   setTimeout(function(){window.__f9SetFav(true);},60); /* refresh count/pager */
  return;}
 var modalHeart=t.closest("#modalFav");
 if(modalHeart&&!session()){
  e.preventDefault();e.stopPropagation();
  var mm=(location.hash||"").match(/#produit\/([^/?#]+)/);
  if(!mm)return;
  var mid=decodeURIComponent(mm[1]),mi=favIds.indexOf(mid),mOn=mi<0;
  if(mOn)favIds.push(mid);else favIds.splice(mi,1);
  save(favIds);mark();
  toast22(mOn?"Ajouté à vos favoris":"Retiré de vos favoris");
  return;}
 if(heart){var card=heart.closest("article.card"),id=card?pid(card):heart.getAttribute("data-fav");
  if(!id)return;
  /* v24: toggle the union list immediately. If the account state
     disagrees with what the client sees (guest favorite, account
     empty), native toggleFavorite would do the OPPOSITE — intercept
     and toggle locally only. If they agree, let native run so the
     account drawer stays in sync. */
  var wasOn=favIds.indexOf(id)>-1,accOn=accountFavs().indexOf(id)>-1;
  if(wasOn)favIds.splice(favIds.indexOf(id),1);else favIds.push(id);
  save(favIds);paintHeart(heart,!wasOn);
  if(accOn!==wasOn){e.preventDefault();e.stopPropagation();
   mark();toast22(!wasOn?"Ajouté à vos favoris":"Retiré de vos favoris");
   if(window.__f9FavOn&&window.__f9FavOn()&&window.__f9SetFav)
    setTimeout(function(){window.__f9SetFav(true);},60);}
  else setTimeout(mark,350);
  return;}
 if(modalHeart){var mm2=(location.hash||"").match(/#produit\/([^/?#]+)/);
  if(!mm2)return;
  var mid2=decodeURIComponent(mm2[1]);
  var wasOn2=favIds.indexOf(mid2)>-1,accOn2=accountFavs().indexOf(mid2)>-1;
  if(wasOn2)favIds.splice(favIds.indexOf(mid2),1);else favIds.push(mid2);
  save(favIds);
  if(accOn2!==wasOn2){e.preventDefault();e.stopPropagation();
   mark();toast22(!wasOn2?"Ajouté à vos favoris":"Retiré de vos favoris");}
  else setTimeout(mark,350);
  return;}
 /* sidebar + bottom-nav Favoris: explicit ON, single handler */
 if(t.closest('.f10-side nav button[data-a="fav"],.f9-app-bottomnav button[data-act="fav"]')){
  e.preventDefault();e.stopPropagation();
  mark();
  if(window.__f9SetFav)window.__f9SetFav(true);
  document.body.classList.add("f14-fav-only");mark();
  var sec=document.getElementById("produits");
  if(sec)sec.scrollIntoView({behavior:"smooth",block:"start"});
 }
},true);
mark();setInterval(mark,700);
})();

/* ===== v15 cart: stale total / promo / toast / spacing / counter =====
   Root causes:
   - Server promo validation (v103) dispatches "change" on the promo
     input, but native cart/order only listen to "input" -> discount
     and total stayed stale ("Vérification du code…" forever).
     Fix: on promo "change" with a cached result, re-render via the
     zone select's native "change" handler (renderCart / refresh),
     never dispatch "input" (that would refetch in a loop).
   - Promo fetch sent the order-form subtotal, not the cart subtotal.
     v103 reads window.__wsLastSubtotal inside its 450ms debounce,
     so setting it from the cart breakdown on input is in time.
   - Dashboard cart counter refreshed only every 2s (lag/stale).
     Fix: MutationObserver on native #cartCount + click schedules.
   - Empty cart still showed checkout/form: fix9 ".order-choice
     {display:flex!important}" beat native inline display:none.
     Fix: .f15-cart-empty class synced from native counter. */
(function(){
"use strict";
function $(id){return document.getElementById(id);}
function cartN(){var e=$("cartCount");var m=e?String(e.textContent).match(/\d+/):null;return m?m[0]:"0";}
function setText(el,v){if(el&&el.textContent!==String(v))el.textContent=v;}
function sync(){
 var n=cartN();
 document.querySelectorAll(".f10-n-cart,.f10-cart-n").forEach(function(e){setText(e,n);});
 var head=$("cartHeadCount");if(head)setText(head,n!=="0"?"("+n+")":"");
 var d=$("cartDrawer");
 if(d){var empty=n==="0";if(d.classList.contains("f15-cart-empty")!==empty)d.classList.toggle("f15-cart-empty",empty);}
 /* spacing: "179DH" -> "179 DH" inside cart + toast, guarded */
 ["cartBreakdown","cartItems","toast"].forEach(function(id){
  var box=$(id);if(!box)return;
  var w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),node;
  while((node=w.nextNode())){
   if(/\dDH\b/.test(node.nodeValue))node.nodeValue=node.nodeValue.replace(/(\d)DH\b/g,"$1 DH");
  }
 });
}
var syncT=null;
function queueSync(){clearTimeout(syncT);syncT=setTimeout(sync,40);}
/* counter: instant sync when native counter/items change */
["cartCount","cartHeadCount","cartItems","cartBreakdown"].forEach(function(id){
 var e=$(id);if(e)new MutationObserver(queueSync).observe(e,{childList:true,characterData:true,subtree:true});
});
document.addEventListener("click",function(e){
 if(e.target.closest&&e.target.closest("#cartDrawer [data-inc],#cartDrawer [data-dec],#cartDrawer [data-remove],[data-buy],.f9-add,#cartFab"))
  [0,90,320].forEach(function(ms){setTimeout(sync,ms);});
},true);
/* promo: correct subtotal for server validation */
document.addEventListener("input",function(e){
 if(!e.target||e.target.id!=="cartPromo")return;
 var row=document.querySelector("#cartBreakdown .b-row span:last-child");
 var m=row?String(row.textContent).replace(/[^\d]/g,""):"";
 if(m)window.__wsLastSubtotal=parseInt(m,10);
},true);
/* promo: apply cached server result -> fresh total, no input loop */
var rerendering=false;
document.addEventListener("change",function(e){
 var el=e.target;if(!el||["cartPromo","fPromo"].indexOf(el.id)<0)return;
 var code=String(el.value||"").trim().toUpperCase();if(!code||rerendering)return;
 var cache=window.__wsPromoCache||{};
 if(!Object.prototype.hasOwnProperty.call(cache,code))return;
 var zone=$(el.id==="cartPromo"?"cartZone":"fZone");if(!zone)return;
 rerendering=true;
 try{zone.dispatchEvent(new Event("change",{bubbles:true}));}finally{rerendering=false;}
 [0,90].forEach(function(ms){setTimeout(sync,ms);});
});
sync();setInterval(sync,900);
})();

/* ===== v16: toast no-size / persist city / total label =====
   - v73 shows "Ajouté au panier ✓" on ANY "AJOUTER" button click,
     even when addToCart() refused (no pointure / rupture) and the
     native toast says "Choisissez votre pointure d'abord".
     Fix: record cart count before the click; if it did not grow,
     hide the false wsToast. Same for "Ajouter aux favoris".
   - City (cartZone/fZone) was lost on reload while cart persisted.
     Fix: save zone id + typed city text in localStorage, restore
     on load (select + v111 text input), keep both selects synced.
   - Total without a city excluded delivery but read "Total à payer
     à la livraison". Fix: label it "Total (livraison en plus)"
     until a city is chosen. */
(function(){
"use strict";
function $(id){return document.getElementById(id);}
function cartN(){var e=$("cartCount");var m=e?String(e.textContent).match(/\d+/):null;return m?parseInt(m[0],10):0;}
/* --- 1. false "added" toast --- */
document.addEventListener("click",function(e){
 var b=e.target.closest&&e.target.closest("button");if(!b)return;
 var txt=(b.textContent||"").trim().toUpperCase();
 var isAdd=b.id==="modalAdd"||txt.indexOf("AJOUTER AU PANIER")>-1;
 var isFav=txt.indexOf("AJOUTER AUX FAVORIS")>-1;
 if(!isAdd&&!isFav)return;
 var before=cartN();
 [0,60,180].forEach(function(ms){setTimeout(function(){
  if(isAdd&&cartN()>before)return; /* really added: keep toast */
  var t=$("wsToast");
  if(t&&/Ajouté au panier/.test(t.textContent)){t.classList.remove("ws-show","show");}
 },ms);});
},true);
/* --- 2. persist + sync city --- */
var KEY="ws_zone_v16",syncing=false;
function zoneInput(sel){var p=sel&&sel.previousElementSibling;
 return p&&p.tagName==="INPUT"?p:null;}
function cityText(sel){var inp=zoneInput(sel);
 if(inp&&inp.value.trim())return inp.value.trim();
 var o=sel&&sel.options[sel.selectedIndex];
 return o?o.textContent.split("—")[0].trim():"";}
function saveZone(sel){
 try{
  var inp=zoneInput(sel);
  if(sel.value&&(!inp||inp.value.trim()))
   localStorage.setItem(KEY,JSON.stringify({id:sel.value,text:cityText(sel)}));
  else if(!sel.value||(inp&&!inp.value.trim()))
   localStorage.removeItem(KEY);
 }catch(e){}
}
function applyZone(sel,id,text){
 if(!sel||!id)return false;
 var has=false;
 Array.prototype.forEach.call(sel.options,function(o){if(o.value===id)has=true;});
 if(!has)return false;
 var inp=zoneInput(sel);
 if(sel.value===id&&(!inp||inp.value.trim()===text))return true;
 syncing=true;
 try{
  if(inp&&text&&inp.value!==text)inp.value=text;
  sel.value=id;
  sel.dispatchEvent(new Event("change",{bubbles:true}));
 }finally{syncing=false;}
 return true;
}
["cartZone","fZone"].forEach(function(id){
 var sel=$(id);if(!sel)return;
 sel.addEventListener("change",function(){
  if(syncing)return;
  saveZone(sel);
  var other=$(id==="cartZone"?"fZone":"cartZone");
  if(sel.value)applyZone(other,sel.value,cityText(sel));
  relabel();
 });
});
function restoreZone(){
 var saved=null;
 try{saved=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){}
 if(!saved||!saved.id)return;
 applyZone($("cartZone"),saved.id,saved.text||"");
 applyZone($("fZone"),saved.id,saved.text||"");
 relabel();
}
/* --- 3. total label --- */
function relabel(){
 var ar=document.documentElement.dir==="rtl"||
   /^ar/.test(document.documentElement.lang||"");
 var cz=$("cartZone"),hasCity=!!(cz&&cz.value&&cityText(cz));
 var lab=document.querySelector("#cartBreakdown .b-row.total span:first-child");
 if(lab){
  var want=hasCity?(ar?"المبلغ عند التوصيل":"Total à payer à la livraison")
                  :(ar?"المجموع (بدون التوصيل)":"Total (livraison en plus)");
  if(lab.textContent!==want)lab.textContent=want;
 }
 var st=$("summaryTxt"),fz=$("fZone");
 if(st&&fz&&!fz.value&&/choisissez votre ville(?! \(total)/.test(st.textContent)){
  var w=document.createTreeWalker(st,NodeFilter.SHOW_TEXT),node;
  while((node=w.nextNode())){
   if(node.nodeValue.indexOf("choisissez votre ville")>-1)
    node.nodeValue=node.nodeValue.replace("choisissez votre ville",
      "choisissez votre ville (total hors livraison)");
  }
 }
}
var relabelT=null;
function queueRelabel(){clearTimeout(relabelT);relabelT=setTimeout(relabel,40);}
["cartBreakdown","summaryTxt"].forEach(function(id){
 var e=$(id);if(e)new MutationObserver(queueRelabel)
  .observe(e,{childList:true,characterData:true,subtree:true});
});
restoreZone();relabel();
[300,1000,2500].forEach(function(ms){setTimeout(restoreZone,ms);});
setInterval(relabel,1500);
})();

/* ===== v17: false "Ajouté au panier" toast — stronger guard =====
   v16 only hid the toast on timers after the click, so it could
   still flash / overlap the native "Choisissez votre pointure
   d'abord" toast (same bottom position), and it missed buttons
   whose text is not exactly "AJOUTER AU PANIER" (favoris, ville,
   Arabic labels). v73 fires wsToast("Ajouté au panier ✓") for ANY
   button containing "AJOUTER", even when addToCart() refused.
   Stronger fix: intercept window.wsToast itself. The claim is
   shown ONLY if the cart counter really grew since the click that
   triggered it (native add handler runs before v73's document
   handler, so a real add is already counted). Otherwise the false
   claim never appears at all and the native warning stays visible
   alone. A MutationObserver belt also strips the claim if any
   other code puts it on #wsToast directly. */
(function(){
"use strict";
function cartN(){var e=document.getElementById("cartCount");
 var m=e?String(e.textContent).match(/\d+/):null;
 return m?parseInt(m[0],10):0;}
var pending=null; /* {before, at} of last add-like click */
document.addEventListener("click",function(e){
 var b=e.target.closest&&e.target.closest("button");if(!b)return;
 var txt=(b.textContent||"").trim().toUpperCase();
 if(b.id==="modalAdd"||b.id==="modalFav"||txt.indexOf("AJOUTER")>-1||
    txt.indexOf("أضف")>-1)
  pending={before:cartN(),at:Date.now()};
},true);
function proven(){
 return !!(pending&&Date.now()-pending.at<3000&&cartN()>pending.before);
}
var wrapped=null;
function wrap(){
 if(typeof window.wsToast!=="function"||window.wsToast===wrapped)return;
 var orig=window.wsToast;
 wrapped=function(msg){
  if(/Ajouté au panier/.test(String(msg||""))&&!proven())return; /* false: never show */
  return orig.apply(this,arguments);
 };
 window.wsToast=wrapped;
}
wrap();
/* belt: strip the claim if shown by any other path without proof */
function guardEl(el){
 if(!el||el.__f17)return;el.__f17=true;
 new MutationObserver(function(){
  if(/Ajouté au panier/.test(el.textContent)&&
     (el.classList.contains("ws-show")||el.classList.contains("show"))&&
     !proven()){
   el.classList.remove("ws-show","show");
  }
 }).observe(el,{attributes:true,attributeFilter:["class"],childList:true,characterData:true,subtree:true});
}
function guardAll(){
 document.querySelectorAll('[id="wsToast"]').forEach(guardEl);
 wrap(); /* re-wrap if a later script redefined wsToast */
}
guardAll();
setInterval(guardAll,1000);
})();

/* ===== v18: Air Orange highlighted first + cart shows what client ordered =====
   Product itself is injected natively in index.html (ensureOrganizedCategories)
   so modal/cart/order/dashboard all work. Here: pin its card first in the
   grid (tidy/sort may regroup), and make the cart drawer always show the
   ordered items clearly at the top with a "Votre commande" heading —
   the checkout form below was squeezing the items out of view on mobile. */
(function(){
"use strict";
function pin(){
 var grid=document.getElementById("catGrid");if(!grid)return;
 var card=grid.querySelector('article.card[data-pid="air-orange-noir"]');
 if(!card)return;
 card.classList.add("f18-highlight");
 if(grid.firstElementChild!==card)grid.insertBefore(card,grid.firstElementChild);
 var ph=card.querySelector(".ph");
 if(ph&&!ph.querySelector(".f18-badge")){
  var b=document.createElement("span");b.className="f18-badge";
  b.textContent="★ NOUVEAU";ph.appendChild(b);}
}
function cartLabel(){
 var drawer=document.getElementById("cartDrawer"),
     items=document.getElementById("cartItems"),
     count=document.getElementById("cartCount");
 if(!drawer||!items)return;
 var n=count?parseInt(String(count.textContent).replace(/\D/g,""),10)||0:0;
 var lab=drawer.querySelector(".f18-cart-label");
 if(n>0){
  if(!lab){lab=document.createElement("div");lab.className="f18-cart-label";
   items.parentNode.insertBefore(lab,items);}
  var want="Votre commande ("+n+" article"+(n>1?"s":"")+") — vérifiez avant de confirmer :";
  if(lab.textContent!==want)lab.textContent=want;
  lab.style.display="";
 }else if(lab){lab.style.display="none";}
 /* each row: clear line total so client sees exactly what he pays per item */
 items.querySelectorAll(".cart-item").forEach(function(row){
  var meta=row.querySelector(".ci-meta"),out=row.querySelector(".ci-qty output");
  if(!meta||!out)return;
  var qty=parseInt(out.textContent,10)||1;
  var m=meta.textContent.match(/(\d+)\s*DH/);
  if(!m)return;
  var line=row.querySelector(".f18-line-total");
  if(!line){line=document.createElement("div");line.className="f18-line-total";
   meta.after(line);}
  var want2=qty+" × "+m[1]+" DH = "+(qty*parseInt(m[1],10))+" DH";
  if(line.textContent!==want2)line.textContent=want2;
 });
}
function run18(){pin();cartLabel();}
run18();setInterval(run18,900);
var g=document.getElementById("catGrid");
if(g)new MutationObserver(function(){clearTimeout(g.__f18t);
 g.__f18t=setTimeout(pin,120);}).observe(g,{childList:true});
var ci=document.getElementById("cartItems");
if(ci)new MutationObserver(function(){clearTimeout(ci.__f18t);
 ci.__f18t=setTimeout(cartLabel,60);})
 .observe(ci,{childList:true,subtree:true,characterData:true});
})();

/* ===== v19: COMMANDER = same sheet as image + Ajouter au panier on card =====
   Client asked: clicking COMMANDER or the photo must open the SAME product
   sheet to choose; and a button on the card itself to add to the panier
   from outside, without having to enter the sheet first.
   - COMMANDER (card + hero) is intercepted in capture phase and routed to
     the card's [data-open] (product sheet). Native index v19 does the same;
     this also covers a cached old index. Order form is reached from inside
     the sheet (Commander sur le site / WhatsApp), unchanged.
   - "Ajouter au panier" button added under COMMANDER on every card.
     No pointure needed (portefeuilles): adds directly.
     Pointure needed: opens a small inline pointure picker on the card;
     tapping a pointure adds that exact size via native addToCart
     (window.__wsAddToCart, exposed in index v19) — stock checks, toast,
     cart counter and totals all stay native. Client stays on the catalogue.
   - Round bag icon hidden (CSS): it duplicated this button. */
(function(){
"use strict";
document.addEventListener("click",function(e){
 var buy=e.target.closest&&e.target.closest("#catGrid [data-buy]");
 if(!buy||buy.disabled)return;
 var card=buy.closest("article.card");
 var open=card&&card.querySelector("[data-open]");
 if(!open)return;
 e.preventDefault();e.stopPropagation();
 open.click(); /* same sheet as clicking the photo */
},true);
function sizesOf(card){
 var out=[];
 card.querySelectorAll(".v58-sizes .v111-size").forEach(function(s){
  var v=s.textContent.trim();if(v&&out.indexOf(v)===-1)out.push(v);});
 return out;}
function colorOf(card){
 var d=card.querySelector(".color-dot.sel");
 return d?d.getAttribute("data-color")||"":"";}
function doAdd(card,size,btn){
 var open=card.querySelector("[data-open]");
 var id=open?open.getAttribute("data-open"):card.getAttribute("data-pid");
 var prod=window.__wsById?window.__wsById(id):null;
 if(!prod||!window.__wsAddToCart){ /* old cached index: fall back to sheet */
  if(open)open.click();return false;}
 var ok=window.__wsAddToCart(prod,size,1,colorOf(card),false);
 if(ok&&btn){var old=btn.textContent;btn.textContent="✓ Ajouté au panier";
  btn.classList.add("f19-added");
  setTimeout(function(){btn.textContent=old;btn.classList.remove("f19-added");},1600);}
 return ok;}
function adorn19(){
 document.querySelectorAll("#catGrid article.card").forEach(function(card){
  var actions=card.querySelector(".card-actions");
  if(!actions||actions.querySelector(".f19-add"))return;
  var buy=actions.querySelector("[data-buy]");
  var b=document.createElement("button");
  b.type="button";b.className="f19-add";
  b.textContent="🛍 Ajouter au panier";
  if(buy&&buy.disabled){b.disabled=true;b.textContent="Rupture";}
  b.setAttribute("aria-label","Ajouter au panier");
  if(buy)buy.after(b);else actions.appendChild(b);
  b.onclick=function(e){
   e.preventDefault();e.stopPropagation();
   if(b.disabled)return;
   var sizes=sizesOf(card);
   if(!sizes.length){doAdd(card,"",b);return;}
   var pick=card.querySelector(".f19-sizes");
   if(pick){pick.remove();return;} /* tap again = close picker */
   pick=document.createElement("div");pick.className="f19-sizes";
   pick.innerHTML='<span class="f19-sizes-label">Choisissez votre pointure :</span>';
   sizes.forEach(function(sz){
    var chip=document.createElement("button");
    chip.type="button";chip.className="f19-size";chip.textContent=sz;
    chip.setAttribute("aria-label","Pointure "+sz);
    chip.onclick=function(ev){
     ev.preventDefault();ev.stopPropagation();
     pick.querySelectorAll(".f19-size").forEach(function(x){x.classList.remove("sel");});
     chip.classList.add("sel");
     if(doAdd(card,sz,b))setTimeout(function(){if(pick.parentNode)pick.remove();},350);};
    pick.appendChild(chip);});
   actions.after(pick);};});}
adorn19();setInterval(adorn19,700);
var g19=document.getElementById("catGrid");
if(g19)new MutationObserver(function(){clearTimeout(g19.__f19t);
 g19.__f19t=setTimeout(adorn19,120);}).observe(g19,{childList:true});
})();

/* ===== v20: button order/class repair + single toast =====
   - Existing .f19-add buttons carried class "btn" -> absolute circle
     overlap on mobile (see CSS v20). Strip it, keep DOM order
     COMMANDER first, Ajouter second, on every rerender.
   - Double toast: native #toast already says "<produit> — pointure
     42 ajouté au panier" (or the pointure warning); v73 wsToast adds
     a second generic "Ajouté au panier ✓" at the same spot. Suppress
     the generic one always; keep other wsToast messages. Also drop
     duplicate #wsToast elements (same id created twice). */
(function(){
"use strict";
function repair(){
 document.querySelectorAll("#catGrid article.card .card-actions").forEach(function(a){
  var buy=a.querySelector("[data-buy]"),add=a.querySelector(".f19-add");
  if(add)add.classList.remove("btn");
  if(buy&&add&&buy.nextElementSibling!==add)a.insertBefore(add,buy.nextSibling);
 });
 var all=document.querySelectorAll('[id="wsToast"]');
 for(var i=1;i<all.length;i++)all[i].remove();
}
repair();setInterval(repair,700);
var g=document.getElementById("catGrid");
if(g)new MutationObserver(function(){clearTimeout(g.__f20t);
 g.__f20t=setTimeout(repair,80);}).observe(g,{childList:true,subtree:true});
var wrapped20=null;
function wrap20(){
 if(typeof window.wsToast!=="function"||window.wsToast===wrapped20)return;
 var orig=window.wsToast;
 wrapped20=function(msg){
  if(/Ajouté au panier/.test(String(msg||"")))return; /* native toast already shown */
  var t=document.getElementById("toast");
  if(t)t.classList.remove("show"); /* never two toasts at once */
  return orig.apply(this,arguments);
 };
 window.wsToast=wrapped20;
}
wrap20();setInterval(wrap20,1000);
/* belt: if both somehow visible, hide the generic one */
setInterval(function(){
 var t=document.getElementById("toast"),w=document.getElementById("wsToast");
 if(t&&w&&t.classList.contains("show")&&
    (w.classList.contains("show")||w.classList.contains("ws-show")))
  w.classList.remove("show","ws-show");
},300);
})();

/* ===== v21: product sheet always opens at the top (mobile) =====
   The modal kept its old scrollTop between products, so it could open
   mid-sheet (sizes cut at the top, looks blocked). Reset on every
   closed->open transition and on product change while open. */
(function(){
"use strict";
var wasOpen=false,lastHash="";
setInterval(function(){
 var m=document.getElementById("productModal");if(!m)return;
 var open=m.classList.contains("open");
 if(open&&(!wasOpen||location.hash!==lastHash)){m.scrollTop=0;var g=m.querySelector(".modal-grid");if(g)g.scrollTop=0;}
 wasOpen=open;lastHash=location.hash;
},250);
})();


/* ===== v22: category title instant + search really resets =====
   Title lag: fix96() only ran in the 300ms-debounced body observer
   (childList only), so breadcrumb/title trailed the category click.
   Now: set title/breadcrumb immediately on the click itself, and watch
   #catCount characterData for the native scope update.
   Search reset: reset buttons never cleared the search inputs, so the
   old term kept filtering after "Réinitialiser". Clear every search
   field (native + app + sidebar) on reset, category, Home and
   Tout voir, and notify the native search handler once. */
(function(){
"use strict";
function slug(v){return (v||"").toLowerCase().normalize("NFD")
 .replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function setTitle(label){
 if(!label)return;
 label=label.replace(/\s+/g," ").trim();
 if(/^(tout|tous|toutes( les cat[ée]gories)?)$/i.test(label))label="Chaussures";
 var crumb=document.querySelector("#produits .crumb .f9-crumb-cat");
 if(crumb&&crumb.textContent!==label)crumb.textContent=label;
 var title=label==="Chaussures"?"COLLECTION":label.toUpperCase();
 var t1=document.getElementById("heroTitle1");
 if(t1&&t1.textContent.trim()!==title)t1.textContent=title;
 var h1=document.querySelector("main .coll-head h1");
 if(h1){var sl=label==="Chaussures"?"":slug(label);
  if((h1.dataset.f9Cat||"")!==sl)h1.dataset.f9Cat=sl;}
}
function titleFromCount(){
 var cc=document.getElementById("catCount");if(!cc)return;
 var m=cc.textContent.split("—")[1];if(!m)return;
 m=m.trim();if(m)setTitle(m);
}
var watched=null;
function watchCount(){
 var cc=document.getElementById("catCount");
 if(!cc||cc===watched)return;watched=cc;
 new MutationObserver(titleFromCount)
  .observe(cc,{childList:true,characterData:true,subtree:true});
 titleFromCount();
}
watchCount();setInterval(watchCount,1000);
function clearSearch(){
 var main=document.getElementById("catSearch"),had=main&&main.value;
 document.querySelectorAll('#catSearch,.f9-app-search input,.f10-side-search input,#produits input[type="search"],header.nav input[type="search"]')
  .forEach(function(i){if(i.value)i.value="";});
 if(main&&had)main.dispatchEvent(new Event("input",{bubbles:true}));
}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 var cat=t.closest("#v70Cats button[data-v70cat]");
 if(cat){clearSearch();setTitle(cat.textContent);return;}
 var nav=t.closest("header.nav [data-audience],header.nav [data-tile],#mobileMenu a,.f9-mobile-cats [data-f9-aud]");
 if(nav){clearSearch();
  var lbl=nav.textContent.trim();
  if(lbl&&!/^(store|catalogue)$/i.test(lbl))setTitle(lbl);
  else if(/^(store|catalogue)$/i.test(lbl))setTitle("Chaussures");
  return;}
 if(t.closest("#resetFilters,.f9-reset,#wsFReset")){clearSearch();setTitle("Chaussures");return;}
 if(t.closest('.f9-app-bottomnav button[data-act="home"],.f10-side [data-a="home"],header.nav .logo,#navCatalogue,.f9-app-all')){
  clearSearch();setTitle("Chaussures");}
},true);
})();

/* ===== v23: QA fixes — Ajouter cards, title, search, footer price, Air first =====
   1. Ajouter au panier: exactly one working button per card, under
      COMMANDER, full width, never overlapping/duplicated/missing after
      native rerenders (created here with its own handler if absent).
   2. Title/breadcrumb: driven by data-f23-title (CSS attr) from the
      selected category button, so ANY label shows instantly and cannot
      lag one category behind (fix96/v22 only knew fixed slugs).
   3. Search: reset/category/Home/Catalogue/logo clear EVERY search
      field and re-clear briefly afterwards if a native sync refills it.
   4. Footer/hero/meta price: "Sabots Style Crocs dès 119 DH" (Platform
      Charms 119 DH is the real minimum); Portefeuilles stays 129 DH.
      Guarded re-check beats native settings re-rendering "dès 129 DH".
   5. Air Orange first in the default/featured view (Tout/Homme/Sport,
      no search): DOM first + inline order -999 + never page-hidden.
      Explicit price/name sort, search or another category is respected.
   All writes guarded (only when different) — no observer loop. */
(function(){
"use strict";
var clearUntil=0,lastType=0;
function slug(v){return (v||"").toLowerCase().normalize("NFD")
 .replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function searchInputs(){
 return Array.prototype.slice.call(document.querySelectorAll(
  '#catSearch,input[type="search"],.f9-app-search input,.f10-side-search input,header.nav input[placeholder*="Recherch" i],#produits input[placeholder*="Recherch" i]'));}
function clearSearch23(){
 var main=document.getElementById("catSearch"),had=main&&main.value;
 searchInputs().forEach(function(i){if(i.value)i.value="";});
 if(main&&had){main.dispatchEvent(new Event("input",{bubbles:true}));
  main.dispatchEvent(new Event("change",{bubbles:true}));}
 clearUntil=Date.now()+1200;}
document.addEventListener("input",function(e){
 if(e.target&&searchInputs().indexOf(e.target)>-1)lastType=Date.now();},true);
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 if(t.closest("#v70Cats button[data-v70cat],#resetFilters,.f9-reset,#wsFReset,"+
  "header.nav [data-audience],header.nav [data-tile],header.nav .logo,#mobileMenu a,"+
  '.f9-app-bottomnav button[data-act="home"],.f9-app-bottomnav button[data-act="catalogue"],'+
  '.f10-side [data-a="home"],.f10-side [data-a="catalogue"],#navCatalogue,.f9-app-all,'+
  "[data-audience-filter],[data-cat]"))clearSearch23();
},true);
/* --- Ajouter au panier on every card --- */
function sizesOf23(card){var out=[];
 card.querySelectorAll(".v58-sizes .v111-size").forEach(function(s){
  var v=s.textContent.trim();if(v&&out.indexOf(v)===-1)out.push(v);});
 return out;}
function doAdd23(card,size,btn){
 var open=card.querySelector("[data-open]");
 var id=open?open.getAttribute("data-open"):card.getAttribute("data-pid");
 var prod=window.__wsById?window.__wsById(id):null;
 if(!prod||!window.__wsAddToCart){if(open)open.click();return false;}
 var dot=card.querySelector(".color-dot.sel");
 var ok=window.__wsAddToCart(prod,size,1,dot?dot.getAttribute("data-color")||"":"",false);
 if(ok&&btn){var old=btn.textContent;btn.textContent="✓ Ajouté au panier";
  btn.classList.add("f19-added");
  setTimeout(function(){btn.textContent=old;btn.classList.remove("f19-added");},1600);}
 return ok;}
function makeAdd23(card,actions,buy){
 var b=document.createElement("button");
 b.type="button";b.className="f19-add f23-add";
 b.textContent="🛍 Ajouter au panier";
 b.setAttribute("aria-label","Ajouter au panier");
 if(buy)buy.after(b);else actions.appendChild(b);
 b.onclick=function(e){e.preventDefault();e.stopPropagation();
  if(b.disabled)return;
  var sizes=sizesOf23(card);
  if(!sizes.length){doAdd23(card,"",b);return;}
  var pick=card.querySelector(".f19-sizes");
  if(pick){pick.remove();return;}
  pick=document.createElement("div");pick.className="f19-sizes";
  pick.innerHTML='<span class="f19-sizes-label">Choisissez votre pointure :</span>';
  sizes.forEach(function(sz){
   var chip=document.createElement("button");
   chip.type="button";chip.className="f19-size";chip.textContent=sz;
   chip.setAttribute("aria-label","Pointure "+sz);
   chip.onclick=function(ev){ev.preventDefault();ev.stopPropagation();
    pick.querySelectorAll(".f19-size").forEach(function(x){x.classList.remove("sel");});
    chip.classList.add("sel");
    if(doAdd23(card,sz,b))setTimeout(function(){if(pick.parentNode)pick.remove();},350);};
   pick.appendChild(chip);});
  actions.after(pick);};
 return b;}
function fixCards23(){
 document.querySelectorAll("#catGrid article.card").forEach(function(card){
  var actions=card.querySelector(".card-actions");
  if(!actions){actions=document.createElement("div");actions.className="card-actions";
   var buy0=card.querySelector("[data-buy]");
   if(buy0&&buy0.parentNode)buy0.parentNode.insertBefore(actions,buy0);
   else (card.querySelector(".card-body")||card).appendChild(actions);
   if(buy0)actions.appendChild(buy0);}
  var buy=actions.querySelector("[data-buy]")||card.querySelector("[data-buy]");
  if(buy&&buy.parentNode!==actions)actions.insertBefore(buy,actions.firstChild);
  var adds=actions.querySelectorAll(".f19-add");
  for(var i=1;i<adds.length;i++)adds[i].remove(); /* exactly one */
  var add=adds[0]||makeAdd23(card,actions,buy);
  add.classList.remove("btn");
  if(buy&&buy.nextElementSibling!==add)actions.insertBefore(add,buy.nextSibling);
  var rupture=!!(buy&&buy.disabled);
  if(add.disabled!==rupture)add.disabled=rupture;
  var want=rupture?"Rupture":"🛍 Ajouter au panier";
  if(!add.classList.contains("f19-added")&&add.textContent!==want)add.textContent=want;
 });}
/* --- Title / breadcrumb from selected category --- */
function fixTitle23(){
 var sel=document.querySelector("#v70Cats button.sel");
 var label=sel?sel.textContent.replace(/\s+/g," ").trim():"";
 if(!label){var cc=document.getElementById("catCount");
  var m=cc&&cc.textContent.split("—")[1];label=m?m.trim():"";}
 if(!label||/^(tout|tous|toutes( les cat[ée]gories)?|chaussures)$/i.test(label))
  label="Chaussures";
 var title=label==="Chaussures"?"COLLECTION":label.toUpperCase();
 var h1=document.querySelector("main .coll-head h1")||document.querySelector("main h1");
 if(h1){if(h1.dataset.f23Title!==title)h1.dataset.f23Title=title;
  if(h1.dataset.f23Crumb!==label)h1.dataset.f23Crumb=label;
  var sl=label==="Chaussures"?"":slug(label);
  if((h1.dataset.f9Cat||"")!==sl)h1.dataset.f9Cat=sl;}
 var crumb=document.querySelector("#produits .crumb .f9-crumb-cat");
 if(crumb&&crumb.textContent!==label)crumb.textContent=label;
 var t1=document.getElementById("heroTitle1");
 if(t1&&t1.textContent.trim()!==title)t1.textContent=title;}
/* --- Footer / hero / meta price dès 119 DH --- */
function fixPrice23(){
 document.querySelectorAll("footer .foot-prices,footer .f9-disclaimer,#heroTitle2")
 .forEach(function(el){
  var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n;
  while((n=w.nextNode())){
   var v=n.nodeValue.replace(/Sabots Style Crocs dès 129 DH/g,"Sabots Style Crocs dès 119 DH")
    .replace(/(^|[•·|]\s*)dès 129 DH/g,"$1dès 119 DH");
   if(v!==n.nodeValue)n.nodeValue=v;}});
 document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]')
 .forEach(function(m){var v=m.getAttribute("content")||"";
  var nv=v.replace(/Sabots Style Crocs dès 129 DH/g,"Sabots Style Crocs dès 119 DH");
  if(nv!==v)m.setAttribute("content",nv);});}
/* --- Air Orange first (default view only) --- */
function fixAir23(){
 var grid=document.getElementById("catGrid");if(!grid)return;
 var card=grid.querySelector('article.card[data-pid="air-orange-noir"]');
 if(!card)return;
 card.classList.add("f18-highlight");
 var sort=document.getElementById("sortSel");
 var sorting=sort&&sort.value&&sort.value!=="featured";
 var searching=searchInputs().some(function(i){return i.value.trim();});
 var sel=document.querySelector("#v70Cats button.sel");
 var cat=sel?sel.getAttribute("data-v70cat"):"tout";
 var inScope=!cat||/^(tout|homme|sport)$/i.test(cat);
 if(sorting||searching||!inScope){
  if(card.style.getPropertyValue("order")==="-999")card.style.removeProperty("order");
  return;}
 if(grid.firstElementChild!==card)grid.insertBefore(card,grid.firstElementChild);
 if(card.style.getPropertyValue("order")!=="-999"||
    card.style.getPropertyPriority("order")!=="important")
  card.style.setProperty("order","-999","important");
 card.classList.remove("f9-page-hidden");
 if(card.style.display==="none")card.style.removeProperty("display");
 var ph=card.querySelector(".ph");
 if(ph&&!ph.querySelector(".f18-badge")){
  var b=document.createElement("span");b.className="f18-badge";
  b.textContent="★ NOUVEAU";ph.appendChild(b);}}
function run23(){
 if(Date.now()<clearUntil&&Date.now()-lastType>400){
  var main=document.getElementById("catSearch");
  if(main&&main.value){searchInputs().forEach(function(i){if(i.value)i.value="";});
   main.dispatchEvent(new Event("input",{bubbles:true}));}}
 fixCards23();fixTitle23();fixPrice23();fixAir23();}
run23();setInterval(run23,800);
var g23=document.getElementById("catGrid");
if(g23)new MutationObserver(function(){clearTimeout(g23.__f23t);
 g23.__f23t=setTimeout(run23,150);}).observe(g23,{childList:true});
})();

/* ===== v24: Ajouter cards delegated + Favoris never blank + wallet crumb =====
   1. Ajouter au panier still dead on cards: the handler lived in a
      per-button onclick assigned when the button was created, so any
      native rerender / repair pass that replaced or moved the button
      could leave a visible button with no working handler, and the
      size picker could be created hidden behind card CSS. Fix: ONE
      delegated capture handler on document for .f19-add / .f19-size
      (survives every rerender), sizes read from the card OR the
      product itself, picker forced visible (CSS v24) and scrolled
      into view. Wallets add directly; sized products open the inline
      pointure picker, tapping a pointure adds via native addToCart.
   2. Favoris blank: favorites could exist (local + account union,
      see v14 mark v24) while no favorite card was in the DOM —
      category/search filter active, or beyond the first native page,
      or hidden by the pager. Fix: in Favoris view, favorite cards
      are always unhidden (CSS v24), the catalogue is expanded via
      load-more, and if still absent the filters are reset once and
      Favoris re-enabled. Empty list shows the empty message, never
      a blank grid.
   3. Wallet breadcrumb: the sheet crumb was hard-coded
      "Chaussures et sabots › Sabots" for every product, and gallery
      captions said "semelle" on wallets. Fix: crumb + captions
      follow the actual product category. */
(function(){
"use strict";
function toast24(msg){var t=document.getElementById("toast");if(!t)return;
 t.textContent=msg;t.classList.add("show");
 clearTimeout(t.__f24);t.__f24=setTimeout(function(){t.classList.remove("show");},2600);}
function prodOf(card){
 var open=card&&card.querySelector("[data-open]");
 var id=(card&&card.getAttribute("data-pid"))||(open&&open.getAttribute("data-open"))||"";
 return {id:id,prod:(id&&window.__wsById)?window.__wsById(id):null,open:open};}
function sizesOf24(card,prod){
 var out=[];
 card.querySelectorAll(".v58-sizes .v111-size,.sizes .size[data-size]").forEach(function(s){
  var v=(s.getAttribute("data-size")||s.textContent||"").trim();
  if(v&&out.indexOf(v)===-1)out.push(v);});
 if(!out.length&&prod&&Array.isArray(prod.sizeList))
  prod.sizeList.forEach(function(v){v=String(v).trim();
   if(v&&out.indexOf(v)===-1)out.push(v);});
 return out;}
function doAdd24(card,size,btn,pid,color){
 var p=card?prodOf(card):{id:pid||"",prod:null,open:null};
 if(pid&&pid!==p.id){p.id=pid;p.prod=window.__wsById?window.__wsById(pid):null;}
 if(!p.prod||!window.__wsAddToCart){
  if(p.open)p.open.click(); /* fallback: same sheet as the photo */
  else toast24("Produit introuvable, réessayez");
  return false;}
 var dot=card?card.querySelector(".color-dot.sel"):null;
 var col=color||(dot?dot.getAttribute("data-color")||"":"");
 var ok=window.__wsAddToCart(p.prod,size,1,col,false);
 if(ok&&btn){var old="🛍 Ajouter au panier";btn.textContent="✓ Ajouté au panier";
  btn.classList.add("f19-added");
  setTimeout(function(){btn.textContent=old;btn.classList.remove("f19-added");},1600);}
 return ok;}
function closePicker26(){
 document.querySelectorAll("body>.f19-sizes,body>.f25-picker-bg,#catGrid .f19-sizes,#catGrid .f25-picker-bg")
  .forEach(function(x){x.remove();});}
function openPicker24(card,btn,sizes){
 var p0=prodOf(card);
 var old=document.querySelector("body>.f19-sizes");
 if(old&&old.getAttribute("data-pid")===p0.id){closePicker26();return;}
 closePicker26();
 var pick=document.createElement("div");
 pick.className="f19-sizes f24-sizes f25-picker f26-picker";
 pick.setAttribute("data-pid",p0.id||"");
 var dot0=card.querySelector(".color-dot.sel");
 pick.setAttribute("data-color",dot0?dot0.getAttribute("data-color")||"":"");
 pick.setAttribute("role","group");
 pick.setAttribute("aria-label","Choisissez votre pointure");
 var nm=(card.querySelector("h3")||{}).textContent||"Produit";
 pick.innerHTML='<button type="button" class="f25-picker-x" aria-label="Fermer">✕</button>'+
  '<span class="f19-sizes-label"></span>';
 pick.querySelector(".f19-sizes-label").textContent=nm.trim()+" — choisissez votre pointure :";
 var bd=document.createElement("div");bd.className="f25-picker-bg f26-picker-bg";
 bd.setAttribute("aria-hidden","true");document.body.appendChild(bd);
 sizes.forEach(function(sz){
  var chip=document.createElement("button");
  chip.type="button";chip.className="f19-size f24-size";
  chip.textContent=sz;chip.setAttribute("data-f24-size",sz);
  chip.setAttribute("aria-label","Pointure "+sz);
  pick.appendChild(chip);});
 document.body.appendChild(pick); /* v26 portal: above backdrop/bottom nav */
 toast24("Choisissez votre pointure");}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 var chip=t.closest(".f19-size");
 if(chip){
  e.preventDefault();e.stopImmediatePropagation();
  if(chip.dataset.f26Busy)return; /* double-tap: add once only */
  var pick=chip.closest(".f19-sizes");
  var pid=pick?pick.getAttribute("data-pid"):"";
  var cardC=chip.closest("article.card")||
   (pid?document.querySelector('#catGrid article.card[data-pid="'+pid+'"]'):null);
  var size=chip.getAttribute("data-f24-size")||chip.textContent.trim();
  if(pick)pick.querySelectorAll(".f19-size").forEach(function(x){
   x.classList.toggle("sel",x===chip);});
  chip.dataset.f26Busy="1";chip.disabled=true;
  var btnC=cardC?cardC.querySelector(".f19-add"):null;
  var ok=doAdd24(cardC,size,btnC,pid,pick?pick.getAttribute("data-color"):"");
  if(ok){setTimeout(closePicker26,300);}
  else{delete chip.dataset.f26Busy;chip.disabled=false;
   chip.classList.remove("sel");} /* native refused (stock): stay open */
  return;}
 var btn=t.closest("#catGrid .f19-add");
 if(!btn)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(btn.disabled)return;
 var card=btn.closest("article.card");if(!card)return;
 var p=prodOf(card),sizes=sizesOf24(card,p.prod);
 if(sizes.length){openPicker24(card,btn,sizes);return;}
 if(p.prod&&p.prod.sizes){ /* sized product, no sizes found: sheet */
  toast24("Choisissez votre pointure d'abord");
  if(p.open)p.open.click();
  return;}
 doAdd24(card,"",btn); /* portefeuille: direct add */
},true);
/* --- Favoris never blank --- */
function favIds24(){
 var out=[];
 try{(JSON.parse(localStorage.getItem("ws_fav_ids_v14")||"[]")||[])
  .forEach(function(id){if(id&&out.indexOf(id)<0)out.push(id);});}catch(e){}
 try{var c=JSON.parse(localStorage.getItem("ws_client_session_v1")||"null");
  var u=c&&(c.profile||c.client||c);
  if(u&&Array.isArray(u.favorites))u.favorites.forEach(function(id){
   if(id&&out.indexOf(id)<0)out.push(id);});}catch(e){}
 return out;}
var lastRescue=0,rescueTries=0;
function favRescue(){
 var on=window.__f9FavOn&&window.__f9FavOn();
 var grid=document.getElementById("catGrid");if(!grid)return;
 var ids=favIds24();
 /* dashboard counter = real favorites, not just rendered hearts */
 document.querySelectorAll(".f10-n-fav").forEach(function(el){
  if(el.textContent!==String(ids.length))el.textContent=ids.length;});
 if(!on){rescueTries=0;return;}
 /* favorite cards present: always visible in Favoris view */
 var present=0;
 grid.querySelectorAll("article.card").forEach(function(c){
  if(ids.indexOf(c.getAttribute("data-pid"))>-1){
   present++;
   if(!c.classList.contains("f14-is-fav"))c.classList.add("f14-is-fav");
   if(c.classList.contains("f9-page-hidden"))c.classList.remove("f9-page-hidden");
   if(c.style.display==="none")c.style.removeProperty("display");}});
 var empty=document.querySelector(".f14-fav-empty");
 if(!ids.length){ /* truly empty: message, not blank */
  if(!empty){empty=document.createElement("div");
   empty.className="f14-fav-empty";
   empty.innerHTML="<b>Aucun favori pour le moment</b><span>Touchez le cœur sur un produit pour l'ajouter ici.</span>";
   grid.after(empty);}
  if(empty.style.display!=="flex")empty.style.display="flex";
  return;}
 if(empty&&empty.style.display!=="none")empty.style.display="none";
 if(present>0){rescueTries=0;return;}
 /* favorites exist but no card in DOM: expand, then reset filters
    (capped: a stale favorite id must not loop resets forever) */
 if(rescueTries>=4)return;
 var now=Date.now();if(now-lastRescue<2500)return;lastRescue=now;rescueTries++;
 var more=document.getElementById("loadMoreBtn");
 if(more&&!more.hidden){more.click();
  setTimeout(function(){if(window.__f9SetFav)window.__f9SetFav(true);},500);
  return;}
 var tout=document.querySelector('#v70Cats button[data-v70cat="tout"]');
 var reset=document.getElementById("resetFilters");
 if(tout&&!tout.classList.contains("sel"))tout.click();
 else if(reset)reset.click();
 else return;
 /* category/reset exits Favoris (v12) — come back once rerendered */
 setTimeout(function(){if(window.__f9SetFav)window.__f9SetFav(true);},450);
 setTimeout(function(){if(window.__f9SetFav)window.__f9SetFav(true);},1100);}
/* --- Wallet / category breadcrumb + gallery captions --- */
function crumb24(){
 var m=(location.hash||"").match(/#produit\/([^/?#]+)/);
 var crumb=document.querySelector("#productModal .f8-crumb");
 if(!m||!crumb)return;
 var id=decodeURIComponent(m[1]);
 var prod=window.__wsById?window.__wsById(id):null;
 var cat=prod?String(prod.cat||""):"";
 var name=prod?String(prod.name||""):"";
 var wallet=cat==="wallets"||/portefeuille/i.test(name);
 var want=wallet?"Portefeuilles  ›  Portefeuille  ›  WANTED STYLE"
  :cat==="bundles"?"Packs  ›  Bundle  ›  WANTED STYLE"
  :cat==="enfants"?"Enfants  ›  Sabots enfants  ›  WANTED STYLE"
  :cat==="sport"?"Sport  ›  Sabots sport  ›  WANTED STYLE"
  :cat==="nouvelle-collection"?"Nouvelle Collection  ›  Sabots  ›  WANTED STYLE"
  :"Chaussures et sabots  ›  Sabots  ›  WANTED STYLE";
 if(crumb.textContent!==want)crumb.textContent=want;
 if(wallet){
  ["galCap","lbCap"].forEach(function(cid){
   var el=document.getElementById(cid);if(!el)return;
   var v=el.textContent.replace(/Côté \/ semelle/g,"Vue de côté")
    .replace(/\bSemelle\b/g,"Détail");
   if(v!==el.textContent)el.textContent=v;});
  document.querySelectorAll("#galThumbs .gal-thumb").forEach(function(b){
   var a=b.getAttribute("aria-label")||"";
   var na=a.replace(/Côté \/ semelle/g,"Vue de côté")
    .replace(/\bSemelle\b/g,"Détail");
   if(na!==a)b.setAttribute("aria-label",na);});
  var img=document.getElementById("modalImg");
  if(img&&/\bsemelle\b/i.test(img.alt||""))
   img.alt=img.alt.replace(/\bsemelle\b/gi,"détail");}}
function run24(){favRescue();crumb24();}
run24();setInterval(run24,600);
window.addEventListener("hashchange",function(){setTimeout(crumb24,120);});
})();

/* ===== v25: Ajouter root cause + Air first + hearts + Favoris pager
   + side menu separation (Adidas-clean: each thing in its place) =====
   1. Ajouter dead, real root causes stacked:
      a) TWO handlers owned the same button: per-button onclick from
         v19/v23 (toggle: open picker / remove picker) AND the v24
         delegated capture handler. Depending on which button instance
         a rerender left in the DOM, a tap could open then instantly
         close the picker, or hit a button whose onclick belonged to a
         replaced card — visible button, no visible effect.
         Fix: v24 delegated handler is the ONLY owner (stopImmediate-
         Propagation there); every legacy onclick on .f19-add/.f19-size
         is cleared here on every pass, so no second toggle can fire.
      b) The picker rendered INSIDE the card, under sticky category
         bar / bottom nav, clipped by card overflow — even when it
         opened, the client often never saw it. Fix: picker is now a
         fixed bottom sheet (CSS v25) with backdrop, product name,
         big pointure chips and a ✕ — always visible on the phone.
   2. Air Orange first: tidy.js regroups the grid by model (Mind Sport
      rank 0, Air rank 50) after every rerender, so DOM pinning alone
      ping-pongs and loses. Visual order -9999 (CSS) + class reapplied
      here wins without fighting tidy; DOM move is throttled. Explicit
      sort/search/other category/favoris still respected.
   3. Hearts: repainted from the local+account union, red fill CSS for
      every heart variant (card, sheet, buy bar), counter = union.
   4. AFFICHER PLUS in Favoris: the pager was rebuilt only after the
      native catalogue finished expanding, so a stale AFFICHER PLUS
      stayed visible over 2 favorites. Here it is hidden whenever the
      favorite count fits one page, and the info reads "X / X favoris".
   5. Side menu (hamburger panel + desktop sidebar): rebuilt in clear
      separated sections — CATALOGUE / MON COMPTE / AIDE — each row
      goes DIRECTLY to its place: categories click the real one-line
      category filter (same handler as the bar, scrolls to catalogue),
      Favoris opens favorites, Panier/Compte open their drawers.
      Old clone links (no handler / wrong destination) are gone. */
(function(){
"use strict";
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function favIds25(){
 var out=[];
 try{(JSON.parse(localStorage.getItem("ws_fav_ids_v14")||"[]")||[])
  .forEach(function(id){if(id&&out.indexOf(id)<0)out.push(id);});}catch(e){}
 try{var c=JSON.parse(localStorage.getItem("ws_client_session_v1")||"null");
  var u=c&&(c.profile||c.client||c);
  if(u&&Array.isArray(u.favorites))u.favorites.forEach(function(id){
   if(id&&out.indexOf(id)<0)out.push(id);});}catch(e){}
 return out;}
/* --- 1. legacy onclicks off: one owner for Ajouter --- */
function clearLegacy(){
 $$("#catGrid .f19-add,#catGrid .f19-size,body>.f19-sizes .f19-size").forEach(function(b){
  if(b.onclick)b.onclick=null;});}
/* picker close: ✕, backdrop, Escape */
function closePickers(){
 $$("#catGrid .f19-sizes,body>.f19-sizes").forEach(function(p){p.remove();});
 $$("#catGrid .f25-picker-bg,body>.f25-picker-bg").forEach(function(p){p.remove();});}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 if(t.closest(".f25-picker-x,.f25-picker-bg")){
  e.preventDefault();e.stopImmediatePropagation();closePickers();}
},true);
document.addEventListener("keydown",function(e){
 if(e.key==="Escape")closePickers();});
/* --- 2. Air Orange first (visual, no tidy fight) --- */
var lastAirMove=0;
function airFirst(){
 var grid=document.getElementById("catGrid");if(!grid)return;
 var card=grid.querySelector('article.card[data-pid="air-orange-noir"]');
 if(!card)return;
 var sort=document.getElementById("sortSel");
 var sorting=sort&&sort.value&&sort.value!=="featured";
 var searching=$$('#catSearch,input[type="search"]').some(function(i){
  return i.value&&i.value.trim();});
 var sel=$("#v70Cats button.sel");
 var cat=sel?sel.getAttribute("data-v70cat"):"tout";
 var inScope=!cat||/^(tout|homme|sport)$/i.test(cat);
 var fav=document.body.classList.contains("f14-fav-only");
 if(sorting||searching||!inScope||fav){
  card.classList.remove("f25-air-first");
  if(card.style.getPropertyValue("order")==="-9999")
   card.style.removeProperty("order");
  return;}
 if(!card.classList.contains("f18-highlight"))
  card.classList.add("f18-highlight");
 if(!card.classList.contains("f25-air-first"))
  card.classList.add("f25-air-first");
 if(card.style.getPropertyValue("order")!=="-9999"||
    card.style.getPropertyPriority("order")!=="important")
  card.style.setProperty("order","-9999","important");
 if(card.classList.contains("f9-page-hidden"))
  card.classList.remove("f9-page-hidden");
 if(card.style.display==="none")card.style.removeProperty("display");
 var ph=card.querySelector(".ph");
 if(ph&&!ph.querySelector(".f18-badge")){
  var b=document.createElement("span");b.className="f18-badge";
  b.textContent="★ NOUVEAU";ph.appendChild(b);}
 /* DOM first too, throttled so tidy regroup cannot loop with us */
 var now=Date.now();
 if(grid.firstElementChild!==card&&now-lastAirMove>2500){
  lastAirMove=now;grid.insertBefore(card,grid.firstElementChild);}}
/* --- 3+4. hearts repaint + Favoris pager --- */
function heartsAndPager(){
 var ids=favIds25();
 $$("#catGrid article.card").forEach(function(c){
  var id=c.getAttribute("data-pid")||"";
  var on=ids.indexOf(id)>-1;
  if(on!==c.classList.contains("f14-is-fav"))
   c.classList.toggle("f14-is-fav",on);
  var h=c.querySelector(".fav-btn");
  if(h){
   if(h.classList.contains("sel")!==on)h.classList.toggle("sel",on);
   var ap=on?"true":"false";
   if(h.getAttribute("aria-pressed")!==ap)h.setAttribute("aria-pressed",ap);}});
 $$(".f10-n-fav").forEach(function(el){
  if(el.textContent!==String(ids.length))el.textContent=ids.length;});
 if(!document.body.classList.contains("f14-fav-only")){
  var nm=document.getElementById("loadMoreBtn");
  if(nm&&nm.dataset.f25Hid){delete nm.dataset.f25Hid;nm.hidden=false;}
  return;}
 /* favorite cards always visible in Favoris view */
 var present=0;
 $$("#catGrid article.card.f14-is-fav").forEach(function(c){
  present++;
  if(c.classList.contains("f9-page-hidden"))
   c.classList.remove("f9-page-hidden");
  if(c.style.display==="none")c.style.removeProperty("display");});
 var more=$(".f9-pager .f9-more"),info=$(".f9-pager .f9-page-info");
 var nativeMore=document.getElementById("loadMoreBtn");
 if(ids.length<=24){
  if(more)more.style.setProperty("display","none","important");
  if(nativeMore&&!nativeMore.hidden){
   nativeMore.dataset.f25Hid="1";nativeMore.hidden=true;}
  if(info){
   var want=ids.length?ids.length+" / "+ids.length+" favori"+
     (ids.length>1?"s":""):"Aucun favori pour le moment";
   if(info.textContent!==want)info.textContent=want;}}
 else if(more)more.style.removeProperty("display");}
/* --- 5. side menu: separated sections, direct destinations --- */
var CATS25=[["tout","Tout le catalogue"],["homme","Homme"],
 ["femme","Femme"],["enfants","Enfants"],
 ["portefeuilles","Portefeuilles"],["nouveau","Nouveautés"],
 ["packs","Packs"]];
function goCat(key){
 if(window.__f9SetFav)window.__f9SetFav(false);
 var b=document.querySelector('#v70Cats button[data-v70cat="'+key+'"]');
 if(b){b.click();return;}
 var sec=document.getElementById("produits");
 if(sec)sec.scrollIntoView({behavior:"smooth",block:"start"});}
function closeMenu(){
 var p=document.getElementById("mobileMenu");
 if(p)p.classList.remove("open");
 var btn=document.getElementById("mobileMenuBtn");
 if(btn){btn.setAttribute("aria-expanded","false");btn.textContent="☰";}}
function menuRow(label,act,key,href){
 var r=document.createElement(href?"a":"button");
 r.className="f25-menu-row";r.setAttribute("data-f25-act",act);
 if(key)r.setAttribute("data-f25-cat",key);
 if(href){r.href=href;r.target="_blank";r.rel="noopener";}
 else r.type="button";
 r.innerHTML='<span></span><span class="f25-menu-chev" aria-hidden="true">›</span>';
 r.querySelector("span").textContent=label;
 return r;}
function buildMenu(){
 var header=$("header.nav");if(!header)return;
 var panel=document.getElementById("mobileMenu");
 if(!panel){panel=document.createElement("nav");panel.id="mobileMenu";
  panel.setAttribute("aria-label","Menu");header.appendChild(panel);}
 if(panel.dataset.f25==="1"&&panel.querySelector(".f25-menu-sec")){
  syncMenuActive(panel);return;}
 panel.dataset.f25="1";panel.dataset.f97="1"; /* mobileMenu97: hands off */
 panel.innerHTML="";
 function section(title,rows){
  var sec=document.createElement("div");sec.className="f25-menu-sec";
  var h=document.createElement("div");h.className="f25-menu-title";
  h.textContent=title;sec.appendChild(h);
  rows.forEach(function(r){sec.appendChild(r);});
  panel.appendChild(sec);}
 section("Catalogue",CATS25.map(function(c){
  return menuRow(c[1],"cat",c[0]);}));
 section("Mon compte",[
  menuRow("Favoris","fav"),menuRow("Panier / Commandes","cart"),
  menuRow("Compte","account")]);
 section("Aide",[
  menuRow("WhatsApp — 0708787459","wa",null,
   "https://wa.me/212708787459"),
  menuRow("Instagram — @wantedstore.ma","ig",null,
   "https://www.instagram.com/wantedstore.ma/")]);
 syncMenuActive(panel);}
function syncMenuActive(panel){
 var sel=$("#v70Cats button.sel");
 var key=sel?sel.getAttribute("data-v70cat"):"tout";
 $$(".f25-menu-row[data-f25-cat]",panel).forEach(function(r){
  var on=r.getAttribute("data-f25-cat")===key&&
   !document.body.classList.contains("f14-fav-only");
  if(on!==r.classList.contains("on"))r.classList.toggle("on",on);});}
/* desktop sidebar: same separated categories, direct clicks */
function buildSideCats(){
 var side=$(".f10-side");if(!side)return;
 if(side.querySelector(".f25-side-cats"))return;
 var nav=side.querySelector("nav");if(!nav)return;
 var box=document.createElement("div");box.className="f25-side-cats";
 var h=document.createElement("div");h.className="f25-menu-title";
 h.textContent="Catalogue";box.appendChild(h);
 CATS25.forEach(function(c){
  var b=document.createElement("button");b.type="button";
  b.setAttribute("data-f25-act","cat");
  b.setAttribute("data-f25-cat",c[0]);b.textContent=c[1];
  box.appendChild(b);});
 nav.after(box);}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 var row=t.closest("[data-f25-act]");if(!row)return;
 var act=row.getAttribute("data-f25-act");
 if(act==="wa"||act==="ig"){closeMenu();return;} /* real links */
 e.preventDefault();e.stopImmediatePropagation();
 closeMenu();
 if(act==="cat")goCat(row.getAttribute("data-f25-cat"));
 else if(act==="fav"){
  if(window.__f9SetFav)window.__f9SetFav(true);
  var sec=document.getElementById("produits");
  if(sec)setTimeout(function(){
   sec.scrollIntoView({behavior:"smooth",block:"start"});},60);}
 else if(act==="cart"){var cf=document.getElementById("cartFab");
  if(cf)cf.click();}
 else if(act==="account"){var af=document.getElementById("accountFab");
  if(af)af.click();}
},true);
function run25(){
 clearLegacy();airFirst();heartsAndPager();
 buildMenu();buildSideCats();}
run25();setInterval(run25,450);
var g25=document.getElementById("catGrid");
if(g25)new MutationObserver(function(){
 clearTimeout(g25.__f25t);g25.__f25t=setTimeout(run25,120);})
 .observe(g25,{childList:true});
})();

/* ===== v28: premium cards — category label from real product name =====
   Design only. Guarded/idempotent, no observer loop: a light tick +
   childList observer on the grid (same pattern as v25). Category is
   derived from the product's own name, never invented data. */
(function(){
"use strict";
function catOf(name){
 name=(name||"").toLowerCase();
 if(name.indexOf("portefeuille")>-1||name.indexOf("wallet")>-1)
  return "Portefeuilles";
 if(name.indexOf("kids")>-1||name.indexOf("enfant")>-1)
  return "Enfants";
 if(name.indexOf("pack")>-1||name.indexOf("bundle")>-1)
  return "Packs";
 return "Sabots Style Crocs";}
function run28(){
 document.querySelectorAll("#catGrid article.card").forEach(function(c){
  var body=c.querySelector(".card-body");if(!body)return;
  if(!body.querySelector(".f28-cat")){
   var d=document.createElement("div");d.className="f28-cat";
   d.textContent=catOf(c.getAttribute("data-name")||
    (body.querySelector("h3")||{}).textContent);
   body.insertBefore(d,body.firstChild);}
  var img=c.querySelector(".ph img");
  if(img){
   if(!img.getAttribute("alt"))
    img.setAttribute("alt",c.getAttribute("data-name")||"Produit");
   if(!img.getAttribute("decoding"))img.setAttribute("decoding","async");}
 });}
run28();setInterval(run28,900);
var g28=document.getElementById("catGrid");
if(g28)new MutationObserver(function(){
 clearTimeout(g28.__f28t);g28.__f28t=setTimeout(run28,140);})
 .observe(g28,{childList:true});
})();

/* WANTED STYLE v29 homepage — mockup layout, real products/actions only.
   Append to fix9.js after approval. No prices/products invented:
   images/names/prices are read from the existing catalogue cards. */
(function(){
"use strict";
if(window.__f29Home)return;window.__f29Home=1;
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function cards(){return $$("#catGrid article.card")}
function nameOf(c){return (c.getAttribute("data-name")||(($("h3",c)||{}).textContent)||"Produit").trim()}
function imgOf(c){var i=$(".ph img",c)||$("img",c);return i?(i.currentSrc||i.src||""):""}
function priceOf(c){var p=$(".card-price .p",c)||$(".card-price",c);return p?p.textContent.replace(/\s+/g," ").trim():""}
function pick(words,fallback){
 var cs=cards();
 for(var w=0;w<words.length;w++)for(var i=0;i<cs.length;i++)
  if(nameOf(cs[i]).toLowerCase().indexOf(words[w])>-1&&imgOf(cs[i]))return cs[i];
 return cs[fallback||0]||cs[0];}
function goCat(key){
 var b=$('#v70Cats button[data-v70cat="'+key+'"]');
 if(b)b.click();
 var sec=document.getElementById("produits");
 if(sec)setTimeout(function(){sec.scrollIntoView({behavior:"smooth",block:"start"})},70);}
function openCard(c){
 if(!c)return;
 var t=$(".ph-open",c)||$("[data-open]",c)||$(".ph img",c);
 if(t)t.click();}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;
 if(html!=null)e.innerHTML=html;return e}
function build(){
 if(document.querySelector(".f29-home"))return true;
 var sec=document.getElementById("produits");
 var cs=cards();
 if(!sec||cs.length<4||!imgOf(cs[0]))return false;
 document.body.classList.add("f29-on");
 var air=pick(["air orange"],0),mind=pick(["mind sport"],1),
     platform=pick(["platform charms"],2),wallet=pick(["portefeuille"],3),
     kids=pick(["kids","enfant"],4),pack=pick(["pack","bundle"],5);
 /* top bar + centre nav */
 var header=$("header.nav");
 if(header&&!$(".f29-topbar")){
  var bar=el("div","f29-topbar",
   "<span>Livraison gratuite à Laâyoune</span><span>•</span>"+
   "<span>Paiement à la livraison</span>"+
   '<a href="https://wa.me/212708787459" target="_blank" rel="noopener">WhatsApp : 0708787459 →</a>');
  header.parentNode.insertBefore(bar,header);
  var nav=el("nav","f29-nav");nav.setAttribute("aria-label","Catégories");
  [["Nouveautés","nouvelle-collection"],["Femme","femme"],["Homme","homme"],
   ["Enfants","enfants"],["Portefeuilles","portefeuilles"],["Promo","tout"]]
   .forEach(function(n){var b=el("button","",n[0]);b.type="button";
    b.addEventListener("click",function(){goCat(n[1])});nav.appendChild(b);});
  var icons=$(".nav-icons",header);
  if(icons)icons.parentNode.insertBefore(nav,icons);}
 /* hero + category circles, before catalogue */
 var home=el("div","f29-home");
 home.innerHTML=
  '<section class="f29-hero"><div class="f29-hero-copy">'+
  '<div class="f29-eyebrow">Nouveauté</div>'+
  "<h1>Le confort,<br>à votre style.</h1>"+
  "<p>Des sabots légers, confortables et faciles à porter tous les jours, "+
  "avec livraison partout au Maroc et paiement à la livraison.</p>"+
  '<div class="f29-actions"><button type="button" class="f29-btn" data-f29="hero">Commander →</button>'+
  '<button type="button" class="f29-link" data-f29="trend">Voir les tendances</button></div>'+
  '<div class="f29-dots"><b>●</b> ○ ○&nbsp;&nbsp;01 / 03</div></div>'+
  '<div class="f29-hero-img"><img alt="">'+
  '<button type="button" class="f29-price-chip" data-f29="hero"><small></small>'+
  "<span><i></i>à partir de <b></b></span></button></div></section>"+
  '<section class="f29-cats" aria-label="Catégories"></section>';
 var heroImg=$(".f29-hero-img img",home);
 heroImg.src=imgOf(air);heroImg.alt=nameOf(air);
 $(".f29-price-chip small",home).textContent=nameOf(air);
 $(".f29-price-chip b",home).textContent=priceOf(air);
 var catsBox=$(".f29-cats",home);
 [["Femme","femme",platform],["Homme","homme",mind],["Enfants","enfants",kids],
  ["Portefeuilles","portefeuilles",wallet],["Packs","bundles",pack]]
 .forEach(function(c){
  var b=el("button","f29-cat");b.type="button";
  b.innerHTML="<span><img alt=''></span>"+c[0]+" →";
  var im=$("img",b);im.src=imgOf(c[2]);im.alt=c[0];
  b.addEventListener("click",function(){goCat(c[1])});
  catsBox.appendChild(b);});
 sec.parentNode.insertBefore(home,sec);
 $$('[data-f29="hero"]',home).forEach(function(b){
  b.addEventListener("click",function(){openCard(air)})});
 $('[data-f29="trend"]',home).addEventListener("click",function(){goCat("tout")});
 /* Trending Now heading over the real catalogue grid */
 var wrap=$(".wrap",sec)||sec;
 if(!$(".f29-trend-head",sec)){
  var head=el("div","f29-trend-head","<h2>Tendances du moment</h2>");
  var all=el("button","","Tout voir →");all.type="button";
  all.addEventListener("click",function(){goCat("tout")});
  head.appendChild(all);wrap.insertBefore(head,wrap.firstChild);}
 /* promos + trust + moods + club after catalogue */
 var after=el("div","f29-after");
 after.innerHTML=
  '<section class="f29-promos">'+
  '<button type="button" class="f29-promo" data-f29="mind"><img alt="">'+
  '<span class="f29-promo-copy"><small>Nouvelle saison</small>'+
  "<h3>Bold by<br>Design.</h3>"+
  '<span class="f29-pill">Découvrir Mind Sport →</span></span></button>'+
  '<button type="button" class="f29-promo light" data-f29="platform"><img alt="">'+
  '<span class="f29-promo-copy"><small>Make it yours</small>'+
  "<h3>Platform<br>Charms</h3><p>Le style qui se remarque, "+
  "pointures 40 à 44.</p>"+
  '<span class="f29-pill">Commander →</span></span></button></section>'+
  '<section class="f29-trust">'+
  "<div><b>Confort léger</b><span>Facile à porter toute la journée.</span></div>"+
  "<div><b>Livraison au Maroc</b><span>Gratuite à Laâyoune, frais selon la ville ailleurs.</span></div>"+
  "<div><b>Paiement à la livraison</b><span>Payez seulement quand vous recevez votre commande.</span></div></section>"+
  '<section class="f29-sec"><div class="f29-sec-head"><h2>Shop by Mood</h2>'+
  '<button type="button" class="f29-link" data-f29="all">Toutes les collections →</button></div>'+
  '<div class="f29-moods"></div></section>'+
  '<section class="f29-club"><div><small>WANTED STYLE CLUB</small>'+
  "<h2>Les nouveautés, en premier.</h2>"+
  "<p>Suivez les nouveaux modèles et les promos sur WhatsApp et Instagram.</p>"+
  '<a class="f29-btn" style="display:inline-block;text-decoration:none" '+
  'href="https://wa.me/212708787459" target="_blank" rel="noopener">Nous rejoindre →</a></div>'+
  '<img alt=""></section>';
 var promoImgs=$$(".f29-promo img",after);
 promoImgs[0].src=imgOf(mind);promoImgs[0].alt=nameOf(mind);
 promoImgs[1].src=imgOf(platform);promoImgs[1].alt=nameOf(platform);
 var moods=$(".f29-moods",after);
 [["City Ready","homme",air],["Cozy at Home","femme",platform],
  ["Kids Style","enfants",kids]].forEach(function(m){
  var b=el("button","f29-mood");b.type="button";
  b.innerHTML="<img alt=''><span class='f29-mood-copy'><b>"+m[0]+
   "</b><span>Découvrir →</span></span>";
  var im=$("img",b);im.src=imgOf(m[2]);im.alt=m[0];
  b.addEventListener("click",function(){goCat(m[1])});
  moods.appendChild(b);});
 var clubImg=$(".f29-club img",after);
 clubImg.src=imgOf(wallet);clubImg.alt=nameOf(wallet);
 $('[data-f29="mind"]',after).addEventListener("click",function(){openCard(mind)});
 $('[data-f29="platform"]',after).addEventListener("click",function(){openCard(platform)});
 $('[data-f29="all"]',after).addEventListener("click",function(){goCat("tout")});
 sec.parentNode.insertBefore(after,sec.nextSibling);
 return true;}
if(!build()){
 var tries=0,t=setInterval(function(){
  if(build()||++tries>40)clearInterval(t);},300);}
})();

/* ===== V30 product sheet mockup layer (append to fix9.js) =====
   Injects top bar (back / WANTED STYLE / share / heart), badge pill,
   side labels, photo counter, SAVE pill, feature row, stock line.
   All actions proxy the existing real handlers; no fake data. */
(function(){
"use strict";
function $(s,r){return (r||document).querySelector(s)}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;
 if(html!=null)e.innerHTML=html;return e}
function ensure(){
 var modal=$("#productModal");if(!modal)return;
 if(!$(".f30-top",modal)){
  var top=el("div","f30-top");
  var back=el("button","f30-circ","‹");back.type="button";back.setAttribute("aria-label","Retour");
  back.addEventListener("click",function(){var c=$("#modalClose",modal);if(c)c.click();});
  var brand=el("div","f30-brand","WANTED <b>STYLE</b>");
  var right=el("div","f30-top-right");
  var share=el("button","f30-circ","⤴");share.type="button";share.setAttribute("aria-label","Partager");
  share.addEventListener("click",function(){
   var t=($("#modalTitle",modal)||{}).textContent||"WANTED STYLE";
   var url=location.href;
   if(navigator.share){navigator.share({title:t+" | WANTED STYLE",url:url}).catch(function(){});}
   else if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){
    share.textContent="✓";setTimeout(function(){share.textContent="⤴"},1600);}).catch(function(){});}
  });
  var heart=el("button","f30-circ f30-heart","♡");heart.type="button";
  heart.setAttribute("aria-label","Ajouter aux favoris");
  heart.addEventListener("click",function(){var f=$("#modalFav",modal);if(f)f.click();});
  right.appendChild(share);right.appendChild(heart);
  top.appendChild(back);top.appendChild(brand);top.appendChild(right);
  modal.insertBefore(top,modal.firstChild);
 }
 var gal=$(".gal",modal);
 if(gal&&!$(".f30-pill",gal)){
  gal.appendChild(el("span","f30-pill","Premium"));
  gal.appendChild(el("span","f30-premium","Premium Collection"));
  gal.appendChild(el("div","f30-side",
   "<div>Léger</div><div>Facile<br>à nettoyer</div><div>Confort<br>iconique</div>"));
  gal.appendChild(el("span","f30-counter",""));
 }
 /* badge text from real modal badge */
 var pill=$(".f30-pill",modal),badge=$("#modalBadge",modal);
 if(pill){var bt=badge&&!badge.hidden?(badge.textContent||"").trim():"";
  var want=bt?bt+" ★":"Premium";
  if(pill.textContent!==want)pill.textContent=want;}
 /* photo counter from real thumbs */
 var counter=$(".f30-counter",modal),thumbs=$("#galThumbs",modal);
 if(counter&&thumbs){
  var items=thumbs.children.length,sel=0;
  for(var i=0;i<items;i++){if(/sel|active/.test(thumbs.children[i].className||""))sel=i;}
  var txt=items>1?(sel+1)+" / "+items:"";
  if(counter.textContent!==txt)counter.textContent=txt;
  counter.style.display=txt?"":"none";
 }
 /* SAVE pill from real prices */
 var price=$("#modalPrice",modal);
 if(price){
  var nums=(price.textContent||"").match(/\d+/g)||[];
  var save=$(".f30-save",modal);
  if(nums.length>=2&&+nums[1]>+nums[0]){
   var pct=Math.round((1-(+nums[0])/(+nums[1]))*100);
   if(!save){save=el("span","f30-save","");price.parentNode.insertBefore(save,price.nextSibling);}
   var st="ÉCONOMISEZ "+pct+"%";
   if(save.textContent!==st)save.textContent=st;
   save.style.display="";
  }else if(save){save.style.display="none";}
 }
 /* heart state mirrors real favoris button */
 var heartBtn=$(".f30-heart",modal),fav=$("#modalFav",modal);
 if(heartBtn&&fav){
  var on=fav.getAttribute("aria-pressed")==="true"||/sel|active|on/.test(fav.className||"");
  var glyph=on?"♥":"♡";
  if(heartBtn.textContent!==glyph)heartBtn.textContent=glyph;
  heartBtn.classList.toggle("f30-fav-on",on);
 }
 /* feature row + stock line, once */
 var body=$(".modal-body",modal),opts=$(".order-options",modal);
 if(body&&opts&&!$(".f30-features",body)){
  var feats=el("div","f30-features",
   "<div><i>🪶</i><b>Ultra-léger</b><span>Confort toute la journée</span></div>"+
   "<div><i>🦶</i><b>Confort total</b><span>Semelle souple</span></div>"+
   "<div><i>💧</i><b>Facile à nettoyer</b><span>Un simple rinçage</span></div>");
  body.insertBefore(feats,opts);
  var stock=el("div","f30-stock",
   "<span>Paiement à la livraison</span><span>En stock <span class='dot'>●</span> Livraison Maroc</span>");
  opts.parentNode.insertBefore(stock,opts.nextSibling);
 }
}
ensure();
setInterval(ensure,700);
})();

/* ===== v31: close X guaranteed + Escape =====
   Native #modalClose already closes (closeAll + scroll restore);
   v31 only guarantees it exists, says x, and is labelled. If a
   rerender ever drops it, recreate it wired to the same close path
   (click overlay close via native handler fallback: remove .open). */
(function(){
"use strict";
function ensureX(){
 var modal=document.getElementById("productModal");
 if(!modal)return;
 var x=document.getElementById("modalClose");
 if(!x){
  x=document.createElement("button");
  x.className="modal-close";x.id="modalClose";x.type="button";
  x.addEventListener("click",function(){
   modal.classList.remove("open");
   var ov=document.getElementById("overlay");
   if(ov)ov.classList.remove("open","show");
   document.body.style.overflow="";
   if(location.hash.indexOf("#produit/")===0){
    history.replaceState(null,"",location.pathname+location.search);
   }
  });
  modal.insertBefore(x,modal.firstChild);
 }
 if(x.textContent.trim()!=="×")x.textContent="×";
 if(x.getAttribute("aria-label")!=="Fermer")x.setAttribute("aria-label","Fermer");
 if(x.getAttribute("title")!=="Fermer")x.setAttribute("title","Fermer");
}
ensureX();
setInterval(ensureX,700);
document.addEventListener("keydown",function(e){
 if(e.key!=="Escape")return;
 var modal=document.getElementById("productModal");
 var x=document.getElementById("modalClose");
 if(modal&&modal.classList.contains("open")&&x)x.click();
});
})();

/* v32 sheet blank fix */
/* ===== v32: sheet opens at the top, never mid-cream (append to fix9.js) =====
   Companion to v32-sheet-fix.css. The modal keeps its old scrollTop
   between products, so it can reopen scrolled into an empty area.
   Reset scroll once per open; guarded, no observer, no loop. */
(function(){
"use strict";
var wasOpen=false;
function tick(){
 var modal=document.querySelector("#productModal");
 if(!modal)return;
 var open=modal.classList.contains("open");
 if(open&&!wasOpen){
  modal.scrollTop=0;
  var grid=modal.querySelector(".modal-grid");
  if(grid)grid.scrollTop=0;
 }
 wasOpen=open;
}
tick();
setInterval(tick,300);
})();

/* ===== v33: rebuilt sheet — opens at the top, content guaranteed =====
   Companion to v33 CSS. The old sheet could reopen scrolled into the
   blank area and inline styles from older layers could keep children
   full-height/hidden on the phone. On every open: reset scroll, strip
   inline height/display/visibility from the sheet children, and make
   sure the photo + title are in view. Guarded tick, no observer. */
(function(){
"use strict";
var wasOpen=false;
function tick(){
 var modal=document.querySelector("#productModal");
 if(!modal)return;
 var open=modal.classList.contains("open");
 if(open&&!wasOpen){
  modal.scrollTop=0;
  var kids=modal.children;
  for(var i=0;i<kids.length;i++){
   var k=kids[i];
   if(k.id==="modalClose")continue;
   k.style.removeProperty("height");
   k.style.removeProperty("max-height");
   if(k.style.display==="none")k.style.removeProperty("display");
   k.style.removeProperty("visibility");
   k.style.removeProperty("opacity");
   k.style.removeProperty("transform");
  }
  var grid=modal.querySelector(".modal-grid");
  if(grid)grid.scrollTop=0;
  /* second pass after layout settles (images/fonts) */
  setTimeout(function(){if(modal.classList.contains("open"))modal.scrollTop=0;},120);
 }
 wasOpen=open;
}
tick();
setInterval(tick,300);
})();

/* ===== v35: full-test bug fixes =====
   Header search/favoris, category URL/title/active state, invalid
   product link message, colour dots, Porte-cartes label, form
   language (FR clean / AR), hero title space, and no stale
   persistence (city + validation errors cleared on load).
   Products/prices/cart/order/dashboard untouched. */
(function(){
"use strict";
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function rtl(){return document.documentElement.dir==="rtl"||/^ar/.test(document.documentElement.lang||"")}
var toastEl=null,toastT=null;
function toast(msg){
 if(!toastEl){toastEl=document.createElement("div");toastEl.className="f35-toast";
  toastEl.setAttribute("role","status");document.body.appendChild(toastEl);}
 toastEl.textContent=msg;toastEl.classList.add("show");
 clearTimeout(toastT);toastT=setTimeout(function(){toastEl.classList.remove("show")},2800);}

/* --- 1. header search + favoris really work --- */
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 var s=t.closest('header.nav .nav-icons a[aria-label*="Rechercher"]');
 if(s){
  e.preventDefault();e.stopPropagation();
  var open=document.body.classList.toggle("f9-search-open");
  var sec=document.getElementById("produits");
  if(sec)sec.scrollIntoView({behavior:"smooth",block:"start"});
  if(open)setTimeout(function(){
   var inp=document.getElementById("catSearch");
   if(inp)inp.focus({preventScroll:true});},420);
  return;
 }
 var h=t.closest("header.nav .f9-heart");
 if(h){
  e.preventDefault();e.stopPropagation();
  var on=!(window.__f9FavOn&&window.__f9FavOn());
  if(window.__f9SetFav)window.__f9SetFav(on);
  var sec2=document.getElementById("produits");
  if(sec2)sec2.scrollIntoView({behavior:"smooth",block:"start"});
  toast(on?(rtl()?"المفضلة":"Vos favoris"):(rtl()?"كل المنتجات":"Tous les produits"));
 }
},true);

/* --- 4. category state: URL + tab title + active nav never stale --- */
var CATS={
 "tout":{label:"Tout",title:"Sabots Style Crocs & Portefeuilles à Laâyoune | WANTED STYLE"},
 "nouvelle-collection":{label:"Nouveautés",title:"Nouveautés | WANTED STYLE Laâyoune"},
 "femme":{label:"Femme",title:"Sabots Style Crocs Femme à Laâyoune | WANTED STYLE"},
 "homme":{label:"Homme",title:"Sabots Style Crocs Homme à Laâyoune | WANTED STYLE"},
 "enfants":{label:"Enfants",title:"Pantoufles Enfants à Laâyoune | WANTED STYLE"},
 "portefeuilles":{label:"Portefeuilles",title:"Portefeuilles à Laâyoune | WANTED STYLE"},
 "bundles":{label:"Packs",title:"Packs Promo | WANTED STYLE Laâyoune"}};
var curCat="tout";
function syncCat(key,updateUrl){
 if(!CATS[key])key="tout";curCat=key;
 var modal=document.getElementById("productModal");
 if(!(modal&&modal.classList.contains("open")))document.title=CATS[key].title;
 var can=document.querySelector('link[rel="canonical"]');
 if(can)can.setAttribute("href","https://wanted-style.pages.dev/"+
  (key==="tout"?"":"?categorie="+key));
 if(updateUrl&&!/^#produit\//.test(location.hash)){
  try{history.replaceState(null,"",
   location.pathname+(key==="tout"?"":"?categorie="+key)+"#produits");}catch(err){}}
 var AR_LABEL={"Nouveautés":"جديدنا","Femme":"نساء","Homme":"رجال",
  "Enfants":"أطفال","Portefeuilles":"محافظ","Promo":"عروض"};
 $$(".f29-nav button").forEach(function(b){
  var bt=b.textContent.trim();
  var on=bt===CATS[key].label||bt===AR_LABEL[CATS[key].label]||
   (key==="tout"&&(bt==="Promo"||bt==="عروض"));
  b.classList.toggle("f35-active",!!on);
  if(on)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});
}
document.addEventListener("click",function(e){
 var t=e.target;if(!t.closest)return;
 var b=t.closest("#v70Cats button[data-v70cat]");
 if(b){var k=b.getAttribute("data-v70cat");setTimeout(function(){syncCat(k,true)},60);return;}
 var n=t.closest(".f29-nav button,.f29-cat,.f29-trend-head button");
 if(n){
  var txt=n.textContent.replace(/→/g,"").trim();
  var map={"Nouveautés":"nouvelle-collection","Femme":"femme","Homme":"homme",
   "Enfants":"enfants","Portefeuilles":"portefeuilles","Packs":"bundles",
   "Promo":"tout","Tout voir":"tout","جديدنا":"nouvelle-collection",
   "نساء":"femme","رجال":"homme","أطفال":"enfants","محافظ":"portefeuilles",
   "عروض":"tout","عرض الكل":"tout"};
  if(map[txt])setTimeout(function(){syncCat(map[txt],true)},60);
  return;
 }
 if(t.closest("#modalClose,.f30-top button")){
  setTimeout(function(){syncCat(curCat,false)},250);}
});
/* initial state from URL */
(function(){
 var q="";try{q=new URLSearchParams(location.search).get("categorie")||"";}catch(e){}
 syncCat(CATS[q]?q:"tout",false);
 if(q&&!CATS[q])syncCat("tout",true);
})();

/* --- 4b. invalid product link: clear message, never silent home --- */
function knownSlug(id){
 if(document.querySelector('[data-open="'+id+'"]'))return true;
 var sel=document.getElementById("fProduct");
 if(sel)return Array.prototype.some.call(sel.options,function(o){return o.value===id});
 return false;
}
function checkHash(){
 var m=(location.hash||"").match(/^#produit\/([\w-]+)$/);if(!m)return;
 var id=m[1];
 setTimeout(function(){
  if(location.hash!=="#produit/"+id)return;
  var modal=document.getElementById("productModal");
  if(modal&&modal.classList.contains("open"))return;
  if(knownSlug(id)){
   /* valid but not rendered yet: expand catalogue, then open */
   var tries=0;(function go(){
    var card=document.querySelector('[data-open="'+id+'"]');
    if(card){card.click();return;}
    var more=document.getElementById("loadMoreBtn");
    if(more&&!more.hidden&&tries++<12){more.click();setTimeout(go,350);}
   })();
   return;
  }
  toast(rtl()?"هذا المنتج غير موجود — اختر من الكتالوج":
   "Produit introuvable — choisissez dans le catalogue");
  try{history.replaceState(null,"",location.pathname+location.search+"#produits");}catch(e){}
  syncCat(curCat,false);
  var sec=document.getElementById("produits");
  if(sec)sec.scrollIntoView({behavior:"smooth",block:"start"});
 },2600);
}
window.addEventListener("hashchange",checkHash);
checkHash();

/* --- 5. colour dots + Porte-cartes category label --- */
var DOT={noir:"#111",blanc:"#fff",beige:"#d9c7a7",creme:"#f1e6d2",camel:"#c19a6b",
 marron:"#7a4a2b",brun:"#5b3a29",cafe:"#6f4e37",gris:"#9a9a9a",bleu:"#2563eb",
 marine:"#1e3a5f",rouge:"#c81e1e",vert:"#2e7d32",olive:"#808000",kaki:"#8a8d6b",
 rose:"#f2a7bb",orange:"#f97316",bordeaux:"#6d1220",menthe:"#9fe3c0",violet:"#7c3aed",
 jaune:"#facc15",turquoise:"#2dd4bf"};
function norm(v){return (v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function fixCards(){
 $$("#catGrid article.card").forEach(function(c){
  var name=norm(c.getAttribute("data-name")||"");
  var cat=c.querySelector(".f28-cat");
  if(cat){
   var want=/porte-?cartes|porte-?carte|card ?holder|portefeuille|wallet/.test(name)
     ?"Portefeuilles"
     :/kids|enfant/.test(name)?"Enfants"
     :/pack|bundle/.test(name)?"Packs":"Sabots Style Crocs";
   if(cat.textContent!==want)cat.textContent=want;
  }
  $$(".color-dot",c).forEach(function(d){
   var key=norm(d.getAttribute("data-color")||d.getAttribute("title")||
    d.getAttribute("aria-label")||"").replace(/^couleur\s+/,"").trim().split(/[\s\/]+/)[0];
   var bg=(d.style&&d.style.background)||"";
   if(DOT[key]&&(!bg||/transparent|rgba\(0, 0, 0, 0\)/.test(bg)))
    d.style.background=DOT[key];
   if(key&&!d.getAttribute("title"))
    d.setAttribute("title",key.charAt(0).toUpperCase()+key.slice(1));
  });
 });
}

/* --- 6+8. form language clean + hero space + Arabic injected UI --- */
var FORM_FR={"Khtar pointure":"Choisissez la pointure",
 "Smiytek w téléphone":"Vos coordonnées",
 "Chouf total w confirmer":"Vérifiez le total et confirmez",
 "Khtar pointure lwel 👆":"Choisissez d'abord la pointure",
 "Kteb smiytek":"Écrivez votre nom",
 "Numéro ghalet — kteb 06 wla 07 + 8 chiffres":"Numéro invalide — 06 ou 07 + 8 chiffres",
 "Khtar lmdina dyalek":"Choisissez votre ville",
 "Paiement à la livraison — bla compte":"Paiement à la livraison — sans compte",
 "Pointure + nom + téléphone, safy":"Pointure + nom + téléphone, c'est tout"};
var FORM_AR={"Choisissez la pointure":"اختر المقاس","Vos coordonnées":"معلوماتك",
 "Vérifiez le total et confirmez":"تحقق من المجموع وأكّد",
 "Choisissez d'abord la pointure":"اختر المقاس أولاً",
 "Écrivez votre nom":"اكتب اسمك",
 "Numéro invalide — 06 ou 07 + 8 chiffres":"رقم غير صحيح — 06 أو 07 + 8 أرقام",
 "Choisissez votre ville":"اختر مدينتك",
 "Paiement à la livraison — sans compte":"الدفع عند الاستلام — بدون حساب"};
var UI_AR={"AFFICHER PLUS":"عرض المزيد","Tendances du moment":"الأكثر رواجاً الآن",
 "Tout voir →":"عرض الكل ←","Nouveautés":"جديدنا","Femme":"نساء","Homme":"رجال",
 "Enfants":"أطفال","Portefeuilles":"محافظ","Promo":"عروض","Prix":"الثمن",
 "Pointure":"المقاس","Couleur":"اللون","Trier par":"ترتيب حسب",
 "Réinitialiser":"إعادة تعيين","Commander →":"اطلب الآن ←",
 "Voir les tendances":"شاهد الأكثر رواجاً","Livraison gratuite à Laâyoune":"التوصيل مجاني في العيون",
 "Paiement à la livraison":"الدفع عند الاستلام"};
function swapText(map){
 $$(".ws107-step>h4,.ws107-err,#formSubText,.f9-more,.f29-trend-head h2,"+
    ".f29-trend-head button,.f29-nav button,.f29-topbar span,.f29-actions button,"+
    "#produits .toolbar label,#produits .toolbar .f-title,#resetFilters").forEach(function(el){
  Array.prototype.forEach.call(el.childNodes,function(n){
   if(n.nodeType!==3)return;
   var v=n.nodeValue.trim();
   if(map[v])n.nodeValue=n.nodeValue.replace(v,map[v]);
  });
  var whole=el.textContent.trim();
  if(map[whole]&&el.children.length===0)el.textContent=map[whole];
 });
}
function fixLang(){
 var hero=$(".f29-hero h1");
 if(hero&&hero.innerHTML.indexOf("confort,<br>")>-1)
  hero.innerHTML=hero.innerHTML.replace("confort,<br>","confort, <br>");
 if(rtl()){
  swapText(FORM_FR);swapText(FORM_AR);swapText(UI_AR);
  if(hero&&!/[\u0600-\u06FF]/.test(hero.textContent))
   hero.innerHTML="الراحة،<br>على ذوقك.";
 }else{
  var rev={};Object.keys(UI_AR).forEach(function(k){rev[UI_AR[k]]=k});
  var revF={};Object.keys(FORM_AR).forEach(function(k){revF[FORM_AR[k]]=k});
  swapText(rev);swapText(revF);swapText(FORM_FR);
  if(hero&&/[\u0600-\u06FF]/.test(hero.textContent))
   hero.innerHTML="Le confort, <br>à votre style.";
  var sub=document.getElementById("formSubText");
  if(sub&&/Sahla/.test(sub.textContent))
   sub.innerHTML="<b>Simple : 3 étapes.</b> Sans compte, sans carte. Paiement à la livraison.";
 }
}

/* --- 7. no stale persistence: city + validation errors on load --- */
function clearStale(zoneToo){
 try{localStorage.removeItem("ws_zone_v16");}catch(e){}
 if(zoneToo)["cartZone","fZone"].forEach(function(id){
  var sel=document.getElementById(id);
  if(sel&&sel.value){sel.value="";
   sel.dispatchEvent(new Event("change",{bubbles:true}));}
  var inp=sel&&sel.previousElementSibling;
  if(inp&&inp.tagName==="INPUT"&&inp.value)inp.value="";
 });
 $$(".ws107-err.show").forEach(function(s){s.classList.remove("show");s.textContent=""});
 $$("#orderForm .err,#cartDrawer .err").forEach(function(el){
  el.classList.remove("err");el.removeAttribute("aria-invalid");});
}
/* city chosen this session syncs cart/form but is not kept for next visit */
document.addEventListener("change",function(e){
 if(e.target&&(e.target.id==="cartZone"||e.target.id==="fZone")){
  try{localStorage.removeItem("ws_zone_v16");}catch(err){}
 }
},true);

function tick(){fixCards();fixLang();}
tick();setInterval(tick,900);
clearStale(true);[400,1200,2600].forEach(function(ms){
 setTimeout(function(){clearStale(false)},ms)});
})();

/* v37 — design integration helpers: pointures separators, nav underline sync,
   white/empty colour dots get a real background. Guarded, idempotent,
   700ms tick, writes only when changed. No data/cart/order logic touched. */
(function(){'use strict';if(window.__ws37)return;window.__ws37=1;
var COL={noir:'#111',blanc:'#fff',gris:'#9CA3AF',beige:'#D6C3A3',creme:'#F3EAD8',
 'crème':'#F3EAD8',marron:'#7C4A21',camel:'#C19A6B',olive:'#6B7C3F',vert:'#2E7D32',
 bleu:'#2563EB',rouge:'#E10600',rose:'#F9A8D4',orange:'#F97316',jaune:'#FACC15',
 violet:'#7C3AED',turquoise:'#14B8A6',kaki:'#8A8D6B',taupe:'#A89B8C'};
function fixSizes(){document.querySelectorAll('#catGrid .v58-sizes,#catGrid .card-sizes')
 .forEach(function(el){var t=el.textContent||'';
  var m=t.replace(/\s+/g,'').match(/^Pointures?((?:\d{2})+)$/i);
  if(m){var parts=m[1].match(/\d{2}/g)||[];
   var want='Pointures '+parts.join(' · ');
   if(el.textContent!==want)el.textContent=want;}});}
function fixDots(){document.querySelectorAll('#catGrid .dot,#catGrid .v58-dot')
 .forEach(function(d){var bg=getComputedStyle(d).backgroundColor;
  if(bg==='rgba(0, 0, 0, 0)'||bg==='transparent'){
   var name=((d.title||d.getAttribute('aria-label')||d.dataset.color||'')+'').toLowerCase();
   for(var k in COL){if(name.indexOf(k)>-1){d.style.background=COL[k];break;}}
   if(!d.style.background)d.style.background='#fff';}
  d.style.border='1.5px solid #D1D5DB';});}
function syncNav(){var cat=new URLSearchParams(location.search).get('categorie')||'';
 var map={femme:'Femme',homme:'Homme',enfants:'Enfants',
  portefeuilles:'Portefeuilles',nouveautes:'Nouveautés',promo:'Promo'};
 document.querySelectorAll('.f29-nav a').forEach(function(a){
  var label=(a.textContent||'').trim();
  a.classList.toggle('on',!!(cat&&map[cat]===label));});}
function tick(){try{fixSizes();fixDots();syncNav();}catch(e){}}
setInterval(tick,700);tick();})();


/* v42 — append to fix9.js. Guarded, finite retries, no MutationObserver.
   - Hero chip: hide if no real price; normalise "179DH" -> "179 DH".
   - Remove fake hero dots (one slide only, dots were decorative). */
(function () {
  "use strict";
  var tries = 0;
  function fix() {
    tries++;
    var chip = document.querySelector(".f29-price-chip");
    var dots = document.querySelector(".f29-dots");
    if (dots) dots.remove();
    if (chip) {
      var b = chip.querySelector("b");
      var price = b ? b.textContent.trim() : "";
      if (!price) { chip.style.display = "none"; }
      else {
        var spaced = price.replace(/(\d)\s*DH/i, "$1 DH");
        if (b && spaced !== price) b.textContent = spaced;
        chip.style.display = "";
      }
    }
    if ((chip || tries >= 20) && tries >= 2) return; /* home built or give up */
    setTimeout(fix, 500);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fix);
  } else { fix(); }
})();


/* v43 — append to fix9.js. Guarded, finite retries, no MutationObserver.
   Frontend polish only (frontend_dev_safe): below-fold card images
   lazy/async, empty card-image alt filled from the card title.
   Never touches products, prices, cart, order or any text content.
   Hero image stays eager (LCP). */
(function () {
  "use strict";
  var tries = 0;
  function polish() {
    tries++;
    try {
      document.documentElement.classList.add("ws-v43");
      var imgs = document.querySelectorAll(
        "#produits #catGrid article.card .ph img");
      for (var i = 0; i < imgs.length; i++) {
        var img = imgs[i];
        if (i >= 4 && !img.getAttribute("loading")) {
          img.setAttribute("loading", "lazy");
        }
        if (!img.getAttribute("decoding")) {
          img.setAttribute("decoding", "async");
        }
        if (!img.getAttribute("alt")) {
          var card = img.closest ? img.closest("article.card") : null;
          var title = card ? card.querySelector("h3") : null;
          var name = title ? title.textContent.trim() : "";
          if (name) img.setAttribute("alt", name);
        }
      }
      if (imgs.length || tries >= 20) return;
    } catch (e) {
      if (tries >= 20) return;
    }
    setTimeout(polish, 500);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", polish);
  } else { polish(); }
})();


/* v45 — audit design fixes. Guarded, idempotent, no data/order change.
   Runs on load, a few retries, and after clicks (modal / load-more). */
(function () {
  "use strict";
  var COLORS = {noir:"#111",blanc:"#fff",creme:"#F1E3C8",gris:"#9CA3AF",
    bleu:"#2563EB",rouge:"#DC2626",rose:"#F9A8D4",orange:"#F97316",
    beige:"#D6C7A8",camel:"#C19A5B",marron:"#7C4A2D",olive:"#6B7F3E",
    kaki:"#6B7F3E",bordeaux:"#7F1D2D",marine:"#1E3A5F",neon:"#B6F09C",
    menthe:"#A7E8D0",doree:"#D4AF37",cafe:"#6F4E37",brun:"#5C3A21",
    vert:"#2F7D4F",jaune:"#FACC15"};
  function norm(s){return (s||"").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"");}
  function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
  function txt(el){return (el&&el.textContent||"").trim();}
  function hide(el){if(el)el.classList.add("ws45-hide");}

  function fixPrices(){
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;
    while((n=w.nextNode())){
      var p=n.parentNode; if(!p||/SCRIPT|STYLE|TEXTAREA/.test(p.nodeName))continue;
      var v=n.nodeValue, nv=v.replace(/(\d)DH/g,"$1 DH")
        .replace(/--\s*DH/g,"— DH").replace(/de(\d)/g,"de $1");
      if(nv!==v)n.nodeValue=nv;
    }
  }
  function fixNav(){
    var cat=new URLSearchParams(location.search).get("categorie")||"";
    qa(".f29-nav a,.f29-nav button").forEach(function(b){
      var t=txt(b); b.classList.toggle("ws45-promo",t==="Promo");
      var active=(t==="Nouveautés"&&!cat)||norm(t)===norm(cat);
      b.classList.toggle("ws45-active",!!active);
    });
    qa("header button").forEach(function(b){
      if(/العربية/.test(txt(b))&&txt(b).length<12)b.textContent="FR / العربية";
    });
  }
  function fixCircles(){
    qa(".f29-cat").forEach(function(b){
      var t=txt(b),img=b.querySelector("img"); if(!img)return;
      if(/Portefeuilles/.test(t)){
        img.src="assets/v57/tg-w-geom-gris.jpg"; img.alt="Portefeuilles";
      }
      if(/Packs/.test(t)){
        b.classList.add("ws45-pack");
        img.src="assets/v57/tg-w-geom-gris.jpg"; img.alt="Pack sabots + portefeuille";
      }
    });
  }
  function dotColor(name){
    var parts=norm(name).split(/\/|&|,/).map(function(s){return s.trim();})
      .filter(function(s){return COLORS[s];});
    if(!parts.length)return "";
    if(parts.length===1)return COLORS[parts[0]];
    var step=100/parts.length;
    return "linear-gradient(90deg,"+parts.map(function(c,i){
      return COLORS[c]+" "+(i*step)+"% "+((i+1)*step)+"%";}).join(",")+")";
  }
  function fixCards(){
    qa("#produits #catGrid article.card").forEach(function(card){
      var dots=qa("[data-color],.color-dot,[class*=color] button",card);
      var names=[];
      dots.forEach(function(d){
        var name=d.getAttribute("data-color")||d.getAttribute("title")||
          (d.getAttribute("aria-label")||"").replace(/^Couleur\s+/i,"");
        if(name&&names.indexOf(name)<0)names.push(name);
        var bg=dotColor(name); if(bg)d.style.background=bg;
      });
      /* "1 Couleur" -> actual colour name(s) */
      qa("*",card).forEach(function(el){
        if(el.children.length===0&&/^\d+ Couleurs?$/.test(txt(el))&&names.length)
          el.textContent=names.join(" / ");
        if(el.children.length===0&&/^★?\s*NOUVEAU$/.test(txt(el)))hide(el);
      });
      /* duplicate ENFANTS badge + label: keep first only */
      var seen=false;
      qa("*",card).forEach(function(el){
        if(el.children.length===0&&txt(el)==="ENFANTS"){
          if(seen)hide(el); seen=true;
        }
      });
    });
  }
  function dedupeSelects(){
    qa("select").forEach(function(sel){
      var seen={};
      qa("option",sel).forEach(function(o){
        var k=txt(o); if(seen[k])o.remove(); else seen[k]=1;
      });
    });
  }
  function dedupeBlocks(){
    var seen={};
    qa("details").forEach(function(d){
      var s=d.querySelector("summary"),k=s?txt(s):"";
      if(k&&seen[k])hide(d); else if(k)seen[k]=1;
    });
    var kids=qa("h3").filter(function(h){return txt(h)==="Pointures enfants";});
    kids.slice(1).forEach(function(h){
      var t=h.nextElementSibling; hide(h);
      if(t&&(t.tagName==="TABLE"||t.querySelector("table")))hide(t);
    });
    /* footer price line duplicated: keep the complete one (with Non affilié) */
    var lines=qa("footer *").filter(function(el){
      return el.children.length===0&&/dès 119 DH/.test(txt(el));});
    if(lines.length>1)lines.forEach(function(el){
      if(!/Non affilié/.test(txt(el)))hide(el);});
  }
  function fixModal(){
    var m=document.querySelector("#productModal.open"); if(!m)return;
    var seen={};
    qa(".gal-thumbs>*",m).forEach(function(th){
      var img=th.querySelector("img"),src=img?(img.getAttribute("src")||""):"";
      if(src&&seen[src])hide(th); else if(src)seen[src]=1;
    });
    qa("button",m).forEach(function(b){
      if(!txt(b)&&!b.getAttribute("aria-label"))hide(b);
    });
  }
  function fixAdminBanner(){
    qa("*").forEach(function(el){
      if(el.children.length===0&&/nta admin|Marhba bik/.test(txt(el))){
        var box=el.closest("div"); if(box)hide(box.parentElement||box);
      }
    });
  }
  function fixFloating(){
    qa("button,a").forEach(function(b){
      if(/Assistant/.test(txt(b)))b.classList.add("ws45-assistant");
      if(txt(b)==="↑"||/Retour en haut/.test(b.getAttribute("aria-label")||""))
        b.classList.add("ws45-top");
    });
  }
  function fixDashboardText(){
    if(location.pathname.indexOf("/admin")===0)
      document.documentElement.classList.add("ws45-admin");
    var map={"Earnings history":"Historique des ventes",
      "Store analytics":"Statistiques de la boutique",
      "My products":"Mes produits","Hi, Youssef":"Bonjour, Youssef"};
    qa("h1,h2,h3").forEach(function(h){
      if(map[txt(h)])h.textContent=map[txt(h)];
    });
  }
  function run(){
    try{fixPrices();fixNav();fixCircles();fixCards();dedupeSelects();
      dedupeBlocks();fixModal();fixAdminBanner();fixFloating();
      fixDashboardText();document.documentElement.classList.add("ws-v45");
    }catch(e){}
  }
  var tries=0;
  function boot(){run(); if(++tries<24)setTimeout(boot,500);}
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",boot); else boot();
  document.addEventListener("click",function(){setTimeout(run,350);},true);
})();

/* v45 keeper — older intervals re-render prices/circles; maintain fixes. */
(function () {
  "use strict";
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function txt(el) { return (el && el.textContent || "").trim(); }
  function run() {
    try {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) {
        var p = n.parentNode;
        if (!p || /SCRIPT|STYLE|TEXTAREA/.test(p.nodeName)) continue;
        var v = n.nodeValue, nv = v.replace(/(\d)DH/g, "$1 DH")
          .replace(/--\s*DH/g, "— DH").replace(/de(\d)/g, "de $1");
        if (nv !== v) n.nodeValue = nv;
      }
      qa(".f29-cat").forEach(function (b) {
        var img = b.querySelector("img"); if (!img) return;
        if (/Portefeuilles|Packs/.test(txt(b)) &&
            img.getAttribute("src") !== "assets/v57/tg-w-geom-gris.jpg")
          img.src = "assets/v57/tg-w-geom-gris.jpg";
        if (/Packs/.test(txt(b))) b.classList.add("ws45-pack");
      });
      var cat = new URLSearchParams(location.search).get("categorie") || "";
      qa(".f29-nav a,.f29-nav button").forEach(function (b) {
        var t = txt(b);
        b.classList.toggle("ws45-promo", t === "Promo");
        b.classList.toggle("ws45-active",
          (t === "Nouveautés" && !cat) || t.toLowerCase() === cat.toLowerCase());
        if (t === "Promo" && cat !== "promo") {
          b.style.setProperty("border-bottom-color", "transparent", "important");
          b.style.setProperty("box-shadow", "none", "important");
        }
      });
    } catch (e) {}
  }
  setInterval(run, 1000); run();
})();

/* v45 follow-up — DH spacing, empty total, footer duplicate */
(function(){function run(){try{document.querySelectorAll('small,span,strong,b').forEach(function(e){if(e.children.length===0&&e.textContent.trim()==='DH')e.classList.add('ws45-dh');if(e.children.length===0&&e.textContent.trim()==='--')e.textContent='—';});document.querySelectorAll('footer *').forEach(function(e){if(e.children.length===0&&/Premium/.test(e.textContent)&&/179/.test(e.textContent))e.style.setProperty('display','none','important');});}catch(err){}}setInterval(run,1000);run();})();

/* v45 text keeper — total and footer duplicate are text nodes */
(function(){function run(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){var p=n.parentNode;if(!p||/SCRIPT|STYLE|TEXTAREA/.test(p.nodeName))continue;var v=n.nodeValue;if(/WANTED STYLE Premium/.test(v)&&/179/.test(v)){n.nodeValue='';continue;}var nv=v.replace(/--\s*DH/g,'— DH').replace(/(\d)DH/g,'$1 DH');if(nv!==v)n.nodeValue=nv;}}catch(e){}}setInterval(run,300);run();})();

/* v45 total/footer direct */
(function(){function run(){try{document.querySelectorAll('div,span,strong,b,p').forEach(function(e){if(e.children.length===0&&e.textContent.trim()==='--DH')e.textContent='— DH';});var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){if(/Modèles premium/.test(n.nodeValue)&&/Packs/.test(n.nodeValue))n.nodeValue='';}}catch(e){}}setInterval(run,200);run();})();

/* v45 empty total text node */
(function(){function run(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){if(n.nodeValue.trim()==='--')n.nodeValue='— ';}}catch(e){}}setInterval(run,200);run();})();



/* v49 retest fixes — nav single active, colour dots, packs image, modal dedupe */
(function(){var C={Noir:'#111',Blanc:'#fff',Beige:'#d8c3a5',Gris:'#9aa0a6',Bleu:'#2563eb',Rouge:'#dc2626',Rose:'#f9a8d4',Marron:'#7c4a2d',Camel:'#c19a6b',Olive:'#808000',Bordeaux:'#7f1d2d',Orange:'#f97316',Kaki:'#8a8d6b',Marine:'#1e3a5f',Creme:'#f5efe0','Crème':'#f5efe0',Or:'#d4af37'};function qa(s){return Array.prototype.slice.call(document.querySelectorAll(s));}function tx(e){return (e&&e.textContent||'').trim();}function hide(e){if(e)e.style.setProperty('display','none','important');}function run(){try{var cat=(new URLSearchParams(location.search).get('categorie')||'').toLowerCase();qa('nav button,nav a').forEach(function(b){var t=tx(b);if(!/Nouveautés|Femme|Homme|Enfants|Portefeuilles|Promo/.test(t))return;var on=cat?t.toLowerCase()===cat:t==='Nouveautés';b.style.setProperty('box-shadow',on?'inset 0 -3px 0 '+(t==='Promo'?'#E10600':'#111'):'none','important');b.style.setProperty('border-bottom-color','transparent','important');b.style.setProperty('font-weight',on?'700':'500','important');});qa('button[aria-label^="Couleur "]').forEach(function(b){var name=(b.getAttribute('aria-label')||'').replace('Couleur ','').trim();var parts=name.split(/\/|,| et /).map(function(x){return x.trim();});var cols=parts.map(function(p){return C[p]||'#d1d5db';});b.style.setProperty('background',cols.length>1?'linear-gradient(90deg,'+cols.join(',')+')':cols[0],'important');b.style.setProperty('border','1px solid #d1d5db','important');});var hero=document.querySelector('.f29-hero-img img');qa('.f29-cat').forEach(function(b){if(/Packs/.test(tx(b))&&hero){var img=b.querySelector('img');if(img&&img.src!==hero.src)img.src=hero.src;}});qa('article').forEach(function(a){qa('div,span,p',a);a.querySelectorAll('div,span,p').forEach(function(e){if(e.children.length===0&&tx(e)==='1 Couleur'){var v=a.querySelector('button[aria-label^="Voir "]');var lab=v?v.getAttribute('aria-label'):'';var m=lab.split('—');e.textContent=m.length>1?m[m.length-1].trim():'';}});});var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){var v=n.nodeValue;var nv=v.replace('bla compte','sans compte').replace('—DH','— DH').replace('199-DH','199 DH');if(nv!==v)n.nodeValue=nv;}var dlg=document.querySelector('dialog[open],dialog');if(dlg&&/Détails du produit|Photo 1/.test(dlg.textContent)){var seen={};dlg.querySelectorAll('button[aria-label^="Photo "]').forEach(function(b,i){var img=b.querySelector('img');var src=img?img.getAttribute('src'):'';if(i>0&&(!src||seen[src]||(img&&img.complete&&img.naturalWidth===0)))hide(b);seen[src]=1;});dlg.querySelectorAll('div,span,p').forEach(function(e){var t=tx(e);if(e.children.length===0&&(t==='● WANTED STYLE'||t==='NOUVEAU'||t==='Livraison offerte à Laâyoune'))hide(e);if(/^🚚 Livraison offerte/.test(t))hide(e);});var shares=qa('button',dlg).filter(function(b){return /Partager/.test(tx(b));});shares.slice(1).forEach(hide);dlg.querySelectorAll('button').forEach(function(b){if(!tx(b)&&!b.getAttribute('aria-label'))hide(b);});}}catch(e){}}setInterval(run,700);run();})();

/* v50 modal dedupe with correct selector + faster text/packs keeper */
(function(){function tx(e){return (e&&e.textContent||'').trim();}function hide(e){if(e)e.style.setProperty('display','none','important');}function run(){try{var dlg=document.querySelector('#productModal');if(dlg){dlg.querySelectorAll('div,span,p').forEach(function(e){var t=tx(e);if(e.children.length===0&&(t==='● WANTED STYLE'||t==='Nouveau'||t==='NOUVEAU'||t==='Livraison offerte à Laâyoune'))hide(e);if(t.indexOf('🚚 Livraison offerte à Laâyoune •')===0)hide(e);});var shares=Array.prototype.slice.call(dlg.querySelectorAll('button')).filter(function(b){return /Partager/.test(tx(b));});shares.slice(1).forEach(hide);}var hero=document.querySelector('.f29-hero-img img');document.querySelectorAll('.f29-cat').forEach(function(b){if(/Packs/.test(tx(b))&&hero){var img=b.querySelector('img');if(img&&img.src!==hero.src)img.src=hero.src;}});var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){if(n.nodeValue.indexOf('bla compte')>-1)n.nodeValue=n.nodeValue.replace('bla compte','sans compte');if(n.nodeValue.indexOf('—DH')>-1)n.nodeValue=n.nodeValue.replace('—DH','— DH');}}catch(e){}}setInterval(run,300);run();})();

/* v51 design audit — French headings, spacing typos, card cleanup, packs race */
(function(){var R=[['Shop by Mood','Acheter selon l’envie'],['Bold by Design','Audacieux par design'],['MAKE IT YOURS','À VOTRE STYLE'],['Laâyoune•','Laâyoune •'],['confirmer.Choisissez','confirmer. Choisissez'],['WhatsApp :0','WhatsApp : 0'],['confort,à','confort, à'],['—DH','— DH'],['Bold by','Audacieux par'],['BOLD BY','AUDACIEUX PAR'],['Make it yours','À votre style'],['MAKE IT YOURS','À VOTRE STYLE'],['Laâyoune• Paiement','Laâyoune • Paiement'],['confirmer.Choisissez','confirmer. Choisissez']];function tx(e){return (e&&e.textContent||'').trim();}function run(){try{var hero=document.querySelector('.f29-hero-img img');document.querySelectorAll('.f29-cat').forEach(function(b){if(/Packs/.test(tx(b))&&hero){var img=b.querySelector('img');if(img&&img.src!==hero.src)img.src=hero.src;}});document.querySelectorAll('#produits article button').forEach(function(b){if(tx(b)==='Ajouter au panier')b.classList.add('ws51-ghost');});document.querySelectorAll('#produits article div,#produits article span').forEach(function(e){if(e.children.length===0&&tx(e)==='SABOTS STYLE CROCS')e.style.setProperty('display','none','important');});var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){var v=n.nodeValue,nv=v;R.forEach(function(r){if(nv.indexOf(r[0])>-1)nv=nv.split(r[0]).join(r[1]);});if(nv!==v)n.nodeValue=nv;}}catch(e){}}setInterval(run,400);run();})();

/* ============================================================
   v52 — SHOP GUARDS (append to fix9.js)
   Two small, guarded behaviours. No data, no network.
   ============================================================ */
(function () {
  if (window.__ws52shop) return;
  window.__ws52shop = 1;

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}

  function currentYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll("footer").forEach(function (foot) {
      var walker = document.createTreeWalker(foot, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue.indexOf("© 2026") >= 0) {
          node.nodeValue = node.nodeValue.replace("© 2026", "© " + year);
        }
      }
    });
  }

  function revealReady() {
    document.querySelectorAll(".ws52-reveal").forEach(function (el) {
      if (!el.classList.contains("ws52-in")) el.classList.add("ws52-in");
    });
  }

  function tick() {
    try {
      currentYear();
      revealReady();
      if (reduceMotion) document.documentElement.classList.add("ws52-reduced");
    } catch (e) {}
  }

  tick();
  setInterval(tick, 1200);
})();

/* v55 remove similar products — one card per model in catalogue, no similar/popular rails */
(function(){function tx(e){return (e&&e.textContent||'').trim().toLowerCase().replace(/\s+/g,' ');}function run(){try{var seen={};document.querySelectorAll('#produits article').forEach(function(a){var h=a.querySelector('h3');if(!h)return;var key=tx(h);if(seen[key]){a.style.setProperty('display','none','important');a.setAttribute('data-ws55-similar','hidden');}else{seen[key]=1;a.style.removeProperty('display');}});document.querySelectorAll('h2,h3').forEach(function(h){var t=tx(h);if(t==='produits similaires'||t==='produits populaires'||t==='vous aimerez aussi'||t==='produits recommandés'){var s=h.closest('.f9-app-popular,.f10-pop,.similar,#similarGrid,#modalSimilar');if(s&&s.id!=='produits'&&!s.querySelector('#catGrid'))s.style.setProperty('display','none','important');var cat=document.getElementById('produits');if(cat&&cat.getAttribute('data-ws55-similar')){cat.style.removeProperty('display');cat.removeAttribute('data-ws55-similar')};}});}catch(e){}}setInterval(run,700);run();})();

/* v56 similar by model ignoring colour words + hero secondary white */
(function(){var COL=/\b(beige|gris|noir|olive|blanc|marron|bleu|rose|rouge|vert|marine|camel|bordeaux|kaki|orange|crème|creme|café|cafe|brun|dorée|doree|néon|neon|menthe|clair|foncé|fonce)\b/g;function key(t){return t.toLowerCase().replace(COL,'').replace(/[^a-zà-ÿ0-9]+/g,' ').trim();}function run(){try{var seen={};document.querySelectorAll('#produits article').forEach(function(a){var h=a.querySelector('h3');if(!h)return;var k=key(h.textContent||'');if(!k)return;if(seen[k]){a.style.setProperty('display','none','important');a.setAttribute('data-ws56-similar','hidden');}else seen[k]=1;});document.querySelectorAll('button').forEach(function(b){if((b.textContent||'').trim()==='Voir les tendances'){b.style.setProperty('color','#fff','important');b.style.setProperty('border','1.5px solid #fff','important');b.style.setProperty('background','transparent','important');b.style.setProperty('min-height','52px','important');}});}catch(e){}}run();setInterval(run,700);})();

/* v57 design text polish: French headings, spacing, price spaces */
(function(){var R=[['BOLD BY DESIGN.','AUDACIEUX PAR DESIGN.'],['Bold by Design.','Audacieux par design.'],['MAKE IT YOURS','À VOTRE STYLE'],['City Ready','Style urbain'],['Cozy at Home','Confort à la maison'],['Kids Style','Style enfants'],['Shop by Mood','Acheter selon l’envie'],['bla compte','sans compte'],['LE CONFORT,À','LE CONFORT, À'],['Le confort,à','Le confort, à'],['Laâyoune•','Laâyoune •'],['WhatsApp :0','WhatsApp : 0'],['WhatsApp:0','WhatsApp : 0'],['confirm.Choisissez','confirmée. Choisissez'],['à partir de1','à partir de 1'],['à partir de2','à partir de 2'],['—DH','— DH'],['Bold by','Audacieux par'],['BOLD BY','AUDACIEUX PAR'],['Make it yours','À votre style'],['MAKE IT YOURS','À VOTRE STYLE'],['Laâyoune• Paiement','Laâyoune • Paiement'],['confirmer.Choisissez','confirmer. Choisissez']];function run(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){var p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.tagName))continue;var v=n.nodeValue,o=v;R.forEach(function(r){if(v.indexOf(r[0])>=0)v=v.split(r[0]).join(r[1]);});v=v.replace(/(\d)DH\b/g,'$1 DH');if(v!==o)n.nodeValue=v;}}catch(e){}}run();setInterval(run,250);})();

/* WS-BRIEF-FIX static text spacing reset tracking */
(function(){
var reps=[['LE CONFORT,À','LE CONFORT, À'],['à partir de179','à partir de 179'],['Laâyoune•','Laâyoune •'],['confirmer.Choisissez','confirmer. Choisissez'],['—DH','— DH'],['WhatsApp:0708787459','WhatsApp : 07 08 78 74 59'],['WhatsApp : 0708787459','WhatsApp : 07 08 78 74 59'],['bla compte','sans compte']];
function fixText(){
  var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var n;
  while(n=w.nextNode()){var t=n.nodeValue,o=t;
    for(var i=0;i<reps.length;i++)t=t.split(reps[i][0]).join(reps[i][1]);
    t=t.replace(/([0-9])DH/g,'$1 DH');
    if(t!==o)n.nodeValue=t;}
  document.querySelectorAll('img').forEach(function(im,i){if(i>2){im.loading='lazy';im.decoding='async';}});
}
function resetFilters(){
  document.querySelectorAll('input').forEach(function(i){if(/Rechercher/.test(i.placeholder||'')){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));}});
  document.querySelectorAll('select').forEach(function(sel){var lab=sel.getAttribute('aria-label')||'';var first=sel.options[0]?sel.options[0].text:'';
    if(/PRIX|POINTURE|COULEUR|TRIER|couleur/.test(lab)||/Tous les prix|Toutes|En vedette/.test(first)){sel.selectedIndex=0;sel.dispatchEvent(new Event('change',{bubbles:true}));}});
  var nav=document.querySelectorAll('nav button');
  nav.forEach(function(b){if(b.textContent.trim()==='Nouveautés')b.click();});
}
function inject(){
  document.querySelectorAll('*').forEach(function(el){
    if(el.children.length===0&&/Aucun produit ne correspond/.test(el.textContent)&&!el.parentNode.querySelector('.ws-reset-btn')){
      var b=document.createElement('button');b.className='ws-reset-btn';b.textContent='Réinitialiser les filtres';
      b.style.cssText='display:block;margin:16px auto;padding:12px 24px;border:1px solid #111;border-radius:999px;background:#111;color:#fff;font-weight:700;cursor:pointer';
      b.onclick=resetFilters;el.parentNode.appendChild(b);}});
  if(!document.getElementById('wsResetFilters')){
    var sort=null;document.querySelectorAll('select').forEach(function(sel){if((sel.getAttribute('aria-label')||'')==='TRIER PAR')sort=sel;});
    if(sort){var r=document.createElement('button');r.id='wsResetFilters';r.textContent='Réinitialiser';
      r.style.cssText='height:48px;padding:0 18px;border:1px solid #d1d5db;border-radius:999px;background:#fff;color:#111;font-weight:700;cursor:pointer';
      r.onclick=resetFilters;sort.parentNode.appendChild(r);}}
  if(!document.getElementById('wsTrackWa')){
    var tk=document.querySelector('a[href*="tiktok.com"]');
    if(tk){var a=document.createElement('a');a.id='wsTrackWa';a.textContent='Suivre ma commande sur WhatsApp';
      a.href='https://wa.me/212708787459?text='+encodeURIComponent('Bonjour WANTED STYLE, je souhaite suivre ma commande. Ma référence : ');
      a.target='_blank';a.rel='noopener';tk.parentNode.appendChild(document.createElement('br'));tk.parentNode.appendChild(a);}}
}
function run(){fixText();inject();}
run();setInterval(run,1200);
})();

/* WS-NO-HOVER-MOTION injected last, highest specificity */
(function(){
var css=[
'html,html body{scroll-behavior:auto!important}',
'html body *,html body *::before,html body *::after{animation:none!important;animation-duration:0s!important;animation-delay:0s!important;transition:none!important;transition-duration:0s!important;transition-delay:0s!important;scroll-behavior:auto!important}',
'html body *:hover,html body *:focus,html body *:active,html body *:hover *,html body *:focus *,html body *:active *{transform:none!important;translate:none!important;scale:none!important;rotate:none!important;animation:none!important;transition:none!important}',
'html body .f29-promo img,html body .f29-promo:hover img{transform:translateY(-50%)!important}',
'html body .card:hover,html body .products .card:hover,html body .nc-card:hover,html body .tile:hover,html body .cat-quick-in button:hover{transform:none!important}',
'html body .card:hover img,html body .products .card:hover img,html body .nc-card:hover img,html body .tile:hover img,html body .fav-btn:hover,html body .f29-cat:hover,html body .f29-cat:hover img{transform:none!important}'
].join('\n');
function inject(){
  var st=document.getElementById('wsNoHoverMotion');
  if(!st){st=document.createElement('style');st.id='wsNoHoverMotion';st.textContent=css;}
  if(document.body&&st.parentNode!==document.body)document.body.appendChild(st);
  
}
inject();setInterval(inject,1000);
var origSIV=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(o){if(o&&typeof o==='object'){o=Object.assign({},o,{behavior:'auto'});}return origSIV.call(this,o);};
var origST=window.scrollTo.bind(window);
window.scrollTo=function(a,b){if(a&&typeof a==='object'){return origST(Object.assign({},a,{behavior:'auto'}));}return origST(a,b);};
})();

/* WS-FIX-ALL reset spacing aria */
(function(){
function resetFilters(){
  document.querySelectorAll('input').forEach(function(i){if(/Rechercher/.test(i.placeholder||'')){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));}});
  document.querySelectorAll('select').forEach(function(sel){var first=sel.options[0]?sel.options[0].text:'';
    if(/Tous les prix|Toutes|En vedette/.test(first)){sel.selectedIndex=0;sel.dispatchEvent(new Event('change',{bubbles:true}));}});
  document.querySelectorAll('nav button').forEach(function(b){if(b.textContent.trim()==='Nouveautés')b.click();});
}
var aria={'City Ready':'Style urbain','Cozy at Home':'Confort à la maison','Kids Style':'Style enfants'};
function run(){
  document.querySelectorAll('a').forEach(function(a){if(a.textContent.indexOf('0708787459')>-1)a.textContent=a.textContent.replace('0708787459','07 08 78 74 59').replace('WhatsApp :07','WhatsApp : 07');});
  document.querySelectorAll('option').forEach(function(o){if(o.textContent.trim()==='Creme')o.textContent='Crème';});
  document.querySelectorAll('[aria-label]').forEach(function(el){var v=el.getAttribute('aria-label');for(var k in aria){if(v&&v.indexOf(k)>-1)el.setAttribute('aria-label',v.replace(k,aria[k]));}});
  document.querySelectorAll('*').forEach(function(el){
    if(el.children.length===0&&/Aucun produit ne correspond/.test(el.textContent)&&el.offsetParent!==null&&!el.parentNode.querySelector('.ws-reset-btn2')){
      var b=document.createElement('button');b.className='ws-reset-btn2';b.textContent='Réinitialiser les filtres';
      b.style.cssText='display:block;margin:16px auto;padding:12px 24px;border:1px solid #111;border-radius:999px;background:#111;color:#fff;font-weight:700;cursor:pointer';
      b.onclick=resetFilters;el.parentNode.appendChild(b);}});
  if(!document.getElementById('wsResetFilters2')){
    var sort=null;document.querySelectorAll('select').forEach(function(sel){if(sel.options[0]&&sel.options[0].text==='En vedette')sort=sel;});
    if(sort){var r=document.createElement('button');r.id='wsResetFilters2';r.textContent='Réinitialiser';
      r.style.cssText='height:48px;padding:0 18px;border:1px solid #d1d5db;border-radius:999px;background:#fff;color:#111;font-weight:700;cursor:pointer';
      r.onclick=resetFilters;sort.parentNode.appendChild(r);}}
}
run();setInterval(run,1500);
})();

/* WS-PROMO-JS align promo cards by button text */
(function(){
function cardOf(btn){var el=btn;for(var i=0;i<8&&el;i++){el=el.parentElement;if(el&&el.querySelector('img')&&el.querySelector('h3'))return el;}return null;}
function run(){
  var btns=[].filter.call(document.querySelectorAll('button'),function(b){var h=b.querySelector('h3');return h&&/AUDACIEUX PAR DESIGN|PLATFORM CHARMS/.test(h.textContent);});
  btns.forEach(function(btn,i){
    var card=btn;
    card.style.cssText+=';position:relative!important;overflow:hidden!important;min-height:300px!important;border-radius:20px!important;text-align:left!important;background:'+(i===0?'#111':'#f6f6f6')+'!important;color:'+(i===0?'#fff':'#111')+'!important';
    var img=card.querySelector('img');
    if(img)img.style.cssText+=';position:absolute!important;right:24px!important;top:50%!important;transform:translateY(-50%)!important;width:42%!important;height:auto!important;max-height:82%!important;object-fit:contain!important;padding:0!important;background:transparent!important';
    var h=card.querySelector('h3');var copy=h;
    for(var j=0;j<4&&copy&&copy.parentElement!==card;j++)copy=copy.parentElement;
    if(copy&&copy!==card)copy.style.cssText+=';position:relative!important;z-index:2!important;padding:40px!important;max-width:56%!important;box-sizing:border-box!important;background:transparent!important';
    card.querySelectorAll('h3,p,span').forEach(function(t){t.style.color='inherit';});
    var parent=card.parentElement;
    if(parent&&btns.length>1)parent.style.cssText+=';display:grid!important;grid-template-columns:'+(window.innerWidth<=760?'1fr':'1fr 1fr')+'!important;gap:16px!important;max-width:1240px!important;margin:0 auto!important;padding:0 28px!important;box-sizing:border-box!important;background:transparent!important';
  });
}
run();setInterval(run,2000);
})();

/* WS-STABLE-CARDS-JS image lock voir hide pointure wallets */
(function(){
var allow={};
document.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  var lab=(b.getAttribute('aria-label')||'')+' '+b.className;
  if(/couleur|color|dot|swatch/i.test(lab)){var card=b.closest('article');if(card)allow[card.dataset.pid||card.querySelector('h3').textContent]=Date.now()+3000;}
},true);
function run(){
  document.querySelectorAll('#catGrid article').forEach(function(card){
    var img=card.querySelector('img');if(!img)return;
    var key=card.dataset.pid||(card.querySelector('h3')||{}).textContent||'';
    if(!card.dataset.lockedSrc&&img.getAttribute('src'))card.dataset.lockedSrc=img.getAttribute('src');
    else if(card.dataset.lockedSrc&&img.getAttribute('src')!==card.dataset.lockedSrc){
      if(allow[key]&&allow[key]>Date.now())card.dataset.lockedSrc=img.getAttribute('src');
      else img.setAttribute('src',card.dataset.lockedSrc);
    }
    card.querySelectorAll('*').forEach(function(el){if(el.children.length===0&&/VOIR LE PRODUIT/.test(el.textContent))el.style.display='none';});
  });
  var wallets=/categorie=portefeuilles/.test(location.search);
  document.querySelectorAll('nav button').forEach(function(b){if(b.textContent.trim()==='Portefeuilles'&&(b.getAttribute('aria-current')||/active/.test(b.className)))wallets=true;});
  document.querySelectorAll('select').forEach(function(sel){
    var first=sel.options[0]?sel.options[0].text:'';
    if(/Toutes les pointures|pointure/i.test(first+(sel.getAttribute('aria-label')||''))){
      var wrap=sel.parentElement;
      if(wrap)wrap.style.visibility=wallets?'hidden':'visible';
      sel.style.visibility=wallets?'hidden':'visible';
    }});
}
run();setInterval(run,800);
})();

/* WS-PROMO-JS2 setProperty important + pointure aria */
(function(){
function set(el,prop,val){el.style.setProperty(prop,val,'important');}
function run(){
  var btns=[].filter.call(document.querySelectorAll('button'),function(b){var h=b.querySelector('h3');return h&&/AUDACIEUX PAR DESIGN|PLATFORM CHARMS/.test(h.textContent);});
  btns.forEach(function(card,i){
    set(card,'position','relative');set(card,'overflow','hidden');set(card,'min-height','300px');
    set(card,'border-radius','20px');set(card,'text-align','left');set(card,'width','100%');
    set(card,'background',i===0?'#111':'#f6f6f6');set(card,'color',i===0?'#fff':'#111');
    var img=card.querySelector('img');
    if(img){set(img,'position','absolute');set(img,'right','24px');set(img,'top','50%');set(img,'transform','translateY(-50%)');set(img,'width','42%');set(img,'height','auto');set(img,'max-height','82%');set(img,'object-fit','contain');set(img,'padding','0');set(img,'background','transparent');}
    var h=card.querySelector('h3');var copy=h;
    for(var j=0;j<4&&copy&&copy.parentElement!==card;j++)copy=copy.parentElement;
    if(copy&&copy!==card){set(copy,'position','relative');set(copy,'z-index','2');set(copy,'padding','40px');set(copy,'max-width','56%');set(copy,'box-sizing','border-box');set(copy,'background','transparent');}
    card.querySelectorAll('h3,p,span').forEach(function(t){t.style.setProperty('color','inherit','important');});
    var parent=card.parentElement;
    if(parent&&btns.length>1){set(parent,'display','grid');set(parent,'grid-template-columns',window.innerWidth<=760?'1fr':'1fr 1fr');set(parent,'gap','16px');set(parent,'max-width','1240px');set(parent,'margin','0 auto');set(parent,'padding','0 28px');set(parent,'box-sizing','border-box');set(parent,'background','transparent');}
  });
  var wallets=/categorie=portefeuilles/.test(location.search);
  document.querySelectorAll('select').forEach(function(sel){
    if((sel.getAttribute('aria-label')||'')==='POINTURE'){
      var wrap=sel.parentElement;
      if(wrap)wrap.style.setProperty('visibility',wallets?'hidden':'visible','important');
      sel.style.setProperty('visibility',wallets?'hidden':'visible','important');
    }});
}
run();setInterval(run,1500);
})();

/* WS-PROMO-CLASS-JS + pointure by options */
(function(){
function run(){
  var btns=[].filter.call(document.querySelectorAll('button'),function(b){var h=b.querySelector('h3');return h&&/AUDACIEUX PAR DESIGN|PLATFORM CHARMS/.test(h.textContent);});
  btns.forEach(function(card,i){
    card.classList.add(i===0?'ws-promo-a':'ws-promo-b');
    if(card.parentElement)card.parentElement.classList.add('ws-promos-wrap');
    var h=card.querySelector('h3');var copy=h;
    for(var j=0;j<4&&copy&&copy.parentElement!==card;j++)copy=copy.parentElement;
    if(copy&&copy!==card){copy.style.setProperty('position','relative','important');copy.style.setProperty('z-index','2','important');copy.style.setProperty('padding','40px','important');copy.style.setProperty('max-width','56%','important');copy.style.setProperty('background','transparent','important');}
  });
  var wallets=/categorie=portefeuilles/.test(location.search);
  document.querySelectorAll('select').forEach(function(sel){
    var texts=[].map.call(sel.options,function(o){return o.text;}).join(' ');
    if(/Homme 40/.test(texts)){
      var wrap=sel.parentElement;
      if(wrap)wrap.style.setProperty('visibility',wallets?'hidden':'visible','important');
      sel.style.setProperty('visibility',wallets?'hidden':'visible','important');
    }});
}
run();setInterval(run,400);
})();
