import {filterPoint,smoothStroke} from "./strokes.js";

export class BoardCanvas{
  constructor(canvas,board,onStroke,onCommit){
    this.canvas=canvas;
    this.ctx=canvas.getContext("2d");
    this.committed=document.createElement("canvas");
    this.committedCtx=this.committed.getContext("2d");
    this.board=board;
    this.onStroke=onStroke;
    this.onCommit=onCommit;
    this.tool="pen";
    this.color="#111827";
    this.width=3;
    this.active=null;
    this.raf=0;
    canvas.addEventListener("pointerdown",e=>this.down(e));
    canvas.addEventListener("pointermove",e=>this.move(e));
    canvas.addEventListener("pointerup",e=>this.up(e));
    canvas.addEventListener("pointercancel",e=>this.up(e));
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }
  setOptions(options){Object.assign(this,options)}
  resize(){
    const rect=this.canvas.getBoundingClientRect();
    const dpr=Math.max(1,window.devicePixelRatio||1);
    const width=Math.max(1,Math.round(rect.width*dpr));
    const height=Math.max(1,Math.round(rect.height*dpr));
    this.canvas.width=width;
    this.canvas.height=height;
    this.committed.width=width;
    this.committed.height=height;
    this.widthCss=rect.width;
    this.heightCss=rect.height;
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.committedCtx.setTransform(dpr,0,0,dpr,0,0);
    this.redraw();
  }
  point(event){
    const rect=this.canvas.getBoundingClientRect();
    return {
      x:event.clientX-rect.left,
      y:event.clientY-rect.top,
      p:event.pointerType==="pen"?Math.max(0,Math.min(1,event.pressure||.5)):.5,
      t:performance.now()
    };
  }
  down(event){
    if(this.active)return;
    this.canvas.setPointerCapture(event.pointerId);
    const point=this.point(event);
    this.active={
      id:"s_"+cryptoId(),tool:this.tool,color:this.color,width:this.width,
      opacity:1,points:[point]
    };
    this.schedule();
  }
  move(event){
    if(!this.active)return;
    const coalesced=event.getCoalescedEvents?.();
    const events=coalesced?.length?coalesced:[event];
    for(const item of events){
      const point=this.point(item);
      if(filterPoint(this.active.points,point,1.5))this.active.points.push(point);
    }
    this.schedule();
  }
  up(){
    if(!this.active)return;
    const stroke=this.active;
    this.active=null;
    if(stroke.points.length===1){
      stroke.points.push({...stroke.points[0],x:stroke.points[0].x+.01});
    }
    this.onCommit(stroke);
    this.schedule();
  }
  schedule(){
    if(this.raf)return;
    this.raf=requestAnimationFrame(()=>{
      this.raf=0;
      this.redraw(true);
    });
  }
  redraw(activeOnly=false){
    const dpr=Math.max(1,window.devicePixelRatio||1);
    const width=this.canvas.width/dpr;
    const height=this.canvas.height/dpr;
    if(!activeOnly){
      this.committedCtx.setTransform(dpr,0,0,dpr,0,0);
      this.committedCtx.clearRect(0,0,width,height);
      for(const stroke of this.board.strokes)smoothStroke(this.committedCtx,stroke);
    }
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.ctx.clearRect(0,0,width,height);
    this.ctx.drawImage(this.committed,0,0,width,height);
    if(this.active)smoothStroke(this.ctx,this.active);
  }
}

function cryptoId(){
  const bytes=new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes,value=>value.toString(16).padStart(2,"0")).join("");
}
