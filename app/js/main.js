import {BoardCanvas} from "./board.js";
import {History,addStroke,removeStroke,clearStrokes} from "./history.js";
import {putBoard,getBoard,deleteBoard,listBoards} from "./storage.js";
import {createAutosave} from "./autosave.js";
import {loadPrefs,savePrefs} from "./prefs.js";
import {guardEnvironment} from "./guard.js";
import {toast,setPressed} from "./ui.js";
import {encryptBoard,decryptBoard,sniff,validateBoard} from "./crypto.js";
import {exportEncrypted,downloadBlob,parseJSON,safeName} from "./transfer.js";

const canvas=document.querySelector("#board");
const prefs=loadPrefs();const errors=guardEnvironment();
if(errors.length){const b=document.querySelector("#guardBanner");b.hidden=false;b.textContent=errors.join(" ");for(const id of ["board","undo","redo","clear","export","import"])document.querySelector("#"+id)?.setAttribute("disabled","");}

function randomId(){
  const b=new Uint8Array(8);crypto.getRandomValues(b);return "b_"+Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
}
const boardId=localStorage.getItem("offlineboard-current")||randomId();localStorage.setItem("offlineboard-current",boardId);
let board={schema:1,id:boardId,name:"Untitled board",createdAt:Date.now(),updatedAt:Date.now(),size:{w:1280,h:800},strokes:[]};
let history=new History(board.strokes);
const historyCanvas=()=>board.strokes;

async function load(){
  const saved=await getBoard(boardId);if(saved){board=saved;history=new History(board.strokes);boardName.text();}
  boot();
}
let boardCanvas;
const boardName={
  el:document.querySelector("#boardName"),
  text(){this.el.textContent=board.name}
};

async function save(){
  board.updatedAt=Date.now();
  try{await putBoard(structuredClone(board));document.querySelector("#saveStatus").textContent="Saved locally"}catch(e){
    if(e?.name==="QuotaExceededError")toast("Storage full — export and delete old boards");
    else toast("Could not save board locally");
  }
}
const autosave=createAutosave(save);

function boot(){
  boardName.text();
  boardCanvas=new BoardCanvas(canvas,board,()=>{},s=>{
    history.execute(addStroke(s),board.strokes);board.updatedAt=Date.now();canvasView.redraw();autosave.debounce();
  });
  const canvasView=boardCanvas;
  document.querySelector("#pen").addEventListener("click",()=>setTool("pen"));
  document.querySelector("#eraser").addEventListener("click",()=>setTool("eraser"));
  document.querySelector("#color").addEventListener("input",e=>{boardCanvas.setOptions({color:e.target.value});savePrefs({...loadPrefs(),color:e.target.value})});
  document.querySelectorAll("[data-width]").forEach(b=>b.addEventListener("click",()=>setWidth(Number(b.dataset.width))));
  document.querySelector("#undo").addEventListener("click",undo);
  document.querySelector("#redo").addEventListener("click",redo);
  document.querySelector("#clear").addEventListener("click",()=>{if(!board.strokes.length)return;const snap=[...board.strokes];history.execute(clearStrokes(snap),board.strokes);canvasView.redraw();autosave.debounce()});
  document.querySelector("#export").addEventListener("click",()=>document.querySelector("#exportDialog").showModal());
  document.querySelector("#import").addEventListener("click",()=>document.querySelector("#file").click());
  document.querySelector("#cancelExport").addEventListener("click",()=>document.querySelector("#exportDialog").close());
  document.querySelector("#exportForm").addEventListener("submit",encryptedExport);
  document.querySelector("#jsonExport").addEventListener("click",exportJSON);
  document.querySelector("#file").addEventListener("change",fileChanged);
  document.querySelector("#cancelImport").addEventListener("click",()=>document.querySelector("#passwordDialog").close());
  document.querySelector("#passwordForm").addEventListener("submit",doImport);
  setTool(prefs.tool||"pen");setWidth(prefs.width||3);if(prefs.color)document.querySelector("#color").value=prefs.color;
  window.addEventListener("keydown",key);
  updateQuota();
  if(new URLSearchParams(location.search).get("test")==="1"){
    window.__ob={getStrokeCount:()=>board.strokes.length,getBoard:()=>structuredClone(board),rename:n=>{board.name=n;boardName.text();save()},clear:()=>{board.strokes=[];history=new History(board.strokes);canvasView.redraw();save()}};
  }
  canvasView.redraw();
  save();
  registerSW();
}
function setTool(tool){boardCanvas.setOptions({tool});setPressed(tool);savePrefs({...loadPrefs(),tool})}
function setWidth(width){boardCanvas.setOptions({width});savePrefs({...loadPrefs(),width});document.querySelectorAll("[data-width]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.width)===width)))}
function undo(){history.undo(board.strokes);boardCanvas.redraw();autosave.debounce()}
function redo(){history.redo(board.strokes);boardCanvas.redraw();autosave.debounce()}
function key(e){
  if(document.querySelector("dialog[open]")||e.target.matches("input,textarea"))return;
  if(e.ctrlKey&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?redo():undo()}
  else if(e.ctrlKey&&e.key.toLowerCase()==="y"){e.preventDefault();redo()}
  else if(e.ctrlKey&&e.key.toLowerCase()==="s"){e.preventDefault();document.querySelector("#exportDialog").showModal()}
  else if(e.key.toLowerCase()==="p")setTool("pen");else if(e.key.toLowerCase()==="e")setTool("eraser");
  else if(/[1-5]/.test(e.key)){const widths=[1,3,5,8,12];setWidth(widths[Number(e.key)-1])}
}
async function updateQuota(){
  if(navigator.storage?.persist)try{document.querySelector("#status").textContent=(await navigator.storage.persist())?"Persistent":"Not persistent"}catch{}
  if(navigator.storage?.estimate)try{const e=await navigator.storage.estimate();document.querySelector("#quota").textContent=`Storage ${Math.round((e.usage||0)/1024)} KB used`;}catch{}
}

async function encryptedExport(e){
  e.preventDefault();const password=document.querySelector("#password").value;
  try{
    const start=performance.now();const bytes=await encryptBoard(board,password);const ms=performance.now()-start;
    document.querySelector("#deriveTime").textContent=`Encryption KDF time: ${Math.round(ms)} ms`;
    const out=new Uint8Array(bytes);const d=new Date(),p=n=>String(n).padStart(2,"0");
    const filename=`${safeName(board.name)}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.obrd`;
    downloadBlob(new Blob([out],{type:"application/octet-stream"}),filename);
    document.querySelector("#exportDialog").close();toast("Encrypted export created");
  }catch(err){toast(err.message)}
}
function exportJSON(){
  const text=JSON.stringify(board,null,2);downloadBlob(new Blob([text],{type:"application/json"}),`${safeName(board.name)}.json`);
  document.querySelector("#exportDialog").close();toast("Plain JSON export created");
}
let importBytes=null,importKind=null;
async function fileChanged(e){
  const f=e.target.files[0];if(!f)return;if(f.size>25*1024*1024){toast("File exceeds the 25 MB import limit");e.target.value="";return}
  importBytes=new Uint8Array(await f.arrayBuffer());importKind=sniff(importBytes);
  if(importKind==="obrd"){document.querySelector("#passwordDialog").showModal()}
  else if(importKind==="json"){
    try{const next=parseJSON(importBytes);applyImport(next)}catch(err){toast(err.message)}
  }else toast("Unrecognised file");
  e.target.value="";
}
async function doImport(e){
  e.preventDefault();const password=document.querySelector("#importPassword").value;
  try{
    const {board:next}=await decryptBoard(importBytes,password);applyImport(next);
    document.querySelector("#passwordDialog").close();document.querySelector("#importPassword").value="";
  }catch(err){document.querySelector("#importError").textContent=err.message}
}
function applyImport(next){
  next.id=randomId();next.updatedAt=Date.now();board=validateBoard(next);history=new History(board.strokes);localStorage.setItem("offlineboard-current",board.id);
  boardName.text();boardCanvas.board=board;boardCanvas.redraw();save();toast("Board imported with a new id");
}

async function registerSW(){
  if(!("serviceWorker" in navigator))return;
  try{
    await navigator.serviceWorker.register("./sw.js",{scope:"./"});
    const reg=await navigator.serviceWorker.ready;
    reg.addEventListener("updatefound",()=>{
      const worker=reg.installing;if(!worker)return;worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller){
        const t=toast("New version available — Reload");t.addEventListener("click",()=>worker.postMessage({type:"SKIP_WAITING"}));t.style.cursor="pointer";
      }});
    });
    let reloaded=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!reloaded){reloaded=true;location.reload()}});
  }catch(e){toast("Service Worker registration failed")}
}

load().catch(e=>toast(e.message||"Could not load board"));
