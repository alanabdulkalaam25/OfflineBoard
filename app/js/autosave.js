export function createAutosave(save){
  let timer=null;
  const flush=()=>{clearTimeout(timer);timer=null;save()};
  const debounce=()=>{clearTimeout(timer);timer=setTimeout(flush,600)};
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flush()});
  window.addEventListener("pagehide",flush);
  return {debounce,flush};
}
