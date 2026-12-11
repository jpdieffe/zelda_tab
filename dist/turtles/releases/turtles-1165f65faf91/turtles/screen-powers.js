import {drawSwarm} from './swarm-art.js';
// Effects use the original game's 256 x 224 coordinates.
export function beamEnd(from,target,face){
 const x=face<0?Math.min(-32,from.x-150):Math.max(288,from.x+150),run=Math.max(48,target?(target.x-from.x)*face:150);
 const slope=target?Math.max(-.28,Math.min(.28,(target.y-from.y)/run)):0;
 return {x,y:from.y+Math.abs(x-from.x)*slope};
}
export function screenPowerReach(effect){
 const elapsed=effect.duration-effect.left-(effect.windup||0);
 if(effect.type==='swarm')return elapsed>=.18?256:-Infinity;
 if(effect.type==='crunch')return elapsed>=.36?288:-Infinity;
 if(effect.type==='rainbow')return Math.min(288,-32+320*Math.max(0,elapsed-.08)/.95);
 return -Infinity;
}
export function drawScreenPower(c,f,time){
 if(f.duration-f.left<(f.windup||0))return;
 drawSwarm(c,{...f,duration:f.duration-(f.windup||0),windup:0});
}
