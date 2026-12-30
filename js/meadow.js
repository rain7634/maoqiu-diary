/* Three.js host for the MIT anime-meadow field. Coordinates are in metres. */
window.Meadow = function (stage, tap, failed, initial, getMode, hooks) {
  const T = THREE, V = T.Vector3;
  const renderer = new T.WebGLRenderer({alpha:false,antialias:false, powerPreference:'high-performance'});
  const el = renderer.domElement;
  el.className='landscape';
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{console.error(gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));queueMicrotask(()=>{if(!disposed)failed()})};
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(51,1,.08,500);
  const textures=[], settings={rich:false};
  let disposed=false;
  const field = createField(scene,{texture(path){
    const key=path.split('/').pop();
    const tex=new T.TextureLoader().load(MeadowMaps[key],undefined,undefined,()=>{if(!disposed) failed()});
    textures.push(tex);
    return tex;
  }},settings);
  const walk=FieldWalk(field.plan,initial);
  const pet=FieldPet(T,scene,stage.querySelector('#petCanvas'),walk,initial.scale||1.88);
  textures.push(pet.texture);
  // Render only the animated pet into a small sun-facing silhouette map.
  const shadow=new T.WebGLRenderTarget(256,256,{depthBuffer:false});
  const lightCam=new T.OrthographicCamera(-2,2,2,-2,.1,25);
  lightCam.layers.set(1);
  const white=new T.ShaderMaterial({
    uniforms:{image:{value:pet.texture}},side:T.DoubleSide,
    vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 tex;uniform sampler2D image;void main(){float a=texture2D(image,tex).a;if(a<.4)discard;gl_FragColor=vec4(a);}'
  }),lightMatrix=new T.Matrix4();
  function cast(feet){
    lightCam.position.copy(field.air.SUN).multiplyScalar(10).add(feet);
    lightCam.lookAt(feet);lightCam.updateMatrixWorld();
    lightMatrix.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse);
    scene.overrideMaterial=white;
    renderer.setRenderTarget(shadow);renderer.render(scene,lightCam);
    renderer.setRenderTarget(null);scene.overrideMaterial=null;
  }
  const sun=new T.DirectionalLight(0xfff5ce,2);
  sun.position.copy(field.air.SUN).multiplyScalar(42);
  scene.add(sun,new T.HemisphereLight(0xf8fcff,0x8ca995,1.5),new T.PointLight(0xffffff,0,1));
  scene.traverse(obj=>{
    if(obj.material?.lights && obj.material.uniforms) {
      obj.material.uniforms={...T.UniformsUtils.clone(T.UniformsLib.lights),...obj.material.uniforms};
      // Project tree crowns and the moving pet onto the flat clearing.
      if(obj.name.startsWith('Grass') || obj.material.uniforms.uCover){
        const mat=obj.material;
        if(mat.fragmentShader.includes('getShadowMask()') && mat.fragmentShader.includes('vWorld')){
          mat.uniforms.petShadow={value:shadow.texture};
          mat.uniforms.petVP={value:lightMatrix};
          mat.uniforms.petFoot=field.grass.breeze.uWalker;
          const shadows=field.plan.TREES.map(t=>'d=min(d,length(q-vec2('+t.x.toFixed(2)+','+t.z.toFixed(2)+')-vec2(2.9,-1.8))/'+(t.size*3.6).toFixed(2)+');').join('\n');
          mat.fragmentShader='uniform sampler2D petShadow;uniform mat4 petVP;uniform vec3 petFoot;\nfloat shadeAt(vec2 q){float d=100.;'+shadows+
          'float pet=length((q-petFoot.xz-vec2(.12,-.06))*vec2(1.,1.65));float mask=0.;if(pet<5.){vec2 uv=(petVP*vec4(q.x,0.,q.y,1.)).xy*.5+.5;vec2 o=vec2(.004,0.);mask=.25*(texture2D(petShadow,uv+o).r+texture2D(petShadow,uv-o).r+texture2D(petShadow,uv+o.yx).r+texture2D(petShadow,uv-o.yx).r);}return (1.-.46*mask)*(.66+.34*smoothstep(.15,.87,pet+petFoot.y))*(.42+.58*smoothstep(.7,1.05,d+.06*sin(q.x*7.)*sin(q.y*6.)));}\n'+mat.fragmentShader.replaceAll('getShadowMask()', 'shadeAt(vWorld.xz)');
        }
      }
    }
  });
  const grass=scene.getObjectByName('Grass near');
  if(grass)grass.material.vertexShader=grass.material.vertexShader.replace('smoothstep(0.95, 0.10, step1) * 1.25','smoothstep(0.58, 0.10, step1) * 0.65');
  field.plan.ROCKS.forEach(({x,z,r,h,turn})=>{
    const rock=new T.Mesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x89978b,flatShading:true}));
    rock.position.set(x,0,z);rock.scale.set(r,h,r*.84);rock.rotation.y=turn;
    rock.castShadow=rock.receiveShadow=true;scene.add(rock);
  });
  const weatherGeo=new T.BufferGeometry(), drops=new Float32Array(2700);
  for(let i=0;i<drops.length;i++) drops[i]=Math.random()*24-12;
  weatherGeo.setAttribute('position',new T.BufferAttribute(drops,3));
  const particles=new T.Points(weatherGeo,new T.PointsMaterial({size:.055,transparent:true,opacity:.75}));
  scene.add(particles);
  const clamp=T.MathUtils.clamp, caster=new T.Raycaster(), floor=new T.Plane(new V(0,1,0),0);
  const point=(x,y)=>new V((x-640)*.013-3.8,0,(y-580)*.035-8);
  let yaw=0,pitch=.245,radius=6.7,w=0,h=0,drag,focus=new V(),first=true;
  let orbit=0,elevation=.245,range=6.7,quality=1,samples=0,elapsed=0;
  function reset(){yaw=Math.round(yaw/(2*Math.PI))*2*Math.PI;pitch=.245;radius=6.7}
  function zoom(n){radius=clamp(radius*n,4.3,16)}
  function project(x,y){
    const p=point(x,y), d=-p.clone().applyMatrix4(camera.matrixWorldInverse).z;
    p.project(camera);
    return {x:(p.x+1)*w/2,y:(1-p.y)*h/2,k:d>.1?h*.012/(2*d*Math.tan(camera.fov*Math.PI/360)):0};
  }
  const yard=Yard({stage,T,scene,camera,walk,pet,...hooks});
  const aimDots=new T.InstancedMesh(new T.SphereGeometry(.052,8,6),new T.MeshBasicMaterial({color:0xfffaab}),15);
  aimDots.visible=false;aimDots.frustumCulled=false;scene.add(aimDots);
  const cursor=new T.Vector2(),matrix=new T.Matrix4();
  function aimAt(e,gesture){
    cursor.set(e.clientX/w*2-1,1-e.clientY/h*2);
    caster.setFromCamera(cursor,camera);
    const toss=getMode()==='toss';
    let hit=caster.ray.intersectPlane(floor,new V());
    if(toss && gesture?.moved){
      const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
      const k=Math.min(18/Math.max(1,Math.hypot(dx,dy)),22/Math.min(w,h));
      hit=new V(dx*k,0,dy*k).applyAxisAngle(new V(0,1,0),orbit);
      hit.x+=walk.position.x;hit.z+=walk.position.z;
    }else if(toss && (!hit||hit.distanceTo(camera.position)>45)){
      const dir=caster.ray.direction.clone();dir.y=0;
      hit=dir.normalize().multiplyScalar(23).add(camera.position);
    }
    if(!hit)return null;
    const q=walk.limit(hit),goal=walk.room(q);
    if(toss){
      const from=new V(0,-.41,-1.45).applyMatrix4(camera.matrixWorld);
      const end=point(goal.x,goal.y);
      const duration=clamp(from.distanceTo(end)/14,.64,1.82);
      return {...goal,from,duration};
    }
    return {...goal,petHit:pet.hit(caster)};
  }
  function arc(goal,time,out){
    const t=Math.min(1,time/goal.duration);
    const end=point(goal.x,goal.y);end.y=.24;
    out.lerpVectors(goal.from,end,t);
    out.y+=4.905*goal.duration*goal.duration*t*(1-t);
    const b=time-goal.duration;
    if(b>0&&b<.48)out.y+=4.905*b*(.48-b);
    return out;
  }
  function preview(e){
    const target=aimAt(e,drag);
    const pos=new V();
    for(let i=0;i<15;i++){
      arc(target,target.duration*(i+1)/15,pos);
      aimDots.setMatrixAt(i,matrix.makeTranslation(pos.x,pos.y,pos.z));
    }
    aimDots.instanceMatrix.needsUpdate=true;aimDots.visible=true;
  }
  const fingers=new Map();
  let pinch=0;
  function gap(){
    const [a,b]=fingers.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  function endPointer(e){
    aimDots.visible=false;fingers.delete(e.pointerId);
    if(drag?.id===e.pointerId)drag=null;
    if(fingers.size<2)pinch=0;
  }
  el.onpointerdown=e=>{
    if(e.pointerType==='touch'){
      el.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(fingers.size>1){drag=null;aimDots.visible=false;pinch=gap();return}
    }
    if(e.button!==0 || drag)return;
    el.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,toss:getMode()==='toss'};
    if(drag.toss)preview(e);
    else if(getMode()==='walk'){
      cursor.set(e.clientX/w*2-1,1-e.clientY/h*2);caster.setFromCamera(cursor,camera);
      drag.touchPet=pet.hit(caster);drag.since=performance.now();
      drag.head=e.clientY<project(walk.room(walk.position).x,walk.room(walk.position).y).y-h*.12;
    }
    drag.lastX=e.clientX;drag.lastY=e.clientY;
  };
  el.onpointermove=e=>{
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch){const next=gap();zoom(pinch/next);pinch=next;return}
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    if(drag.toss){preview(e);return}
    if(drag.touchPet&&drag.moved){
      if(!drag.stroked){hooks.love(drag.head?'head':'body');drag.stroked=true}
      return;
    }
    if(drag.moved&&yard.view==='free'){
      yard.pan(e.clientX-drag.lastX,e.clientY-drag.lastY,orbit,range/h*1.65);
      drag.lastX=e.clientX;drag.lastY=e.clientY;return;
    }
    if(yard.view==='fixed')return;
    if(drag.moved){yaw=drag.yaw-dx*.005;pitch=clamp(drag.pitch+dy*.004,.15,.88)}
  };
  el.onpointercancel=el.onlostpointercapture=endPointer;
  el.onpointerup=e=>{
    const old=drag;
    endPointer(e);
    if(old?.id!==e.pointerId)return;
    if(old.moved&&!old.toss)return;
    if(old.touchPet&&performance.now()-old.since>360){hooks.love(old.head?'head':'body');return}
    tap(e,aimAt(e,old));
  };
  el.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))};
  el.addEventListener('webglcontextlost',()=>{if(!disposed)failed()});
  stage.prepend(el);
  // These objects share the field's metre coordinates and depth buffer.
  function makeToys(){
    const ball=new T.Group(), butterfly=new T.Group(), wings=[];
    function piece(parent,geo,color,x=0,y=0,z=0){
      const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.68}));
      mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    piece(ball,new T.SphereGeometry(.23,24,16),0xff563f);
    for(const a of [-.09,.09]){
      piece(ball,new T.TorusGeometry(.213,.018,8,32),0xfff8ca,0,a).rotation.x=Math.PI/2;
    }
    const oval=new T.SphereGeometry(1,12,8);
    piece(butterfly,oval,0x322550).scale.set(.04,.18,.04);
    for(const side of [-1,1]){
      const wing=new T.Group();butterfly.add(wing);wings.push(wing);
      for(const row of [1,-1]){
        const size=row>0?.21:.15;
        const x=side*size,y=row*.115;
        const rim=piece(wing,oval,0x30254b,x,y);
        rim.scale.set(size*1.12,size,.035);rim.rotation.z=side*row*.54;
        const fill=piece(wing,oval,row>0?0x46e6ff:0x966aff,x,y);
        fill.scale.set(size*.93,size*.82,.044);fill.rotation.z=rim.rotation.z;
        piece(wing,oval,0xfff9d6,x*1.36,y*1.19).scale.set(.042,.04,.05);
      }
    }
    const ring=new T.Mesh(new T.RingGeometry(.47,.51,40),new T.MeshBasicMaterial({color:0xfff7b5,transparent:true,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;
    const root=new T.Group();root.add(ball,butterfly,ring);scene.add(root);root.visible=false;
    function animate(game){
      root.visible=!!game;
      if(!game)return;
      const {kind,time,goal,start,done}=game;
      const t=Math.min(1,time/.8),end=point(goal.x,goal.y);
      ring.position.copy(end);ring.position.y=.065;
      ring.material.opacity=.64+.25*Math.sin(time*6);
      ring.scale.setScalar(.92+.14*Math.sin(time*6));
      ball.visible=kind==='toss';butterfly.visible=!ball.visible;
      if(ball.visible){
        arc(goal,time,ball.position);
        ball.rotation.z=-time*10;ball.rotation.x=time*6;
        ball.scale.setScalar(done?Math.max(.01,1-done*3):1);
      }else{
        butterfly.position.lerpVectors(point(start.x,start.y),end,t*(2-t));
        butterfly.position.y=1.13+.22*Math.sin(time*5)+done*2.5;
        butterfly.position.x+=.38*Math.sin(time*3.7);
        butterfly.position.z+=.27*Math.cos(time*2.7);
        butterfly.quaternion.copy(camera.quaternion);
        butterfly.rotateZ(.25*Math.sin(time*4));
        wings[0].rotation.y=.9*Math.sin(time*22);
        wings[1].rotation.y=-wings[0].rotation.y;
        butterfly.scale.setScalar(1-done*.86);
      }
      ring.visible=!done;
    }
    return animate;
  }
  const animateToys=makeToys();
  const look=new V();
  function frame(p,dt,env,away,game){
    // Reduce fragment cost on slower GPUs without lowering sprite resolution.
    samples++;elapsed+=dt;
    if(elapsed>2){
      const next=clamp(quality+(samples/elapsed<43?-.14:samples/elapsed>58?.05:0),.58,1);
      if(next!==quality){quality=next;w=0}
      samples=0;elapsed=0;
    }
    if(w!==stage.clientWidth||h!==stage.clientHeight){
      w=stage.clientWidth;h=stage.clientHeight;
      camera.fov=clamp(51+36*(1-w/h),51,74);
      renderer.setPixelRatio(quality*Math.min(devicePixelRatio,1.5,Math.sqrt(1350000/(w*h))));
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    }
    const easing=1-Math.exp(-dt*19);
    orbit+=(yaw-orbit)*easing;elevation+=(pitch-elevation)*easing;
    const feet=point(p.x,p.y);

    // Lead slightly toward a throw so both the pet and the landing spot stay in view.
    const aim=feet.clone();
    if(game && game.kind!=="toss"){
      const offset=point(game.goal.x,game.goal.y).sub(feet).multiplyScalar(.28);
      aim.add(offset.clampLength(0,w<h?.56:1.65));
    }
    if(yard.view!=='follow')aim.copy(yard.cam);
    focus.lerp(aim,first?1:1-Math.exp(-dt*(w<h?18:9)));first=false;
    // Keep the view on the pet side of nearby trunks.
    let desired=radius;
    for(const t of field.plan.TREES){
      const x=t.x-focus.x,z=t.z-focus.z;
      const along=x*Math.sin(orbit)+z*Math.cos(orbit);
      const side=Math.abs(x*Math.cos(orbit)-z*Math.sin(orbit));
      if(along>0 && side<2){
        const limit=Math.max(4.2,(along-1)/Math.cos(elevation));
        desired=Math.min(desired,T.MathUtils.lerp(limit,radius,T.MathUtils.smoothstep(side,.55,2)));
      }
    }
    range+=(desired-range)*(1-Math.exp(-dt*9));
    const distance=range;
    camera.position.setFromSphericalCoords(distance,Math.PI/2-elevation,orbit).add(focus);
    camera.lookAt(focus.x,distance*.145,focus.z);
    camera.updateMatrixWorld();
    camera.getWorldDirection(look);
    pet.animate(p,camera,away);
    if(away)feet.y=10;
    cast(feet);
    field.grass.updateGrass(camera.position,look,feet,dt*(1+env.wind));
    field.flowers.updateFlowers(camera.position);
    if(samples===1){field.trees.updateTrees();field.distance.updateDistance()}field.sky.updateSky(camera.fov,h);
    const rain=['rain','thunder'].includes(env.weather),snow=env.weather==='snow';
    particles.visible=rain||snow||env.period==='night';
    if(particles.visible){
      particles.position.copy(focus);
      particles.material.color.set(rain?0xd8f0ff:snow?0xffffff:0xffeb70);
      weatherGeo.setDrawRange(0,rain?900:snow?430:65);
      for(let i=1;i<drops.length;i+=3){
        drops[i]-=dt*(rain?13:snow?1:.23);
        if(drops[i]<0)drops[i]+=12;
      }
      weatherGeo.attributes.position.needsUpdate=true;
    }
    const night=env.hour<5||env.hour>=20;
    el.style.filter=night?'brightness(.45) saturate(.72) hue-rotate(25deg)':rain?'brightness(.75) saturate(.65)':env.weather==='cloudy'?'brightness(.89) saturate(.68)':env.period==='dusk'||env.period==='dawn'?'sepia(.35) brightness(.94)':'none';
    yard.update(p,dt,away);animateToys(game);
    renderer.render(scene,camera);
    return project(p.x,p.y);
  }
  return {frame,project,zoom,reset,walk,pet,yard,get orbit(){return orbit},dispose(){
    disposed=true;yard.dispose();el.remove();shadow.dispose();white.dispose();
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.dispose?.()});
    textures.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();
  }};
};



