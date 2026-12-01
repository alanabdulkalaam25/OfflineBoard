export function toast(message){
  const el=document.createElement("div");el.className="toast";el.textContent=message;
  document.querySelector("#toasts").append(el);setTimeout(()=>el.remove(),5000);return el;
}
export function setPressed(tool){
  document.querySelector("#pen").setAttribute("aria-pressed",String(tool==="pen"));
  document.querySelector("#eraser").setAttribute("aria-pressed",String(tool==="eraser"));
}
