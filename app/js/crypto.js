const enc=new TextEncoder(), dec=new TextDecoder();
export function sniff(bytes){
  if(bytes instanceof Uint8Array && bytes.length>=4 && String.fromCharCode(...bytes.slice(0,4))==="OBRD")return "obrd";
  try{const s=dec.decode(bytes.slice(0,8)).trimStart();if(s.startsWith("{"))return "json"}catch{}
  return "unknown";
}
function randomBytes(n){const b=new Uint8Array(n);crypto.getRandomValues(b);return b}
async function derive(password,salt,iterations){
  const base=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function encryptBoard(board,password,{iterations=600000}={}){
  if(password.length<12)throw new Error("Password must be at least 12 characters.");
  if(!Number.isInteger(iterations)||iterations<1||iterations>4294967295)throw new Error("Invalid iteration count.");
  const salt=randomBytes(16),iv=randomBytes(12);
  const header=new Uint8Array(38);header.set(enc.encode("OBRD"),0);header[4]=1;header[5]=1;
  new DataView(header.buffer).setUint32(6,iterations,false);header.set(salt,10);header.set(iv,26);
  const start=performance.now();
  const key=await derive(password,salt,iterations);
  const deriveMs=performance.now()-start;
  const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:header,tagLength:128},key,enc.encode(JSON.stringify(board)));
  return new Uint8Array([...header,...new Uint8Array(encrypted)]);
}
export async function decryptBoard(bytes,password){
  if(!(bytes instanceof Uint8Array)||bytes.length<54)throw new Error("Wrong password or corrupted file.");
  if(String.fromCharCode(...bytes.slice(0,4))!=="OBRD")throw new Error("Wrong password or corrupted file.");
  const header=bytes.slice(0,38), view=new DataView(header.buffer,header.byteOffset,header.byteLength);
  const version=header[4],kdf=header[5],iterations=view.getUint32(6,false);
  if(version!==1||kdf!==1)throw new Error("Wrong password or corrupted file.");
  const salt=header.slice(10,26),iv=header.slice(26,38);
  try{
    const start=performance.now();const key=await derive(password,salt,iterations);
    const deriveMs=performance.now()-start;
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:header,tagLength:128},key,bytes.slice(38));
    let board=JSON.parse(dec.decode(plain));board=validateBoard(board);
    return {board,meta:{iterations,version,deriveMs}};
  }catch{throw new Error("Wrong password or corrupted file.");}
}
export function validateBoard(board){
  if(!board||typeof board!=="object"||board.schema!==1)throw new Error("Invalid board schema.");
  if(typeof board.name!=="string"||board.name.length>200)throw new Error("Invalid board name.");
  if(!Array.isArray(board.strokes)||board.strokes.length>20000)throw new Error("Invalid strokes array.");
  if(!board.size||!Number.isFinite(board.size.w)||!Number.isFinite(board.size.h)||board.size.w<=0||board.size.h<=0)throw new Error("Invalid board size.");
  if(board.size.w>100000||board.size.h>100000)throw new Error("Invalid board size.");
  for(const s of board.strokes){
    if(!s||typeof s!=="object"||!["pen","eraser"].includes(s.tool)||!Array.isArray(s.points)||s.points.length>5000)throw new Error("Invalid stroke.");
    if(!Number.isFinite(s.width)||s.width<=0||s.width>100||!Number.isFinite(s.opacity)||s.opacity<0||s.opacity>1)throw new Error("Invalid stroke style.");
    for(const p of s.points){
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.p)||!Number.isFinite(p.t))throw new Error("Invalid stroke point.");
      if(p.x < -board.size.w*.1||p.x > board.size.w*1.1||p.y < -board.size.h*.1||p.y > board.size.h*1.1)throw new Error("Point outside board bounds.");
      if(p.p<0||p.p>1)throw new Error("Invalid pressure.");
    }
  }
  return board;
}
