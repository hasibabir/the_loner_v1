export const SETTINGS_KEY='arkedy-loner-settings-v15';
export function readSettings(store){try{return JSON.parse(store.getItem(SETTINGS_KEY)||'{}')||{}}catch{return {}}}
export function writeSettings(store,value){try{store.setItem(SETTINGS_KEY,JSON.stringify(value))}catch{}}
export function renderScale(quality,dpr,mobile){return quality==='low'?(mobile?Math.min(dpr,.85):1):quality==='high'?Math.min(dpr,2):Math.min(dpr,1.35)}
