(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
var q=new URLSearchParams(location.search);
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
var STORE="mw.advent.songs.opened",SAVED="mw.advent.songs.saved";

/* Opened doors, kept in localStorage but never required: the page works
   from an empty store and from a browser with storage blocked. */
function load(key){try{return JSON.parse(localStorage.getItem(key)||"[]")}catch(e){return[]}}
function save(key,a){try{localStorage.setItem(key,JSON.stringify(a))}catch(e){}}
var opened=load(STORE),saved=load(SAVED);

/* Which day is it. ?d=2026-12-24 pretends it is noon on that day; outside December every door is a
   preview. */
var t0=Date.now();
var simStart=q.get("d")?new Date(q.get("d")+"T12:00:00"):null;
if(simStart&&isNaN(simStart))simStart=null;
function clock(){return simStart?new Date(simStart.getTime()+Date.now()-t0):new Date()}
var inDec,todayN,preview;
function setDay(){var now=clock();inDec=now.getMonth()===11;todayN=inDec?Math.min(24,now.getDate()):24;preview=!inDec}
setDay();

function unlocked(d){return d.n<=todayN||peekOn()}
function peekOn(){return $("peek").checked}
if(q.get("peek")==="1")$("peek").checked=true;
$("peek").addEventListener("change",draw);
$("reset").addEventListener("click",function(){
  if(!confirm("Forget which doors you have opened and saved on this device?"))return;
  opened=[];saved=[];save(STORE,opened);save(SAVED,saved);
  $("peek").checked=false;draw();
});

function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function deezerLink(d){return "https://www.deezer.com/track/"+d.dz}
function ytWatchLink(d){return "https://www.youtube.com/watch?v="+d.yt}
function ytSearchLink(d){return "https://www.youtube.com/results?search_query="+encodeURIComponent(d.artist+" "+d.title)}
function spotifyLink(d){return d.sp||"https://open.spotify.com/search/"+encodeURIComponent(d.artist+" "+d.title)}
function bandcampLink(d){return d.bc||"https://bandcamp.com/search?q="+encodeURIComponent(d.artist+" "+d.title)}
function fmt(sec){var m=Math.floor(sec/60),s=sec%60;return m+":"+(s<10?"0":"")+s}

/* Houses instead of ornaments, remembered between visits */
var HOUSES="mw.advent.houses";
function setHouses(on){document.body.classList.toggle("houses",on);if($("houses"))$("houses").checked=on;try{localStorage.setItem(HOUSES,on?"1":"0")}catch(e){}draw()}
if($("houses"))$("houses").addEventListener("change",function(){setHouses(this.checked)});
try{setHouses(localStorage.getItem(HOUSES)==="1")}catch(e){}
if(q.get("houses")==="1")setHouses(true);

var lastN=null;
/* Arrow keys move between doors; up and down jump a whole row, however many doors the grid shows per row. */
$("ornaments").addEventListener("keydown",function(e){
  var k=e.key;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].indexOf(k)<0)return;
  var all=[].slice.call($("ornaments").querySelectorAll(".orn")),i=all.indexOf(document.activeElement);
  if(i<0)return;
  var cols=getComputedStyle($("ornaments")).gridTemplateColumns.split(" ").length||1;
  var j=k==="ArrowLeft"?i-1:k==="ArrowRight"?i+1:k==="ArrowUp"?i-cols:k==="ArrowDown"?i+cols:k==="Home"?0:all.length-1;
  if(j<0||j>=all.length)return;
  e.preventDefault();all[j].focus();
});
function thumb(d){return "https://i.ytimg.com/vi/"+d.yt+"/mqdefault.jpg"}
function draw(){
  var host=$("ornaments");host.innerHTML="";
  var waiting=0,house=document.body.classList.contains("houses");
  DOORS.forEach(function(d){
    var ok=unlocked(d),isOpened=opened.indexOf(d.n)>=0,isSaved=saved.indexOf(d.n)>=0,isToday=inDec&&d.n===todayN;
    if(ok&&!isOpened)waiting++;
    var cell=document.createElement("div");cell.className="cell";
    var b=document.createElement("button");
    b.type="button";
    b.setAttribute("data-n",d.n);
    b.className="orn"+(ok?(isOpened?" opened":" ready"):" locked")+(isToday?" today":"");
    b.style.setProperty("--d",(hash("d"+d.n)%48)/10+"s");
    b.innerHTML='<span class="thread" aria-hidden="true"></span><span class="ball">'+(house?'<span class="roof" aria-hidden="true"></span><span class="chimney" aria-hidden="true"></span>':"")+d.n+"</span>"+(isSaved?'<span class="badge" aria-hidden="true">\u2605</span>':"");
    if(isOpened&&d.yt){
      var ball=b.querySelector(".ball");
      ball.classList.add("cover");
      ball.style.backgroundImage="url("+thumb(d)+"),radial-gradient(circle at 34% 28%,#fff3cf,#ffd894 62%,#d9a648)";
    }
    if(ok){
      b.setAttribute("aria-label","Door "+d.n+", "+d.title+" by "+d.artist+(isOpened?", opened":", waiting to be opened")+(isSaved?", saved":""));
      b.addEventListener("click",function(){lastN=d.n;if(reduce){showDoor(d);return}b.classList.add("swing");setTimeout(function(){showDoor(d)},420)});
    }else{
      b.setAttribute("aria-label","Door "+d.n+", locked until December "+d.n);
      b.addEventListener("click",function(){toast("This door opens on December "+d.n)});
    }
    cell.appendChild(b);host.appendChild(cell);
  });
  var n=opened.length;
  $("today").textContent=preview?"Preview":"December "+todayN;
  $("tally").textContent=(preview?"Every song is open":(waiting?waiting+(waiting===1?" song waiting":" songs waiting"):"Nothing waiting"))+" \u00b7 "+n+" of 24 opened"+(saved.length?" \u00b7 "+saved.length+" saved":"");
  var dots=$("dots");dots.innerHTML="";
  DOORS.forEach(function(d){var i=document.createElement("i");i.className=opened.indexOf(d.n)>=0?"open":(unlocked(d)?"avail":"");dots.appendChild(i)});
  dots.setAttribute("aria-label",n+" of 24 doors opened");
  drawGift();
  drawSaved();
  tickNext();
}

/* The countdown to the next door, under the tally. A visit with ?d= pretends it is noon on that day. */
function giftOpen(){return preview||clock().getDate()>=25||peekOn()}
function untilText(ms){
  var min=Math.max(1,Math.ceil(ms/60000)),h=Math.floor(min/60),m=min%60;
  return h?h+" h"+(m?" "+m+" min":""):m+" min";
}
function nextLine(){
  if(preview)return"";
  var now=clock();
  if(todayN<24)return"Song "+(todayN+1)+" opens in "+untilText(new Date(now.getFullYear(),11,todayN+1)-now);
  if(giftOpen())return"Merry Christmas. The gift is open.";
  return"The Christmas gift opens in "+untilText(new Date(now.getFullYear(),11,25)-now);
}
function tickNext(){var e=$("next");if(e)e.textContent=nextLine()}
/* The page may stay open past midnight, so it checks the day once a minute, on the minute (midnight is a
   minute boundary), and when the tab wakes, and unlocks the new door in place. Reloading would stop a
   song that is playing. */
function checkDay(){
  var before=todayN,wasPreview=preview,gift=giftOpen();
  setDay();
  if(todayN===before&&preview===wasPreview&&giftOpen()===gift){tickNext();return}
  draw();
  if(preview)return;
  if(todayN>before)toast("Song "+todayN+" is open");
  else if(giftOpen()&&!gift)toast("The Christmas gift is open");
}
function tick(){
  checkDay();
  var now=clock();
  setTimeout(tick,60000-(now.getSeconds()*1000+now.getMilliseconds())+50);
}
document.addEventListener("visibilitychange",function(){if(!document.hidden)checkDay()});
function toast(m){var e=$("toast");e.textContent=m;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove("on")},4000)}

function doorLine(d){return "Door "+d.n+" of 24, December "+d.n+(d.n===24?", Christmas Eve":"")}
function metaLine(d){return d.artist+"  |  "+d.album+(d.yr&&!d.ed?"  |  "+d.yr:"")+"  |  "+fmt(d.sec)}
function markOpened(d){if(opened.indexOf(d.n)<0){opened.push(d.n);save(STORE,opened)}}
function addLink(host,label,href,cls){
  var a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener";a.textContent=label;
  if(cls)a.className=cls;host.appendChild(a);
}
function renderLinks(host,d){
  host.innerHTML="";
  addLink(host,"Open on Deezer",deezerLink(d),"warm");
  if(d.yt)addLink(host,"Watch on YouTube",ytWatchLink(d),"quiet");
  addLink(host,"Open on Spotify",spotifyLink(d),"quiet");
  if(d.bc)addLink(host,"Open on Bandcamp",d.bc,"quiet");
}

/* Save this day: a star on the ornament and a tile under Saved days, remembered in this browser */
function syncSaveButtons(){
  var on=saved.indexOf(shownN)>=0;
  ["dSave","bSave"].forEach(function(id){$(id).setAttribute("aria-pressed",String(on));$(id).textContent=on?"Day saved":"Save this day"});
}
function toggleSave(){
  var i=saved.indexOf(shownN);
  if(i<0)saved.push(shownN);else saved.splice(i,1);
  save(SAVED,saved);syncSaveButtons();draw();
}
$("dSave").addEventListener("click",toggleSave);
$("bSave").addEventListener("click",toggleSave);
function drawGift(){
  var on=giftOpen(),b=$("gift");
  b.className="parcel "+(on?"open":"locked");
  b.setAttribute("aria-label",on?"Christmas gift: the whole calendar in one go":"Christmas gift, opens on 25 December");
  $("giftCap").textContent=on?"The whole calendar, in one go":"A gift for Christmas Day";
}
$("gift").addEventListener("click",function(){
  if(!giftOpen()){toast("The gift opens on 25 December");return}
  $("gDoor").textContent="Christmas Day";
  $("gTitle").textContent="The whole calendar, in one go";
  $("gLine").textContent="All twenty-four songs in door order, one after another. Merry Christmas.";
  var ids=DOORS.filter(function(d){return d.yt}).map(function(d){return d.yt});
  var f=document.createElement("iframe");
  f.title="All twenty-four songs on YouTube";
  f.allow="autoplay; encrypted-media; picture-in-picture";
  f.allowFullscreen=true;
  f.src="https://www.youtube-nocookie.com/embed/"+ids[0]+"?autoplay=1&playlist="+ids.slice(1).join(",");
  $("gPlayer").innerHTML="";$("gPlayer").appendChild(f);
  var list=$("gTracks");list.innerHTML="";
  DOORS.forEach(function(d){var li=document.createElement("li");li.textContent=d.title+", "+d.artist;list.appendChild(li)});
  $("gdlg").showModal();
});
$("gClose").addEventListener("click",function(){$("gdlg").close()});
$("gdlg").addEventListener("click",function(e){if(e.target===this)this.close()});
$("gdlg").addEventListener("close",function(){$("gPlayer").innerHTML="";$("gift").focus()});
function drawSaved(){
  var host=$("savedList");host.innerHTML="";
  var days=DOORS.filter(function(d){return saved.indexOf(d.n)>=0&&unlocked(d)});
  $("savedRow").hidden=!days.length;
  $("savedCount").textContent="("+days.length+")";
  days.forEach(function(d){
    var b=document.createElement("button");b.type="button";b.className="stile";
    b.setAttribute("aria-label","Saved day "+d.n+", "+d.title+" by "+d.artist);
    b.innerHTML='<span class="art" aria-hidden="true"></span><span class="t">December '+d.n+'</span><span class="s"></span>';
    if(d.yt)b.querySelector(".art").style.backgroundImage="url("+thumb(d)+")";
    b.querySelector(".s").textContent=d.title+", "+d.artist;
    b.addEventListener("click",function(){lastN=d.n;showDoor(d)});
    host.appendChild(b);
  });
}

var shownN=null;
function playerBarOpen(){var dlg=$("dlg");return dlg.open&&dlg.classList.contains("mini")}
/* While a song plays in the minimized bar, another door opens as a song view without a player, so the music is not interrupted */
function showDoor(d){if(playerBarOpen())openBrowse(d);else openDoor(d,false)}

function openDoor(d,autoplay){
  markOpened(d);shownN=d.n;
  $("dDoor").textContent=doorLine(d);
  $("dTitle").textContent=d.title;
  $("dArtist").textContent=d.artist;
  $("dMeta").textContent=metaLine(d);
  $("dLine").textContent=d.line||"";
  var p=$("dPlayer");p.innerHTML="";p.className="player";
  if(d.yt){
    var f=document.createElement("iframe");
    f.title=d.title+" on YouTube";
    f.loading="lazy";
    f.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    f.allowFullscreen=true;
    f.src="https://www.youtube-nocookie.com/embed/"+d.yt+(autoplay?"?autoplay=1":"");
    p.appendChild(f);
  }
  $("dFallback").hidden=!!d.yt;
  $("dHint").hidden=!d.yt;
  var fl=$("dFallbackLinks");fl.innerHTML="";
  if(!d.yt){
    addLink(fl,"Search on YouTube",ytSearchLink(d));
    addLink(fl,"Open on Deezer",deezerLink(d));
  }
  renderLinks($("dLinks"),d);
  syncSaveButtons();
  $("dMin").hidden=!d.yt;
  var dlg=$("dlg");
  if(dlg.open)dlg.close();
  dlg.classList.remove("mini");
  document.body.classList.remove("has-mini");
  setMinLabel(false);
  dlg.showModal();
  draw();
}
function openBrowse(d){
  markOpened(d);shownN=d.n;
  $("bDoor").textContent=doorLine(d);
  $("bTitle").textContent=d.title;
  $("bMeta").textContent=metaLine(d);
  $("bLine").textContent=d.line||"";
  $("bCover").style.backgroundImage=d.yt?"url("+thumb(d)+"),linear-gradient(160deg,#2c4a6e,#6a8fb3 55%,#e6d6b4)":"";
  $("bCover").setAttribute("aria-label","Cover of "+d.title);
  $("bPlay").hidden=!d.yt;
  renderLinks($("bLinks"),d);
  syncSaveButtons();
  $("bdlg").showModal();
  draw();
}
$("bPlay").addEventListener("click",function(){var d=currentDoor();$("bdlg").close();if(d)openDoor(d,true)});
$("bClose").addEventListener("click",function(){$("bdlg").close()});
$("bdlg").addEventListener("click",function(e){if(e.target===this)this.close()});
$("bdlg").addEventListener("close",function(){var b=$("ornaments").querySelector('button[data-n="'+lastN+'"]');if(b)b.focus()});

/* Minimize/restore: a modal dialog makes the rest of the page inert, so the
   minimized card is reopened as a non-modal dialog and the calendar stays
   usable behind it. Close and reopen happen in one task, so the iframe is
   never hidden between frames, never moved, and the song keeps playing. The
   close event this raises fires later, finds the dialog open again, and is
   ignored by the handler below. */
function setMinLabel(on){var b=$("dMin"),t=on?"Restore player":"Minimize player";b.setAttribute("aria-label",t);b.title=t}
$("dMin").addEventListener("click",function(){
  var dlg=$("dlg"),on=!dlg.classList.contains("mini");
  dlg.classList.toggle("mini",on);
  if(dlg.show&&dlg.showModal){dlg.close();if(on)dlg.show();else dlg.showModal()}
  setMinLabel(on);
  document.body.classList.toggle("has-mini",on);
});

/* Send as postcard: a second dialog with a note, a live preview and the link to copy. The card is
   one base64url payload that postcard.html reads. POSTCARD_PAGE is relative to this page; the song
   view stays open (and playing) behind the dialog. */
var POSTCARD_PAGE="postcard.html";
function b64url(s){return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
var copyLabel="Copy the link",copyTimer=null,previewTimer=null;
function currentDoor(){return DOORS.filter(function(d){return d.n===shownN})[0]}
function cardLink(extra){
  var cur=currentDoor();if(!cur)return"";
  var card={v:1,t:cur.title,a:cur.artist,c:cur.yt?"https://i.ytimg.com/vi/"+cur.yt+"/hqdefault.jpg":"",y:cur.yt||"",m:$("pcMsg").value.trim()||cur.line||"",to:$("pcTo").value.trim(),s:cur.album,st:"w",d:clock().getDate()+" "+["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"][clock().getMonth()]+" "+clock().getFullYear()};
  return new URL(POSTCARD_PAGE,location.href).href.split("#")[0].split("?")[0]+(extra||"")+"#"+b64url(unescape(encodeURIComponent(JSON.stringify(card))));
}
function refreshPreview(now){
  clearTimeout(previewTimer);
  previewTimer=setTimeout(function(){$("pcFrame").src=cardLink("?embed=1&flip=1&n="+Date.now())},now?0:250);
}
function said(msg){$("pcLive").textContent="";setTimeout(function(){$("pcLive").textContent=msg},30)}
var cardOpener=null;
function openCardDialog(){
  cardOpener=this;
  var cur=currentDoor();if(!cur)return;
  $("pcAbout").textContent=cur.title+", "+cur.artist;
  $("pcMsg").value="";$("pcMsg").placeholder=cur.line||"";$("pcTo").value="";
  $("pcLeft").textContent="220 characters left. Left empty, the card carries the song's own line.";
  $("pcCopy").textContent=copyLabel;clearTimeout(copyTimer);
  $("pcLink").hidden=true;$("pcLink").value="";$("pcLive").textContent="";
  var dlg=$("cardDlg");
  if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","");
  refreshPreview(true);
  $("pcMsg").focus();
}
$("dCard").addEventListener("click",openCardDialog);
$("bCard").addEventListener("click",openCardDialog);
$("pcMsg").addEventListener("input",function(){$("pcLeft").textContent=(220-this.value.length)+" characters left. Left empty, the card carries the song's own line.";refreshPreview()});
$("pcTo").addEventListener("input",function(){refreshPreview()});
$("pcClose").addEventListener("click",function(){$("cardDlg").close()});
/* Escape closes the postcard view first and leaves the song view (and the song) alone */
$("dlg").addEventListener("cancel",function(e){if($("cardDlg").open)e.preventDefault()});
$("cardDlg").addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();this.close()}});
$("cardDlg").addEventListener("click",function(e){if(e.target===this)this.close()});
$("cardDlg").addEventListener("close",function(){$("pcFrame").src="about:blank";if(cardOpener)cardOpener.focus()});
$("pcOpen").addEventListener("click",function(){window.open(cardLink(),"_blank","noopener")});
$("pcCopy").addEventListener("click",function(){
  var link=cardLink(),btn=$("pcCopy"),box=$("pcLink");
  if(!link)return;
  function done(){
    btn.textContent="Link copied";said("Postcard link copied to the clipboard");
    clearTimeout(copyTimer);copyTimer=setTimeout(function(){btn.textContent=copyLabel},3500);
  }
  function refused(){
    box.value=link;box.hidden=false;box.focus();box.select();
    btn.textContent=copyLabel;said("Copying was refused. The link is in the field below: select it and copy it.");
  }
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(done,refused);else refused();
});

$("dClose").addEventListener("click",function(){$("dlg").close()});
/* Backdrop click closes the dialog, but not while it is minimized: there the
   song should keep playing until the visitor closes it explicitly. */
$("dlg").addEventListener("click",function(e){if(e.target===this&&!$("dlg").classList.contains("mini"))this.close()});
/* Escape closes the dialog natively; both paths give the door its focus back.
   The grid is redrawn when a door opens, so the door is found by number
   rather than kept as a detached element. */
$("dlg").addEventListener("close",function(){
  if($("dlg").open)return;
  /* closing the dialog stops the song and resets the minimized state */
  $("dPlayer").innerHTML="";
  $("dlg").classList.remove("mini");
  document.body.classList.remove("has-mini");
  setMinLabel(false);
  if(lastN!==null){var b=$("ornaments").querySelector('button[data-n="'+lastN+'"]');if(b)b.focus()}
});

/* The banner for file:// pages: YouTube embeds answer Error 153 without a
   referring site, so the page asks to be served over http instead. Paths are
   derived from the page's own location, so the message survives a move. */
if(location.protocol==="file:"){
  var path=decodeURIComponent(location.pathname);
  var slash=path.lastIndexOf("/");
  var folder=path.slice(0,slash),file=path.slice(slash+1);
  var port="8017";
  var nb=document.createElement("div");
  nb.className="servernote";
  nb.setAttribute("role","note");
  nb.setAttribute("aria-label","This page needs a local server");
  var x=document.createElement("button");
  x.type="button";x.className="dismiss";x.textContent="\u00d7";x.setAttribute("aria-label","Dismiss");
  x.addEventListener("click",function(){nb.remove()});
  nb.appendChild(x);
  var p1=document.createElement("p");
  p1.textContent="This page was opened straight from disk, so the YouTube embeds will refuse to play (Error 153). Everything else works. Serve the folder and open the page over http instead:";
  var pre=document.createElement("pre");
  pre.textContent="cd "+folder+"\npython3 -m http.server "+port+" --bind 127.0.0.1\nopen  http://127.0.0.1:"+port+location.pathname+"\n";
  nb.appendChild(p1);nb.appendChild(pre);
  document.body.insertBefore(nb,document.body.firstChild);
}

/* Snow on a canvas, still flakes when the visitor prefers no motion. */
var cv=$("snow"),cx=cv.getContext("2d"),W,H,fl=[];
function size(){
  var d=Math.min(2,devicePixelRatio||1);
  W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
  fl=[];var n=Math.round(W*H/16000);
  for(var i=0;i<n;i++)fl.push({x:Math.random()*W,y:Math.random()*H,r:.7+Math.random()*2,v:.2+Math.random()*.55,p:Math.random()*6.28});
}
function paint(ms){
  cx.clearRect(0,0,W,H);cx.fillStyle="#fff";
  fl.forEach(function(f){
    if(!reduce){f.y+=f.v;f.x+=Math.sin(ms/1700+f.p)*.22;if(f.y>H+4){f.y=-4;f.x=Math.random()*W}}
    cx.globalAlpha=.3+.5*(f.r/2.7);cx.beginPath();cx.arc(f.x,f.y,f.r,0,6.2832);cx.fill();
  });
  if(!reduce)requestAnimationFrame(paint);
}
addEventListener("resize",size);
size();draw();tick();if(!reduce)requestAnimationFrame(paint);else paint(0);

/* Private visit counter: nothing is sent while TRACK_URL is empty. Point it at
   your own collector endpoint; only the page path is sent, no cookies, no IP. */
var TRACK_URL="";
if(TRACK_URL){try{fetch(TRACK_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({p:location.pathname})}).catch(function(){})}catch(e){}}
})();
