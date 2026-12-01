const K="offlineboard-prefs";
export function loadPrefs(){try{return JSON.parse(localStorage.getItem(K)||"{}")}catch{return {}}}
export function savePrefs(p){localStorage.setItem(K,JSON.stringify(p))}
