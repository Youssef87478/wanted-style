(function(){
"use strict";
var PAGE=24,page=1,color="all";
function txt(n){var w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);var a=[];while(w.nextNode())a.push(w.currentNode);return a;}
function rename(root){txt(root).forEach(function(t){var v=t.nodeValue;if(!v)return;
 v=v.replace(/Crocs dès 139 DH/g,"Sabots Style Crocs dès 129 DH").replace(/dès 139 DH/g,"dès 129 DH")
 .replace(/139 à 179 DH/g,"129 DH et plus selon le modèle").replace(/129-279 DH/g,"129 DH et plus")
 .replace(/\bCrocs\b(?!\s*®)/g,"Sabots Style Crocs").replace(/Sabots Style Sabots Style Crocs/g,"Sabots Style Crocs")
 .replace(/Pointures 24 à 45/g,"Pointures selon chaque modèle");
 if(v!==t.nodeValue)t.nodeValue=v;});
 document.title=document.title.replace(/\bCrocs\b/g,"Sabots Style Crocs").replace("Sabots Style Sabots","Sabots");}
function killEnglishFaq(){document.querySelectorAll("h1,h2,h3").forEach(function(h){
 if(/frequently asked questions/i.test(h.textContent)){var s=h.closest("section")||h.parentElement;if(s)s.remove();}});}
function lazy(){document.querySelectorAll("img").forEach(function(i,idx){if(idx>2)i.loading="lazy";i.decoding="async";});}
function cards(){return Array.prototype.slice.call(document.querySelectorAll("#produits .grid article, .grid article"));}
function applyPage(){var cs=cards().filter(function(c){return c.style.display!=="none"||c.dataset.f9hidden;});
 var vis=cs.filter(function(c){return color==="all"||(c.textContent||"").toLowerCase().indexOf(color)>-1;});
 var pages=Math.max(1,Math.ceil(vis.length/PAGE));if(page>pages)page=pages;
 cs.forEach(function(c){c.dataset.f9hidden="1";c.style.display="none";});
 vis.slice((page-1)*PAGE,page*PAGE).forEach(function(c){c.style.display="";});
 var old=document.querySelector(".f9-pager");if(old)old.remove();
 if(pages<2)return;var nav=document.createElement("nav");nav.className="f9-pager";nav.setAttribute("aria-label","Pagination");
 for(var i=1;i<=pages;i++){(function(i){var b=document.createElement("button");b.textContent=i;
  if(i===page)b.setAttribute("aria-current","page");b.onclick=function(){page=i;applyPage();
  document.querySelector("#produits").scrollIntoView({behavior:"smooth"});};nav.appendChild(b);})(i);}
 var grid=document.querySelector("#produits .grid,.grid");if(grid)grid.after(nav);}
function colorFilter(){if(document.querySelector(".f9-color"))return;
 var bar=document.querySelector(".toolbar")||document.querySelector("#produits .wrap");if(!bar)return;
 var d=document.createElement("div");d.className="f9-color";
 d.innerHTML='<label>Couleur <select aria-label="Filtrer par couleur"><option value="all">Toutes</option>'+
 ["noir","blanc","beige","gris","bleu","rouge","vert","rose","marron","camel","olive","bordeaux"].map(function(c){
 return '<option value="'+c+'">'+c[0].toUpperCase()+c.slice(1)+"</option>";}).join("")+"</select></label>";
 d.querySelector("select").onchange=function(e){color=e.target.value;page=1;applyPage();};
 bar.after(d);}
function footer(){if(document.querySelector(".f9-disclaimer"))return;
 var f=document.querySelector("footer")||document.body;var d=document.createElement("div");
 d.innerHTML='<nav class="f9-footer-links"><a href="#faq">CGV</a><a href="#faq">Retours & échange</a>'+
 '<a href="https://wa.me/212708787459">Contact WhatsApp</a>'+
 '<a href="https://www.instagram.com/wantedstore.ma/">Instagram</a>'+
 '<a href="https://www.tiktok.com/@wanted.style.ma">TikTok</a></nav>'+
 '<p class="f9-disclaimer">Sabots Style Crocs dès 129 DH • Portefeuilles 129 DH. Non affilié à Crocs®. Avis clients affichés uniquement s’ils sont réels.</p>';
 f.appendChild(d);}
function hero(){var h=document.querySelector("main section,section");if(!h||document.querySelector(".f9-hero-cta"))return;
 var d=document.createElement("div");d.innerHTML='<a class="f9-hero-cta" href="https://wa.me/212708787459">Commander sur WhatsApp</a>'+
 '<div class="f9-trust"><span>Livraison offerte à Laâyoune</span><span>Paiement à la livraison</span><span>Échange de pointure via WhatsApp</span></div>';
 h.appendChild(d);}
function run(){rename(document.body);killEnglishFaq();lazy();colorFilter();footer();hero();applyPage();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){rename(document.body);killEnglishFaq();lazy();},400);})
 .observe(document.body,{childList:true,subtree:true});
document.addEventListener("click",function(){setTimeout(function(){page=1;applyPage();},350);});
})();
