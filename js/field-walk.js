// Distances in metres. Keep the legacy room coordinate system only at the UI boundary.
window.FieldWalk=function(plan,initial){
  const radius=24,step=.75,n=65,center=32;
  const world=(x,y)=>({x:(x-640)*.013-3.8,z:(y-580)*.035-8});
  const room=({x,z})=>({x:640+(x+3.8)/.013,y:580+(z+8)/.035});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const obstacles=plan.TREES.map(t=>({...t,r:plan.GIRTH[t.kind]*t.size+.69}))
    .concat(plan.ROCKS.map(t=>({...t,r:t.r+.52})));
  function safe(p){
    return Math.hypot(p.x,p.z)<radius && obstacles.every(o=>dist(o,p)>o.r);
  }
  function clear(a,b){
    const x=b.x-a.x,z=b.z-a.z;
    for(const o of obstacles){
      const k=Math.max(0,Math.min(1,((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1)));
      if((a.x+x*k-o.x)**2+(a.z+z*k-o.z)**2<o.r*o.r)return false;
    }
    return true;
  }
  const nodes=Array.from({length:n*n},(_,i)=>{
    const p={x:(i%n-center)*step,z:(Math.floor(i/n)-center)*step};
    return safe(p)?p:null;
  });
  function nearest(p){
    let best=-1,d=Infinity;
    for(let i=0;i<nodes.length;i++){
      const q=nodes[i];if(!q)continue;
      const dd=(p.x-q.x)**2+(p.z-q.z)**2;
      if(dd<d){d=dd;best=i}
    }
    return best;
  }
  function limit(p){
    const k=Math.min(1,(radius-.1)/Math.hypot(p.x,p.z));
    p={x:p.x*k,z:p.z*k};
    return safe(p)?p:nodes[nearest(p)];
  }
  // Breadth first search only when an obstacle interrupts the direct segment.
  function path(a,b){
    if(clear(a,b))return [b];
    const start=nearest(a),end=nearest(b),prev=new Int16Array(n*n).fill(-1),queue=[start];
    prev[start]=start;
    for(let i=0;i<queue.length && prev[end]===-1;i++){
      const j=queue[i];
      for(const off of [1,-1,n,-n,n+1,n-1,1-n,-n-1]){
        const k=j+off;
        if(nodes[k]&&prev[k]===-1&&clear(nodes[j],nodes[k])){
          prev[k]=j;queue.push(k);
        }
      }
    }
    if(prev[end]===-1)return [];
    const points=[b],result=[];
    for(let i=end;i!==start;i=prev[i])points.push(nodes[i]);
    points.push(nodes[start]);
    while(points.length){
      const i=points.findIndex(p=>clear(a,p));
      if(i<0)break;
      a=points[i];result.push(a);points.splice(i);
    }
    return result;
  }
  let pos={...limit(world(initial.x,initial.y))},heading=-.38,speed=0,route=[],roam=false;
  function go(x,y,slow=false){
    const target=limit(world(x,y));
    route=path(pos,target);roam=slow;
    return room(target);
  }
  function advance(dt,scale){
    while(route.length&&dist(route[0],pos)<.085)route.shift();
    const dest=route[0];
    if(dest){
      const dx=dest.x-pos.x,dz=dest.z-pos.z,d=Math.hypot(dx,dz);
      const angle=Math.atan2(dx,dz)-heading;
      const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
      const turn=Math.min(1,dt*11,dt*6.8/(Math.abs(delta)||1));
      heading+=delta*turn;
      const target=Math.min(roam?2.05:6.5,Math.sqrt(24*(route.length>1?d+.3:d)))*Math.max(0,Math.cos(delta));
      speed+=Math.max(-dt*22,Math.min(dt*12,target-speed));
      const k=Math.min(1,speed*dt/d)*Math.max(0,Math.cos(delta));
      pos.x+=dx*k;pos.z+=dz*k;
    }else speed=Math.max(0,speed-dt*20);
    return {...room(pos),wx:pos.x,wz:pos.z,scale,heading,speed};
  }
  function explore(){
    const kind=Math.random();
    const a=Math.random()*Math.PI*2,r=3+Math.random()*8;
    let q={x:pos.x+Math.sin(a)*r,z:pos.z+Math.cos(a)*r};
    if(kind<.52){
      const nearby=obstacles.filter(o=>dist(pos,o)<13&&dist(pos,o)>3);
      if(nearby.length){
        const o=nearby[Math.floor(Math.random()*nearby.length)];
        q={x:o.x+Math.cos(a)*(o.r+.65),z:o.z+Math.sin(a)*(o.r+.65)};
      }
    }
    const dest=room(limit(q));go(dest.x,dest.y,true);
  }
  return {go,explore,advance,world,room,limit,obstacles,get moving(){return !!route.length},
    stop(){route=[]},get position(){return pos}};
};
