const folder=document.querySelector('#folder'),status=document.querySelector('#status');
(async()=>{const s=await chrome.storage.local.get({saveFolder:'Charlie-MJ-Capture-Studio'});folder.value=s.saveFolder;})();
document.querySelector('#save').addEventListener('click',async()=>{const value=folder.value.trim().replace(/[\\/:*?"<>|]/g,'-').replace(/^\.+/,'').slice(0,80)||'Charlie-MJ-Capture-Studio';await chrome.storage.local.set({saveFolder:value});folder.value=value;status.textContent='Settings saved.';});
