// The original CatCursor canvas is the only pet artwork, both indoors and outdoors.
window.FieldPet=function(T,scene,canvas,walk,scale){
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.09,side:T.DoubleSide});
  material.forceSinglePass=true;
  // The original rig projects paws forward along the ground. Fold only the
  // below-ground part toward the lens along its view ray, preserving screen pixels.
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',[
      'vec4 wp=modelMatrix*vec4(transformed,1.0);', 'vec4 original=projectionMatrix*viewMatrix*wp;',
      'if(wp.y<.035)wp.xyz=mix(wp.xyz,cameraPosition,(.035-wp.y)/max(.05,cameraPosition.y-wp.y));',
      'vec4 mvPosition=viewMatrix*wp;',
      'vec4 clip=projectionMatrix*mvPosition;gl_Position=original;gl_Position.z=clip.z*original.w/clip.w;'
    ].join('\n'));
  };
  const surface=new T.PlaneGeometry(576*.012,512*.012,1,64);
  surface.translate(0,(354-256)*.012,0);
  const sheet=new T.Mesh(surface,material);
  sheet.layers.enable(1);sheet.renderOrder=2;scene.add(sheet);
  // Drive the original animation rig in an unclipped virtual area. FieldWalk owns foot placement.
  const rigX=x=>3200+x/.012,rigY=z=>1400+z*.375/.012;
  const ctrl=CatController.create({x:rigX(walk.position.x),y:rigY(walk.position.z),scale});
  let moving=false,lastScale=scale,action='';
  function pose(p,dt,now){
    if(lastScale!==p.scale){lastScale=p.scale;ctrl.setScale(p.scale)}
    const active=p.speed>.025;
    if(active||moving){
      ctrl.pointerMove(rigX(p.wx),rigY(p.wz),now);
    }
    if(!moving && active)ctrl.trigger('wake');
    if(action!==p.action && !active){
      if(p.action==='look')ctrl.trigger('sit');
      if(p.action==='sniff')ctrl.trigger('lieDown');
    }
    moving=active;action=p.action;
    p.pose=ctrl.update(dt,now).pose;
  }
  function animate(p,camera,away){
    sheet.visible=!away;
    sheet.position.set(p.wx,.025,p.wz);
    sheet.quaternion.copy(camera.quaternion);
    if(!away)texture.needsUpdate=true;
  }
  function hit(ray){
    const h=ray.intersectObject(sheet,false)[0];
    if(!h||!sheet.visible)return false;
    const x=(h.uv.x-.5)*576,y=(1-h.uv.y)*512-354;
    return Math.abs(x)<122 && y>-195 && y<27;
  }
  function happy(){ctrl.trigger('meow')}
  return {pose,animate,hit,happy,ctrl,texture};
};

