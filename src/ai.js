export function searchPoint(nodes,origin,enemy,random=Math.random){const options=[...nodes.values()].filter(p=>{const d=Math.hypot(p.x-origin.x,p.z-origin.z);return d>1.2&&d<4.5&&Math.hypot(p.x-enemy.x,p.z-enemy.z)>1});return options.length?options[Math.floor(random()*options.length)]:null}
export function hearingRange(sprint,occluded){return (sprint?18:6)*(occluded?.55:1)}
