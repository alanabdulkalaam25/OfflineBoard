import {History,addStroke,clearStrokes} from "../../app/js/history.js";
const tests=[];const test=(n,f)=>tests.push([n,f]);const assert=(v,m="assertion failed")=>{if(!v)throw new Error(m)};
test("history add undo redo",()=>{const s=[];const h=new History(s);const x={id:"x"};h.execute(addStroke(x),s);assert(s.length===1);h.undo(s);assert(s.length===0);h.redo(s);assert(s.length===1)});
test("clear is one undoable command",()=>{const s=[{id:"a"},{id:"b"}],h=new History(s);h.execute(clearStrokes([...s]),s);assert(s.length===0);h.undo(s);assert(s.length===2)});
test("new action clears redo",()=>{const s=[],h=new History(s);h.execute(addStroke({id:"a"}),s);h.undo(s);h.execute(addStroke({id:"b"}),s);assert(!h.canRedo())});
test("history stack capped at 200",()=>{const s=[],h=new History(s);for(let i=0;i<205;i++)h.execute(addStroke({id:String(i)}),s);assert(h.entries.length===200)});
window.__testQueue=(window.__testQueue||[]).concat(tests);
