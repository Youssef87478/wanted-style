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
  var n=0;var iv=setInterval(function(){tidy();group();if(++n>8)clearInterval(iv);},600);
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
setInterval(enhance,600);
})();
