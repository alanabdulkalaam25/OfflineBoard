import {filterPoint,smoothStroke,widthAt} from "./strokes.js";
export class BoardCanvas{
  constructor(canvas,board,onStroke,onCommit){
    this.canvas=canvas;this.ctx=canvas.getContext("2d");this.board=board;this.onStroke=onStroke;this.onCommit=onCommit;
    this.tool="pen";this.color="#111827";this.width=3;this.active=null;this.lastEvent=null;this.raf=0;
    canvas.addEventListener("pointerdown",e=>this.down(e));canvas.addEventListener("pointermove",e=>this.move(e));
    canvas.addEventListener("pointerup",e=>this.up(e));canvas.addEventListener("pointercancel",e=>this.up(e));
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);
  }
  setOptions(o){Object.assign(this,o)}
  resize(){
    const r=this.canvas.getBoundingClientRect(),dpr=Math.max(1,window.devicePixelRatio||1);
    this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);
    this.ctx.setTransform(dpr,0,0,dpr,0,0);this.widthCss=r.width;this.heightCss=r.height;
    this.redraw();
  }
  point(e){
    const r=this.canvas.getBoundingClientRect();
    return{x:e.clientX-r.left,y:e.clientY-r.top,p:e.pointerType==="pen"?Math.max(0,Math.min(1,e.pressure||.5)):.5,t:performance.now()};
  }
  down(e){
    if(this.active)return;e.preventTarget?.();this.canvas.setPointerCapture(e.pointerId);
    const p=this.point(e);this.active={id:"s_"+cryptoId(),tool:this.tool,color:this.color,width:this.width,opacity:1,points:[p]};
    this.lastEvent=e;this.scheduled=true;this.schedule();
  }
  move(e){
    if(!this.active)return;
    const events=e.getCoalescedEvents?.()||[e];
    for(const ev of events){const p=this.point(ev);if(filterPoint(this.active.points,p,1.5)){p.p=ev.pointerType==="pen"?Math.max(0,Math.min(1,ev.pressure||.5)):.5;this.active.points.push(p)}
    }
    this.lastEvent=e;this.schedule();
  }
  up(e){if(!this.active)return;if(this.active.points.length<1)return;const s=this.active;this.active=null;if(s.points.length===1)s.points.push({...s.points[0],x:s.points[0].x+.01});this.onCommit(s);this.schedule()}
  schedule(){if(this.raf)return;this.raf=requestAnimationFrame(()=>{this.raf=0;this.redraw(true)})}
  redraw(activeOnly=false){
    const dpr=Math.max(1,window.devicePixelRatio||1);const w=this.canvas.width/dpr,h=this.canvas.height/dpr;
    this.ctx.setTransform(dpr,0,0,dpr,0,0);this.ctx.clearRect(0,0,w,h);
    if(!activeOnly)for(const s of this.board.strokes)smoothStroke(this.ctx,s);
    if(this.active)smoothStroke(this.ctx,this.active);
  }
}
function cryptoId(){const b=new Uint8Array(8);crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,"0")).join("")}
