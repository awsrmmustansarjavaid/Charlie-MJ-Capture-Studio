const $ = (s) => document.querySelector(s);
const captureButton = $('#capture');
const statusText = $('#status');
const setStatus = (s) => { statusText.textContent = s; };

async function getSettings() {
  const data = await chrome.storage.local.get({ saveFolder: 'Charlie-MJ-Capture-Studio', format: 'png' });
  return data;
}
function stamp() { return new Date().toISOString().replaceAll(':','-').replaceAll('.','-'); }
async function saveDataUrl(dataUrl, mode) {
  const settings = await getSettings();
  const tab = (await chrome.tabs.query({active:true,currentWindow:true}))[0];
  const safeTitle = (tab?.title || 'capture').replace(/[\\/:*?"<>|]/g,'_').slice(0,70);
  const filename = `${settings.saveFolder}/${safeTitle}-${mode}-${stamp()}.${settings.format}`;
  const id = await chrome.downloads.download({url:dataUrl,filename,saveAs:false,conflictAction:'uniquify'});
  const history = (await chrome.storage.local.get({history:[]})).history;
  history.unshift({id,filename,url:tab?.url||'',title:safeTitle,createdAt:new Date().toISOString(),mode});
  await chrome.storage.local.set({history:history.slice(0,100)});
}
async function captureVisible(tab) {
  const url = await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'});
  await saveDataUrl(url,'visible');
}
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
async function captureEntire(tab) {
  const [{result:metrics}] = await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>({width:Math.max(document.documentElement.scrollWidth,document.body?.scrollWidth||0),height:Math.max(document.documentElement.scrollHeight,document.body?.scrollHeight||0),vw:window.innerWidth,vh:window.innerHeight,dpr:window.devicePixelRatio,oldX:scrollX,oldY:scrollY})});
  if (!metrics || metrics.width<=0 || metrics.height<=0) throw new Error('This page cannot be captured.');
  if (metrics.width*metrics.height>120_000_000 || metrics.width*metrics.dpr>30000 || metrics.height*metrics.dpr>30000) throw new Error('This page is too large to stitch safely in one browser image. Try a smaller page or use Visible capture.');
  const shots=[];
  try {
    for(let y=0;y<metrics.height;y+=metrics.vh){
      for(let x=0;x<metrics.width;x+=metrics.vw){
        const [{result:position}] = await chrome.scripting.executeScript({target:{tabId:tab.id},func:({x,y})=>{window.scrollTo({left:x,top:y,behavior:'instant'});return {x:window.scrollX,y:window.scrollY};},args:[{x,y}]});
        await sleep(550); // captureVisibleTab is rate-limited by Chrome.
        const data=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'});
        shots.push({data,x:position.x,y:position.y});
      }
    }
  } finally {
    await chrome.scripting.executeScript({target:{tabId:tab.id},func:({x,y})=>window.scrollTo({left:x,top:y,behavior:'instant'}),args:[{x:metrics.oldX,y:metrics.oldY}]}).catch(()=>{});
  }
  const canvas=document.createElement('canvas'); canvas.width=Math.round(metrics.width*metrics.dpr); canvas.height=Math.round(metrics.height*metrics.dpr);
  const ctx=canvas.getContext('2d');
  for(const shot of shots){
    const img=await createImageBitmap(await (await fetch(shot.data)).blob());
    const sx=Math.round(shot.x*metrics.dpr), sy=Math.round(shot.y*metrics.dpr);
    const dw=Math.min(img.width,canvas.width-sx), dh=Math.min(img.height,canvas.height-sy);
    if(dw>0&&dh>0)ctx.drawImage(img,0,0,dw,dh,sx,sy,dw,dh);
    img.close();
  }
  return canvas.toDataURL('image/png');
}
async function captureCustom(tab) {
  const data=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'});
  await chrome.storage.session.set({selectionImage:data,selectionTabId:tab.id});
  await chrome.tabs.create({url:chrome.runtime.getURL('selection.html')});
}
captureButton.addEventListener('click',async()=>{
  captureButton.disabled=true;
  try {
    const tab=(await chrome.tabs.query({active:true,currentWindow:true}))[0];
    if(!tab?.id||!tab.windowId)throw new Error('No active tab found.');
    const mode=$('#mode').value;
    setStatus(mode==='visible'?'Capturing visible area…':mode==='entire'?'Capturing full page…':'Opening region selector…');
    if(mode==='visible')await captureVisible(tab);
    else if(mode==='entire'){const url=await captureEntire(tab);await saveDataUrl(url,'entire');}
    else await captureCustom(tab);
    if(mode!=='custom')setStatus('Capture saved to your configured Chrome download folder.');
  } catch(e){setStatus(e?.message||'Capture failed.');}
  finally{captureButton.disabled=false;}
});
$('#settings').onclick=$('#openSettings').onclick=()=>chrome.runtime.openOptionsPage();
$('#history').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('history.html')});
