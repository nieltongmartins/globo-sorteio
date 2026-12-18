// The named details group uses the browser's native accordion semantics.
// Also support browsers that do not implement the details name attribute.
export function mountSettingsMenu(menu){
 if(!menu)return;
 const groups=[...menu.children].filter(el=>el.matches('details.settings-group'));
 for(const group of groups){
  const summary=group.firstElementChild;
  summary.addEventListener('click',event=>{
   if(event.defaultPrevented||event.target.closest('button')||group.open)return;
   for(const other of groups)if(other!==group)other.open=false;
  });
 }
}
if(typeof document!=='undefined')mountSettingsMenu(document.getElementById('settingsMenu'));
