import {BoardCanvas} from "../../app/js/board.js";
const tests=[];
const test=(name,fn)=>tests.push([name,fn]);
const assert=(condition,message="assertion failed")=>{if(!condition)throw new Error(message)};

test("committed strokes remain visible during active redraw",()=>{
  const canvas=document.createElement("canvas");
  canvas.getBoundingClientRect=()=>({left:0,top:0,width:200,height:100});
  const stroke={
    id:"s1",tool:"pen",color:"#111827",width:4,opacity:1,
    points:[{x:20,y:20,p:.5,t:0},{x:80,y:60,p:.5,t:1}]
  };
  const board={strokes:[stroke]};
  const view=new BoardCanvas(canvas,board,()=>{},()=>{});
  const hasInk=()=>{
    const pixels=view.ctx.getImageData(0,0,canvas.width,canvas.height).data;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;
    return false;
  };
  assert(hasInk(),"initial committed stroke should render");
  view.redraw(true);
  assert(hasInk(),"active redraw must composite committed strokes, not clear them");
  view.resizeObserver.disconnect();
});
window.__testQueue=(window.__testQueue||[]).concat(tests);
