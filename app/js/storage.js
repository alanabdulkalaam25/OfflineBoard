export function openDB(name="offlineboard"){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(name,1);
    req.onupgradeneeded=()=>{const db=req.result;
      // switch on oldVersion: future migrations can run without wiping existing data.
      switch(req.transaction?.oldVersion || 0){
        case 0:{
          if(!db.objectStoreNames.contains("boards")){
            const store=db.createObjectStore("boards",{keyPath:"id"});
            store.createIndex("by_updated","updatedAt");
          }
          break;
        }
      }
    };
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
function tx(db,mode,fn){
  return new Promise((resolve,reject)=>{
    const t=db.transaction("boards",mode), store=t.objectStore("boards");
    let result; try{result=fn(store)}catch(e){reject(e);return}
    t.oncomplete=()=>resolve(result?.result??result);t.onerror=()=>reject(t.error||store.error);t.onabort=()=>reject(t.error);
  });
}
export async function putBoard(board,dbName="offlineboard"){
  const db=await openDB(dbName);
  try{return await tx(db,"readwrite",store=>store.put(board))}finally{db.close()}
}
export async function getBoard(id,dbName="offlineboard"){
  const db=await openDB(dbName);try{return await tx(db,"readonly",store=>store.get(id))}finally{db.close()}
}
export async function listBoards(dbName="offlineboard"){
  const db=await openDB(dbName);try{return await tx(db,"readonly",store=>store.getAll())}finally{db.close()}
}
export async function deleteBoard(id,dbName="offlineboard"){
  const db=await openDB(dbName);try{return await tx(db,"readwrite",store=>store.delete(id))}finally{db.close()}
}
