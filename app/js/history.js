export class History {
  constructor(strokes){this.entries=[];this.index=0;this.before=[];}
  canUndo(){return this.index>0}
  canRedo(){return this.index<this.entries.length}
  execute(command, strokes){
    command.apply(strokes);
    this.entries.splice(this.index);
    this.entries.push(command);
    if(this.entries.length>200)this.entries.shift();
    this.index=this.entries.length;
  }
  undo(strokes){if(!this.canUndo())return;const c=this.entries[--this.index];c.undo(strokes)}
  redo(strokes){if(!this.canRedo())return;const c=this.entries[this.index++];c.apply(strokes)}
}
export const addStroke=(stroke)=>({apply:s=>s.push(stroke),undo:s=>{const i=s.findIndex(x=>x.id===stroke.id);if(i>=0)s.splice(i,1)}});
export const removeStroke=(stroke)=>({apply:s=>{const i=s.findIndex(x=>x.id===stroke.id);if(i>=0)s.splice(i,1)},undo:s=>s.push(stroke)});
export const clearStrokes=(snapshot)=>({apply:s=>s.splice(0,s.length),undo:s=>s.splice(0,s.length,...snapshot)});
