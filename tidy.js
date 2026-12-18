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
