/* Splash screen & latar langit pasar malam */
setTimeout(function(){var e=document.getElementById('splash');if(e)e.remove()},2000)

(function(){const f=document.getElementById('bgfx'),r=Math.random,P=['#ef4f5f','#ffc53d','#35c28f','#4a9dff','#b06cf0'],add=(h,at)=>{const e=document.createElement('i');e.className=h;Object.entries(at).forEach(([k,v])=>k==='s'?e.style.cssText=v:e.style.setProperty(k,v));return e};
 const fw=document.getElementById('bgFw');for(let i=0;i<12;i++){const e=document.createElement('i'),a=i*30;e.style.cssText='transform:rotate('+a+'deg) translateY(-118px)';e.style.setProperty('--c',P[i%5]);fw.appendChild(e)}
 for(let i=0;i<44;i++){const z=2+r()*2.2,e=add('st',{'--t':(2.2+r()*3).toFixed(1)+'s','--d':(-r()*5).toFixed(1)+'s'});e.style.cssText+='left:'+(r()*100).toFixed(1)+'%;top:'+(r()*72).toFixed(1)+'%;width:'+z+'px;height:'+z+'px';f.insertBefore(e,f.firstChild.nextSibling)}
 for(let i=0;i<14;i++){const z=14+r()*32,e=add('bb',{'--c':P[i%5],'--t':(16+r()*16).toFixed(1)+'s','--d':(-r()*30).toFixed(1)+'s','--dx':((r()-.5)*70).toFixed(0)+'px'});e.style.cssText+='left:'+(r()*96).toFixed(1)+'%;width:'+z+'px;height:'+z+'px';f.appendChild(e)}
 [[3,60,'#ffc53d'],[9,110,'#ef4f5f'],[91,70,'#35c28f'],[96,120,'#ffc53d'],[86,40,'#ef4f5f']].forEach(([x,h,c],i)=>{const e=add('ln',{'--h':h+'px','--c':c,'--t':(2.6+i*.4).toFixed(1)+'s','--d':(-i*.7)+'s'});e.style.left=x+'%';e.appendChild(document.createElement('b'));f.appendChild(e)})})()
