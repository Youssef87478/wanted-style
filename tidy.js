(function(){
"use strict";
var ORDER=["Mind Sport","Platform Charms","Camo Branches","Bayaband","Echo Sport","Classic","Baya","Style Sport"];
function modelOf(card){
  var h=card.querySelector("h3");
  var t=((h?h.textContent:"")+" "+card.textContent+" "+(card.querySelector("img")?card.querySelector("img").alt:"")).toLowerCase();
  if(/bundle|pack crocs/.test(t))return "Packs";
  if(/portefeuille|porte-cartes/.test(t))return "Portefeuilles";
  if(/kids|enfants|teddy|spider|naruto|fourr/.test(t))return "Enfants";
  if(t.indexOf("mind")>-1)return "Mind Sport";if(t.indexOf("platform charms")>-1||t.indexOf("platform marble")>-1)return "Platform Charms";
  if(t.indexOf("camo")>-1)return "Camo Branches";
  if(/bayaband|baya band/.test(t))return "Bayaband";
  if(t.indexOf("echo")>-1)return "Echo Sport";
  if(t.indexOf("classic")>-1)return "Classic";
  if(t.indexOf("baya")>-1)return "Baya";
  if(t.indexOf("style sport")>-1)return "Style Sport";
  var name=h?h.textContent.trim().replace(/^Crocs\s+/i,""):"Autres modèles";
  return name||"Autres modèles";
}
function rank(m){var i=ORDER.indexOf(m);if(i>-1)return i;if(m==="Enfants")return 90;if(m==="Portefeuilles")return 91;if(m==="Packs")return 92;return 50;}
var observer=null;
function group(){
  var grid=document.getElementById("catGrid");if(!grid)return;
  var cards=Array.prototype.slice.call(grid.querySelectorAll(":scope > article"));
  if(!cards.length)return;
  cards.forEach(function(c,i){c._wsI=i;c._wsM=modelOf(c);
    c.querySelectorAll("span,div,p").forEach(function(el){var x=el.textContent.trim();if((x==="NOUVEAU"||x==="NOUVELLE COLLECTION"||x==="ENFANTS")&&el.style.display!=="none")el.style.display="none";});
    var img=c.querySelector("img");
    if(img&&/assets\/views-hd\/nc-/.test(img.getAttribute("src")||"")&&img.src.indexOf("?v=")===-1)img.src=img.src+"?v=20261218";
  });
  var sorted=cards.slice().sort(function(a,b){return rank(a._wsM)-rank(b._wsM)||a._wsM.localeCompare(b._wsM)||a._wsI-b._wsI;});
  var expected=[],cur=null;
  sorted.forEach(function(c){if(c._wsM!==cur){cur=c._wsM;expected.push("H:"+cur);}expected.push(c);});
  var kids=Array.prototype.slice.call(grid.children);
  var same=kids.length===expected.length&&expected.every(function(e,i){return typeof e==="string"?(kids[i].className==="model-sep"&&kids[i].getAttribute("data-model")===e.slice(2)):kids[i]===e;});
  if(same)return;
  if(observer)observer.disconnect();
  grid.querySelectorAll(".model-sep").forEach(function(e){e.remove();});
  var frag=document.createDocumentFragment(),counts={};cur=null;
  sorted.forEach(function(c){counts[c._wsM]=(counts[c._wsM]||0)+1;});
  sorted.forEach(function(c){
    if(c._wsM!==cur){cur=c._wsM;var h=document.createElement("h2");h.className="model-sep";h.setAttribute("data-model",cur);h.textContent=cur;var s=document.createElement("small");s.textContent=counts[cur]+(counts[cur]>1?" produits":" produit");h.appendChild(s);frag.appendChild(h);}
    frag.appendChild(c);
  });
  grid.appendChild(frag);
  if(observer)observer.observe(grid,{childList:true});
}
function hide(el){if(el&&el.style.display!=="none")el.style.setProperty("display","none","important");}
function tidy(){
  hide(document.querySelector('nav[aria-label="Navigation principale"]'));
  ["promo-pack","guide-pointures","suivi","avis","faq","wsFilters"].forEach(function(id){hide(document.getElementById(id));});
  document.querySelectorAll("h2,h3").forEach(function(h){
    var x=h.textContent.trim();
    if(x==="Livraison, paiement & échanges"||x.indexOf("Crocs + Portefeuille")===0||x==="Ils ont commandé chez nous"||x==="Quelle pointure choisir ?"||x==="Où est ma commande ?"||x==="On vous répond")hide(h.closest("section")||h.parentElement);
  });
  document.querySelectorAll("footer h4").forEach(function(h){var x=h.textContent.trim();if(x==="Catalogue"||x==="Informations")hide(h.parentElement);});
  document.querySelectorAll("h3").forEach(function(h){
    if(h.textContent.trim()!=="Livraison")return;
    var el=h.parentElement,best=null;
    for(var i=0;i<4&&el;i++){if(el.querySelector("table")&&!el.querySelector("select,input,textarea"))best=el;el=el.parentElement;}
    hide(best);
  });
}
function start(){
  tidy();group();
  var grid=document.getElementById("catGrid");
  if(grid&&window.MutationObserver){var t=null;observer=new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){tidy();group();},150);});observer.observe(grid,{childList:true});}
  var n=0;var iv=void(function(){tidy();group();if(++n>8)clearInterval(iv);},600);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();


/* ===== FICHE PRODUIT UX : barre fixe COMMANDER > WhatsApp + Favoris =====
   Déplace les boutons existants (mêmes handlers, mêmes commandes). */
(function(){
"use strict";
function $(id){return document.getElementById(id)}
function visible(el){if(!el)return false;for(var n=el;n&&n!==document.body;n=n.parentElement){var s=getComputedStyle(n);if(s.display==="none"||s.visibility==="hidden"||parseFloat(s.opacity)<0.05)return false}var r=el.getBoundingClientRect();return r.width>0&&r.height>0}
function enhance(){
  var modal=$("productModal");if(!modal)return;
  var buy=$("modalBuy"),wa=$("modalWhatsApp"),fav=$("modalFav");
  if(buy&&!buy.dataset.wsUx){buy.dataset.wsUx="1";buy.innerHTML="COMMANDER<small>Paiement à la livraison · sans compte</small>";buy.setAttribute("aria-label","Commander ce produit")}
  if(wa&&!wa.dataset.wsUx){wa.dataset.wsUx="1";wa.setAttribute("aria-label","Commander sur WhatsApp")}
  var price=$("modalPrice");
  if(price&&!modal.querySelector(".ws-sheet-trust")){
    var t=document.createElement("div");t.className="ws-sheet-trust";
    t.innerHTML="<span>🚚 Livraison offerte à Laâyoune</span><span>💵 Paiement à la livraison</span>";
    price.insertAdjacentElement("afterend",t);
  }
  modal.querySelectorAll("div,p,span,li").forEach(function(el){
    var x=el.textContent.trim();if(!el.closest(".ws-sheet-trust")&&el.children.length===0&&x.length<220&&(/Échange de pointure/.test(x)||x==="Livraison offerte à Laâyoune"||/^Livraison offerte à Laâyoune • Paiement/.test(x)||x==="Touchez pour agrandir et zoomer."))el.style.display="none";
  });
  var notes=modal.querySelector(".modal-notes");if(notes)notes.style.display="none";  var bar=$("wsBuyBar");
  if(!bar){
    bar=document.createElement("div");bar.id="wsBuyBar";bar.setAttribute("role","group");bar.setAttribute("aria-label","Commander ce produit");
    var row=document.createElement("div");row.className="ws-buy-row";bar.appendChild(row);
    document.body.appendChild(bar);
  }
  var row=bar.querySelector(".ws-buy-row");
  if(buy&&buy.parentNode!==bar)bar.insertBefore(buy,row);
  if(wa&&wa.parentNode!==row)row.appendChild(wa);
  if(fav&&fav.parentNode!==row)row.appendChild(fav);
  var sheet=$("orderSheet");var other=Array.prototype.some.call(document.querySelectorAll(".modal.open,dialog[open],#accountModal.open,#cartDrawer.open,#cartDrawer.show,.cart-drawer.open,.cart-drawer.show,.drawer.open,.drawer.show"),function(d){return d!==modal&&visible(d)});
  var titleEl=$("modalTitle"),sheetEl=titleEl;while(sheetEl&&sheetEl.parentElement&&sheetEl.parentElement!==modal)sheetEl=sheetEl.parentElement;var sr=sheetEl?sheetEl.getBoundingClientRect():null;var sheetOpen=!!(titleEl&&visible(titleEl)&&sr&&sr.height>0&&sr.bottom>40&&sr.top<window.innerHeight-40);bar.style.setProperty("display",((modal.classList.contains("open")&&sheetOpen)&&visible(modal)&&!other&&!(sheet&&visible(sheet)))?"flex":"none","important");
  /* Commande 3 étapes : champs clairs (darija/français), clavier adapté */
  var name=$("fName"),phone=$("fPhone"),city=$("fCity");
  if(name){name.placeholder="Smiytek — nom complet";name.autocomplete="name"}
  if(phone){phone.placeholder="06 XX XX XX XX";phone.setAttribute("inputmode","tel");phone.autocomplete="tel"}
  if(city){city.placeholder="Mdina — ville (ex : Laâyoune)";city.autocomplete="address-level2"}
  /* Stock en info-bulle/aria sur les pointures de la commande (texte inchangé) */
  modal.querySelectorAll("#modalSizes .size").forEach(function(b){var g=b.querySelector("small.ws-generic");if(g&&/en stock\s*·|rupture\s*·/.test(b.textContent))g.remove();if(performance.now()>2500&&!b.querySelector("small")&&!/en stock|rupture/.test(b.textContent)){var sm=document.createElement("small");sm.className="ws-generic";sm.textContent=b.disabled?"rupture":"en stock";b.appendChild(sm)}});  var stock={};
  var stock={};modal.querySelectorAll("#modalSizes .size").forEach(function(b){var m=b.textContent.trim().match(/^(\d+)\s*(.*)$/);if(m&&/stock/.test(m[2]))stock[m[1]]=m[2].replace(/^·\s*/,"")});
  document.querySelectorAll(".ws107-pills button").forEach(function(b){
    var s=b.textContent.trim();
    if(stock[s]){b.title="Pointure "+s+" — "+stock[s];b.setAttribute("aria-label","Pointure "+s+", "+stock[s])}
  });
  /* Erreur claire : amener la première erreur à l'écran une seule fois */
  document.querySelectorAll(".ws107-err").forEach(function(e){
    if(e.classList.contains("show")&&e.textContent.trim()){
      if(!e.dataset.wsSeen){e.dataset.wsSeen="1";e.setAttribute("role","alert");try{e.scrollIntoView({block:"center",behavior:"smooth"})}catch(_){}}
    }else{delete e.dataset.wsSeen}
  });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enhance);else enhance();
void(enhance,600);
})();

/* ===== NOUVELLE COLLECTION : 4 produits, galerie swipe 5 vues (panneaux séparés) + bouton Nouveautés ===== */
(function(){
"use strict";
var VIEWS={
"med-10ac54028191cac8f987":{r:2144/976,panels:[[0,15,100,44],[0,59,41,21],[41,59,31,21],[0,80,58,20],[58,80,42,20]],labels:["Noir, camel et marron","Camel","Noir","Marron","Fourrure"]},
"med-02c26dfd1bfb6c5e4bd3":{r:2144/976,panels:[[0,20,100,39],[0,59,50,21],[50,59,50,21],[0,80,50,20],[50,80,50,20]],labels:["Toutes les couleurs","Vue 2","Vue 3","Vue 4","Détail"]},
"med-6884e4def62cf5bc7c9c":{r:2144/976,panels:[[0,16,100,49],[0,65,27,35],[27,65,23,35],[50,65,23,35],[73,65,27,35]],labels:["Toutes les couleurs","Blanc et rouge","Gris","Noir","Rose"]},
"med-afe2374ce0d874bbf6e2":{r:1792/828,panels:[[0,27,100,58.5],[0,29,100,16],[0,44,100,17],[0,60,100,25],[15,60,85,25]],labels:["Noir, orange, gris, crème et olive","Noir et orange","Gris et crème","Olive","Détail olive"]}
};
function cfg(src){if(!src)return null;for(var k in VIEWS){if(src.indexOf(k)>-1)return VIEWS[k]}return null}
function place(img,c,p,boxRatio){
 var s=100/p[2];
 img.style.position="absolute";img.style.maxWidth="none";img.style.width=(s*100)+"%";img.style.height="auto";
 img.style.left=((100-s*p[2])/2-s*p[0])+"%";
 img.style.top=((100*boxRatio-s*c.r*p[3])/2-s*c.r*p[1])+"%";
 img.style.objectFit="initial";
}
var css=".ws-nc-badge{position:absolute;top:10px;left:10px;z-index:6;background:#b91c1c;color:#fff;font:700 11px/1.2 system-ui;padding:5px 8px;border-radius:999px;letter-spacing:.04em;pointer-events:none}"
+".ws-gal{position:relative;background:#f4f1ec;border-radius:16px;overflow:hidden}"
+".ws-gal-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}"
+".ws-gal-track::-webkit-scrollbar{display:none}"
+".ws-gal-slide{position:relative;flex:0 0 100%;scroll-snap-align:start;aspect-ratio:1/1;overflow:hidden;background:#f4f1ec}"
+".ws-gal-slide img{pointer-events:none}"
+".ws-gal-btn{position:absolute;top:50%;transform:translateY(-50%);z-index:7;width:42px;height:42px;border:0;border-radius:50%;background:rgba(255,255,255,.92);font-size:24px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.18)}"
+".ws-gal-prev{left:10px}.ws-gal-next{right:10px}"
+".ws-gal-count{position:absolute;right:12px;bottom:12px;z-index:7;background:rgba(0,0,0,.65);color:#fff;font:600 12px system-ui;padding:4px 9px;border-radius:999px}"
+".ws-gal-label{position:absolute;left:12px;bottom:12px;z-index:7;background:rgba(0,0,0,.65);color:#fff;font:600 12px system-ui;padding:4px 9px;border-radius:999px;max-width:65%}"
+".ws-gal-dots{display:flex;gap:6px;justify-content:center;padding:10px 0 4px;background:#fff}"
+".ws-gal-dot{width:8px;height:8px;border-radius:50%;border:0;background:#d6d0c8;cursor:pointer;padding:0}"
+".ws-gal-dot.on{background:#b91c1c;width:22px;border-radius:999px}"
+".ws-gal-thumbs{display:flex;gap:8px;padding:8px 2px 2px;overflow-x:auto;background:#fff}"
+".ws-gal-thumb{position:relative;flex:0 0 64px;width:64px;height:64px;border-radius:10px;overflow:hidden;border:2px solid transparent;cursor:pointer;background:#f4f1ec;padding:0}"
+".ws-gal-thumb.on{border-color:#b91c1c}"
+"@media(max-width:640px){.ws-gal-slide{aspect-ratio:4/5}.ws-gal-btn{width:38px;height:38px}}";
function style(){if(document.getElementById("wsGalCss"))return;var s=document.createElement("style");s.id="wsGalCss";s.textContent=css;document.head.appendChild(s)}
function badge(card){if(card.querySelector(".ws-nc-badge"))return;var cs=getComputedStyle(card);if(cs.position==="static")card.style.position="relative";var b=document.createElement("span");b.className="ws-nc-badge";b.textContent="⭐ NOUVELLE COLLECTION";card.appendChild(b)}
function cards(){
 document.querySelectorAll("article img").forEach(function(img){
  var c=cfg(img.currentSrc||img.src);if(!c)return;
  var card=img.closest("article");if(card)badge(card);
  if(img.dataset.wsCrop)return;img.dataset.wsCrop="1";
  var par=img.parentElement;if(!par)return;
  var pcs=getComputedStyle(par);if(pcs.position==="static")par.style.position="relative";
  par.style.overflow="hidden";
  place(img,c,c.panels[0],1);
 });
}
function modal(){
 var m=document.getElementById("productModal");if(!m)return;
 var img=m.querySelector("img");if(!img)return;
 var c=cfg(img.currentSrc||img.src);
 var old=m.querySelector(".ws-gal-wrap");
 if(!c){if(old)old.remove();img.style.display="";return}
 if(old&&old.dataset.src===(img.currentSrc||img.src))return;
 if(old)old.remove();
 var src=img.currentSrc||img.src;
 var wrap=document.createElement("div");wrap.className="ws-gal-wrap";wrap.dataset.src=src;
 var gal=document.createElement("div");gal.className="ws-gal";
 var track=document.createElement("div");track.className="ws-gal-track";track.setAttribute("aria-label","Galerie photos, faites glisser pour voir les 5 vues");
 c.panels.forEach(function(p,i){
  var slide=document.createElement("div");slide.className="ws-gal-slide";
  var im=document.createElement("img");im.src=src;im.alt="Vue "+(i+1)+" sur 5 — "+c.labels[i];im.loading=i?"lazy":"eager";
  place(im,c,p,1);slide.appendChild(im);track.appendChild(slide);
 });
 var b=document.createElement("span");b.className="ws-nc-badge";b.textContent="⭐ NOUVELLE COLLECTION";
 var prev=document.createElement("button");prev.className="ws-gal-btn ws-gal-prev";prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Photo précédente");
 var next=document.createElement("button");next.className="ws-gal-btn ws-gal-next";next.type="button";next.textContent="›";next.setAttribute("aria-label","Photo suivante");
 var count=document.createElement("span");count.className="ws-gal-count";count.textContent="1 / 5";
 var label=document.createElement("span");label.className="ws-gal-label";label.textContent=c.labels[0];
 gal.appendChild(track);gal.appendChild(b);gal.appendChild(prev);gal.appendChild(next);gal.appendChild(count);gal.appendChild(label);
 var dots=document.createElement("div");dots.className="ws-gal-dots";
 var thumbs=document.createElement("div");thumbs.className="ws-gal-thumbs";
 function go(i){track.scrollTo({left:i*track.clientWidth,behavior:"smooth"})}
 c.panels.forEach(function(p,i){
  var d=document.createElement("button");d.className="ws-gal-dot"+(i?"":" on");d.type="button";d.setAttribute("aria-label","Vue "+(i+1));d.onclick=function(){go(i)};dots.appendChild(d);
  var t=document.createElement("button");t.className="ws-gal-thumb"+(i?"":" on");t.type="button";t.setAttribute("aria-label","Vue "+(i+1)+" — "+c.labels[i]);
  var ti=document.createElement("img");ti.src=src;ti.alt="";place(ti,c,p,1);t.appendChild(ti);t.onclick=function(){go(i)};thumbs.appendChild(t);
 });
 prev.onclick=function(){go(Math.max(0,Math.round(track.scrollLeft/track.clientWidth)-1))};
 next.onclick=function(){go(Math.min(4,Math.round(track.scrollLeft/track.clientWidth)+1))};
 track.addEventListener("scroll",function(){
  var i=Math.max(0,Math.min(4,Math.round(track.scrollLeft/track.clientWidth)));
  count.textContent=(i+1)+" / 5";label.textContent=c.labels[i];
  dots.querySelectorAll(".ws-gal-dot").forEach(function(d,j){d.classList.toggle("on",j===i)});
  thumbs.querySelectorAll(".ws-gal-thumb").forEach(function(t,j){t.classList.toggle("on",j===i)});
 },{passive:true});
 wrap.appendChild(gal);wrap.appendChild(dots);wrap.appendChild(thumbs);
 img.style.display="none";
 img.parentElement.insertBefore(wrap,img);
}
function goNouvelle(){
 var sel=document.querySelector("select");
 document.querySelectorAll("select").forEach(function(s){for(var i=0;i<s.options.length;i++){if(s.options[i].value==="nouvelle-collection")sel=s}});
 if(sel){sel.value="nouvelle-collection";sel.dispatchEvent(new Event("input",{bubbles:true}));sel.dispatchEvent(new Event("change",{bubbles:true}))}
 document.querySelectorAll("button,a").forEach(function(el){var t=el.textContent.trim();if(t==="Nouveautés")el.classList.add("active","on","selected");if(t==="Tous")el.classList.remove("active","on","selected")});
 var grid=document.getElementById("catGrid")||document.querySelector("article");
 if(grid)setTimeout(function(){grid.scrollIntoView({behavior:"smooth",block:"start"})},80);
}
function wire(){
 document.querySelectorAll("button,a").forEach(function(el){
  if(el.textContent.trim()==="Nouveautés"&&!el.dataset.wsNc){el.dataset.wsNc="1";el.addEventListener("click",function(e){e.preventDefault();goNouvelle()},true)}
 });
 document.querySelectorAll("div,p,span,a").forEach(function(el){
  if(el.children.length===0&&/NOUVELLE COLLECTION/.test(el.textContent)&&el.closest("header,body")&&!el.closest("article")&&!el.closest("#productModal")&&el.textContent.length<140&&!el.dataset.wsNc){
   el.dataset.wsNc="1";el.style.cursor="pointer";el.title="Voir la Nouvelle Collection";
   el.addEventListener("click",function(e){e.preventDefault();goNouvelle()});
  }
 });
}
function run(){style();cards();modal();wire()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
var n=0;var iv=setInterval(function(){run();if(++n>20)clearInterval(iv)},700);
if(window.MutationObserver){var t=null;new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,250)}).observe(document.body,{childList:true,subtree:true})}
})();

/* correctif v2 : hauteur des cartes recadrées + clic Nouveautés/bannière prioritaire */
(function(){
"use strict";
var IDS=["med-10ac54028191cac8f987","med-02c26dfd1bfb6c5e4bd3","med-6884e4def62cf5bc7c9c","med-afe2374ce0d874bbf6e2"];
function fix(){
 document.querySelectorAll("article img").forEach(function(img){
  var src=img.currentSrc||img.src||"";
  if(!IDS.some(function(id){return src.indexOf(id)>-1}))return;
  var par=img.parentElement;
  if(par){par.style.aspectRatio="1/1";par.style.width="100%";par.style.overflow="hidden";if(getComputedStyle(par).position==="static")par.style.position="relative"}
 });
}
function go(){
 var sel=null;
 document.querySelectorAll("select").forEach(function(s){for(var i=0;i<s.options.length;i++){if(s.options[i].value==="nouvelle-collection")sel=s}});
 if(sel){sel.value="nouvelle-collection";sel.dispatchEvent(new Event("input",{bubbles:true}));sel.dispatchEvent(new Event("change",{bubbles:true}))}
 setTimeout(function(){var g=document.getElementById("catGrid")||document.querySelector("article");if(g)g.scrollIntoView({behavior:"smooth",block:"start"})},100);
}
document.addEventListener("click",function(e){
 var el=e.target.closest?e.target.closest("button,a,div,p,span"):null;
 if(!el)return;
 var t=(el.textContent||"").trim();
 var isBtn=(el.tagName==="BUTTON"||el.tagName==="A")&&t==="Nouveautés";
 var isBanner=!el.closest("article")&&!el.closest("#productModal")&&t.length<140&&/NOUVELLE COLLECTION/.test(t)&&el.children.length===0;
 if(isBtn||isBanner){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();go()}
},true);
fix();
var n=0;var iv=setInterval(function(){fix();if(++n>30)clearInterval(iv)},600);
if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(fix,200)}).observe(document.body,{childList:true,subtree:true})}
})();

/* correctif v3 : top en % de la hauteur de l'image (translateY) */
(function(){
"use strict";
var V={
"med-10ac54028191cac8f987":{r:2144/976,w:[100,41,31,58,42]},
"med-02c26dfd1bfb6c5e4bd3":{r:2144/976,w:[100,50,50,50,50]},
"med-6884e4def62cf5bc7c9c":{r:2144/976,w:[100,27,23,23,27]},
"med-afe2374ce0d874bbf6e2":{r:1792/828,w:[100,100,100,100,85]}
};
function fix(){
 document.querySelectorAll("img").forEach(function(img){
  if(!img.style.top||img.style.top.indexOf("%")<0)return;
  var src=img.currentSrc||img.src||"",c=null;
  for(var k in V){if(src.indexOf(k)>-1)c=V[k]}
  if(!c)return;
  var idx=0;
  var slide=img.closest(".ws-gal-slide");
  if(slide&&slide.parentElement)idx=Array.prototype.indexOf.call(slide.parentElement.children,slide);
  var thumb=img.closest(".ws-gal-thumb");
  if(thumb&&thumb.parentElement)idx=Array.prototype.indexOf.call(thumb.parentElement.children,thumb);
  var s=100/(c.w[idx]||100);
  var topPct=parseFloat(img.style.top);
  img.style.top="0";
  img.style.transform="translateY("+(topPct/(s*c.r))+"%)";
 });
}
fix();
var n=0;var iv=setInterval(function(){fix();if(++n>40)clearInterval(iv)},500);
if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(fix,150)}).observe(document.body,{childList:true,subtree:true})}
})();

/* v4 : vraies images séparées assets/nc (5 par produit), plus de collage */
(function(){
"use strict";
var M={"med-10ac54028191cac8f987":"pantoufles","med-02c26dfd1bfb6c5e4bd3":"ours","med-6884e4def62cf5bc7c9c":"ca6259","med-afe2374ce0d874bbf6e2":"cote"};
function slug(src){for(var k in M){if(src&&src.indexOf(k)>-1)return M[k]}return null}
function clean(img,fit){img.style.cssText="width:100%;height:100%;object-fit:"+fit+";display:block;position:static;transform:none;max-width:100%"}
function badge(card){if(!card||card.querySelector(".ws-nc-badge"))return;if(getComputedStyle(card).position==="static")card.style.position="relative";var b=document.createElement("span");b.className="ws-nc-badge";b.textContent="⭐ NOUVELLE COLLECTION";card.appendChild(b)}
function fix(){
 document.querySelectorAll("article img").forEach(function(img){
  var s=slug(img.currentSrc||img.src);if(!s)return;
  badge(img.closest("article"));
  img.src="/assets/nc/"+s+"-1.jpg";clean(img,"cover");
  if(img.parentElement){img.parentElement.style.aspectRatio="1/1";img.parentElement.style.overflow="hidden"}
 });
 var wrap=document.querySelector(".ws-gal-wrap");
 if(wrap){var s2=slug(wrap.dataset.src||"");
  if(s2){wrap.querySelectorAll(".ws-gal-slide img").forEach(function(img,i){img.src="/assets/nc/"+s2+"-"+(i+1)+".jpg";clean(img,"contain")});
  wrap.querySelectorAll(".ws-gal-thumb img").forEach(function(img,i){img.src="/assets/nc/"+s2+"-"+(i+1)+".jpg";clean(img,"cover")});}
 }
 var sel=null;document.querySelectorAll("select").forEach(function(x){for(var i=0;i<x.options.length;i++){if(x.options[i].value==="nouvelle-collection")sel=x}});
 if(sel&&sel.value==="nouvelle-collection"){document.querySelectorAll("nav button,button").forEach(function(b){var t=b.textContent.trim();if(t==="Nouveautés")b.classList.add("on");if(t==="Tous")b.classList.remove("on")})}
}
fix();
var n=0;var iv=setInterval(function(){fix();if(++n>60)clearInterval(iv)},500);
if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(fix,120)}).observe(document.body,{childList:true,subtree:true})}
})();

/* v5 : galerie fiche depuis images séparées (swipe, flèches, points, miniatures) */
(function(){
"use strict";
var M={"med-10ac54028191cac8f987":"pantoufles","med-02c26dfd1bfb6c5e4bd3":"ours","med-6884e4def62cf5bc7c9c":"ca6259","med-afe2374ce0d874bbf6e2":"cote","assets/nc/pantoufles":"pantoufles","assets/nc/ours":"ours","assets/nc/ca6259":"ca6259","assets/nc/cote":"cote"};
var L={pantoufles:["Noir, camel et marron","Camel","Noir","Marron","Fourrure"],ours:["Toutes les couleurs","Vue 2","Vue 3","Vue 4","Détail"],ca6259:["Toutes les couleurs","Blanc et rouge","Gris","Noir","Rose"],cote:["Noir, orange, gris, crème et olive","Noir et orange","Gris et crème","Olive","Détail olive"]};
function slug(src){for(var k in M){if(src&&src.indexOf(k)>-1)return M[k]}return null}
function build(){
 document.querySelectorAll("article img").forEach(function(img){var s=slug(img.currentSrc||img.src);if(s&&img.src.indexOf("?v=2")<0)img.src="/assets/nc/"+s+"-1.jpg?v=2"});
 var m=document.getElementById("productModal");if(!m)return;
 var img=Array.prototype.filter.call(m.querySelectorAll("img"),function(x){return !x.closest(".ws-gal-wrap")})[0];if(!img)return;
 var s=slug(img.currentSrc||img.src||img.getAttribute("src")||"");
 var old=m.querySelector(".ws-gal-wrap");
 if(!s)return;
 if(old&&old.dataset.slug===s)return;
 if(old)old.remove();
 var wrap=document.createElement("div");wrap.className="ws-gal-wrap";wrap.dataset.slug=s;wrap.dataset.src=img.src;
 var gal=document.createElement("div");gal.className="ws-gal";
 var track=document.createElement("div");track.className="ws-gal-track";track.setAttribute("aria-label","Galerie photos, faites glisser pour voir les 5 vues");
 for(var i=0;i<5;i++){var slide=document.createElement("div");slide.className="ws-gal-slide";var im=document.createElement("img");im.src="/assets/nc/"+s+"-"+(i+1)+".jpg?v=2";im.alt="Vue "+(i+1)+" sur 5 — "+L[s][i];im.style.cssText="width:100%;height:100%;object-fit:contain;display:block";slide.appendChild(im);track.appendChild(slide)}
 var b=document.createElement("span");b.className="ws-nc-badge";b.textContent="⭐ NOUVELLE COLLECTION";
 var prev=document.createElement("button");prev.className="ws-gal-btn ws-gal-prev";prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Photo précédente");
 var next=document.createElement("button");next.className="ws-gal-btn ws-gal-next";next.type="button";next.textContent="›";next.setAttribute("aria-label","Photo suivante");
 var count=document.createElement("span");count.className="ws-gal-count";count.textContent="1 / 5";
 var label=document.createElement("span");label.className="ws-gal-label";label.textContent=L[s][0];
 gal.appendChild(track);gal.appendChild(b);gal.appendChild(prev);gal.appendChild(next);gal.appendChild(count);gal.appendChild(label);
 var dots=document.createElement("div");dots.className="ws-gal-dots";
 var thumbs=document.createElement("div");thumbs.className="ws-gal-thumbs";
 function go(i){track.scrollTo({left:i*track.clientWidth,behavior:"smooth"})}
 for(var j=0;j<5;j++){(function(j){
  var d=document.createElement("button");d.className="ws-gal-dot"+(j?"":" on");d.type="button";d.setAttribute("aria-label","Vue "+(j+1));d.onclick=function(){go(j)};dots.appendChild(d);
  var t=document.createElement("button");t.className="ws-gal-thumb"+(j?"":" on");t.type="button";t.setAttribute("aria-label","Vue "+(j+1)+" — "+L[s][j]);
  var ti=document.createElement("img");ti.src="/assets/nc/"+s+"-"+(j+1)+".jpg?v=2";ti.alt="";ti.style.cssText="width:100%;height:100%;object-fit:cover;display:block";t.appendChild(ti);t.onclick=function(){go(j)};thumbs.appendChild(t);
 })(j)}
 prev.onclick=function(){go(Math.max(0,Math.round(track.scrollLeft/track.clientWidth)-1))};
 next.onclick=function(){go(Math.min(4,Math.round(track.scrollLeft/track.clientWidth)+1))};
 track.addEventListener("scroll",function(){var i=Math.max(0,Math.min(4,Math.round(track.scrollLeft/track.clientWidth)));count.textContent=(i+1)+" / 5";label.textContent=L[s][i];dots.querySelectorAll(".ws-gal-dot").forEach(function(d,k){d.classList.toggle("on",k===i)});thumbs.querySelectorAll(".ws-gal-thumb").forEach(function(t,k){t.classList.toggle("on",k===i)})},{passive:true});
 wrap.appendChild(gal);wrap.appendChild(dots);wrap.appendChild(thumbs);
 img.style.display="none";
 img.parentElement.insertBefore(wrap,img);
}
build();
var n=0;var iv=setInterval(function(){build();if(++n>120)clearInterval(iv)},500);
if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(build,120)}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["src","style","class"]})}
})();

/* v6 : galerie fiche via #modalImg, 5 images séparées swipe */
(function(){
"use strict";
var M={"med-10ac54028191cac8f987":"pantoufles","med-02c26dfd1bfb6c5e4bd3":"ours","med-6884e4def62cf5bc7c9c":"ca6259","med-afe2374ce0d874bbf6e2":"cote","assets/nc/pantoufles":"pantoufles","assets/nc/ours":"ours","assets/nc/ca6259":"ca6259","assets/nc/cote":"cote","TR-2026-9":"pantoufles","CA322-10":"ours","CA6259":"ca6259","Côtelés":"cote"};
var L={pantoufles:["Noir, camel et marron","Camel","Noir","Marron","Fourrure"],ours:["Toutes les couleurs","Vue 2","Vue 3","Vue 4","Détail"],ca6259:["Toutes les couleurs","Blanc et rouge","Gris","Noir","Rose"],cote:["Noir, orange, gris, crème et olive","Noir et orange","Gris et crème","Olive","Détail olive"]};
function slug(t){for(var k in M){if(t&&t.indexOf(k)>-1)return M[k]}return null}
function build(){
 var img=document.getElementById("modalImg");if(!img)return;
 var s=slug((img.currentSrc||img.src||"")+" "+(img.alt||""));
 var old=document.querySelector(".ws-gal-wrap");
 if(!s){if(old)old.remove();img.style.display="";return}
 if(old&&old.dataset.slug===s&&old.isConnected)return;
 if(old)old.remove();
 var wrap=document.createElement("div");wrap.className="ws-gal-wrap";wrap.dataset.slug=s;wrap.dataset.src=img.src;
 var gal=document.createElement("div");gal.className="ws-gal";
 var track=document.createElement("div");track.className="ws-gal-track";track.setAttribute("aria-label","Galerie photos, faites glisser pour voir les 5 vues");
 for(var i=0;i<5;i++){var slide=document.createElement("div");slide.className="ws-gal-slide";var im=document.createElement("img");im.src="/assets/nc/"+s+"-"+(i+1)+".jpg?v=2";im.alt="Vue "+(i+1)+" sur 5 — "+L[s][i];im.style.cssText="width:100%;height:100%;object-fit:contain;display:block";slide.appendChild(im);track.appendChild(slide)}
 var b=document.createElement("span");b.className="ws-nc-badge";b.textContent="⭐ NOUVELLE COLLECTION";
 var prev=document.createElement("button");prev.className="ws-gal-btn ws-gal-prev";prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Photo précédente");
 var next=document.createElement("button");next.className="ws-gal-btn ws-gal-next";next.type="button";next.textContent="›";next.setAttribute("aria-label","Photo suivante");
 var count=document.createElement("span");count.className="ws-gal-count";count.textContent="1 / 5";
 var label=document.createElement("span");label.className="ws-gal-label";label.textContent=L[s][0];
 gal.appendChild(track);gal.appendChild(b);gal.appendChild(prev);gal.appendChild(next);gal.appendChild(count);gal.appendChild(label);
 var dots=document.createElement("div");dots.className="ws-gal-dots";
 var thumbs=document.createElement("div");thumbs.className="ws-gal-thumbs";
 function go(i){track.scrollTo({left:i*track.clientWidth,behavior:"smooth"})}
 for(var j=0;j<5;j++){(function(j){
  var d=document.createElement("button");d.className="ws-gal-dot"+(j?"":" on");d.type="button";d.setAttribute("aria-label","Vue "+(j+1));d.onclick=function(){go(j)};dots.appendChild(d);
  var t=document.createElement("button");t.className="ws-gal-thumb"+(j?"":" on");t.type="button";t.setAttribute("aria-label","Vue "+(j+1)+" — "+L[s][j]);
  var ti=document.createElement("img");ti.src="/assets/nc/"+s+"-"+(j+1)+".jpg?v=2";ti.alt="";ti.style.cssText="width:100%;height:100%;object-fit:cover;display:block";t.appendChild(ti);t.onclick=function(){go(j)};thumbs.appendChild(t);
 })(j)}
 prev.onclick=function(){go(Math.max(0,Math.round(track.scrollLeft/track.clientWidth)-1))};
 next.onclick=function(){go(Math.min(4,Math.round(track.scrollLeft/track.clientWidth)+1))};
 track.addEventListener("scroll",function(){var i=Math.max(0,Math.min(4,Math.round(track.scrollLeft/track.clientWidth)));count.textContent=(i+1)+" / 5";label.textContent=L[s][i];dots.querySelectorAll(".ws-gal-dot").forEach(function(d,k){d.classList.toggle("on",k===i)});thumbs.querySelectorAll(".ws-gal-thumb").forEach(function(t,k){t.classList.toggle("on",k===i)})},{passive:true});
 wrap.appendChild(gal);wrap.appendChild(dots);wrap.appendChild(thumbs);
 img.style.display="none";
 img.parentElement.insertBefore(wrap,img);
 var gt=document.getElementById("galThumbs");if(gt)gt.style.display="none";
}
build();
var n=0;var iv=setInterval(function(){build();if(++n>160)clearInterval(iv)},500);
if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(build,120)}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["src","style","class"]})}
})();

/* v7 : barre catégories Tous/Nouveautés/Femme/Homme/Enfants/Accueil synchronisée */
(function(){
"use strict";
function catSelect(){var sel=null;document.querySelectorAll("select").forEach(function(x){for(var i=0;i<x.options.length;i++){if(x.options[i].value==="nouvelle-collection")sel=x}});return sel}
function setCat(v){var sel=catSelect();if(!sel)return;sel.value=v;sel.dispatchEvent(new Event("input",{bubbles:true}));sel.dispatchEvent(new Event("change",{bubbles:true}))}
function mark(t){document.querySelectorAll("nav.cats button,nav button").forEach(function(b){b.classList.toggle("on",b.textContent.trim()===t)})}
document.addEventListener("click",function(e){
 var b=e.target.closest?e.target.closest("button"):null;if(!b)return;
 var t=b.textContent.trim();
 if(["Tous","Femme","Homme","Enfants"].indexOf(t)>-1){var sel=catSelect();if(sel&&sel.value==="nouvelle-collection")setCat(sel.options[0].value);setTimeout(function(){mark(t)},60)}
 if(t==="Accueil"||t==="Home"){var s2=catSelect();if(s2&&s2.value==="nouvelle-collection")setCat(s2.options[0].value);setTimeout(function(){mark("Tous");window.scrollTo({top:0,behavior:"smooth"})},60)}
 if(t==="Nouveautés"){setTimeout(function(){mark("Nouveautés")},80)}
},true);
})();

/* v8 : Accueil/logo réinitialise à Tous */
(function(){
"use strict";
document.addEventListener("click",function(e){
 var a=e.target.closest?e.target.closest("a,button"):null;if(!a)return;
 var t=a.textContent.trim();
 if(t==="WANTED STYLE"||t==="Accueil"||t==="Home"){
  setTimeout(function(){document.querySelectorAll("nav.cats button,nav button").forEach(function(b){if(b.textContent.trim()==="Tous")b.click()});window.scrollTo({top:0,behavior:"smooth"})},80);
 }
},true);
})();

/* v9 : pastilles couleurs, un produit une couleur par photo */
(function(){
"use strict";
var C={cote:[["Noir / Orange","#111111",1],["Gris / Crème","#6b7280",2],["Olive","#5b6236",3]],pantoufles:[["Camel","#c69a6d",1],["Noir","#111111",2],["Marron","#6b4226",3]],ours:[["Beige","#e8dcc3",1],["Rose","#f4a7b9",2],["Beige / Noir","#111111",3]],ca6259:[["Blanc / Rouge","#dc2626",1],["Gris","#6b7280",2],["Noir","#111111",3],["Rose","#f4a7b9",4]]};
function add(){
 var wrap=document.querySelector(".ws-gal-wrap");if(!wrap||wrap.querySelector(".ws-swatches"))return;
 var s=wrap.dataset.slug;if(!C[s])return;
 var track=wrap.querySelector(".ws-gal-track");if(!track)return;
 var row=document.createElement("div");row.className="ws-swatches";row.style.cssText="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 2px 2px;background:#fff";
 var lab=document.createElement("span");lab.textContent="Couleur :";lab.style.cssText="font:700 13px system-ui";row.appendChild(lab);
 C[s].forEach(function(c){
  var b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Couleur "+c[0]);
  b.style.cssText="display:inline-flex;align-items:center;gap:7px;border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 11px;font:600 12px system-ui;cursor:pointer";
  var d=document.createElement("span");d.style.cssText="width:18px;height:18px;border-radius:50%;border:1px solid #ccc;background:"+c[1];
  b.appendChild(d);b.appendChild(document.createTextNode(c[0]));
  b.onclick=function(){track.scrollTo({left:c[2]*track.clientWidth,behavior:"smooth"});row.querySelectorAll("button").forEach(function(x){x.style.borderColor="#ddd"});b.style.borderColor="#b91c1c"};
  row.appendChild(b);
 });
 wrap.appendChild(row);
}
add();
var n=0;var iv=setInterval(function(){add();if(++n>160)clearInterval(iv)},500);
if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(add,120)}).observe(document.body,{childList:true,subtree:true})}
})();

/* v10 : galerie 5 vues separees, 1 produit 1 couleur, fond site, pastilles */
(function(){"use strict";
var P={cote:{t:/C.tel|med-afe2374/i,c:[["Noir","#111",0],["Orange","#f97316",1],["Gris","#6b7280",2],["Crème","#e8dcc3",3],["Olive","#5b6236",4]]},pantoufles:{t:/Pantoufles Fourr|TR-2026-9|med-10ac540/i,c:[["Camel","#c69a6d",1],["Noir","#111",2],["Marron","#6b4226",3]]},ours:{t:/Ours Burger|CA322|med-02c26df/i,c:[["Beige","#e8dcc3",1],["Rose","#f9a8d4",2],["Beige / Noir","#444",3]]},ca6259:{t:/CA6259|med-6884e4d/i,c:[["Blanc / Rouge","#dc2626",1],["Gris","#6b7280",2],["Noir","#111",3],["Rose","#f9a8d4",4]]}};
function slug(s){for(var k in P)if(P[k].t.test(s||""))return k;return null}
function src(k,i){return "/assets/nc/"+k+"-"+(i+1)+".jpg?v=10"}
var st=document.createElement("style");st.textContent=".ws10{background:#f4f1ec;border-radius:16px;overflow:hidden;position:relative}.ws10-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.ws10-track::-webkit-scrollbar{display:none}.ws10-slide{flex:0 0 100%;scroll-snap-align:center;aspect-ratio:4/3;background:#f4f1ec}.ws10-slide img{width:100%;height:100%;object-fit:contain;display:block}.ws10-btn{position:absolute;top:42%;width:42px;height:42px;border-radius:50%;border:0;background:#111c;color:#fff;font-size:24px;cursor:pointer;z-index:3}.ws10-count{position:absolute;right:10px;bottom:10px;background:#111c;color:#fff;padding:3px 10px;border-radius:99px;font:700 12px system-ui;z-index:3}.ws10-sw{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 2px;background:#fff}.ws10-sw button{display:inline-flex;gap:7px;align-items:center;border:2px solid #ddd;background:#fff;border-radius:99px;padding:7px 12px;font:700 13px system-ui;cursor:pointer;min-height:40px}.ws10-dot{width:20px;height:20px;border-radius:50%;border:1px solid #bbb}@media(max-width:640px){.ws10-slide{aspect-ratio:4/5}.ws10-btn{width:46px;height:46px}}";document.head.appendChild(st);
function build(){
document.querySelectorAll("article").forEach(function(a){var h=a.querySelector("h3");if(!h)return;var k=slug(h.textContent);if(!k)return;var im=a.querySelector("img");if(im&&im.dataset.ws10!==k){im.dataset.ws10=k;im.src=src(k,0);im.style.objectFit="contain";im.style.background="#f4f1ec"}});
document.querySelectorAll("h3").forEach(function(h){var k=slug(h.textContent);if(!k||h.closest("article"))return;var box=h;for(var i=0;i<8&&box.parentElement;i++){box=box.parentElement;if(/Commander maintenant/.test(box.textContent)&&box.querySelector("img"))break}if(!box||!/Commander maintenant/.test(box.textContent))return;if(box.querySelector('.ws10[data-k="'+k+'"]'))return;var imgs=[].slice.call(box.querySelectorAll("img")).filter(function(x){return !x.closest(".ws10")&&x.getBoundingClientRect().width>80});if(!imgs.length)return;var img=imgs[0];var old=box.querySelector(".ws10");if(old)old.remove();var gal=document.createElement("div");gal.className="ws10";gal.dataset.k=k;var track=document.createElement("div");track.className="ws10-track";for(var j=0;j<5;j++){var d=document.createElement("div");d.className="ws10-slide";var im=document.createElement("img");im.src=src(k,j);im.alt=h.textContent+" vue "+(j+1);im.loading=j?"lazy":"eager";d.appendChild(im);track.appendChild(d)}gal.appendChild(track);var count=document.createElement("span");count.className="ws10-count";count.textContent="1 / 5";gal.appendChild(count);function go(n){n=Math.max(0,Math.min(4,n));track.scrollTo({left:n*track.clientWidth,behavior:"smooth"});count.textContent=(n+1)+" / 5"}var prev=document.createElement("button");prev.className="ws10-btn";prev.style.left="10px";prev.textContent="‹";prev.setAttribute("aria-label","Photo précédente");prev.onclick=function(){go(Math.round(track.scrollLeft/track.clientWidth)-1)};var next=document.createElement("button");next.className="ws10-btn";next.style.right="10px";next.textContent="›";next.setAttribute("aria-label","Photo suivante");next.onclick=function(){go(Math.round(track.scrollLeft/track.clientWidth)+1)};gal.appendChild(prev);gal.appendChild(next);track.addEventListener("scroll",function(){var n=Math.max(0,Math.min(4,Math.round(track.scrollLeft/track.clientWidth)));count.textContent=(n+1)+" / 5"});var sw=document.createElement("div");sw.className="ws10-sw";sw.innerHTML="<strong style='font:700 13px system-ui'>Couleur :</strong>";P[k].c.forEach(function(c){var b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Couleur "+c[0]);b.innerHTML="<span class='ws10-dot' style='background:"+c[1]+"'></span>"+c[0];b.onclick=function(){sw.querySelectorAll("button").forEach(function(x){x.style.borderColor="#ddd"});b.style.borderColor="#b91c1c";go(c[2])};sw.appendChild(b)});img.style.display="none";img.parentElement.insertBefore(gal,img);img.parentElement.insertBefore(sw,img);var gt=document.getElementById("galThumbs");if(gt)gt.style.display="none";});
}
build();setInterval(build,900);if(window.MutationObserver){var tm=null;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(build,150)}).observe(document.body,{childList:true,subtree:true})}
})();

/* v11 pastilles cotelees + images HD v11 */
(function(){var M={'Couleur Noir':0,'Couleur Orange':0,'Couleur Gris':1,'Couleur Crème':1,'Couleur Olive':2};function f(){document.querySelectorAll('.ws10 img,article img').forEach(function(im){if(im.src.indexOf('/assets/nc/')>-1&&im.src.indexOf('v=11')<0)im.src=im.src.replace('v=10','v=11')});var g=document.querySelector('.ws10[data-k="cote"]');if(!g)return;var tr=g.querySelector('.ws10-track');g.parentElement.querySelectorAll('.ws10-sw button').forEach(function(b){var n=M[b.getAttribute('aria-label')];if(n===undefined)return;b.onclick=function(){tr.scrollTo({left:n*tr.clientWidth,behavior:'smooth'})}})}f();setInterval(f,800)})();

/* v12 style approuve pastilles toutes couleurs */
(function(){var M={pantoufles:{'Couleur Camel':0,'Couleur Noir':1,'Couleur Marron':2},ours:{'Couleur Beige':0,'Couleur Rose':1,'Couleur Beige / Noir':2},ca6259:{'Couleur Blanc / Rouge':0,'Couleur Gris':1,'Couleur Noir':2,'Couleur Rose':3},cote:{'Couleur Noir':0,'Couleur Orange':0,'Couleur Gris':1,'Couleur Crème':1,'Couleur Olive':2}};function f(){document.querySelectorAll('.ws10 img,article img').forEach(function(im){if(im.src.indexOf('/assets/nc/')>-1&&im.src.indexOf('v=12')<0)im.src=im.src.replace(/v=1[01]/,'v=12')});document.querySelectorAll('.ws10').forEach(function(g){var m=M[g.dataset.k];if(!m)return;var tr=g.querySelector('.ws10-track');g.parentElement.querySelectorAll('.ws10-sw button').forEach(function(b){var n=m[b.getAttribute('aria-label')];if(n===undefined)return;b.onclick=function(){b.parentElement.querySelectorAll('button').forEach(function(x){x.style.borderColor='#ddd'});b.style.borderColor='#b91c1c';tr.scrollTo({left:n*tr.clientWidth,behavior:'smooth'})}})})}f();setInterval(f,700)})();
