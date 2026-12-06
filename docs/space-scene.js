import * as THREE from './vendor/three.module.js';

// The Earth is the original full-width curved backdrop; the logo is a separate
// three-dimensional diagram: one target and several distinct reference objects.
const cover = document.querySelector('.cover');
const earthHost = document.querySelector('#earth-backdrop');
const logoHost = document.querySelector('#logo-stage');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const pointer = new THREE.Vector2();
const smoothPointer = new THREE.Vector2();
let visible = true, frame = 0, lastDraw = 0;
const renderers = [];
let landTopology = null;
try {
  const response = await fetch(new URL('./assets/earth-land.json', import.meta.url));
  if (response.ok) landTopology = await response.json();
} catch { /* The local illustrative coastlines remain available. */ }
function makeRenderer(id, host) {
  try {
    const renderer = new THREE.WebGLRenderer({canvas: document.querySelector(id), alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power'});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setClearColor(0,0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.addEventListener('webglcontextlost', event => {event.preventDefault(); host.dataset.renderer='poster';});
    renderer.domElement.addEventListener('webglcontextrestored', () => {resize();resume();});
    renderers.push(renderer);
    return renderer;
  } catch {host.dataset.renderer='poster';return null;}
}
const earthRenderer = makeRenderer('#earth-canvas',earthHost);
const logoRenderer = makeRenderer('#logo-canvas',logoHost);

function roundedBox(w,h,d,r=.08) {
  const s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const geo=new THREE.ExtrudeGeometry(s,{depth:Math.max(.01,d-r*.25),bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:r*.15,bevelThickness:Math.min(r*.15,d*.2),curveSegments:8});
  geo.center();return geo;
}
function physical(color, extras={}) {return new THREE.MeshPhysicalMaterial({color,roughness:.34,metalness:.12,clearcoat:.65,clearcoatRoughness:.28,...extras});}
function tube(points,color,r=.014, parent) {
  const curve=new THREE.CatmullRomCurve3(points);
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*2),r,8,false),physical(color,{roughness:.5,metalness:.05}));
  parent.add(mesh);return mesh;
}
  function globeTextures(renderer) {
    const map = document.createElement('canvas');
    map.width = 1536; map.height = 768;
    const c = map.getContext('2d');
    const ocean = c.createLinearGradient(0, 0, map.width, map.height);
    ocean.addColorStop(0, '#686dc4'); ocean.addColorStop(.42, '#328ccf');
    ocean.addColorStop(.72, '#2bb1bc'); ocean.addColorStop(1, '#488fd2');
    c.fillStyle = ocean; c.fillRect(0, 0, map.width, map.height);
    const patches = [
      [[-168,69],[-151,71],[-138,60],[-126,52],[-124,39],[-116,31],[-105,25],[-97,16],[-86,9],[-80,9],[-87,19],[-81,25],[-80,33],[-66,45],[-58,52],[-66,60],[-92,74],[-119,72],[-140,69]],
      [[-82,12],[-70,11],[-59,7],[-48,-1],[-35,-7],[-39,-20],[-52,-34],[-68,-55],[-75,-49],[-71,-32],[-78,-11]],
      [[-58,60],[-47,59],[-24,72],[-36,83],[-54,82],[-65,70]],
      [[-10,36],[-11,44],[-2,49],[9,56],[20,60],[25,70],[45,70],[60,67],[78,72],[107,75],[138,69],[164,66],[179,56],[161,49],[145,48],[135,38],[123,30],[120,22],[108,17],[103,2],[98,8],[94,21],[82,8],[74,20],[65,26],[48,30],[43,12],[35,27],[26,36],[16,41],[7,43]],
      [[-17,31],[-6,36],[12,36],[29,30],[35,16],[51,12],[43,-12],[33,-26],[20,-35],[12,-28],[8,-9],[-4,4],[-15,12]],
      [[112,-11],[130,-11],[139,-16],[146,-16],[153,-27],[146,-38],[132,-33],[116,-35],[111,-23]],
      [[47,-13],[51,-16],[49,-25],[44,-24]],
      [[130,31],[136,35],[141,41],[145,44],[142,33]],
      [[-8,51],[-5,58],[0,59],[1,52]],
      [[96,5],[104,2],[115,-7],[110,-9],[102,-5]],
      [[167,-35],[177,-39],[172,-46],[166,-44]]
    ];
    const xy = ([lon, lat]) => [(lon + 180) / 360 * map.width, (90 - lat) / 180 * map.height];
    c.lineJoin = 'round'; c.lineWidth = 2.5;
    function drawPolygon(rings,index) {
      c.beginPath();
      rings.forEach(polygon=>{
        polygon.map(xy).forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));
        c.closePath();
      });
      c.fillStyle=index%3===0?'#80c6ab':'#55b39e';
      c.fill('evenodd');c.strokeStyle='#b3dfd0';c.lineWidth=1.2;c.stroke();
    }
    if(landTopology){
      const {scale,translate}=landTopology.transform;
      const arcs=landTopology.arcs.map(arc=>{let x=0,y=0;return arc.map(p=>{x+=p[0];y+=p[1];return [x*scale[0]+translate[0],y*scale[1]+translate[1]];});});
      const ring=ids=>ids.flatMap(id=>id<0?arcs[~id].slice().reverse():arcs[id]);
      const geometries=landTopology.objects.land.geometries;
      let index=0;
      geometries.forEach(geometry=>{
        const polygons=geometry.type==='MultiPolygon'?geometry.arcs:[geometry.arcs];
        polygons.forEach(polygon=>drawPolygon(polygon.map(ring),index++));
      });
      earthHost.dataset.map='natural-earth';
    }else{patches.forEach((polygon,i)=>drawPolygon([polygon],i));}
    // Subtle relief and color variation without remote textures or map services.
    let seed = 481;
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    c.globalAlpha = .035;
    for (let i = 0; i < 5500; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#537d96';
      c.fillRect(rand() * map.width, rand() * map.height, 1 + rand()*5, 1 + rand()*3);
    }
    c.globalAlpha = 1;
    const texture = new THREE.CanvasTexture(map);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

const earthScene=new THREE.Scene();
const earthCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
earthCamera.position.set(0,0,20);
const earthGroup=new THREE.Group();earthScene.add(earthGroup);
let planet, grid, atmosphere;
if(earthRenderer){
  earthScene.add(new THREE.HemisphereLight(0xeef8ff,0x497393,1.15));
  const key=new THREE.DirectionalLight(0xfffbef,2.4);key.position.set(-4,7,8);earthScene.add(key);
  const rim=new THREE.DirectionalLight(0x72d1ee,1.15);rim.position.set(6,1,1);earthScene.add(rim);
  planet=new THREE.Mesh(new THREE.SphereGeometry(1,112,72),physical(0xffffff,{map:globeTextures(earthRenderer),roughness:.76,metalness:0,clearcoat:.22}));
  earthGroup.add(planet);
  grid=new THREE.Group();earthGroup.add(grid);
  function gridLine(points){grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.26})));}
  for(let lat=-75;lat<=75;lat+=15){
    const a=THREE.MathUtils.degToRad(lat),points=[];
    for(let i=0;i<=180;i++){const b=i/180*Math.PI*2;points.push(new THREE.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)).multiplyScalar(1.001));}
    gridLine(points);
  }
  for(let lon=0;lon<180;lon+=15){
    const a=THREE.MathUtils.degToRad(lon),points=[];
    for(let i=0;i<=180;i++){const b=i/180*Math.PI*2;points.push(new THREE.Vector3(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)).multiplyScalar(1.001));}
    gridLine(points);
  }
  atmosphere=new THREE.Mesh(new THREE.SphereGeometry(1.008,96,64),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{rimBlue:{value:new THREE.Color(0x8b86ff)},rimTeal:{value:new THREE.Color(0x44ded0)}},
    vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 rimBlue; uniform vec3 rimTeal; varying vec3 n; varying vec3 v; void main(){vec3 normal=normalize(n);float f=pow(1.0-max(dot(normal,normalize(v)),0.0),3.6);vec3 color=mix(rimBlue,rimTeal,smoothstep(-0.8,0.8,normal.x));gl_FragColor=vec4(color,f*0.58);}'
  }));earthGroup.add(atmosphere);
}

const logoScene=new THREE.Scene();
const logoCamera=new THREE.PerspectiveCamera(28,1,.1,40);
logoCamera.position.set(0,.3,7.5);logoCamera.lookAt(0,0,0);
const logo=new THREE.Group();logoScene.add(logo);
const satellites=[];
// Each path occupies a different plane in 3D, so objects pass above, below,
// in front of and behind the same target instead of circling in a flat diagram.
const orbitSpecs=[
  {radius:2.3,tilt:1.25,angle:.08,speed:.95,color:0x3e93e5},
  {radius:1.92,tilt:1.12,angle:.50,speed:-.72,color:0x36b9b2},
  {radius:1.72,tilt:1.03,angle:-.60,speed:.59,color:0x9a80db}
];
const targetCenter=new THREE.Vector3(0,0,0);
function orbitalPoint(spec,a){
  return new THREE.Vector3(spec.radius*Math.cos(a),spec.radius*Math.sin(a)*Math.cos(spec.tilt),spec.radius*Math.sin(a)*Math.sin(spec.tilt))
    .applyAxisAngle(new THREE.Vector3(0,0,1),spec.angle).add(targetCenter);
}
let target;
if(logoRenderer){
  logoScene.add(new THREE.HemisphereLight(0xffffff,0x718da8,1.9));
  const sun=new THREE.DirectionalLight(0xfff4dd,3.2);sun.position.set(-3,5,7);logoScene.add(sun);
  const fill=new THREE.DirectionalLight(0xbedfff,1.1);fill.position.set(4,-1,3);logoScene.add(fill);
  const backlight=new THREE.DirectionalLight(0xffffff,2.0);backlight.position.set(-1,2,-4);logoScene.add(backlight);
  target=new THREE.Mesh(roundedBox(.96,.96,.96,.06),physical(0xefb23b,{metalness:.08,roughness:.25}));
  target.position.copy(targetCenter);target.rotation.set(.35,.54,.06);logo.add(target);
  const nodes=[
    {orbit:0,phase:3.10,color:0x2f9be4,shape:'sphere'},
    {orbit:0,phase:-.38,color:0x6e99e4,shape:'block'},
    {orbit:1,phase:.90,color:0x24b7a1,shape:'cylinder'},
    {orbit:1,phase:3.65,color:0x65cbbf,shape:'cone'},
    {orbit:2,phase:2.80,color:0x8e7bdf,shape:'octahedron'}
  ];
  nodes.forEach(node=>{
    const geometry={
      sphere:()=>new THREE.SphereGeometry(.27,40,28),
      block:()=>roundedBox(.44,.44,.57,.055),
      cylinder:()=>new THREE.CylinderGeometry(.225,.225,.52,48),
      cone:()=>new THREE.ConeGeometry(.28,.59,48),
      octahedron:()=>new THREE.OctahedronGeometry(.34)
    }[node.shape]();
    const object=new THREE.Mesh(geometry,physical(node.color,{metalness:.04,roughness:.25,clearcoat:.9,iridescence:.22,iridescenceIOR:1.35}));
    object.rotation.set(.25+node.phase*.07,node.phase*.28,-.2);logo.add(object);
    const connection=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,1,8),new THREE.MeshBasicMaterial({color:0x7494b3,transparent:true,opacity:.4,depthWrite:false}));
    logo.add(connection);satellites.push({...node,object,connection});
  });
  orbitSpecs.forEach(spec=>{
    const points=[];
    for(let i=0;i<=160;i++)points.push(orbitalPoint(spec,i/160*Math.PI*2));
    const curve=new THREE.CatmullRomCurve3(points);
    const geometry=new THREE.TubeGeometry(curve,320,.012,8,false);
    const positions=geometry.attributes.position,colors=new Float32Array(positions.count*3);
    const base=new THREE.Color(spec.color),far=new THREE.Color(0xcac4ef),mixed=new THREE.Color();
    for(let i=0;i<positions.count;i++){
      const depth=THREE.MathUtils.clamp((positions.getZ(i)+spec.radius)/(spec.radius*2),0,1);
      mixed.copy(far).lerp(base,.2+.8*depth);mixed.toArray(colors,i*3);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    logo.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.84,depthWrite:false})));
  });
}

function renderEarth(){
  if(!earthRenderer)return;
  earthGroup.rotation.set(-.12+smoothPointer.y*.025,-.55+smoothPointer.x*.025,.28);
  earthRenderer.render(earthScene,earthCamera);
}
function renderLogo(time=0){
  if(!logoRenderer)return;
  logo.rotation.set(.11+smoothPointer.y*.1,-.2+smoothPointer.x*.17+(reduced.matches?0:Math.sin(time*.00016)*.025),-.045);
  satellites.forEach(satellite=>{
    const spec=orbitSpecs[satellite.orbit];
    const phase=satellite.phase+(reduced.matches?0:time*.00018*spec.speed);
    const position=orbitalPoint(spec,phase);
    satellite.object.position.copy(position);
    satellite.object.rotation.y=satellite.phase*.28+(reduced.matches?0:time*.00012*spec.speed);
    const direction=position.clone().sub(targetCenter);
    satellite.connection.position.copy(targetCenter).add(position).multiplyScalar(.5);
    satellite.connection.scale.y=direction.length();
    satellite.connection.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  });
  if(target)target.rotation.y=.5+(reduced.matches?0:Math.sin(time*.00015)*.08);
  logoRenderer.render(logoScene,logoCamera);
}
function resize(){
  if(earthRenderer){
    const w=cover.clientWidth,h=cover.clientHeight,aspect=w/h;
    earthRenderer.setSize(w,h,false);
    earthCamera.left=-aspect;earthCamera.right=aspect;earthCamera.updateProjectionMatrix();
    // The full-width sphere retains the crest of the previous curved backdrop.
    const radius=aspect*2.28;
    earthGroup.scale.setScalar(radius);
    earthGroup.position.set(0,.48-radius,0);
    renderEarth();earthHost.dataset.renderer='webgl';
  }
  if(logoRenderer){
    const w=logoHost.clientWidth,h=logoHost.clientHeight;
    logoRenderer.setSize(w,h,false);logoCamera.aspect=w/h;logoCamera.fov=w<500?32:28;logoCamera.updateProjectionMatrix();
    renderLogo();logoHost.dataset.renderer='webgl';
  }
}
function animate(time){
  frame=0;if(!visible||document.hidden||reduced.matches)return;
  if(time-lastDraw>32){
    const distance=smoothPointer.distanceTo(pointer);smoothPointer.lerp(pointer,.09);
    if(distance>.0003)renderEarth();
    renderLogo(time);lastDraw=time;
  }
  frame=requestAnimationFrame(animate);
}
function resume(){
  cancelAnimationFrame(frame);frame=0;
  cover.dataset.motion=visible&&!document.hidden&&!reduced.matches?'active':'still';
  if(reduced.matches){pointer.set(0,0);smoothPointer.set(0,0);renderEarth();renderLogo();}
  else if(visible&&!document.hidden)frame=requestAnimationFrame(animate);
}
cover.addEventListener('pointermove',event=>{
  if(reduced.matches||!finePointer.matches||event.pointerType!=='mouse')return;
  const box=cover.getBoundingClientRect();pointer.set((event.clientX-box.left)/box.width-.5,.5-(event.clientY-box.top)/box.height);
});
cover.addEventListener('pointerleave',()=>pointer.set(0,0));
reduced.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume();},{threshold:0}).observe(cover);
new ResizeObserver(resize).observe(cover);
new ResizeObserver(resize).observe(logoHost);
resize();resume();
