import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const host = document.querySelector('#three-scene');
if (!host) throw new Error('找不到 3D 場景容器');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f2d9bd');
scene.fog = new THREE.Fog('#f2d9bd', 24, 46);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 14, 15);
camera.lookAt(0, 0, -0.35);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.domElement.className = 'three-canvas';
renderer.domElement.setAttribute('aria-label', 'Three.js 3D 後廚場景');
host.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('#fff4df', '#9b735b', 2.0));
const keyLight = new THREE.DirectionalLight('#fff0d6', 3.0);
keyLight.position.set(-5, 12, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -14; keyLight.shadow.camera.right = 14;
keyLight.shadow.camera.top = 14; keyLight.shadow.camera.bottom = -14;
scene.add(keyLight);
const fillLight = new THREE.PointLight('#ffd2a4', 65, 28);
fillLight.position.set(5, 6, -5);
scene.add(fillLight);

const mat = (color, roughness=0.82, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const wood = mat('#bd8053');
const woodLight = mat('#e7b887');
const cream = mat('#fff1d9');
const steel = mat('#b9c5c7', 0.38, 0.48);
const dark = mat('#51443d');
const tileMats = { start: mat('#cce0b4'), dessert: mat('#fff0d5'), alarm: mat('#f2b3a5'), box: mat('#cda77d'), finish: mat('#c6dfbd') };

function box(parent, size, position, material, cast=true, receive=true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); return mesh;
}
function sphere(parent, radius, position, material, scale=[1,1,1], segments=20) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, 14), material);
  mesh.position.set(...position); mesh.scale.set(...scale); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function cylinder(parent, r1, r2, height, position, material, radial=20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,height,radial), material);
  mesh.position.set(...position); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function roundedLabel(text, bg='#fff5e5', fg='#6b4937') {
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d'); ctx.fillStyle=bg; ctx.beginPath(); ctx.roundRect(8,8,496,112,28); ctx.fill();
  ctx.fillStyle=fg; ctx.font='bold 48px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(text,256,66);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true})); sprite.scale.set(1.65,.42,1); return sprite;
}
function addRoom() {
  // Warm tiled kitchen walls and floor.
  box(scene,[34,.35,30],[0,-2.05,-2],mat('#d8b99c'),false,true);
  box(scene,[34,12,.35],[0,3.8,-10],mat('#f0d4b7'),false,false);
  for(let x=-15;x<=15;x+=2) box(scene,[.035,8,.03],[x,3.8,-9.79],mat('#e4c3a4'),false,false);
  // Back kitchen worktops, fridge, oven and stove.
  box(scene,[3.1,5.2,1.45],[-7.1,.65,-7.7],cream);
  box(scene,[2.9,.18,1.3],[-7.1,3.3,-7.7],steel);
  box(scene,[.12,4.2,.12],[-8.25,.7,-7.0],steel);
  box(scene,[.12,4.2,.12],[-5.95,.7,-7.0],steel);
  box(scene,[.09,3.5,.1],[-8.25,.5,-8.35],steel);
  box(scene,[.09,3.5,.1],[-5.95,.5,-8.35],steel);
  const fridgeLabel=roundedLabel('FRESH  •  今日甜點', '#eaf5ef','#557565'); fridgeLabel.position.set(-7.1,2.7,-6.93); fridgeLabel.scale.set(2.3,.48,1); scene.add(fridgeLabel);
  box(scene,[2.9,2.7,1.4],[5.2,-.1,-7.7],dark);
  box(scene,[2.65,1.65,.12],[5.2,.0,-6.97],mat('#7d8989',.3,.3));
  box(scene,[2.9,.16,1.4],[5.2,1.35,-7.7],steel);
  for(let x=4.35;x<=6.05;x+=.85) cylinder(scene,.09,.09,.13,[x,1.47,-7.35],dark,16);
  box(scene,[3.1,2.2,1.1],[0,-.45,-8.1],mat('#d2a27c'));
  box(scene,[3.2,.15,1.2],[0,.72,-8.1],woodLight);
  for(let x=-1;x<=1;x+=1) sphere(scene,.13,[x,.83,-7.75],mat('#eee2ce'));
  // Door to the kitchen.
  box(scene,[2.5,4.6,.22],[-10.1,.25,-7.0],wood);
  box(scene,[2.2,4.2,.08],[-10.1,.25,-6.85],woodLight);
  const doorSign=roundedLabel('店長專用', '#f8dfbd','#80543d'); doorSign.position.set(-10.1,2.7,-6.77); doorSign.scale.set(1.25,.32,1); scene.add(doorSign);
  sphere(scene,.09,[-9.35,.25,-6.72],mat('#d6a14e'));
  // Wall shelves and jars.
  box(scene,[5.2,.18,.62],[1.5,3.3,-9.2],wood);
  for(let i=0;i<5;i++) { const jar=cylinder(scene,.22,.25,.62,[-.35+i*.9,3.72,-9.2],mat(['#f3d4a2','#d7e4d2','#e8c4b6'][i%3],.3)); sphere(scene,.23,[-.35+i*.9,4.05,-9.2],mat('#fff0d4')); }
  // A few kitchen details.
  const clock=cylinder(scene,.48,.48,.12,[8.1,4.2,-9.72],cream,32); clock.rotation.x=Math.PI/2;
  const clockHand=box(scene,[.04,.34,.04],[8.1,4.2,-9.62],dark,false,false); clockHand.rotation.z=.5;
}
addRoom();

// Main prep table: the top surface is y = 0, with a 5 x 3 serpentine route.
box(scene,[13.6,.55,8.25],[0,-.36,0],wood);
box(scene,[13.25,.16,7.9],[0,-.02,0],woodLight);
for(const x of [-5.8,5.8]) for(const z of [-3.2,3.2]) box(scene,[.42,1.65,.42],[x,-1.35,z],wood);
box(scene,[12.4,.055,7.1],[0,.075,0],mat('#e9c79e'));

const tilePositions = {};
for(let pos=1;pos<=15;pos++) {
  const row=Math.floor((pos-1)/5), col=(pos-1)%5;
  const actualCol=row%2===0?col:4-col;
  tilePositions[pos]=new THREE.Vector3(-4.95+actualCol*2.48,.19,2.25-row*2.15);
}
const tileGroups=[];
const tileTypes={1:'start',2:'dessert',3:'dessert',4:'dessert',5:'box',6:'alarm',7:'dessert',8:'dessert',9:'dessert',10:'alarm',11:'dessert',12:'dessert',13:'dessert',14:'box',15:'finish'};
const tileNames={1:'起點',2:'小魚乾',3:'小魚乾',4:'巧克力',5:'破紙箱',6:'警報',7:'鯛魚燒',8:'小魚乾',9:'鯛魚燒',10:'警報',11:'鯛魚燒',12:'小魚乾',13:'巧克力',14:'破紙箱',15:'終點'};

function makeChocolate(parent) {
  const wrap=box(parent,[.68,.16,.48],[0,.38,0],mat('#e7b985'));
  const bar=box(parent,[.46,.12,.34],[0,.48,.02],mat('#543126'));
  for(let x=-.13;x<=.13;x+=.13) for(let z=-.08;z<=.08;z+=.16) box(parent,[.11,.035,.12],[x,.56,z],mat('#79503a'));
  const torn=box(parent,[.25,.035,.1],[.22,.57,-.17],mat('#fff1cf')); torn.rotation.y=-.25; wrap.rotation.y=.12;
}
function makeFish(parent, dried=false) {
  const fishMat=mat(dried?'#b58a59':'#d99a45');
  const body=sphere(parent,.31,[0,.43,0],fishMat,[1.3,.42,.7],24);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.19,.34,3),fishMat); tail.position.set(-.48,.43,0); tail.rotation.z=Math.PI/2; parent.add(tail);
  const eye=sphere(parent,.035,[.29,.49,.22],dark,[1,1,1],10);
  if(!dried) { for(let i=0;i<3;i++) { const stripe=box(parent,[.045,.025,.38],[ -.12+i*.13,.69,0],mat('#bd7136')); stripe.rotation.z=-.1; } }
  else { body.scale.y=.22; body.rotation.z=.06; }
}
function makeTileProp(parent,pos) {
  if(pos===4||pos===13) makeChocolate(parent);
  else if([7,9,11].includes(pos)) makeFish(parent,false);
  else if([2,3,8,12].includes(pos)) makeFish(parent,true);
  else if([5,14].includes(pos)) {
    const carton=box(parent,[.62,.36,.52],[0,.38,0],mat('#ad815b')); carton.rotation.y=.12;
    const flap=box(parent,[.68,.07,.3],[0,.62,-.2],mat('#d0a47a')); flap.rotation.x=-.35;
    const hole=sphere(parent,.13,[.05,.59,.18],dark,[1,.25,.8]);
  } else if([6,10].includes(pos)) {
    cylinder(parent,.17,.17,.13,[0,.38,0],mat('#c94c43'));
    const bulb=sphere(parent,.16,[0,.58,0],mat('#ff6658',.25),[1,.7,1]);
  } else if(pos===1) {
    const matDoor=mat('#7eac80'); box(parent,[.52,.55,.1],[0,.48,0],matDoor);
    const knob=sphere(parent,.04,[.18,.47,.07],mat('#e9c16d'));
  } else if(pos===15) {
    const flag=box(parent,[.08,.68,.08],[0,.7,0],steel); box(parent,[.5,.3,.05],[.26,.86,0],mat('#e9a36f'));
  }
}
for(let pos=1;pos<=15;pos++) {
  const group=new THREE.Group(); group.position.copy(tilePositions[pos]); scene.add(group); tileGroups[pos]=group;
  const base=new THREE.Mesh(new THREE.BoxGeometry(2.24,.18,1.82),tileMats[tileTypes[pos]]);
  base.position.y=0; base.castShadow=true; base.receiveShadow=true; group.add(base);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(2.28,.08,1.86),mat('#a87957'));
  edge.position.y=-.12; group.add(edge);
  makeTileProp(group,pos);
  const label=roundedLabel(`${String(pos).padStart(2,'0')}  ${tileNames[pos]}`, '#fff7e9','#76513c');
  label.position.set(0,.94,.62); label.scale.set(1.35,.31,1); group.add(label);
  if([6,10].includes(pos)) { const stripe=box(group,[2.12,.025,.13],[0,.11,-.77],mat('#d95f55')); stripe.rotation.y=.0; }
}

// Three small ceramic plates, each with two physical dessert spots.
const plateGroups=[];
const plateX=[-4.15,0,4.15];
for(let i=0;i<3;i++) {
  const pg=new THREE.Group(); pg.position.set(plateX[i],.2,4.0); scene.add(pg); plateGroups.push(pg);
  const dish=cylinder(pg,.92,.86,.12,[0,0,0],mat('#fff5e8',.3));
  const rim=cylinder(pg,.94,.92,.055,[0,.07,0],mat('#e8c9aa',.3));
  for(let j=0;j<2;j++) {
    const slot=new THREE.Group(); slot.position.set(j===0?-.38:.38,.13,0); pg.add(slot);
    const dessert=sphere(slot,.2,[0,.08,0],mat('#d6b99a'),[1,.25,.8]); dessert.visible=false;
    slot.userData.dessert=dessert; slot.userData.item=null;
  }
  const tag=roundedLabel(['橘貓點心盤','虎斑點心盤','三花點心盤'][i]); tag.position.set(0,.55,.8); tag.scale.set(1.4,.28,1); pg.add(tag);
}

function createFaceTexture(kind, manager=false) {
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=512;
  const c=canvas.getContext('2d');
  c.clearRect(0,0,512,512);
  c.fillStyle=manager?'#7f858b':({orange:'#efb27a',tabby:'#858b91',calico:'#f5eee4'}[kind]||'#e9b78d');
  c.beginPath(); c.ellipse(256,260,208,202,0,0,Math.PI*2); c.fill();
  if(kind==='tabby'&&!manager) { c.strokeStyle='#343b43'; c.lineWidth=22; for(let x of [150,205,307,362]) { c.beginPath(); c.moveTo(x,92); c.quadraticCurveTo(x-35,175,x,215); c.stroke(); } }
  if(kind==='calico'&&!manager) { c.fillStyle='#d9824e'; c.beginPath(); c.ellipse(160,120,72,48,-.4,0,Math.PI*2); c.fill(); c.fillStyle='#34343a'; c.beginPath(); c.ellipse(345,115,68,50,.4,0,Math.PI*2); c.fill(); }
  c.fillStyle='#49352d';
  for(const x of [184,328]) { c.beginPath(); c.ellipse(x,245,20,30,0,0,Math.PI*2); c.fill(); }
  c.fillStyle='#fff'; for(const x of [178,322]) { c.beginPath(); c.arc(x,235,7,0,Math.PI*2); c.fill(); }
  c.fillStyle='#d98d8a'; c.beginPath(); c.moveTo(244,290); c.quadraticCurveTo(256,278,268,290); c.quadraticCurveTo(256,307,244,290); c.fill();
  c.strokeStyle='#49352d'; c.lineWidth=7; c.lineCap='round'; c.beginPath(); c.moveTo(256,302); c.quadraticCurveTo(230,335,211,315); c.moveTo(256,302); c.quadraticCurveTo(282,335,301,315); c.stroke();
  c.strokeStyle='#6c5142'; c.lineWidth=4;
  for(const side of [-1,1]) for(let k=0;k<2;k++) { c.beginPath(); c.moveTo(side*310,300+k*22,); c.lineTo(side*420,285+k*35); c.stroke(); }
  if(manager) {
    c.fillStyle='#25272b'; c.beginPath(); c.ellipse(328,240,84,72,-.2,0,Math.PI*2); c.fill();
    c.strokeStyle='#8e4039'; c.lineWidth=9; c.beginPath(); c.moveTo(120,170); c.lineTo(215,225); c.stroke();
    c.fillStyle='#fff'; c.font='bold 30px sans-serif'; c.fillText('!',245,390);
  }
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace; texture.needsUpdate=true; return texture;
}

function createCat(kind, name, manager=false) {
  const root=new THREE.Group();
  const colors={orange:'#e99a60',tabby:'#858c95',calico:'#f2e8dc',manager:'#858b91'};
  const fur=mat(manager?colors.manager:colors[kind]);
  const lightFur=mat(kind==='tabby'?'#aeb3b8':kind==='calico'?'#fff9ef':'#f6c99e');
  sphere(root,.58,[0,.88,0],fur,[.85,1.05,1.15]);
  sphere(root,.48,[0,1.63,.12],fur,[1,1,.82],24);
  // ears
  for(const x of [-.31,.31]) {
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.19,.48,4),fur); ear.position.set(x,2.02,.1); ear.rotation.z=x<0?.24:-.24; ear.castShadow=true; root.add(ear);
    const inner=new THREE.Mesh(new THREE.ConeGeometry(.095,.27,4),mat('#d88f87')); inner.position.set(x,2.02,.22); inner.rotation.z=x<0?.24:-.24; root.add(inner);
  }
  // face texture plane
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.77,.77),new THREE.MeshBasicMaterial({map:createFaceTexture(kind,manager),transparent:true}));
  face.position.set(0,1.62,.515); root.add(face);
  // legs and paws
  for(const x of [-.32,.32]) for(const z of [-.28,.3]) {
    cylinder(root,.12,.14,.48,[x,.38,z],fur,14);
    sphere(root,.15,[x,.17,z+.035],lightFur,[1,.55,1.15]);
  }
  // curved tail
  const points=[new THREE.Vector3(.42,.68,-.35),new THREE.Vector3(.82,.78,-.65),new THREE.Vector3(.98,1.18,-.85),new THREE.Vector3(.76,1.42,-.88)];
  const tail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.105,8,false),fur); tail.castShadow=true; root.add(tail);
  if(kind==='tabby'&&!manager) {
    for(let i=0;i<3;i++) { const stripe=sphere(root,.035,[0,1.1+i*.17,.65],mat('#353b43'),[1.8,.6,.4],10); stripe.rotation.z=.3; }
  }
  if(kind==='calico'&&!manager) {
    sphere(root,.22,[-.34,1.0,-.04],mat('#d77e4e'),[.9,.8,.8]);
    sphere(root,.2,[.3,1.12,-.03],mat('#34343a'),[.9,.8,.8]);
    sphere(root,.15,[-.16,1.82,-.25],mat('#d77e4e'),[1,.55,.5]);
  }
  if(manager) {
    // Pirate eye patch, scar and baker apron.
    const patch=sphere(root,.19,[.25,1.69,.54],dark,[1,.82,.25]);
    const strap=box(root,[.72,.055,.055],[0,1.86,.48],dark); strap.rotation.z=-.08;
    const scar=box(root,[.3,.035,.025],[-.22,1.42,.55],mat('#a94e49')); scar.rotation.z=-.35;
    const apron=box(root,[.72,.65,.07],[0,.76,.53],mat('#e8e0cf')); apron.rotation.x=-.08;
    const apronTag=roundedLabel('CHEF','#fff4df','#72523e'); apronTag.position.set(0,.82,.61); apronTag.scale.set(.55,.16,1); root.add(apronTag);
    const stick=cylinder(root,.055,.055,1.2,[.76,1.1,.25],mat('#98613c')); stick.rotation.z=-.6;
  }
  const nameTag=roundedLabel(name, '#fff8e9','#654632'); nameTag.position.set(0,2.48,.1); nameTag.scale.set(1.15,.29,1); root.add(nameTag);
  root.userData.kind=kind; root.userData.name=name; root.userData.manager=manager; root.userData.nameSprite=nameTag;
  return root;
}

const playerCats=[];
const managerCat=createCat('manager','海盜店長',true); managerCat.position.set(-5.7,0,-5.4); managerCat.scale.set(.86,.86,.86); scene.add(managerCat);
const defaultNames=['橘橘','灰灰','花花'];
for(let i=0;i<3;i++) { const cat=createCat(['orange','tabby','calico'][i],defaultNames[i]); scene.add(cat); playerCats.push(cat); }

// Independent tile-slot placement keeps multiple cats from occupying the same exact point.
function getTileSlotPosition(tileIndex, playerIndex, players) {
  const base=tilePositions[tileIndex] || tilePositions[1];
  const group=players.filter(p=>p.pos===tileIndex).sort((a,b)=>a.id-b.id);
  const slot=Math.max(0,group.findIndex(p=>p.id===playerIndex));
  const offsets=[[-.48,.02], [.48,.02], [0,-.42]];
  const offset=offsets[slot%offsets.length];
  return new THREE.Vector3(base.x+offset[0],.11,base.z+offset[1]);
}

function dessertColor(name) { return name==='巧克力'?'#5b382d':name==='鯛魚燒'?'#d99a45':'#b58a59'; }
function updatePlates(players) {
  players.forEach((p,i)=>{
    const pg=plateGroups[i];
    pg.children.filter(c=>c.userData && c.userData.slotIndex!==undefined).forEach(c=>pg.remove(c));
    for(let slot=0;slot<2;slot++) {
      const dessert=p.desserts[slot]; if(!dessert) continue;
      const foodGroup=new THREE.Group(); foodGroup.position.set(slot===0?-.38:.38,.14,0); pg.add(foodGroup);
      const color=mat(dessertColor(dessert.name));
      if(dessert.name==='巧克力') { box(foodGroup,[.36,.16,.28],[0,.13,0],color); }
      else if(dessert.name==='鯛魚燒') { sphere(foodGroup,.2,[0,.13,0],color,[1.2,.5,.7]); }
      else { sphere(foodGroup,.2,[0,.13,0],color,[1.3,.25,.55]); }
      foodGroup.userData.slotIndex=slot;
    }
  });
}
function updateState(state) {
  if(!state || !state.players) return;
  state.players.forEach((p,i)=>{
    const cat=playerCats[i];
    const tag=cat.userData.nameSprite;
    if(tag?.material?.map && cat.userData.displayName!==p.name) {
      tag.material.map.dispose();
      const replacement=roundedLabel(p.name);
      tag.material.map=replacement.material.map;
      replacement.material.dispose();
      cat.userData.displayName=p.name;
    }
    cat.position.copy(getTileSlotPosition(p.pos,i,state.players));
    cat.visible=true;
  });
  state.board?.slice(1).forEach(tile=>{
    const group=tileGroups[tile.pos]; if(!group) return;
    group.children[0].material=tile.pos===state.current_player?.pos?mat('#ffe4a9'):tileMats[tile.type];
  });
  updatePlates(state.players);
  const active=state.current_index ?? 0;
  playerCats.forEach((cat,i)=>{ cat.scale.setScalar(i===active&&!state.game_over?1.04:1); });
  host.closest('.kitchen-scene')?.classList.add('webgl-ready');
  const loading=document.querySelector('#three-loading'); if(loading) loading.remove();
}

function resize() {
  const width=host.clientWidth || 900, height=host.clientHeight || 430;
  camera.aspect=width/height; camera.updateProjectionMatrix(); renderer.setSize(width,height,false);
}
const resizeObserver=new ResizeObserver(resize); resizeObserver.observe(host); resize();
window.addEventListener('resize',resize);
function animate() { requestAnimationFrame(animate); renderer.render(scene,camera); }
animate();
window.TreatHeist3D={updateState,getTileSlotPosition};
if(window.treatHeistState) updateState(window.treatHeistState);
