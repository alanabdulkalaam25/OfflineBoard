export function filterPoint(points, point, min=1.5) {
  if (!points.length) return true;
  const last=points[points.length-1];
  return Math.hypot(point.x-last.x, point.y-last.y)>=min;
}
export function bounds(strokes) {
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for (const s of strokes) for (const p of s.points) {
    minX=Math.min(minX,p.x); minY=Math.min(minY,p.y); maxX=Math.max(maxX,p.x); maxY=Math.max(maxY,p.y);
  }
  return Number.isFinite(minX)?{minX,minY,maxX,maxY}:{minX:0,minY:0,maxX:0,maxY:0};
}
export function widthAt(stroke, pressure, pointerType) {
  const p=pointerType==="pen" ? pressure : 1;
  return stroke.width*(0.5+0.5*(Number.isFinite(p)?p:1));
}
export function smoothStroke(ctx, stroke) {
  const pts=stroke.points;
  if (!pts.length) return;
  ctx.save();
  ctx.globalCompositeOperation=stroke.tool==="eraser"?"destination-out":"source-over";
  ctx.strokeStyle=stroke.color; ctx.lineCap="round"; ctx.lineJoin="round";
  ctx.lineWidth=stroke.width;
  ctx.globalAlpha=stroke.opacity ?? 1;
  ctx.beginPath();
  ctx.moveTo(pts[0].x,pts[0].y);
  if (pts.length===1) ctx.lineTo(pts[0].x+.01,pts[0].y+.01);
  for(let i=1;i<pts.length-1;i++){
    const m={x:(pts[i].x+pts[i+1].x)/2,y:(pts[i].y+pts[i+1].y)/2};
    ctx.quadraticCurveTo(pts[i].x,pts[i].y,m.x,m.y);
  }
  if(pts.length>1){
    const last=pts[pts.length-1];
    ctx.lineTo(last.x,last.y);
  }
  ctx.stroke(); ctx.restore();
}
