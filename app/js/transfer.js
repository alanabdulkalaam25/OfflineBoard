import {encryptBoard,decryptBoard,sniff,validateBoard} from "./crypto.js";
export function safeName(name){
  return String(name).toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"board";
}
export function timestampName(name){
  const d=new Date(),p=n=>String(n).padStart(2,"0");
  return `${safeName(name)}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
export function downloadBlob(blob,filename){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export async function exportEncrypted(board,password){
  const start=performance.now();
  const bytes=await encryptBoard(board,password);
  return {bytes,deriveMs:performance.now()-start,filename:`${timestampName(board.name)}.obrd`};
}
export function parseJSON(bytes){
  const text=new TextDecoder().decode(bytes);
  return validateBoard(JSON.parse(text));
}
