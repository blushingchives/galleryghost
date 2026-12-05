// Exact horizontal segment-to-AABB distances, using measured imported bench bounds.
const fs=require('fs'),path=require('path');
const box={min:[-108,-343.0042724609375],max:[48,-296.99566650390625]};
const route=[[-110,-545],[-40,-485],[100,-420],[275,-430],[340,-430]];
function distance(a,b){
  const delta=b.map((v,i)=>v-a[i]);
  const cuts=[0,1];
  for(let i=0;i<2;i++)if(delta[i])for(const edge of[box.min[i],box.max[i]]){
    const t=(edge-a[i])/delta[i];if(t>0&&t<1)cuts.push(t);
  }
  cuts.sort((x,y)=>x-y);
  function squared(t){return a.reduce((sum,v,i)=>{const p=v+t*delta[i],d=Math.max(box.min[i]-p,0,p-box.max[i]);return sum+d*d;},0);}
  let best=Infinity,bestT=0;
  for(let j=0;j<cuts.length-1;j++){
    const lo=cuts[j],hi=cuts[j+1],middle=(lo+hi)/2;
    let aa=0,bb=0;
    for(let i=0;i<2;i++){
      const p=a[i]+middle*delta[i];
      const edge=p<box.min[i]?box.min[i]:p>box.max[i]?box.max[i]:null;
      if(edge!==null){aa+=delta[i]*delta[i];bb+=delta[i]*(a[i]-edge);}
    }
    const ts=[lo,hi];if(aa)ts.push(Math.max(lo,Math.min(hi,-bb/aa)));
    for(const t of ts){const d=squared(t);if(d<best){best=d;bestT=t;}}
  }
  return {distanceCm:Math.sqrt(best),closestCenter:a.map((v,i)=>v+bestT*delta[i])};
}
const segments=route.slice(1).map((p,i)=>({from:route[i],to:p,...distance(route[i],p)}));
const guideMinimum=Math.min(...segments.map(x=>x.distanceCm));
const visitor=distance([300,-40],[-40,-596]);
const result={benchAabbXZ:box,guideRouteXZ:route,segments,guideMinimumCenterClearanceCm:guideMinimum,
  conservativeGuideRadiusCm:32.5,guideSurfaceClearanceCm:guideMinimum-32.5,
  visitorEntranceToHokusai:{from:[300,-40],to:[-40,-596],...visitor,visitorRadiusCm:25,surfaceClearanceCm:visitor.distanceCm-25},
  passed:guideMinimum>=52.5&&visitor.distanceCm>=45};
fs.writeFileSync(path.join(__dirname,'clearance-evidence.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));if(!result.passed)process.exitCode=1;
