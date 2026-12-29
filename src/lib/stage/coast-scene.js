// Sea Estate coast scene: real terrain + bathymetry, OSM coastline ribbon, dawn sky, clouds, ships.
// Framework-free; the Svelte <Stage> owns DOM overlays and talks to this through the returned API.
import * as THREE from 'three';
import gsap from 'gsap';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { projection } from '#lib/geo/math.js';
import { PLACES, LIGHTHOUSES } from '#lib/geo/places.js';
import { placeName } from '#lib/i18n/places.js';
import { fmt } from '#lib/i18n/lang.js';

const EX = 4.0; // vertical relief exaggeration
const HBm = 1.25 / 1000; // building metres -> world (slightly exaggerated)
const CLOUD_H = 16.0;
const ANCHOR = [42.85, 27.78]; // optical centre of the coast for overview framing
const SUN_HOME = 0.075;
const SUN_AZ0 = -1.0; // dawn sun azimuth: east-north-east, over the sea

const glsl = (oct) => /* glsl */ `
#define OCT ${oct}
#define CLOUD_H ${CLOUD_H.toFixed(1)}
uniform float uTime, uSunElev, uCloudAmt, uFogScale, uDL; // uDL: 0 film look .. 1 full daylight
uniform vec3 uSun, uTarget;
uniform float uDio; uniform vec2 uBox; uniform vec3 uMoon;
float nightAmt(){ return 1.-smoothstep(-.10,.02,uSunElev); }
float nightAmtF(){ return nightAmt(); }
// distance outside the model's footprint (<=0 inside)
float boxOut(vec3 w){ return max(abs(w.x)-uBox.x, abs(w.z)-uBox.y); }
// world beyond the model dissolves from the horizon inward; returns rim glow at the cut front (-1 = discard)
float dioCut(vec3 w){ float o=boxOut(w); if(o<=0.) return 0.; float R=pow(1.-uDio,2.2)*2600.; if(o>R) return -1.;
  return smoothstep(R-6.,R,o)*step(.001,uDio)*(1.-uDio*.6); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<OCT;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float cloudDens(vec2 xz){
  vec2 p = xz*.021 + vec2(uTime*.0045, uTime*.0016);
  float n = fbm(p);
  float cov = mix(.64, .5, uCloudAmt);
  return smoothstep(cov, cov+.2, n);
}
float cloudShadow(vec3 w){
  vec2 xz = w.xz + uSun.xz/max(uSun.y,.08)*(CLOUD_H-w.y);
  return 1. - .5*cloudDens(xz)*smoothstep(-.02,.1,uSunElev);
}
vec3 sky(vec3 d){
  float t = smoothstep(-.14,.30,uSunElev);
  float h = clamp(d.y,0.,1.);
  vec2 sa = normalize(uSun.xz), da = normalize(d.xz+1e-5);
  float toward = pow(max(dot(sa,da),0.),3.);
  vec3 zen = mix(vec3(.012,.025,.05), vec3(.16,.30,.46), t);
  vec3 horAway = mix(vec3(.05,.07,.11), vec3(.50,.58,.66), t);
  horAway = mix(horAway, vec3(.58,.47,.52), .55*smoothstep(-.02,.06,uSunElev)*(1.-smoothstep(.10,.24,uSunElev))*(1.-smoothstep(0.,.16,h)));
  vec3 horSun = mix(vec3(.30,.13,.16), vec3(1.25,.66,.36), t);
  horSun = mix(horAway, horSun, smoothstep(-.19,-.06,uSunElev));
  float noon = smoothstep(.3,.85,uSunElev);
  horSun = mix(horSun, vec3(.72,.80,.86), noon);
  zen = mix(zen, vec3(.20,.38,.60), noon);
  vec3 c = mix(mix(horAway,horSun,toward), zen, pow(h,.45));
  c = mix(c, mix(vec3(1.0,1.5,2.0), vec3(.20,.58,1.35), pow(h,.55)), uDL);
  float s = max(dot(d,uSun),0.);
  c += vec3(1.4,.85,.5)*pow(s,1400.)*1.5*smoothstep(-.06,.02,uSunElev);
  c += vec3(1.,.55,.3)*pow(s,8.)*.35*(1.-t*.6)*(1.-noon*.8)*smoothstep(-.18,-.04,uSunElev);
  return c;
}
vec3 starsMoon(vec3 d){ // night sky detail shared by the dome and water reflections
  float nm=1.-smoothstep(-.10,.02,uSunElev); if(nm<=0.||d.y<=0.) return vec3(0.);
  vec2 p=d.xz/(d.y+.35)*95.; vec2 cell=floor(p); float h=hash(cell);
  vec2 f=fract(p)-.5-(vec2(hash(cell+3.1),hash(cell+7.7))-.5)*.6;
  float st=step(.968,h)*smoothstep(.26,0.,length(f))*smoothstep(.0,.12,d.y)*(.6+.4*sin(uTime*2.5+h*90.));
  vec3 c=vec3(.9,.95,1.)*st*(.5+.9*fract(h*53.))*3.2;
  float md=max(dot(d,uMoon),0.);
  c+=vec3(.85,.9,1.)*(smoothstep(.99988,.99994,md)*1.6+pow(md,60.)*.10+pow(md,8.)*.035)*uDio;
  return c*nm; }
uniform vec4 uCursor;
uniform sampler2D uWN;
vec4 hexWN(vec2 uv, float seed){
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  vec2 st=uv*2.;
  vec2 sk=vec2(st.x-.57735027*st.y, 1.15470054*st.y);
  vec2 b=floor(sk); vec3 t=vec3(fract(sk),0.); t.z=1.-t.x-t.y;
  float s=step(0.,-t.z), s2=2.*s-1.;
  float w1=-t.z*s2, w2=s-t.y*s2, w3=s-t.x*s2;
  vec2 v1=b+vec2(s,s), v2=b+vec2(s,1.-s), v3=b+vec2(1.-s,s);
  vec2 o1=fract(sin(vec2(dot(v1,vec2(127.1,311.7)),dot(v1,vec2(269.5,183.3)))+seed)*43758.5453);
  vec2 o2=fract(sin(vec2(dot(v2,vec2(127.1,311.7)),dot(v2,vec2(269.5,183.3)))+seed)*43758.5453);
  vec2 o3=fract(sin(vec2(dot(v3,vec2(127.1,311.7)),dot(v3,vec2(269.5,183.3)))+seed)*43758.5453);
  vec4 a=textureGrad(uWN,uv+o1,dx,dy), c=textureGrad(uWN,uv+o2,dx,dy), d=textureGrad(uWN,uv+o3,dx,dy);
  vec3 w=vec3(w1,w2,w3); w=w*w*w; w/=dot(w,vec3(1.));
  vec2 m=(a.rg*2.-1.)*w.x+(c.rg*2.-1.)*w.y+(d.rg*2.-1.)*w.z;
  m/=sqrt(dot(w,w));
  return vec4(m, a.b*w.x+c.b*w.y+d.b*w.z, 1.);
}
vec3 cursorLight(vec3 w){ vec2 d=(w.xz-uCursor.xy)/max(uCursor.z,1e-3); float r2=dot(d,d);
  float ng=1.-smoothstep(-.05,.2,uSunElev);
  return vec3(1.,.82,.58)*(exp(-r2*1.2)*.10+exp(-r2*9.)*.08)*uCursor.w*(.6+.8*ng); }
vec3 tone(vec3 c){ c = pow(1.-exp(-c*1.15), vec3(.95)); vec3 k=c*c*(3.-2.*c)*.45+c*.55; float l=dot(k,vec3(.2126,.7152,.0722)); return mix(c, clamp(mix(vec3(l),k,1.14),0.,1.), uDL); }
vec3 sunColor(){ float day=smoothstep(-.10,.25,uSunElev);
  return mix(mix(vec3(1.,.45,.22), vec3(1.05,.82,.62), day)*smoothstep(-.08,.04,uSunElev)*1.6, vec3(1.68,1.50,1.20), uDL); }
vec3 ambColor(float ny){ float day=smoothstep(-.10,.25,uSunElev);
  return mix(vec3(.065,.09,.15), vec3(.30,.36,.44), mix(day,1.,uDL))*(.55+.45*ny)*mix(vec3(1.),vec3(1.08,1.20,1.42),uDL); }
vec3 satur(vec3 c, float s){ return max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,s),0.); }
vec3 fogged(vec3 c, vec3 wpos, float k){
  vec3 V = wpos-cameraPosition; float dist = length(V);
  vec3 hz = sky(normalize(vec3(V.x,.02,V.z)));
  c = mix(c, hz, 1.-exp(-pow(dist*k*uFogScale*(1.-.62*uDio),1.6)));
  // low camera: sea mist thickens toward the model's far edge so the cut never reads as a hard horizon
  float low = 1.-smoothstep(8.,45.,cameraPosition.y);
  float edge = smoothstep(-16.,0.,boxOut(wpos))*uDio*low*smoothstep(15.,60.,dist);
  return mix(c, hz*(1.+.15*nightAmtF()), edge*.85);
}
`;

export async function createCoastScene({ canvas, properties, lang = 'ru', reduce = false, mobile = false, onFrame, onPhase, onVeil = () => {}, onInteract, onProgress = () => {} }) {
	// geo.json is revalidated every load; its version stamp busts the long-cached images
	// give the browser the main thread between build stages: many short tasks instead of one multi-second freeze
	let __yt = performance.now();
	const yieldT = () => {
		if (import.meta.env.DEV) {
			const t = performance.now();
			(globalThis.__ysegs ??= []).push([Math.round(t - __yt), (new Error().stack.split('\n')[2] || '').replace(/.*coast-scene\.js[^:]*:/, '').replace(/\)$/, '')]);
		}
		return new Promise((r) => (globalThis.scheduler?.yield ? globalThis.scheduler.yield().then(r) : setTimeout(r, 0))).then(() => (__yt = performance.now()));
	};
	// images decode off the main thread (decode()) and download in parallel
	const imgP = (src, soft = false) =>
		new Promise((res, rej) => {
			const i = new Image();
			i.decoding = 'async';
			i.onload = () => i.decode().then(() => res(i), () => res(i));
			i.onerror = () => (soft ? res(null) : rej(new Error(src)));
			i.src = src;
		});
	// data images: decoded off-thread from the Blob twice — as stored (pixel reads) and pre-flipped (GPU texture, flipY=false).
	// From an <img>, drawImage/texImage2D decode on the main thread (hundreds of ms on phones for the 2048×3046 land use).
	// pixels are read back in a worker (OffscreenCanvas): a 2048×3046 getImageData costs ~0.7 s on a phone main thread
	let pxWorker = null, pxSeq = 0;
	const pxJobs = new Map();
	const workerPixels = (blob) => {
		if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return Promise.reject();
		if (!pxWorker) {
			const code = `onmessage=async(e)=>{const{id,blob}=e.data;try{const b=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});const c=new OffscreenCanvas(b.width,b.height);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);const d=x.getImageData(0,0,b.width,b.height).data;postMessage({id,w:b.width,h:b.height,buf:d.buffer},[d.buffer]);}catch(err){postMessage({id,err:String(err)})}}`;
			pxWorker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
			pxWorker.onmessage = (e) => {
				const j = pxJobs.get(e.data.id);
				pxJobs.delete(e.data.id);
				if (e.data.err) j.rej(new Error(e.data.err));
				else j.res({ width: e.data.w, height: e.data.h, data: new Uint8ClampedArray(e.data.buf) });
			};
		}
		const id = ++pxSeq;
		return new Promise((res, rej) => {
			pxJobs.set(id, { res, rej });
			pxWorker.postMessage({ id, blob });
		});
	};
	const canvasPixels = (im) => {
		const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }).getContext('2d', { willReadFrequently: true });
		c.drawImage(im, 0, 0);
		return c.getImageData(0, 0, im.width, im.height).data;
	};
	// -> { width, height, data (RGBA bytes as stored), texSrc (pre-flipped bitmap, or the <img> as a fallback) }
	const bmpPair = (src, soft = false) =>
		fetch(src)
			.then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src))))
			.then((b) =>
				Promise.all([
					workerPixels(b).catch(() => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then((bm) => ({ width: bm.width, height: bm.height, data: canvasPixels(bm) }))),
					createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' })
				])
			)
			.then(([px, tex]) => ({ ...px, texSrc: tex, flipped: true }))
			.catch(() =>
				imgP(src, soft).then((im) => (im ? { width: im.width, height: im.height, data: canvasPixels(im), texSrc: im, flipped: false } : null))
			);
	const texFrom = (im) => {
		const t = new THREE.Texture(im?.texSrc || undefined);
		if (im?.flipped) t.flipY = false;
		return t;
	};
	const wavesP = imgP('/geo/waves.png', true);
	const geo = await fetch('/geo/geo.json', { cache: 'no-cache' }).then((r) => r.json());
	const ver = geo.meta.v ? `?v=${geo.meta.v}` : '';
	const luP = geo.meta.landuse ? bmpPair('/geo/landuse.png' + ver, true) : Promise.resolve(null);
	let builtRes;
	const built = new Promise((r) => (builtRes = r)); // async loaders wait for the whole scene graph to exist
	let bldDone = null;
	const bldP = geo.meta.buildings ? fetch('/geo/buildings.bin' + ver).then((r) => r.arrayBuffer()) : null;
	onProgress(0.25);
	const img = await bmpPair('/geo/terrain.png' + ver);
	onProgress(0.6);
	const M = geo.meta;
	const KW = M.km[0], KH = M.km[1];
	const BOT = 13, EXD = 22; // model base depth, bathymetry exaggeration
	const luImg = await luP;
	let luPx = null; // read back once, used by the town lights and the model layer
	const luPixels = () => {
		if (luPx) return luPx;
		return (luPx = luImg.data);
	};
	const wavesImg = await wavesP;
	__yt = performance.now();
	const proj = projection(M);
	const COMMON = glsl(mobile ? 3 : 5);

	// daylight look (default); ?look=kino or ?look=none shows the previous one
	const dayLook = ['kino', 'none'].includes(new URLSearchParams(location.search).get('look')) ? 0 : 1;
	// ---------- coordinates ----------
	const px = img.data;
	const heightUV = (u, v) => {
		const x = Math.min(img.width - 1, Math.max(0, Math.round(u * (img.width - 1))));
		const y = Math.min(img.height - 1, Math.max(0, Math.round(v * (img.height - 1))));
		const i = (y * img.width + x) * 4;
		return px[i + 2] > 127 ? (px[i] / 255) * (M.landMax / 1000) * EX : 0;
	};
	const waterAt = (x, z) => {
		const u = x / KW + 0.5, v = z / KH + 0.5;
		if (u < 0 || u > 1 || v < 0 || v > 1) return false;
		const i = (Math.round(v * (img.height - 1)) * img.width + Math.round(u * (img.width - 1))) * 4;
		return px[i + 2] < 110;
	};
	// bilinear land height matching the terrain mesh (R*land), in world units
	const heightLin = (u, v) => {
		const fx = Math.min(img.width - 1.001, Math.max(0, u * (img.width - 1))), fy = Math.min(img.height - 1.001, Math.max(0, v * (img.height - 1)));
		const x = Math.floor(fx), y = Math.floor(fy), ax = fx - x, ay = fy - y;
		const h = (xx, yy) => {
			const i = (yy * img.width + xx) * 4;
			const land = Math.min(1, Math.max(0, (px[i + 2] / 255 - 0.3) / 0.3));
			return (px[i] / 255) * (M.landMax / 1000) * EX * land * land * (3 - 2 * land);
		};
		return (h(x, y) * (1 - ax) + h(x + 1, y) * ax) * (1 - ay) + (h(x, y + 1) * (1 - ax) + h(x + 1, y + 1) * ax) * ay;
	};
	const world = (lat, lon, lift = 0) => {
		const [u, v] = proj.uv(lat, lon);
		return new THREE.Vector3((u - 0.5) * KW, heightUV(u, v) + lift, (v - 0.5) * KH);
	};
	const toLatLon = (p) => proj.latlon(p.x / KW + 0.5, p.z / KH + 0.5);
	const A = world(...ANCHOR);
	A.y = 0;

	// ---------- renderer ----------
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
	renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
	renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
	// prod: no synchronous shader-log reads (they stall the main thread on every program link)
	renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
	// lay a PlaneGeometry flat (same as rotateX(-PI/2)) with a typed-array loop: rotateX on the 350k-vertex
	// terrain went through Vector3/Matrix4 per vertex and cost ~0.5 s of main thread on a desktop
	const flat = (g) => {
		const p = g.attributes.position.array, n = g.attributes.normal.array;
		for (let i = 0; i < p.length; i += 3) {
			const y = p[i + 1];
			p[i + 1] = p[i + 2];
			p[i + 2] = -y;
			const ny = n[i + 1];
			n[i + 1] = n[i + 2];
			n[i + 2] = -ny;
		}
		return g;
	};
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 4000);
	const target = new THREE.Vector3();

	const U = {
		uTime: { value: 0 },
		uSun: { value: new THREE.Vector3() },
		uSunElev: { value: reduce ? SUN_HOME : -0.12 },
		uDL: { value: 0 },
		uAO: { value: null },
		uTarget: { value: target },
		uCloudAmt: { value: 0.72 },
		uFogScale: { value: mobile ? 0.6 : 1 },
		uRibbon: { value: reduce ? 1 : 0 },
		uOutl: { value: 1 },
		uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
		uHoleK: { value: 0 },
		uTileMap: { value: null },
		uTileRect: { value: new THREE.Vector4() },
		uFocus: { value: new THREE.Vector3() },
		uFocusAmt: { value: 0 },
		uDio: { value: reduce ? 1 : 0 },
		uSunAz: { value: SUN_AZ0 },
		uMoon: { value: new THREE.Vector3(-0.86, 0.2, 0.47).normalize() },
		uBox: { value: new THREE.Vector2(KW / 2, KH / 2) },
		uRose: { value: new THREE.Vector3() },
		uRip: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 1)) },
		uCursor: { value: new THREE.Vector4(0, 0, 1, 0) },
		uShadowMap: { value: null },
		uShadowMat: { value: new THREE.Matrix4() },
		uShadowK: { value: 0 }
	};
	const setSun = () => {
		const e = U.uSunElev.value;
		const az = U.uSunAz.value;
		U.uSun.value.set(Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)).normalize();
	};
	setSun();
	{
		const r = world(43.55, 28.74);
		U.uRose.value.set(r.x, r.z, 8.5);
	}

	// sky
	const skyMesh = new THREE.Mesh(
		new THREE.SphereGeometry(1900, 32, 16),
		new THREE.ShaderMaterial({
			side: THREE.BackSide,
			depthWrite: false,
			uniforms: U,
			vertexShader: `varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.9999; }`,
			fragmentShader:
				COMMON +
				`varying vec3 vD;
        void main(){ vec3 d0=normalize(vD); vec3 d=d0; d.y=max(d.y,-.02); vec3 c=sky(d);
          if(d0.y<0.){ // the model floats above a sea of clouds
            float dn=-d0.y; vec2 cp=d0.xz/(dn+.04)*2.2+vec2(uTime*.01,uTime*.004);
            float cd=fbm(cp)*.7+fbm(cp*2.7+3.)*.3; float puff=smoothstep(.32,.75,cd);
            float day=smoothstep(-.10,.25,uSunElev), nm=1.-smoothstep(-.10,.02,uSunElev);
            float toward=pow(max(dot(normalize(d0.xz),normalize(uSun.xz)),0.),3.);
            vec3 top=mix(vec3(.05,.06,.10),vec3(.78,.80,.86),day)+sunColor()*(.35+.6*toward)*(.4+.6*puff);
            top+=vec3(.10,.13,.22)*nm; // moonlit
            vec3 gap=mix(vec3(.01,.015,.03),vec3(.22,.30,.42),day);
            vec3 sea=mix(gap,top,puff)*(.75+.25*cd);
            float hz=smoothstep(0.,.22,dn);
            c=mix(c, mix(c,sea,hz), uDio);
          }
          if(d0.y>0.){ // high cirrus streaks, lit by the low sun
            vec2 cp=d0.xz/(d0.y+.12)*1.6+vec2(uTime*.004,0.);
            float ci=fbm(vec2(cp.x*.7+cp.y*.4,cp.y*3.2))*fbm(cp*2.3+7.);
            ci=smoothstep(.18,.42,ci)*smoothstep(0.,.25,d0.y)*(1.-smoothstep(.55,.95,d0.y))*smoothstep(-.16,-.02,uSunElev);
            float fwd=pow(max(dot(normalize(d0.xz),normalize(uSun.xz)),0.),2.);
            vec3 ctint=mix(vec3(.9,.92,1.)*.55, vec3(1.25,.55,.42), (1.-smoothstep(.05,.35,uSunElev)))*(.35+.9*fwd);
            c=mix(c, c*.7+ctint*smoothstep(-.12,.02,uSunElev), ci*.55);
            // milky way at night
            vec3 mwN=normalize(vec3(.45,.55,-.7)); float band=exp(-pow(dot(d0,mwN)/.17,2.));
            float mw=band*(.4+.9*fbm(d0.xz/(d0.y+.3)*9.))*nightAmt()*uDio;
            c+=vec3(.45,.5,.68)*mw*.16;
            // warm corona around the sun
            float sd=max(dot(d0,uSun),0.); c+=vec3(1.,.6,.32)*pow(sd,40.)*.12*smoothstep(-.08,.05,uSunElev);
          }
          c+=starsMoon(d0);
          { // horizon mist band
            vec3 hzc=sky(normalize(vec3(d0.x,.02,d0.z)));
            c=mix(c,hzc*1.05,exp(-abs(d0.y)*22.)*.75*uDio*(1.-smoothstep(10.,60.,cameraPosition.y))); }
          gl_FragColor=vec4(tone(c),1.); }`
		})
	);
	scene.add(skyMesh);

	// terrain
	const tex = texFrom(img);
	tex.generateMipmaps = false;
	tex.minFilter = tex.magFilter = THREE.LinearFilter;
	tex.needsUpdate = true;
	Object.assign(U, {
		uMap: { value: tex },
		uTexel: { value: new THREE.Vector2(1 / M.size[0], 1 / M.size[1]) },
		uKM: { value: new THREE.Vector2(KW, KH) },
		uLand: { value: (M.landMax / 1000) * EX }
	});
	const luTex = texFrom(luImg);
	if (luImg) {
		luTex.minFilter = THREE.LinearMipmapLinearFilter;
		luTex.magFilter = THREE.LinearFilter;
		luTex.anisotropy = 4;
		luTex.needsUpdate = true;
	}
	U.uLU = { value: luTex };
	U.uHasLU = { value: luImg ? 1 : 0 };
	// terrain: detailed mesh over the bbox + a low-res skirt that continues the edge outward to the horizon
	const terrainMat = (skirt) =>
		new THREE.ShaderMaterial({
			uniforms: U,
			alphaToCoverage: true,
			defines: { ...(skirt ? { SKIRT: 1 } : {}), SH_STEPS: mobile || skirt ? 0 : 12 },
			vertexShader: `uniform sampler2D uMap; uniform float uLand, uDio; uniform vec2 uKM; varying vec2 vUv; varying vec3 vW;
        void main(){ vec4 w0=modelMatrix*vec4(position,1.); vec2 uv=vec2(w0.x/uKM.x+.5, .5-w0.z/uKM.y); vUv=uv;
          vec4 t=texture2D(uMap,clamp(uv,0.,1.)); float land=smoothstep(.3,.6,t.b);
          float ed=mix(smoothstep(0.,.06,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))),1.,uDio);
          #ifdef SKIRT
            ed=0.;
          #endif
          vec3 p=position; p.y=t.r*uLand*ed*land+.06;
          vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
			fragmentShader:
				COMMON +
				`uniform sampler2D uMap, uLU; uniform vec2 uTexel,uKM; uniform float uLand, uHasLU, uHoleK; uniform vec4 uHole; varying vec2 vUv; varying vec3 vW;
        void main(){
          float rim=0.;
          #ifdef SKIRT
            if(vUv.x>0.002&&vUv.x<.998&&vUv.y>0.002&&vUv.y<.998) discard;
            rim=dioCut(vW); if(rim<0.) discard;
          #endif
          vec2 uv=clamp(vUv,0.,1.);
          #ifdef SKIRT
          { // continue the coast beyond the data: Turkey to the south-east, Romania to the north-north-east
            float w=fbm(vUv*vec2(7.,11.))-.5;
            if(vUv.y>1.){ float k=vUv.y-1.; uv.x=clamp(vUv.x-k*1.3+w*k*.9,0.,1.); }
            if(vUv.y<0.){ float k=-vUv.y; uv.x=clamp(vUv.x-k*1.0+w*k*.9,0.,1.); }
          }
          #endif
          vec4 t=texture2D(uMap,uv); float aw=max(fwidth(t.b),1e-3); float cov=smoothstep(.5-aw,.5+aw,t.b); if(cov<.01) discard;
          #ifndef SKIRT
            if(uHoleK>.5 && vW.x>uHole.x && vW.z>uHole.y && vW.x<uHole.z && vW.z<uHole.w) discard; // detailed tile on top
          #endif
          float camD=length(vW-cameraPosition);
          float near=1.-smoothstep(25.,90.,camD);
          float hE=texture2D(uMap,uv+vec2(uTexel.x,0)).r, hW=texture2D(uMap,uv-vec2(uTexel.x,0)).r;
          float hN=texture2D(uMap,uv+vec2(0,uTexel.y)).r, hS=texture2D(uMap,uv-vec2(0,uTexel.y)).r;
          float dx=(hE-hW)*uLand/(2.*uTexel.x*uKM.x), dz=(hS-hN)*uLand/(2.*uTexel.y*uKM.y);
          float ed=mix(smoothstep(0.,.06,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))),1.,uDio);
          vec3 n=normalize(vec3(-dx*ed,1.,-dz*ed));
          float hm=t.r*1100.*ed;
          float vary=fbm(vW.xz*.35)*.5+mix(.5,fbm(vW.xz*2.2),near)*.5;
          vec3 sand=vec3(.40,.34,.24), olive=vec3(.12,.15,.09), forest=vec3(.08,.11,.07), ridge=vec3(.31,.29,.25);
          vec3 base=mix(sand,olive,smoothstep(1.,22.,hm+vary*14.+(1.-ed)*30.));
          base=mix(base,forest,smoothstep(.45,.7,vary)*smoothstep(30.,120.,hm));
          base=mix(base,ridge,smoothstep(240.,520.,hm));
          base*=.85+.3*vary;
          { vec3 dg=mix(vec3(.42,.38,.23),vec3(.27,.31,.16),smoothstep(.3,.7,vary)); dg=mix(dg,vec3(.13,.21,.10),smoothstep(.42,.68,vary)*smoothstep(20.,110.,hm));
            dg=mix(dg,vec3(.44,.42,.33),smoothstep(300.,620.,hm)); base=mix(base,dg*(.85+.3*vary),uDL); }
          vec3 lu=vec3(0.);
          #ifndef SKIRT
          lu=texture2D(uLU,uv).rgb*uHasLU;
          #endif
          float wet=(1.-smoothstep(.5,.56,t.b))*near;
          base*=1.-wet*.35;
          // beaches: bright sand ribbon
          base=mix(base,vec3(.78,.66,.48),smoothstep(.45,.8,lu.g)*.75);
          // built-up: pale limestone with a faint block grain when close
          float blocks=noise(vW.xz*26.)*near;
          vec3 town=vec3(.50,.45,.39)*(.85+.3*blocks);
          base=mix(base,town,smoothstep(.2,.7,lu.r)*min(.26,mix(.04,.1,near)*(1.+3.*smoothstep(.4,.6,lu.b))));
          float sh=1.;
          #if SH_STEPS > 0
          { float lxz=max(length(uSun.xz),1e-3); vec2 dUV=vec2(uSun.x/uKM.x,-uSun.z/uKM.y)/lxz; float slope=uSun.y/lxz;
            float h0=vW.y; float st=.3;
            for(int i=0;i<SH_STEPS;i++){ vec2 q=uv+dUV*st; vec4 tq=texture2D(uMap,q);
              float hq=tq.r*uLand*smoothstep(.3,.6,tq.b); sh=min(sh,clamp((h0+slope*st-hq)*3.+1.,0.,1.)); st*=1.42; }
          }
          #endif
          float lit=max(dot(n,uSun),0.)*cloudShadow(vW)*mix(.25,1.,sh);
          vec3 c=base*(ambColor(n.y)*1.35+sunColor()*lit*1.15+vec3(.09,.12,.2)*max(dot(n,uMoon),0.)*nightAmt()*uDio);
          float cl=hm/50.; float fw=max(fwidth(cl),1e-4); float f=abs(fract(cl-.5)-.5)/fw;
          float clFade=(1.-smoothstep(.25,.6,fw))*smoothstep(8.,30.,hm);
          c=mix(c, c*1.35+vec3(.02,.018,.012), (1.-min(f,1.))*.32*clFade);
          { float ng=1.-smoothstep(-.07,.03,uSunElev);
            float grain=noise(vW.xz*38.)*noise(vW.xz*11.+3.);
            c+=vec3(1.,.62,.32)*smoothstep(.2,.7,lu.r)*(.06+1.4*grain*grain)*ng*mix(.12,1.,smoothstep(.4,.6,lu.b))*mix(1.,.3,near);
            c+=vec3(1.,.58,.28)*smoothstep(.1,.75,lu.b)*.07*ng*(1.-near*.7); }
          { // town boundaries: soft warm fill + crisp glowing outline
            float fb=max(fwidth(lu.b),1e-4);
            float edge=1.-smoothstep(fb*.6,fb*1.8,abs(lu.b-.5));
            float glow=exp(-abs(lu.b-.5)/(fb*5.))*.35;
            float inside=smoothstep(.45,.6,lu.b);
            c=mix(c,c*1.18+vec3(.035,.025,.01),inside*.6*smoothstep(-.07,.03,uSunElev));
            }
          c+=vec3(1.4,.8,.45)*rim*2.;
          c+=cursorLight(vW)*(.6+.4*base*3.);
          gl_FragColor=vec4(tone(fogged(c,vW,.0029)),cov);
        }`
		});
	const tg = flat(new THREE.PlaneGeometry(KW, KH, mobile ? 300 : 480, mobile ? 450 : 720));
	scene.add(new THREE.Mesh(tg, terrainMat(false)));
	const sg = flat(new THREE.PlaneGeometry(KW * 9, KH * 9, 90, 90));
	const skirt = new THREE.Mesh(sg, terrainMat(true));
	skirt.position.y = -0.01;
	scene.add(skirt);

	// tileable wave texture: slopes of a sum of integer-wavenumber waves around the wind direction (+ slope² for LEAN)
	{
		// baked by the sum-of-waves generator (bytes identical to the old runtime version); fallback computes it
		let data, N = 256;
		if (wavesImg) {
			const c = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
			c.drawImage(wavesImg, 0, 0);
			data = new Uint8Array(c.getImageData(0, 0, N, N).data.buffer);
		} else {
			const sx = new Float32Array(N * N), sy = new Float32Array(N * N);
			let rnd = 17;
			const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
			const waves = [];
			for (let k = 0; k < 70; k++) {
				const mag = 2 + Math.floor(Math.pow(rand(), 1.6) * 30);
				const ang = -0.65 + (rand() - 0.5) * 2.4 + (rand() < 0.15 ? Math.PI * (rand() - 0.5) : 0);
				const kx = Math.round(Math.cos(ang) * mag), ky = Math.round(Math.sin(ang) * mag);
				if (!kx && !ky) continue;
				const kk = Math.hypot(kx, ky);
				waves.push([kx, ky, Math.pow(kk, -1.75) * (0.6 + rand() * 0.8), rand() * Math.PI * 2]);
			}
			for (let y = 0; y < N; y++)
				for (let x = 0; x < N; x++) {
					let gx = 0, gy = 0;
					for (const [kx, ky, a, ph] of waves) {
						const t = ((kx * x + ky * y) / N) * Math.PI * 2 + ph;
						// sharpened (trochoid-ish) crest: derivative of sin + 0.25 sin(2t)
						const d = Math.cos(t) + 0.5 * Math.cos(2 * t) * 0.25 * 2;
						gx += a * kx * d;
						gy += a * ky * d;
					}
					sx[y * N + x] = gx;
					sy[y * N + x] = gy;
				}
			let rms = 0;
			for (let i = 0; i < N * N; i++) rms += sx[i] * sx[i] + sy[i] * sy[i];
			rms = Math.sqrt(rms / (N * N) / 2);
			const SM = 3;
			data = new Uint8Array(N * N * 4);
			for (let i = 0; i < N * N; i++) {
				const a = Math.max(-SM, Math.min(SM, sx[i] / rms)), b = Math.max(-SM, Math.min(SM, sy[i] / rms));
				data[i * 4] = Math.round((a / SM * 0.5 + 0.5) * 255);
				data[i * 4 + 1] = Math.round((b / SM * 0.5 + 0.5) * 255);
				data[i * 4 + 2] = Math.round(((a * a + b * b) / (SM * SM * 2)) * 255);
				data[i * 4 + 3] = 255;
			}
		}
		const wn = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
		wn.wrapS = wn.wrapT = THREE.RepeatWrapping;
		wn.minFilter = THREE.LinearMipmapLinearFilter;
		wn.magFilter = THREE.LinearFilter;
		wn.generateMipmaps = true;
		wn.anisotropy = renderer.capabilities.getMaxAnisotropy();
		wn.needsUpdate = true;
		U.uWN = { value: wn };
	}

	await yieldT();
	// water
	const wg = new THREE.PlaneGeometry(3600, 3600, 1, 1);
	wg.rotateX(-Math.PI / 2);
	scene.add(
		new THREE.Mesh(
			wg,
			new THREE.ShaderMaterial({
				uniforms: U,
				vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
				fragmentShader:
					COMMON +
					`uniform sampler2D uMap, uTileMap; uniform vec2 uKM; uniform vec3 uRose; uniform vec4 uRip[8], uLH[4], uTileRect, uHole; uniform float uHoleK; varying vec3 vW;
        vec2 grad(vec2 p){ float e=.05, a=0., b=0., amp=1., fr=1.;
          for(int i=0;i<4;i++){ vec2 q=p*fr+vec2(uTime*.35*fr,uTime*.22);
            a+=(noise(q+vec2(e,0))-noise(q-vec2(e,0)))*amp; b+=(noise(q+vec2(0,e))-noise(q-vec2(0,e)))*amp; amp*=.55; fr*=2.1; }
          return vec2(a,b)/(2.*e); }
        void main(){
          float rim=dioCut(vW); if(rim<0.) discard;
          vec2 uv=vec2(vW.x/uKM.x+.5, .5-vW.z/uKM.y);
          float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
          float ef=smoothstep(0.,.1,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
          float depth=mix(1.,texture2D(uMap,clamp(uv,0.,1.)).g,inside*ef);
          float hw=0., tl5=0., depth0=depth;
          if(uHoleK>.5){ // detailed tile: shallows and surf follow the real shoreline, not the coarse one
            vec2 tu=(vW.xz-uTileRect.xy)/(uTileRect.zw-uTileRect.xy);
            vec2 hm=min(vW.xz-uHole.xy,uHole.zw-vW.xz);
            hw=smoothstep(0.,.25,min(hm.x,hm.y));
            float tl=texture2D(uTileMap,vec2(tu.x,1.-tu.y),4.).a;
            tl5=texture2D(uTileMap,vec2(tu.x,1.-tu.y),5.).a;
            float near=smoothstep(.4,.95,tl);                  // blurred land coverage = closeness to the real shore
            depth=mix(depth,mix(max(depth,.16),.03,near),hw);
          }
          vec3 V=vW-cameraPosition; float dist=length(V); vec3 vd=V/dist;
          float far=smoothstep(15.,120.,dist);
          // ocean normals from a mip-mapped, tileable wave texture (LEAN mapping): three layers at different
          // scales/directions. Mips average the slopes away at distance and the stored slope² turns that lost
          // detail into roughness — no aliasing, no grid, and the highlight widens into a natural glitter path.
          vec2 g=vec2(0.); float rough=.0005; float caps=0.; float ripGlow=0.;
          { vec2 P=vW.xz;
            mat2 r1=mat2(.8,.6,-.6,.8), r2=mat2(.28,-.96,.96,.28);
            const float SM=3.;
            // layers travel toward the shore at different speeds and cross each other, so the pattern keeps
            // re-forming like a real chop instead of one picture sliding (speeds exaggerated for map scale)
            vec4 tA=hexWN(r1*P/.38 + vec2(.16,.05)*uTime, 3.1);
            vec4 tA2=hexWN(r1*P/.31 + vec2(-.04,.13)*uTime, 8.2);
            vec4 tB=hexWN(r2*P/1.35 + vec2(-.07,.06)*uTime, 1.7);
            vec4 tC=hexWN(P/.11 + vec2(.32,-.22)*uTime, 5.3);
            tA=vec4((tA.rg+tA2.rg)*.7071, (tA.b+tA2.b)*.5, 1.);
            vec2 mA=tA.rg*SM, mB=tB.rg*SM, mC=tC.rg*SM;
            float vA=max(tA.b*SM*SM*2.-dot(mA,mA),0.), vB=max(tB.b*SM*SM*2.-dot(mB,mB),0.), vC=max(tC.b*SM*SM*2.-dot(mC,mC),0.);
            // the sea is never uniform: wind gusts roughen drifting patches, calm slicks streak along the wind
            vec2 wq=mat2(.8,-.6,.6,.8)*P;
            float gust=noise(P*.09+vec2(uTime*.012,-uTime*.008))*.65+noise(P*.27-vec2(uTime*.02,0.))*.35;
            float slick=smoothstep(.62,.8,noise(vec2(wq.x*.05,wq.y*.5)+vec2(0.,uTime*.01)));
            float wind=mix(.35,1.55,smoothstep(.25,.8,gust))*(1.-.75*slick);
            float wA=.055*wind, wB=.06*mix(1.,wind,.5), wC=.035*wind;
            g=transpose(r1)*mA*wA + transpose(r2)*mB*wB + mC*wC;
            rough+=wA*wA*vA+wB*wB*vB+wC*wC*vC; }
          vec3 n=normalize(vec3(-g.x,1.,-g.y));
          vec3 r=reflect(vd,n); r.y=abs(r.y);
          float fres=.02+.98*pow(1.-max(dot(-vd,n),0.),5.);
          float day=smoothstep(-.10,.25,uSunElev);
          float sh=cloudShadow(vW);
          vec3 shallow=mix(vec3(.03,.08,.09),vec3(.10,.30,.30),day), deep=mix(vec3(.008,.02,.03),vec3(.02,.08,.12),day);
          vec3 body=mix(shallow,deep,smoothstep(0.,.55,depth))*(.55+.45*sh);
          float shoreW=smoothstep(.075,.008,depth0)*.72*inside*ef;
          if(uHoleK>.5){ vec2 tw=(vW.xz-uTileRect.xy)/(uTileRect.zw-uTileRect.xy); tw.y=1.-tw.y;
            float wide=max(smoothstep(.0,.55,texture2D(uTileMap,tw,7.).a)*.8, smoothstep(.0,.5,texture2D(uTileMap,tw,8.).a)*.5);
            shoreW=max(shoreW,max(wide,smoothstep(.0,.9,tl5))*hw); }
          { float patchy=noise(vW.xz*1.1+3.)*.6+noise(vW.xz*4.)*.4;   // sand bars and weed beds seen through clear water
            vec3 dw=mix(vec3(.03,.27,.44),vec3(.07,.62,.70),shoreW*(.75+.5*patchy)); dw=mix(dw,vec3(.42,1.25,1.12),shoreW*shoreW*shoreW*.85);
            body=mix(body,dw*(.7+.3*sh)*(.9+.2*patchy),uDL); }
          float nm=nightAmt();
          body+=vec3(.010,.022,.035)*nm;
          // shoreline: turquoise shallows, caustics, rolling surf (close range only)
          float lm=texture2D(uMap,clamp(uv,0.,1.)).b*inside; lm=mix(lm,tl5,hw); float sh0=clamp(lm/.5,0.,1.);
          float nearW=1.-smoothstep(12.,60.,dist);
          float shw=smoothstep(.12,.0,depth)*inside*ef;
          body=mix(body,mix(mix(vec3(.04,.14,.15),vec3(.16,.52,.50),day),vec3(.50,1.32,1.15),uDL),shw*(.35+.45*sh0));
          { vec2 cq=vW.xz*55.+uTime*.6; float ca=pow(1.-abs(noise(cq)-noise(cq*1.7+3.1)),8.);
            body+=vec3(.5,.8,.7)*ca*shw*sh0*day*nearW*.35; }
          vec3 c=mix(body,(sky(r)+starsMoon(r)*.8)*(.7+.3*sh),fres*mix(.9,.62,uDL));
          { float k=(1.-sh0)*4.; float br=noise(vW.xz*18.+uTime*.2);
            float wave=smoothstep(.86,1.,sin(k*6.2832+uTime*1.6+br*2.5))*smoothstep(.55,.8,sh0)*(1.-smoothstep(.9,.97,sh0))*step(.45,br);
            float edge=smoothstep(.86,.97,sh0)*(.6+.4*br);
            float foam=(wave*.55*(.4+.6*br)+edge)*nearW*inside;
            c=mix(c,vec3(.92,.95,.94)*(.35+.75*day)*(1.-.6*nm),clamp(foam,0.,1.)*.85); }
          // moon path
          float mp=pow(max(dot(r,uMoon),0.),clamp(.6/(rough*2.2),18.,500.))*clamp(.6/(rough*2.2)/150.,.4,2.);
          c+=vec3(.75,.82,.95)*mp*nm*uDio*1.1;
          // lighthouse lanterns reflected as long shimmering columns; brighter as the beam swings past
          for(int i=0;i<4;i++){ vec3 L=normalize(uLH[i].xyz-vW); float ld=length(uLH[i].xyz-vW);
            float sp=pow(max(dot(r,L),0.),clamp(.5/(rough*2.2),20.,400.));
            c+=vec3(1.,.85,.6)*sp*(.15+1.2*uLH[i].w)*nm*smoothstep(1.,12.,ld)*exp(-ld*.04)*.8; }
          // bathymetric isolines every 20 m (shelf) — chart detail
          { float dm=depth*depth*1500.; float lv=dm/20.; float fw=max(fwidth(lv),1e-4);
            float ln=1.-min(abs(fract(lv-.5)-.5)/fw,1.);
            float fade=inside*ef*(1.-smoothstep(.4,.8,fw))*smoothstep(4.,12.,dm)*smoothstep(25.,90.,dist);
            c=mix(c,c+vec3(.10,.14,.15)*(.4+.6*smoothstep(-.1,.4,uSunElev))+vec3(.06,.07,.09)*nm,ln*fade*.55); }
          // compass rose engraved on the open sea
          { vec2 q=(vW.xz-uRose.xy)/uRose.z; float rr=length(q);
            if(rr<1.3){ float aa=atan(q.x,-q.y); float px=fwidth(rr)*1.2;
              float ring=1.-smoothstep(0.,px,abs(rr-.86)); ring+=1.-smoothstep(0.,px,abs(rr-.93));
              float seg=3.14159/18.;
              float tick=step(.93,rr)*step(rr,1.0)*(1.-smoothstep(0.,.012,abs(fract(aa/seg+.5)-.5)*seg*rr));
              float star=0., shade=0.;
              for(int k=0;k<8;k++){ float ang=float(k)*.785398; vec2 dir=vec2(sin(ang),-cos(ang)); vec2 pp=vec2(-dir.y,dir.x);
                bool card=(k==0||k==2||k==4||k==6);
                float L=(k==0)?1.15:(card?.9:.55); float W=card?.11:.07;
                float u=dot(q,dir), v=dot(q,pp); float inS=step(0.,u)*step(u,L)*step(abs(v),W*(1.-u/L));
                star=max(star,inS); shade=max(shade,inS*step(0.,v)); }
              vec3 gold=vec3(.95,.74,.42);
              float vis=(.35+.65*nm)*.9*(1.-smoothstep(.6,1.6,fwidth(rr)*60.));
              c=mix(c,gold*(.35+.65*shade)*(.6+.8*nm),star*.38*vis);
              c+=gold*(ring*.35+tick*.3)*vis; } }
          float ex=clamp(1./(rough*2.2),24.,900.);
          float s=pow(max(dot(r,uSun),0.),ex)*smoothstep(-.06,.03,uSunElev)*sh*clamp(ex/260.,.35,2.2);
          c+=vec3(1.5,.9,.55)*s;

          c=mix(c,vec3(.9,.94,.95)*(.3+.7*day)+vec3(.05,.06,.1)*nm,clamp(caps,0.,1.)*.5*(1.-nm*.7));
          c+=cursorLight(vW)*1.4;
          c+=vec3(1.4,.8,.45)*rim*2.;
          gl_FragColor=vec4(tone(fogged(c,vW,.0032)),1.);
        }`
			})
		)
	);

	await yieldT();
	// ---------- diorama: cut walls (soil strata / water column / seabed) + base ----------
	const wallMat = new THREE.ShaderMaterial({
		uniforms: { ...U, uBot: { value: BOT }, uExd: { value: EXD } },
		vertexShader: `uniform sampler2D uMap; uniform float uLand, uBot, uDio; uniform vec2 uKM; attribute float top;
        varying vec2 vUv; varying vec3 vW; varying vec3 vN;
        void main(){ vec2 uv=clamp(vec2(position.x/uKM.x+.5,.5-position.z/uKM.y),.0006,.9994); vUv=uv;
          vec4 t=texture2D(uMap,uv); float land=smoothstep(.3,.6,t.b);
          vec3 p=position; p.y = top>.5 ? max(t.r*uLand*land+.06*land,0.) : -uBot*uDio;
          vN=normal; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader:
			COMMON +
			`uniform sampler2D uMap; uniform float uLand, uBot, uExd; varying vec2 vUv; varying vec3 vW; varying vec3 vN;
        void main(){
          vec4 t=texture2D(uMap,vUv); float land=smoothstep(.3,.6,t.b);
          float surf=max(t.r*uLand*land+.06*land,0.);
          float bed= land>.5 ? 0. : max(-t.g*t.g*1.5*uExd, -uBot*.62);
          float y=vW.y; float along=vW.x+vW.z;
          vec3 n=normalize(vN);
          float lit=max(dot(n,uSun),0.)*.9+.1;
          float day=smoothstep(-.10,.25,uSunElev);
          vec3 c;
          float wob=noise(vec2(along*.35,y*.8))*.35+noise(vec2(along*2.,y*3.))*.12;
          if(y<0. && y>bed && land<.5){
            // water column: glassy teal fading to ink with drifting light shafts
            float k=clamp(-y/max(-bed,.01),0.,1.);
            vec3 top=mix(vec3(.05,.20,.22),vec3(.16,.46,.46),day), deep=mix(vec3(.01,.03,.05),vec3(.02,.10,.14),day);
            c=mix(top,deep,pow(k,.7));
            float shaft=pow(noise(vec2(along*.08+uTime*.03,y*.15)),2.)*(1.-k)*.35;
            c+=vec3(.25,.45,.42)*shaft*(.3+.7*day);
            c+=vec3(.5,.8,.8)*exp(y*60.)*.35; // meniscus
          } else {
            // ground strata
            float d=surf-y; float b=y+wob;
            vec3 soil=vec3(.16,.11,.07), clay=vec3(.36,.24,.15), lime=vec3(.55,.48,.38), rock=vec3(.22,.20,.19), sand=vec3(.62,.52,.36);
            float band=fract(b*.55);
            c=mix(lime,clay,smoothstep(.2,.35,band)*(1.-smoothstep(.62,.7,band)));
            c=mix(c,rock,smoothstep(-4.,-9.,y));
            c*=.82+.36*noise(vec2(along*3.,y*14.));
            if(land<.5) c=mix(c,sand,smoothstep(.25,0.,bed-y+.25)*step(y,bed));
            c=mix(c,soil,smoothstep(.22,.05,d)*land);
            c=mix(c,vec3(.12,.16,.08),smoothstep(.06,0.,d)*land);
          }
          c*= ambColor(.4)*2.2+sunColor()*lit*.9;
          c*= mix(.3,1.,smoothstep(-uBot,-uBot+5.,y)); // contact darkening near the base
          float gild=exp(-abs(y-max(surf,0.))*28.)*.5+exp(-abs(y+uBot)*40.)*.6;
          c+=vec3(1.,.74,.42)*gild*(.4+.6*(1.-day));
          gl_FragColor=vec4(tone(fogged(c,vW,.0029)),1.);
        }`
	});
	const walls = new THREE.Group();
	{
		const hx = KW / 2, hz = KH / 2;
		const edges = [
			[[-hx, -hz], [hx, -hz], [0, 0, -1]],
			[[hx, -hz], [hx, hz], [1, 0, 0]],
			[[hx, hz], [-hx, hz], [0, 0, 1]],
			[[-hx, hz], [-hx, -hz], [-1, 0, 0]]
		];
		for (const [[x0, z0], [x1, z1], nrm] of edges) {
			const N = Math.round(Math.hypot(x1 - x0, z1 - z0) * (mobile ? 2.5 : 5));
			const pos = [], topA = [], nor = [], idx = [];
			for (let i = 0; i <= N; i++) {
				const k = i / N, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
				pos.push(x, 0, z, x, 0, z);
				topA.push(1, 0);
				nor.push(...nrm, ...nrm);
				if (i < N) {
					const a = i * 2;
					idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
				}
			}
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
			g.setAttribute('top', new THREE.Float32BufferAttribute(topA, 1));
			g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
			g.setIndex(idx);
			const m = new THREE.Mesh(g, wallMat);
			m.frustumCulled = false;
			wallMat.side = THREE.DoubleSide;
			walls.add(m);
		}
		const base = new THREE.Mesh(
			new THREE.PlaneGeometry(KW, KH).rotateX(Math.PI / 2),
			new THREE.MeshBasicMaterial({ color: 0x05080a })
		);
		base.position.y = -BOT;
		walls.add(base);
	}
	const floor = new THREE.Mesh(
		new THREE.PlaneGeometry(KW * 4, KH * 4).rotateX(-Math.PI / 2),
		new THREE.ShaderMaterial({
			uniforms: U,
			transparent: true,
			depthWrite: false,
			vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
			fragmentShader:
				COMMON +
				`varying vec3 vW;
        void main(){ vec2 q=abs(vW.xz)-uBox; float o=length(max(q,0.))+min(max(q.x,q.y),0.);
          float shadow=1.-smoothstep(-20.,60.,o);
          float glow=exp(-max(o,0.)/90.)*(1.-smoothstep(0.,700.,length(vW.xz)));
          vec3 c=vec3(.55,.38,.26)*glow*.10*smoothstep(-.1,.2,uSunElev+.15);
          float a=(shadow*mix(.8,.45,smoothstep(.2,.8,uSunElev))+glow*.5)*uDio;
          gl_FragColor=vec4(tone(c),a); }`
		})
	);
	floor.position.y = -BOT - 6;
	floor.renderOrder = -1;
	walls.add(floor);
	walls.visible = false;
	scene.add(walls);

	// clouds: one fbm deck, lit from below at dawn, opened up around the camera target when seen from above
	const cloudLayer = (layer) => new THREE.Mesh(
		new THREE.PlaneGeometry(1100, 1100, 1, 1).rotateX(-Math.PI / 2),
		new THREE.ShaderMaterial({
			uniforms: { ...U, uLayer: { value: layer } },
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide,
			vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
			fragmentShader:
				COMMON +
				`varying vec3 vW;
        uniform float uLayer;
        void main(){
          float d0=cloudDens(vW.xz+vec2(uLayer*1.3,uLayer*.7));
          float d=uLayer==0. ? d0 : clamp((d0-.38)/.62,0.,1.); if(d<.01) discard;
          float d2=cloudDens(vW.xz+normalize(uSun.xz)*5.);
          vec3 V=vW-cameraPosition; float dist=length(V); vec3 vd=V/dist;
          float day=smoothstep(-.10,.25,uSunElev);
          float forward=pow(max(dot(vd,uSun),0.),5.);
          vec3 sc=sunColor();
          vec3 base=mix(vec3(.05,.06,.09),vec3(.78,.80,.86),day)+vec3(.04,.05,.08)*nightAmt();
          vec3 c=base*(.55+.35*(1.-d2)) + sc*(.32+.95*forward)*(1.-d2*.6);
          c+=sc*forward*(1.-d)*1.2;
          float above=step(CLOUD_H,cameraPosition.y);
          float hole=mix(1., mix(.5,1.,smoothstep(14.,70.,length(vW.xz-uTarget.xz))), above);
          float a=d*(uLayer==0.?.7:.45)*hole*smoothstep(.5,8.,dist)*(1.-smoothstep(320.,520.,dist));
          a*=1.-uDio*smoothstep(-10.,30.,boxOut(vW));
          a*=1.-.55*nightAmt();
          gl_FragColor=vec4(tone(fogged(c,vW,.0034)),a);
        }`
		})
	);
	const clouds = new THREE.Group();
	for (const [layer, dy] of [[-1, -0.9], [0, 0], [1, 0.9]]) {
		const m = cloudLayer(layer);
		m.position.y = CLOUD_H + dy;
		m.renderOrder = 5 + layer * 0.1;
		clouds.add(m);
	}
	scene.add(clouds);

	// coastline ribbon: the signature line
	{
		const pos = [], side = [], dist = [], nrm = [], idx = [];
		let base = 0;
		for (const line of geo.coast) {
			if (line.length < 2) continue;
			const pts = line.map(([u, v]) => new THREE.Vector3((u - 0.5) * KW, heightUV(u, v) * 0.6 + 0.08, (v - 0.5) * KH));
			let acc = 0;
			for (let i = 0; i < pts.length; i++) {
				const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
				const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
				if (i > 0) acc += p.distanceTo(pts[i - 1]);
				pos.push(p.x, p.y, p.z, p.x, p.y, p.z);
				side.push(1, -1);
				dist.push(acc, acc);
				nrm.push(-dz / l, dx / l, -dz / l, dx / l);
				if (i < pts.length - 1) {
					const k = base + i * 2;
					idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
				}
			}
			base += pts.length * 2;
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
		g.setAttribute('dist', new THREE.Float32BufferAttribute(dist, 1));
		g.setAttribute('nrm', new THREE.Float32BufferAttribute(nrm, 2));
		g.setIndex(idx);
		const ribbon = new THREE.Mesh(
			g,
			new THREE.ShaderMaterial({
				uniforms: U,
				transparent: true,
				depthWrite: false,
				depthTest: false,
				side: THREE.DoubleSide,
				blending: THREE.AdditiveBlending,
				vertexShader: `attribute float side,dist; attribute vec2 nrm; varying float vS,vD; varying vec3 vW;
          void main(){ vS=side; vD=dist; vec4 w=modelMatrix*vec4(position,1.);
            float d=length(w.xyz-cameraPosition); w.xz+=nrm*side*clamp(d*.0042,.02,.6);
            vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
				fragmentShader: `uniform float uTime,uSunElev,uFocusAmt,uRibbon,uHoleK,uDL; uniform vec3 uFocus; uniform vec2 uKM; uniform vec4 uTileRect; varying float vS,vD; varying vec3 vW;
          void main(){
            float zf=mix(-uKM.y*.5-4., uKM.y*.5+30., uRibbon); if(vW.z>zf) discard;
            if(uHoleK>.5){ vec2 tm=max(uTileRect.xy-vW.xz, vW.xz-uTileRect.zw); if(max(tm.x,tm.y)<2.) discard; }
            float head=exp(-(zf-vW.z)*.22)*(1.-step(.999,uRibbon));
            float core=exp(-vS*vS*22.)*.8, glow=exp(-vS*vS*2.5)*.3;
            float pulse=pow(.5+.5*sin(vD*.22-uTime*.9),6.)*.55;
            float foc=uFocusAmt*exp(-length(vW.xz-uFocus.xz)*.35);
            float night=.55-smoothstep(-.05,.30,uSunElev)*.2;
            vec3 c=vec3(1.,.74,.42)*(core*.9+glow*.8)*(.95+pulse*1.2+foc*1.8)*night;
            c+=vec3(1.,.9,.7)*head*(core*5.+glow*3.);
            c*=.85*exp(-length(vW-cameraPosition)*.0025)*(1.-.65*uDL);
            gl_FragColor=vec4(c,1.);
          }`
			})
		);
		ribbon.renderOrder = 6;
		scene.add(ribbon);
	}

	await yieldT();
	// ---------- town outlines (baked contours of built-up zones) ----------
	let outlMesh = null;
	if (geo.towns?.length) {
		const pos = [], side = [], dist = [], nrm = [], idx = [];
		let base = 0;
		const runs = [];
		for (const line of geo.towns) {
			let run = [];
			for (const pt of line) {
				if (waterAt((pt[0] - 0.5) * KW, (pt[1] - 0.5) * KH)) {
					if (run.length > 1) runs.push(run);
					run = [];
				} else run.push(pt);
			}
			if (run.length > 1) runs.push(run);
		}
		for (const line of runs) {
			const pts = line.map(([u, v]) => new THREE.Vector3((u - 0.5) * KW, Math.max(0, heightUV(u, v)) + 0.14, (v - 0.5) * KH));
			let acc = 0;
			for (let i = 0; i < pts.length; i++) {
				const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
				const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
				if (i > 0) acc += p.distanceTo(pts[i - 1]);
				pos.push(p.x, p.y, p.z, p.x, p.y, p.z);
				side.push(1, -1);
				dist.push(acc, acc);
				nrm.push(-dz / l, dx / l, -dz / l, dx / l);
				if (i < pts.length - 1) {
					const k = base + i * 2;
					idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
				}
			}
			base += pts.length * 2;
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
		g.setAttribute('dist', new THREE.Float32BufferAttribute(dist, 1));
		g.setAttribute('nrm', new THREE.Float32BufferAttribute(nrm, 2));
		g.setIndex(idx);
		const outl = new THREE.Mesh(
			g,
			new THREE.ShaderMaterial({
				uniforms: U,
				transparent: true,
				depthWrite: false,
				side: THREE.DoubleSide,
				blending: THREE.AdditiveBlending,
				vertexShader: `attribute float side,dist; attribute vec2 nrm; varying float vS,vD,vCam; varying vec3 vWo;
          void main(){ vS=side; vD=dist; vec4 w=modelMatrix*vec4(position,1.); vWo=w.xyz;
            float d=length(w.xyz-cameraPosition); vCam=d; w.xz+=nrm*side*clamp(d*.0026,.015,.6); w.y+=d*.002;
            gl_Position=projectionMatrix*viewMatrix*w; }`,
				fragmentShader: `uniform float uTime,uSunElev,uRibbon,uOutl,uHoleK; uniform vec4 uTileRect; varying float vS,vD,vCam; varying vec3 vWo;
          void main(){ if(uHoleK>.5){ vec2 tm=max(uTileRect.xy-vWo.xz, vWo.xz-uTileRect.zw); if(max(tm.x,tm.y)<4.) discard; }
            float core=exp(-vS*vS*6.);
            float dash=smoothstep(.15,.3,fract(vD*.9-uTime*.15))*(1.-smoothstep(.75,.9,fract(vD*.9-uTime*.15)));
            float ng=1.-smoothstep(-.02,.2,uSunElev);
            vec3 c=mix(vec3(1.,.93,.8),vec3(1.,.72,.42),ng)*core*(.25+.75*dash)*(.28+.85*ng)*uRibbon*uOutl;
            gl_FragColor=vec4(c,1.); }`
			})
		);
		outl.renderOrder = 6;
		scene.add(outl);
		outlMesh = outl;
	}

	await yieldT();
	// ---------- ships ----------
	const shipMat = (color) =>
		new THREE.ShaderMaterial({
			uniforms: { ...U, uColor: { value: new THREE.Color(color) } },
			vertexShader: `varying vec3 vN,vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
			fragmentShader:
				COMMON +
				`uniform vec3 uColor; varying vec3 vN,vW;
        void main(){ vec3 n=normalize(vN); vec3 c=uColor*(ambColor(n.y)+sunColor()*max(dot(n,uSun),0.)*cloudShadow(vW));
          gl_FragColor=vec4(tone(fogged(c,vW,.0040)),1.); }`
		});
	const M_HULL = shipMat('#2a2f33'), M_DECK = shipMat('#d9d6cc'), M_BOX = [shipMat('#7a3b2e'), shipMat('#2f4f63'), shipMat('#8a7a5a')];
	const wakeMat = new THREE.ShaderMaterial({
		uniforms: U,
		side: THREE.DoubleSide,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader:
			COMMON +
			`varying vec2 vUv; varying vec3 vW;
      void main(){ float x=vUv.x, y=(vUv.y-.5)*2.;
        float spread=.10+x*.85;
        float arms=exp(-pow((abs(y)-spread*.8)/(.05+x*.12),2.));
        float centre=exp(-pow(y/(.07+x*.22),2.))*(1.-x);
        float n=noise(vec2(x*34.-uTime*2.2, y*9.));
        float a=(arms*.55+centre*.9)*pow(1.-x,1.6)*(.55+.45*n);
        float day=smoothstep(-.10,.25,uSunElev);
        vec3 c=vec3(.85,.9,.92)*a*(.25+.55*day);
        float dist=length(vW-cameraPosition); c*=exp(-dist*.004);
        gl_FragColor=vec4(c,1.); }`
	});
	function makeShip(seed) {
		const carrier = new THREE.Group();
		const ship = new THREE.Group();
		const shape = new THREE.Shape();
		shape.moveTo(-1, -0.17);
		shape.lineTo(0.62, -0.17);
		shape.quadraticCurveTo(0.98, -0.12, 1.06, 0);
		shape.quadraticCurveTo(0.98, 0.12, 0.62, 0.17);
		shape.lineTo(-1, 0.17);
		shape.closePath();
		const hull = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false, curveSegments: 6 });
		hull.rotateX(-Math.PI / 2);
		ship.add(new THREE.Mesh(hull, M_HULL));
		const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.3), M_DECK);
		bridge.position.set(-0.76, 0.22, 0);
		const funnel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.08), M_HULL);
		funnel.position.set(-0.86, 0.36, 0);
		ship.add(bridge, funnel);
		for (let i = 0; i < 6; i++) {
			if ((seed * 7 + i * 3) % 5 === 0) continue;
			const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08 + ((seed + i) % 3) * 0.025, 0.26), M_BOX[(seed + i) % 3]);
			b.position.set(-0.48 + i * 0.22, 0.18, 0);
			ship.add(b);
		}
		ship.scale.setScalar(0.55);
		ship.position.y = -0.03;
		const wake = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wakeMat);
		wake.geometry.translate(0.5, 0, 0);
		wake.scale.set(-7, 1, 2.6);
		wake.position.set(-0.45, 0.02, 0);
		carrier.add(wake, ship);
		scene.add(carrier);
		return carrier;
	}
	const routeLL = (pts) => pts.map(([la, lo]) => world(la, lo).setY(0));
	const ROUTES = [
		{ pts: [A.clone().add(new THREE.Vector3(77, 0, 64)), A.clone().add(new THREE.Vector3(80, 0, 24))], speed: 0.16, t: 0.15 },
		{ pts: routeLL([[43.188, 27.965], [43.13, 28.4], [43.0, 28.65]]), speed: 0.35, t: 0.3 },
		{ pts: routeLL([[42.482, 27.56], [42.44, 27.86], [42.38, 28.3]]), speed: 0.3, t: 0.6 },
		{ pts: routeLL([[43.05, 28.25], [42.78, 28.06], [42.32, 27.97]]), speed: 0.4, t: 0.1 }
	];
	const ships = ROUTES.map((r, i) => {
		const curve = new THREE.CatmullRomCurve3(r.pts, false, 'centripetal');
		return { ...r, curve, len: curve.getLength(), dir: 1, obj: makeShip(i + 1) };
	});
	const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
	function updateShips(dt) {
		for (const s of ships) {
			s.t += (s.dir * s.speed * dt) / s.len;
			if (s.t > 1) { s.t = 1; s.dir = -1; }
			if (s.t < 0) { s.t = 0; s.dir = 1; }
			s.curve.getPointAt(s.t, tmp);
			s.curve.getTangentAt(s.t, tan).multiplyScalar(s.dir);
			s.obj.position.copy(tmp);
			s.obj.rotation.y = Math.atan2(-tan.z, tan.x);
		}
	}

	await yieldT();
	// ---------- towns: warm dawn lights from real built-up areas + cartographic labels ----------
	{
		const pos = [], seed = [];
		let rnd = 7;
		const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
		if (luImg) {
			const ld = luPixels();
			const want = mobile ? 2600 : 6500;
			for (let k = 0; k < 400000 && seed.length < want; k++) {
				const u = 0.25 + rand() * 0.75, v = rand();
				const x = Math.floor(u * (luImg.width - 1)), y = Math.floor(v * (luImg.height - 1));
				const o = (y * luImg.width + x) * 4;
				if (ld[o] < 140 || (ld[o + 2] < 100 && rand() > 0.22)) continue; // villages: sparse
				const h = heightUV(u, v);
				if (h <= 0) continue;
				pos.push((u - 0.5) * KW, h + 0.09, (v - 0.5) * KH);
				seed.push(rand());
			}
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
		const lights = new THREE.Points(
			g,
			new THREE.ShaderMaterial({
				uniforms: { ...U, uPx: { value: renderer.getPixelRatio() } },
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				vertexShader: `attribute float seed; uniform float uTime,uPx,uSunElev; varying float vA;
          void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
            float tw=.75+.25*sin(uTime*(1.+seed*2.)+seed*40.);
            float ng=1.-smoothstep(-.02,.16,uSunElev);
            vA=tw*(.2+ng*1.35)*(.5+seed*.5);
            gl_PointSize=clamp(mix(90.,320.,ng)/-mv.z,1.5,8.)*uPx; }`,
				fragmentShader: `varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float a=exp(-dot(d,d)*18.)*vA;
          gl_FragColor=vec4(vec3(1.,.72,.42)*a,1.); }`
			})
		);
		lights.renderOrder = 4;
		scene.add(lights);
	}
	const landmarks = PLACES.map((pl) => ({ ...pl, pos: world(pl.lat, pl.lon, 0.4) }));

	// night: big soft halos over the towns + navigation lights on boats (added after boats exist)
	const haloMat = new THREE.ShaderMaterial({
		uniforms: U,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		vertexShader: `attribute float size; varying vec2 vQ; uniform float uSunElev;
      varying float vCd;
      void main(){ vQ=position.xz; vec4 w=modelMatrix*vec4(position,1.); vCd=length(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader: `uniform float uSunElev; varying vec2 vQ;
      varying float vCd;
      void main(){ float r=length(vQ); float ng=(1.-smoothstep(-.07,.02,uSunElev))*smoothstep(8.,70.,vCd);
        float a=exp(-r*r*5.)*.32+exp(-r*r*40.)*.25; gl_FragColor=vec4(vec3(1.,.62,.3)*a*ng,1.); }`
	});
	for (const pl of PLACES.filter((p) => p.tier === 1 || p.tier === 2)) {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), haloMat);
		const sc = pl.tier === 1 ? 9 : 3.2;
		m.scale.set(sc, 1, sc);
		m.position.copy(world(pl.lat, pl.lon)).setY(Math.max(0.2, world(pl.lat, pl.lon).y + 0.3));
		m.renderOrder = 4;
		scene.add(m);
	}

	await yieldT();
	// ---------- lighthouses: white towers, glowing lantern, two volumetric beams, reflection on the sea ----------
	const LH_H = 0.11; // tower height (exaggerated like the buildings)
	const beamSweep = new THREE.ShaderMaterial({
		uniforms: U,
		transparent: true,
		depthWrite: false,
		side: THREE.DoubleSide,
		blending: THREE.AdditiveBlending,
		vertexShader: `varying vec3 vW, vL, vN; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*normal);
        vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader:
			COMMON +
			`varying vec3 vW, vL, vN;
      void main(){ float x=clamp(vL.x/7.,0.,1.);              // 0 at lantern .. 1 at the far end
        vec3 V=normalize(cameraPosition-vW);
        float rim=pow(abs(dot(normalize(vN),V)),1.6);           // thicker look through the middle of the cone
        float dust=.65+.35*noise(vW.xz*4.+vec2(uTime*.3,0.))*noise(vW.xz*13.-uTime*.2);
        float a=pow(1.-x,1.8)*rim*dust*(.25+.75*smoothstep(0.,.03,x));
        float night=1.-smoothstep(-.06,.04,uSunElev);
        float dc=length(vW-cameraPosition);
        a*=night*.55*smoothstep(1.,6.,dc);
        gl_FragColor=vec4(vec3(1.,.9,.7)*a,1.); }`
	});
	const towerMat = new THREE.ShaderMaterial({
		uniforms: U,
		vertexShader: `varying vec3 vW, vN; varying float vY; void main(){ vY=position.y; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader:
			COMMON +
			`varying vec3 vW, vN; varying float vY;
      void main(){ vec3 n=normalize(vN); float band=step(.5,fract(vY/${LH_H.toFixed(3)}*3.5))*step(vY,${(LH_H * 0.8).toFixed(3)});
        vec3 base=mix(vec3(.9,.9,.88),vec3(.62,.12,.1),band*.0);
        vec3 c=base*(ambColor(n.y)*1.6+sunColor()*max(dot(n,uSun),0.)+vec3(.12,.14,.22)*nightAmt());
        gl_FragColor=vec4(tone(fogged(c,vW,.0029)),1.); }`
	});
	const lanternMat = new THREE.ShaderMaterial({
		uniforms: { ...U, uPx: { value: renderer.getPixelRatio() } },
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		vertexShader: `attribute float flash; uniform float uPx, uSunElev; varying float vA;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
        float night=1.-smoothstep(-.06,.04,uSunElev);
        vA=night*(.6+2.4*flash); gl_PointSize=clamp((60.+220.*flash)/-mv.z,3.,26.)*uPx; }`,
		fragmentShader: `varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r2=dot(d,d);
        float a=(exp(-r2*40.)+exp(-r2*9.)*.35)*vA; gl_FragColor=vec4(vec3(1.,.9,.72)*a,1.); }`
	});
	const lanternPos = new Float32Array(LIGHTHOUSES.length * 3), lanternFlash = new Float32Array(LIGHTHOUSES.length);
	const lanternGeo = new THREE.BufferGeometry();
	lanternGeo.setAttribute('position', new THREE.BufferAttribute(lanternPos, 3));
	lanternGeo.setAttribute('flash', new THREE.BufferAttribute(lanternFlash, 1));
	const lanterns = new THREE.Points(lanternGeo, lanternMat);
	lanterns.frustumCulled = false;
	lanterns.renderOrder = 8;
	scene.add(lanterns);
	U.uLH = { value: LIGHTHOUSES.map(() => new THREE.Vector4()) };
	const coneGeo = new THREE.ConeGeometry(0.55, 7, 24, 1, true).rotateZ(Math.PI / 2).translate(3.5, 0, 0); // apex at origin, along +x
	const lighthouses = LIGHTHOUSES.map((l, i) => {
		const base = world(l.lat, l.lon);
		const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, LH_H, 10).translate(0, LH_H / 2, 0), towerMat);
		tower.position.copy(base);
		scene.add(tower);
		const g = new THREE.Group();
		const a = new THREE.Mesh(coneGeo, beamSweep), b = new THREE.Mesh(coneGeo, beamSweep);
		b.rotation.y = Math.PI;
		g.add(a, b);
		g.position.copy(base).add(new THREE.Vector3(0, LH_H + 0.01, 0));
		g.userData.phase = i * 1.7;
		scene.add(g);
		lanternPos.set([g.position.x, g.position.y, g.position.z], i * 3);
		U.uLH.value[i].set(g.position.x, g.position.y, g.position.z, 0);
		return g;
	});
	function updateLighthouses(time) {
		for (let i = 0; i < lighthouses.length; i++) {
			const g = lighthouses[i];
			const ang = time * 0.9 + g.userData.phase;
			g.rotation.y = ang;
			// beam direction in xz (cone points along +x, rotated by y): (cos, -sin)
			const dx = Math.cos(ang), dz = -Math.sin(ang);
			const tx = camera.position.x - g.position.x, tz = camera.position.z - g.position.z, tl = Math.hypot(tx, tz) || 1;
			const facing = Math.abs((dx * tx + dz * tz) / tl); // either beam
			const flash = Math.pow(facing, 60);
			lanternFlash[i] = flash;
			U.uLH.value[i].w = flash;
		}
		lanternGeo.attributes.flash.needsUpdate = true;
	}
	await yieldT();
	// ---------- gulls crossing the dawn frame ----------
	const gullGeo = new THREE.BufferGeometry();
	gullGeo.setAttribute(
		'position',
		new THREE.Float32BufferAttribute([-1, 0, -0.25, 0, 0, 0.18, 0, 0, -0.2, 1, 0, -0.25, 0, 0, -0.2, 0, 0, 0.18], 3)
	);
	const GULLS = 9;
	const gullMesh = new THREE.InstancedMesh(
		gullGeo,
		new THREE.ShaderMaterial({
			uniforms: U,
			side: THREE.DoubleSide,
			vertexShader: `attribute float phase; void main(){ vec3 p=position; float flap=sin(uTime*7.+phase*6.28);
          p.y+=abs(p.x)*flap*.55; p.z+=abs(p.x)*.1*flap;
          gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.); }`.replace('void main', 'uniform float uTime; void main'),
			fragmentShader: `uniform float uSunElev; void main(){ if(uSunElev<-.05) discard;
            float day=smoothstep(.06,.32,uSunElev); gl_FragColor=vec4(mix(vec3(.07,.07,.09),vec3(.86,.87,.88),day),1.); }`
		}),
		GULLS
	);
	gullMesh.geometry.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(GULLS).map((_, i) => (i * 0.37) % 1), 1));
	gullMesh.frustumCulled = false;
	scene.add(gullMesh);
	const gullM = new THREE.Matrix4(), gullQ = new THREE.Quaternion(), gullS = new THREE.Vector3(), gullP = new THREE.Vector3();
	let gullT = 0;
	function updateGulls(dt) {
		const on = phase === 'intro' || phase === 'turn' || phase === 'idle';
		gullMesh.visible = on;
		if (!on) return;
		gullT += dt;
		const base = POSES.intro.pos;
		const fwd = POSES.intro.tgt.clone().sub(base).setY(0).normalize();
		const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
		gullQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(right.x, right.z));
		for (let i = 0; i < GULLS; i++) {
			const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
			const t = gullT * 0.55 - 4.2 - row * 0.32;
			gullP.copy(base).addScaledVector(fwd, 9 + row * 0.5 + side * 0.25 * row).addScaledVector(right, t);
			gullP.y = 2.6 + Math.sin(gullT * 0.7 + i) * 0.08 - row * 0.05 + side * 0.04 * row;
			gullS.setScalar(0.085 * (0.85 + ((i * 0.37) % 0.3)));
			gullM.compose(gullP, gullQ, gullS);
			gullMesh.setMatrixAt(i, gullM);
		}
		gullMesh.instanceMatrix.needsUpdate = true;
	}

	await yieldT();
	// ---------- life on the water: yachts circling off the resorts, gull flocks ----------
	const M_WHITE = shipMat('#eceae4'), M_SAIL = shipMat('#f6f3ea');
	const sailGeo = new THREE.BufferGeometry();
	sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0.15, 0.05, 0, 0.15, 0.95, 0, -0.42, 0.05, 0, 0.18, 0.05, 0, 0.18, 0.7, 0, 0.5, 0.05, 0], 3));
	sailGeo.computeVertexNormals();
	const hullGeo = new THREE.BoxGeometry(1, 0.12, 0.28);
	const yachts = [];
	{
		let rnd = 11;
		const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
		for (const pl of PLACES.filter((p) => p.tier === 1 || p.tier === 2)) {
			const c = world(pl.lat, pl.lon);
			let x = c.x, z = c.z, steps = 0;
			while (!waterAt(x, z) && steps++ < 60) x += 0.25;
			if (steps >= 60) continue;
			x += 2.2;
			for (let n = 0; n < 2; n++) {
				let rx = 1.4 + rand() * 1.6, rz = 0.9 + rand() * 1.2;
				const cx = x + rand() * 1.5, cz = z + (rand() - 0.5) * 3;
				let ok = false;
				for (let tries = 0; tries < 4 && !ok; tries++) {
					ok = true;
					for (let k = 0; k < 16; k++) {
						const a = (k / 16) * Math.PI * 2;
						if (!waterAt(cx + Math.cos(a) * rx, cz + Math.sin(a) * rz)) ok = false;
					}
					if (!ok) { rx *= 0.6; rz *= 0.6; }
				}
				if (!ok) continue;
				const g = new THREE.Group();
				const boat = new THREE.Group();
				const hull = new THREE.Mesh(hullGeo, M_WHITE);
				hull.position.y = 0.03;
				const sail = new THREE.Mesh(sailGeo, M_SAIL);
				sail.material.side = THREE.DoubleSide;
				boat.add(hull, sail);
				boat.scale.setScalar(0.32);
				const wake = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wakeMat);
				wake.geometry.translate(0.5, 0, 0);
				wake.scale.set(-1.8, 1, 0.6);
				wake.position.set(-0.12, 0.02, 0);
				g.add(wake, boat);
				scene.add(g);
				yachts.push({ g, cx, cz, rx, rz, a: rand() * 6.28, w: (0.05 + rand() * 0.06) * (rand() < 0.5 ? -1 : 1), heel: rand() });
			}
		}
	}
	const FLOCKS = mobile ? 4 : 8, PER = 7;
	const flockGeo = gullGeo.clone();
	flockGeo.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(FLOCKS * PER).map((_, i) => (i * 0.29) % 1), 1));
	const flockMesh = new THREE.InstancedMesh(flockGeo, gullMesh.material, FLOCKS * PER);
	flockMesh.frustumCulled = false;
	scene.add(flockMesh);
	const flocks = yachts.filter((_, i) => i % 3 === 0).slice(0, FLOCKS).map((y, i) => ({ cx: y.cx - 0.8, cz: y.cz, r: 2.5 + (i % 3), h: 0.7 + (i % 4) * 0.2, a: i * 1.7, w: 0.12 + (i % 3) * 0.03 }));
	const navGeo = new THREE.BufferGeometry();
	const navPos = new Float32Array((yachts.length + 8) * 3);
	navGeo.setAttribute('position', new THREE.BufferAttribute(navPos, 3));
	const navPts = new THREE.Points(
		navGeo,
		new THREE.ShaderMaterial({
			uniforms: { ...U, uPx: { value: renderer.getPixelRatio() } },
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			vertexShader: `uniform float uSunElev,uPx,uTime; varying float vA;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          vA=(1.-smoothstep(-.04,.1,uSunElev))*(.75+.25*sin(uTime*3.+position.x));
          gl_PointSize=clamp(260./-mv.z,2.,7.)*uPx; }`,
			fragmentShader: `varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float a=exp(-dot(d,d)*16.)*vA; gl_FragColor=vec4(vec3(1.,.95,.85)*a*1.3,1.); }`
		})
	);
	navPts.frustumCulled = false;
	scene.add(navPts);
	function updateSea(dt) {
		let ni = 0;
		for (const y of yachts) { const q = y.g.position; navPos.set([q.x, 0.25, q.z], ni++ * 3); }
		for (const sh of ships) { const q = sh.obj.position; navPos.set([q.x, 0.45, q.z], ni++ * 3); }
		navGeo.setDrawRange(0, ni);
		navGeo.attributes.position.needsUpdate = true;
		for (const y of yachts) {
			y.a += y.w * dt;
			const x = y.cx + Math.cos(y.a) * y.rx, z = y.cz + Math.sin(y.a) * y.rz;
			const tx = -Math.sin(y.a) * y.rx * Math.sign(y.w), tz = Math.cos(y.a) * y.rz * Math.sign(y.w);
			y.g.position.set(x, 0, z);
			y.g.rotation.y = Math.atan2(-tz, tx);
			y.g.children[1].rotation.x = 0.12 * Math.sin(U.uTime.value * 0.8 + y.heel * 6) + 0.1 * Math.sign(y.w);
		}
		flockMesh.visible = phase !== 'intro' && phase !== 'idle';
		if (!flockMesh.visible) return;
		let n = 0;
		for (const f of flocks) {
			f.a += f.w * dt;
			const fx = f.cx + Math.cos(f.a) * f.r, fz = f.cz + Math.sin(f.a) * f.r * 0.7;
			const hx = -Math.sin(f.a), hz = Math.cos(f.a) * 0.7, hl = Math.hypot(hx, hz);
			const dirx = hx / hl, dirz = hz / hl;
			gullQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-dirz, dirx) - Math.PI / 2);
			for (let k = 0; k < PER; k++) {
				const row = Math.ceil(k / 2), sd = k % 2 ? 1 : -1;
				gullP.set(fx - dirx * row * 0.22 + -dirz * sd * row * 0.2, f.h + Math.sin(U.uTime.value * 0.9 + k + f.a) * 0.03, fz - dirz * row * 0.22 + dirx * sd * row * 0.2);
				gullS.setScalar(0.07);
				gullM.compose(gullP, gullQ, gullS);
				flockMesh.setMatrixAt(n++, gullM);
			}
		}
		flockMesh.instanceMatrix.needsUpdate = true;
	}

	await yieldT();
	// ---------- architectural-model layer: OSM buildings as white blocks, trees as felt balls ----------
	const NEAR0 = mobile ? 14 : 24, NEAR1 = mobile ? 30 : 60; // grow in as the camera comes close
	const modelMat = (kind, extra = {}) =>
		new THREE.ShaderMaterial({
			uniforms: { ...U, uNear: { value: new THREE.Vector2(NEAR0, NEAR1) }, uHi: { value: 0 } },
			defines: { [kind]: 1, ...extra },
			vertexShader: `uniform vec2 uNear; uniform vec4 uHole, uTileRect; uniform float uHoleK; varying vec3 vW, vN, vC; varying float vY, vH, vR;
        void main(){
          vec3 ctr=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          #ifndef NOHOLE
            if(uHoleK>.5 && ctr.x>uTileRect.x && ctr.z>uTileRect.y && ctr.x<uTileRect.z && ctr.z<uTileRect.w){ gl_Position=vec4(2.,2.,2.,1.); return; }
          #endif
          vR=fract(sin(dot(floor(ctr.xz*500.),vec2(12.9898,78.233)))*43758.5453);
          float grow=1.-smoothstep(uNear.x,uNear.y,length(ctr-cameraPosition));
          vec3 p=position;
          #ifdef BLDG
            p.y*=grow;
          #else
            p*=grow;
          #endif
          vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz;
          vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
          vY=position.y; vH=length(instanceMatrix[1].xyz)*grow;
          #ifdef USE_INSTANCING_COLOR
            vC=instanceColor;
          #else
            vC=vec3(1.);
          #endif
          gl_Position=projectionMatrix*viewMatrix*w; }`,
			fragmentShader:
				COMMON +
				`varying vec3 vW, vN, vC; varying float vY, vH, vR; uniform float uHi;
        void main(){
          vec3 n=normalize(vN); float day=smoothstep(-.10,.25,uSunElev); float ng=1.-smoothstep(-.07,.03,uSunElev);
          float lit=max(dot(n,uSun),0.)*cloudShadow(vW);
          #ifdef BLDG
            vec3 base=vec3(.82,.80,.76)*mix(.9,1.04,step(.5,n.y));
            { vec3 wl=mix(vec3(.84,.80,.71),vec3(.80,.67,.52),step(.7,vR)); vec3 rfc=mix(vec3(.70,.30,.17),vec3(.60,.24,.14),fract(vR*7.));
              rfc=mix(rfc,vec3(.62,.60,.56),step(.0165,vH)); base=mix(base,mix(wl,rfc,step(.5,n.y)),uDL); }
            float ao=mix(.5,1.,smoothstep(0.,.45,vY));
            vec3 c=base*(ambColor(n.y)*1.6+sunColor()*lit*1.1)*ao;
            // windows: warm grid on the walls at night
            float mH=vY*vH*1000./1.25;
            float along=(abs(n.x)>abs(n.z)?vW.z:vW.x)*1000.;
            vec2 cell=vec2(floor(along/4.),floor(mH/3.));
            vec2 f=vec2(fract(along/4.),fract(mH/3.));
            float win=step(.25,f.x)*step(f.x,.75)*step(.3,f.y)*step(f.y,.75)*step(.5,1.-abs(n.y))*step(1.5,mH);
            float on=step(.55,hash(cell+floor(vW.xz*37.)));
            float wall=step(.5,1.-abs(n.y))*step(1.5,mH);
            float fw=fwidth(along/4.)+fwidth(mH/3.);
            float lights=mix(win*on, .28*wall, smoothstep(.25,.9,fw));
            c+=vec3(1.,.72,.4)*(lights*1.8+step(.5,n.y)*.10)*ng;
            c=mix(c,c*.6+vec3(.02,.025,.04),ng*.3);
            #ifdef HILITE
              // the object's complex: warm limestone tone, glowing roof edges, lit windows at dusk
              float rim=step(.5,n.y)*0.+smoothstep(.82,1.,vY)*step(.5,1.-abs(n.y));
              c=mix(c,c*vec3(1.25,1.08,.86)+vec3(.12,.08,.04),uHi);
              c+=vec3(1.,.74,.42)*(rim*1.4+win*on*.9*(1.-day*.6)+.06)*uHi;
            #endif
          #else
            vec3 base=vC*(.75+.25*n.y); base=mix(base,satur(vC,1.15)*(1.05+.45*n.y),uDL);
            vec3 c=base*(ambColor(n.y)*1.5+sunColor()*lit*.95);
          #endif
          gl_FragColor=vec4(tone(fogged(c,vW,.0029)),1.);
        }`
		});
	if (M.buildings) {
		bldDone = Promise.all([bldP, built])
			.then(([buf]) => {
				const dv = new DataView(buf), n = Math.floor(buf.byteLength / 8);
				const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
				const mesh = new THREE.InstancedMesh(box, modelMat('BLDG'), n);
				const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
				const HB = 1.25 / 1000; // building heights: metres -> world, exaggerated like a model
				for (let i = 0; i < n; i++) {
					const o = i * 8;
					const u = dv.getUint16(o, true) / 65535, v = dv.getUint16(o + 2, true) / 65535;
					const w = dv.getUint8(o + 4) / 1000, d = dv.getUint8(o + 5) / 1000;
					const ang = (dv.getUint8(o + 6) / 255) * Math.PI, h = Math.max(4, dv.getUint8(o + 7));
					// rotation about Y + scale + translation written straight into the instance buffer (66k boxes)
					const c = Math.cos(ang), sn = Math.sin(ang), hy = h * HB + 0.006, e = mesh.instanceMatrix.array, j = i * 16;
					e[j] = c * w; e[j + 1] = 0; e[j + 2] = -sn * w; e[j + 3] = 0;
					e[j + 4] = 0; e[j + 5] = hy; e[j + 6] = 0; e[j + 7] = 0;
					e[j + 8] = sn * d; e[j + 9] = 0; e[j + 10] = c * d; e[j + 11] = 0;
					e[j + 12] = (u - 0.5) * KW; e[j + 13] = heightLin(u, v) + 0.045; e[j + 14] = (v - 0.5) * KH; e[j + 15] = 1;
				}
				mesh.frustumCulled = false;
				scene.add(mesh);
				// copy the blocks standing on each object's complex grounds into a highlight layer
				for (const m of marks) {
					if (!m.ctx?.poly) continue;
					const ids = [];
					const e = mesh.instanceMatrix.array;
					for (let i = 0; i < n; i++) {
						const x = e[i * 16 + 12], z = e[i * 16 + 14];
						if (Math.abs(x - m.pos.x) < 1 && Math.abs(z - m.pos.z) < 1 && inPoly(x, z, m.ctx.poly)) ids.push(i);
					}
					if (!ids.length) continue;
					const hl = new THREE.InstancedMesh(box, modelMat('BLDG', { HILITE: 1 }), ids.length);
					ids.forEach((id, k) => {
						mesh.getMatrixAt(id, m4);
						m4.decompose(ps, q, sc);
						sc.x *= 1.04; sc.z *= 1.04; sc.y *= 1.02;
						hl.setMatrixAt(k, m4.compose(ps, q, sc));
					});
					hl.frustumCulled = false;
					hl.material.uniforms.uHi.value = current === m ? 1 : 0;
					scene.add(hl);
					m.ctx.hl = hl;
					m.ctx.nBldg = ids.length;
				}
			})
			.catch(() => {});
	}
	if (luImg) {
		const ld = luPixels();
		const luAt = (u, v) => ld[(Math.round(v * (luImg.height - 1)) * luImg.width + Math.round(u * (luImg.width - 1))) * 4];
		const isLand = (u, v) => px[(Math.round(v * (img.height - 1)) * img.width + Math.round(u * (img.width - 1))) * 4 + 2] > 170;
		const WANT = mobile ? 9000 : 42000;
		let rnd = 5;
		const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
		const pts = [];
		for (let k = 0; k < 1500000 && pts.length < WANT * 5; k++) {
			const u = 0.3 + rand() * 0.7, v = rand();
			if (!isLand(u, v) || luAt(u, v) > 40) continue;
			const x = (u - 0.5) * KW, z = (v - 0.5) * KH;
			if (!(waterAt(x + 3, z) || waterAt(x + 6, z) || waterAt(x - 3, z) || waterAt(x, z + 4) || waterAt(x, z - 4))) continue; // coastal belt
			const n1 = Math.sin(x * 1.7 + Math.sin(z * 1.3)) + Math.sin(z * 2.3 + x * 0.6);
			if (n1 < 0.2) continue;
			const cnt = 4 + Math.floor(rand() * 9);
			for (let c = 0; c < cnt; c++) {
				const tx = x + (rand() - 0.5) * 0.14, tz = z + (rand() - 0.5) * 0.14;
				const tu = tx / KW + 0.5, tv = tz / KH + 0.5;
				if (!isLand(tu, tv) || luAt(tu, tv) > 60) continue;
				pts.push(tx, heightLin(tu, tv) + 0.05, tz, 0.008 + rand() * 0.008, rand());
			}
		}
		const n = pts.length / 5;
		const crown = new THREE.IcosahedronGeometry(1, 0);
		const trees = new THREE.InstancedMesh(crown, modelMat('TREE'), n);
		const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
		for (let i = 0; i < n; i++) {
			const r = pts[i * 5 + 3], hue = pts[i * 5 + 4];
			ps.set(pts[i * 5], pts[i * 5 + 1] + r * 1.4, pts[i * 5 + 2]);
			sc.set(r, r * 1.7, r);
			trees.setMatrixAt(i, m4.compose(ps, q, sc));
			trees.setColorAt(i, col.setRGB(0.12 + hue * 0.08, 0.2 + hue * 0.08, 0.09 + hue * 0.03));
		}
		trees.frustumCulled = false;
		scene.add(trees);
	}

	await yieldT();
	// ---------- night traffic: head/tail lights flowing along real main roads ----------
	if (geo.roads?.length) {
		const roads = geo.roads.map(([kind, ...pts]) => {
			const P = pts.map(([u, v]) => new THREE.Vector3((u - 0.5) * KW, heightLin(u, v) + 0.03, (v - 0.5) * KH));
			const cum = [0];
			for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
			return { kind, P, cum, len: cum.at(-1) };
		});
		const total = roads.reduce((a, r) => a + r.len * r.kind, 0);
		const NC = mobile ? 900 : 2600;
		let rnd = 9;
		const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
		const cars = [];
		for (let i = 0; i < NC; i++) {
			let x = rand() * total, r = roads[0];
			for (const rr of roads) { x -= rr.len * rr.kind; if (x <= 0) { r = rr; break; } }
			cars.push({ r, s: rand() * r.len, v: (0.012 + rand() * 0.01) * (r.kind === 3 ? 1.5 : 1), dir: rand() < 0.5 ? 1 : -1 });
		}
		const cpos = new Float32Array(NC * 3), ccol = new Float32Array(NC);
		cars.forEach((c, i) => (ccol[i] = c.dir > 0 ? 1 : 0));
		const cg = new THREE.BufferGeometry();
		cg.setAttribute('position', new THREE.BufferAttribute(cpos, 3));
		cg.setAttribute('head', new THREE.BufferAttribute(ccol, 1));
		const carPts = new THREE.Points(
			cg,
			new THREE.ShaderMaterial({
				uniforms: { ...U, uPx: { value: renderer.getPixelRatio() } },
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				vertexShader: `attribute float head; uniform float uPx, uSunElev; varying float vH, vA;
          void main(){ vH=head; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
            vA=1.-smoothstep(-.06,.04,uSunElev); gl_PointSize=clamp(30./-mv.z,1.,3.2)*uPx; }`,
				fragmentShader: `varying float vH, vA; void main(){ if(vA<=0.) discard; vec2 d=gl_PointCoord-.5; float a=exp(-dot(d,d)*14.)*vA;
          gl_FragColor=vec4(mix(vec3(1.,.18,.08),vec3(1.,.92,.75),vH)*a*1.3,1.); }`
			})
		);
		carPts.frustumCulled = false;
		carPts.renderOrder = 4;
		scene.add(carPts);
		const tmpV = new THREE.Vector3();
		var updateCars = (dt) => {
			if (U.uSunElev.value > 0.05) return;
			for (let i = 0; i < NC; i++) {
				const c = cars[i], r = c.r;
				c.s += c.v * c.dir * dt;
				if (c.s > r.len) c.s -= r.len;
				if (c.s < 0) c.s += r.len;
				let k = 1;
				while (k < r.cum.length - 1 && r.cum[k] < c.s) k++;
				const a = r.P[k - 1], b = r.P[k], t = (c.s - r.cum[k - 1]) / (r.cum[k] - r.cum[k - 1] || 1);
				tmpV.lerpVectors(a, b, t);
				// keep to the right-hand lane
				const nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
				cpos[i * 3] = tmpV.x + (nx / nl) * 0.012 * c.dir;
				cpos[i * 3 + 1] = tmpV.y;
				cpos[i * 3 + 2] = tmpV.z + (nz / nl) * 0.012 * c.dir;
			}
			cg.attributes.position.needsUpdate = true;
		};
	}

	await yieldT();
	// ---------- property markers ----------
	const beamMat = new THREE.ShaderMaterial({
		uniforms: U,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		vertexShader: `varying float vY; void main(){ vY=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
		fragmentShader: `varying float vY; uniform float uTime; void main(){ float a=pow(1.-vY,2.6)*(.55+.15*sin(uTime*2.)); gl_FragColor=vec4(vec3(1.,.78,.48)*a,1.); }`
	});
	// plot glow on the ground: soft pool of light, a crisp ring and a slowly turning dashed ring
	const plotMat = new THREE.ShaderMaterial({
		uniforms: { ...U, uHi: { value: 0 } },
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: THREE.AdditiveBlending,
		vertexShader: `varying vec2 vQ; void main(){ vQ=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
		fragmentShader: `uniform float uTime, uHi, uSunElev, uDL; varying vec2 vQ;
      void main(){ float r=length(vQ); if(r>1.) discard; float a=atan(vQ.y,vQ.x);
        float pool=exp(-r*r*7.)*.35;
        float ring=exp(-pow((r-.42)/.025,2.))*.9;
        float dash=step(.5,fract(a*6./3.14159+uTime*.25))*exp(-pow((r-.78)/.018,2.))*.7;
        float pulse=exp(-pow((r-fract(uTime*.35))/.05,2.))*(1.-r)*.6;
        float ng=.75+.25*(1.-smoothstep(-.05,.2,uSunElev));
        vec3 c=vec3(1.,.76,.44)*(pool+ring+dash+pulse)*(.65+.6*uHi)*ng*(1.-uDL*(.45+.5*uHi));
        gl_FragColor=vec4(c,1.); }`
	});
	// light motes rising through the beam
	const SPK = 26;
	const sparkGeo = new THREE.BufferGeometry();
	sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPK * 3), 3));
	sparkGeo.setAttribute('seed', new THREE.Float32BufferAttribute(Float32Array.from({ length: SPK }, (_, i) => (i * 0.618) % 1), 1));
	const sparkMat = new THREE.ShaderMaterial({
		uniforms: { ...U, uPx: { value: 1 }, uH: { value: 1 }, uR: { value: 0.1 }, uHi: { value: 0 } },
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		vertexShader: `attribute float seed; uniform float uTime, uPx, uH, uR, uHi; varying float vA;
      void main(){ float k=fract(uTime*(.08+seed*.07)+seed); float an=seed*40.+uTime*(.4+seed);
        vec3 p=vec3(cos(an)*uR*(.3+seed), k*uH, sin(an)*uR*(.3+seed));
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        vA=sin(k*3.14159)*(.5+.5*uHi); gl_PointSize=clamp(40./-mv.z,1.,3.5)*uPx; }`,
		fragmentShader: `varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float a=exp(-dot(d,d)*14.)*vA; gl_FragColor=vec4(vec3(1.,.82,.55)*a,1.); }`
	});
	const marks = properties.map((p) => {
		const pos = world(p.lat, p.lon);
		const coast = world(p.sea.point[0], p.sea.point[1]).setY(0);
		const toSea = new THREE.Vector3(coast.x - pos.x, 0, coast.z - pos.z);
		if (toSea.lengthSq() < 1e-8) toSea.set(1, 0, 0);
		toSea.normalize();
		const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4, 8, 1, true), beamMat);
		beam.position.copy(pos).add(new THREE.Vector3(0, 2, 0));
		const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), plotMat.clone());
		ring.material.uniforms = { ...U, uHi: { value: 0 } };
		ring.position.copy(pos).add(new THREE.Vector3(0, 0.05, 0));
		ring.renderOrder = 7;
		const sparks = new THREE.Points(sparkGeo, sparkMat.clone());
		sparks.material.uniforms = { ...U, uPx: { value: renderer.getPixelRatio() }, uH: { value: 1 }, uR: { value: 0.1 }, uHi: { value: 0 } };
		sparks.position.copy(pos);
		sparks.frustumCulled = false;
		scene.add(beam, ring, sparks);
		return { slug: p.slug, p, pos, coast, toSea, beam, ring, sparks };
	});


	await yieldT();
	// ---------- object surroundings: complex grounds, its buildings, the real walk to the beach, places ----------
	const wpt = (lat, lon, lift = 0) => {
		const [u, v] = proj.uv(lat, lon);
		return new THREE.Vector3((u - 0.5) * KW, heightLin(u, v) + lift, (v - 0.5) * KH);
	};
	const glowLineMat = () =>
		new THREE.ShaderMaterial({
			uniforms: { ...U, uShow: { value: 0 }, uDraw: { value: 0 }, uLen: { value: 1 }, uFlow: { value: 0 } },
			transparent: true,
			depthWrite: false,
			depthTest: false,
			side: THREE.DoubleSide,
			// premultiplied: alpha 0 = additive glow at dusk, alpha 1 = solid paint in daylight
			blending: THREE.CustomBlending,
			blendSrc: THREE.OneFactor,
			blendDst: THREE.OneMinusSrcAlphaFactor,
			vertexShader: `attribute float along; varying float vS; varying vec2 vUv;
        void main(){ vS=along; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
			fragmentShader: `uniform float uShow, uDraw, uLen, uTime, uFlow, uDL; varying float vS; varying vec2 vUv;
        void main(){ if(vS>uDraw*uLen) discard;
          float edge=exp(-pow((vUv.y-.5)/.22,2.));                     // soft core across the ribbon
          float flow=uFlow>.5?.5+.7*step(.45,fract(vS/.03-uTime*1.1)):1.;   // walking dashes toward the sea
          float head=exp(-pow((uDraw*uLen-vS)/.02,2.))*1.6*step(uDraw,.999);
          float tail=uFlow<0. ? 1.-smoothstep(.2,1.,vS/uLen) : 1.;
          vec3 gl=vec3(1.,.8,.5)*edge*(flow+head)*tail*uShow; float da=smoothstep(.5,.72,edge)*tail*uShow;
          vec3 pt=mix(vec3(1.),vec3(1.,.62,.08),smoothstep(.74,.9,edge)*(uFlow>.5?step(.45,fract(vS/.03-uTime*1.1)):1.));
          gl_FragColor=vec4(mix(gl,pt*da,uDL),da*uDL); }`
		});
	// flat ribbon along a polyline, width in world units, with an "along" distance attribute
	function ribbon(P, width, closed = false) {
		const pts = closed ? [...P, P[0]] : P;
		const pos = [], uv = [], al = [], idx = [];
		let s = 0;
		for (let i = 0; i < pts.length; i++) {
			if (i) s += pts[i].distanceTo(pts[i - 1]);
			const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
			const nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
			const o = new THREE.Vector3((nx / nl) * width * 0.5, 0, (nz / nl) * width * 0.5);
			const p = pts[i];
			pos.push(p.x + o.x, p.y, p.z + o.z, p.x - o.x, p.y, p.z - o.z);
			uv.push(0, 0, 0, 1);
			al.push(s, s);
			if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		g.setAttribute('along', new THREE.Float32BufferAttribute(al, 1));
		g.setIndex(idx);
		const mesh = new THREE.Mesh(g, glowLineMat());
		mesh.material.uniforms.uLen.value = s;
		mesh.renderOrder = 9;
		mesh.frustumCulled = false;
		return mesh;
	}
	const inPoly = (x, z, poly) => {
		let c = false;
		for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
			if (poly[i].z > z !== poly[j].z > z && x < ((poly[j].x - poly[i].x) * (z - poly[i].z)) / (poly[j].z - poly[i].z) + poly[i].x) c = !c;
		return c;
	};
	// object context labels (DOM, drawn by Stage): text per language, re-made by api.setLang
	const CTX_T = {
		ru: { beach: (n) => `Пляж · ${n} мин пешком`, straight: (d) => `${d} м по прямой` },
		en: { beach: (n) => `Beach · ${n} min walk`, straight: (d) => `${d} m as the crow flies` },
		bg: { beach: (n) => `Плаж · ${n} мин пеша`, straight: (d) => `${d} м по права линия` }
	};
	let LANG = CTX_T[lang] ? lang : 'ru';
	const kmDist = (w, lg) => `${fmt(lg).num(w / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${fmt(lg).km}`;
	const walkDist = (w, lg) => (w < 1000 ? `${Math.round(w / 10) * 10} ${fmt(lg).m}` : kmDist(w, lg));
	const relabel = () => {
		for (const mk of marks) for (const l of mk.ctx?.labels ?? []) if (l.make) Object.assign(l, l.make(LANG));
	};
	for (const m of marks) {
		const c = m.p.ctx;
		if (!c) continue;
		const grp = new THREE.Group();
		scene.add(grp);
		m.ctx = { grp, labels: [] };
		if (c.complex?.outline?.length > 3) {
			const P = c.complex.outline.map(([la, lo]) => wpt(la, lo, 0.012));
			const out = ribbon(P, 0.01, true);
			grp.add(out);
			m.ctx.outline = out;
			m.ctx.poly = P;
			m.ctx.labels.push({ kind: 'complex', text: c.complex.name, pos: P.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(P.length).add(new THREE.Vector3(0, 0.12, 0)) });
		}
		if (c.beach?.path?.length > 1) {
			const P = c.beach.path.map(([la, lo]) => wpt(la, lo, 0.015));
			const walk = ribbon(P, 0.016);
			walk.material.uniforms.uFlow.value = 1;
			grp.add(walk);
			m.ctx.walk = walk;
			m.ctx.labels.push({ kind: 'beach', make: (lg) => ({ text: CTX_T[lg].beach(c.beach.min), sub: CTX_T[lg].straight(c.beach.straight) }), pos: wpt(c.beach.at[0], c.beach.at[1], 0.05) });
		}
		for (const q of c.pois || []) {
			if (q.kind === 'Ресторан') continue; // the resort has its own; OSM doesn't map them
			m.ctx.labels.push({ kind: 'poi', make: (lg) => ({ text: placeName(q.kind, lg), sub: `${walkDist(q.walk, lg)} · ${q.min} ${fmt(lg).min}` }), pos: wpt(q.at[0], q.at[1], 0.03) });
		}
		if (c.centre) m.ctx.labels.push({ kind: 'poi', make: (lg) => ({ text: placeName(c.centre.name || 'Центр Обзора', lg), sub: `${kmDist(c.centre.walk, lg)} · ${c.centre.min} ${fmt(lg).min}` }), pos: wpt(c.centre.at[0], c.centre.at[1], 0.03) });
		// sunrise direction from the complex out over the sea (June → December fan), drawn on the water
		if (c.sun?.length) {
			const fan = new THREE.Group();
			const base = m.pos.clone().setY(0.02);
			const top = m.pos.y + 0.03; // inland objects sit on a hill: rays start at the complex and run down to the sea
			for (const s of [c.sun[5], c.sun[2], c.sun[11]]) {
				const a = THREE.MathUtils.degToRad(s.az);
				const d = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)); // azimuth from north, clockwise; -z is north
				const P0 = base.clone().addScaledVector(d, 0.35).setY(top), P1 = base.clone().addScaledVector(d, 1.4);
				P1.y = Math.max(0.02, heightLin(P1.x / KW + 0.5, P1.z / KH + 0.5) + 0.02);
				const r = ribbon([P0, P0.clone().lerp(P1, 0.5).setY(Math.max(0.02, heightLin((P0.x + P1.x) / 2 / KW + 0.5, (P0.z + P1.z) / 2 / KH + 0.5) + 0.02, (P0.y + P1.y) / 2)), P1], 0.012);
				r.userData.fade = true;
				r.material.uniforms.uFlow.value = -1; // fading ray
				r.userData.az = s.az;
				fan.add(r);
			}
			grp.add(fan);
			m.ctx.fan = fan;
		}
		grp.traverse((o) => o.material?.uniforms && (o.material.uniforms.uShow.value = 0));
	}
	function ctxShow(m, on) {
		if (!m?.ctx) return;
		const k = on ? 1 : 0;
		m.ctx.grp.traverse((o) => {
			const un = o.material?.uniforms;
			if (!un) return;
			gsap.to(un.uShow, { value: k * (o.parent === m.ctx.fan ? 0 : 1), duration: on ? 1.2 : 0.4 }); // rays: only the chosen month, via objectSun
			if (on) {
				un.uDraw.value = 0;
				gsap.to(un.uDraw, { value: 1, duration: o === m.ctx.walk ? 2.6 : 1.6, delay: o === m.ctx.walk ? 0.7 : 0, ease: 'power2.inOut' });
			}
		});
		if (m.ctx.hl) gsap.to(m.ctx.hl.material.uniforms.uHi, { value: k, duration: on ? 1.4 : 0.4 });
		// up close the town contours read as stray lines; the object's own story takes over
		gsap.to(U.uOutl, { value: on ? 0.1 : 1, duration: 1 });
		m.beam.visible = !on;
	}


	await yieldT();
	// ---------- detailed tile around an object: fine DEM, OSM land cover, real footprints, trees ----------
	const loadImg = (src) => imgP(src);
	// sun shadows over the detailed tile: one ortho depth pass from the sun (buildings, trees, relief)
	const SHN = mobile ? 1024 : 2048;
	const SHADOW = `#define SHN ${SHN}.
` + `uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform float uShadowK;
      float sunShadow(vec3 w, vec3 n, float ndl){ if(uShadowK<.01) return 1.;
        float tx=2.5/SHN; // texel, km
        w+=n*tx*1.5*(1.-ndl*.5); // normal offset kills grazing-light acne on the relief
        vec4 sc=uShadowMat*vec4(w,1.); vec3 q=sc.xyz/sc.w*.5+.5;
        if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
        float ta=sqrt(max(0.,1.-ndl*ndl))/max(ndl,.08); float b=(.0004+tx*.6*min(ta,6.))/5.9, s=0., t=1./SHN;
        for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=step(q.z-b, texture2D(uShadowMap,q.xy+vec2(i,j)*t).r);
        float e=max(abs(q.x-.5),abs(q.y-.5)); return mix(1.,mix(1.,s/9.,uShadowK),1.-smoothstep(.42,.5,e)); }
      `;
	const shadowRT = new THREE.WebGLRenderTarget(SHN, SHN, { depthTexture: new THREE.DepthTexture(SHN, SHN), depthBuffer: true });
	shadowRT.depthTexture.type = THREE.UnsignedIntType;
	U.uShadowMap.value = shadowRT.depthTexture;
	const SHR = 1.25; // half-size, km
	const shadowCam = new THREE.OrthographicCamera(-SHR, SHR, SHR, -SHR, 0.1, 6);
	shadowCam.layers.set(1);
	const shadowDepth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
	let shadowKey = '';
	function renderShadow() {
		const m = current;
		const on = m?.tile?.grp.visible && U.uSunElev.value > 0.015;
		gsap.to(U.uShadowK, { value: on ? THREE.MathUtils.smoothstep(U.uSunElev.value, 0.015, 0.09) : 0, duration: 0.3, overwrite: true });
		if (!on) return;
		const sv = U.uSun.value;
		const key = m.slug + sv.x.toFixed(4) + sv.y.toFixed(4) + sv.z.toFixed(4);
		if (key === shadowKey) return;
		shadowKey = key;
		shadowCam.position.copy(m.pos).addScaledVector(sv, 3);
		shadowCam.up.set(0, 1, 0);
		if (Math.abs(sv.y) > 0.99) shadowCam.up.set(0, 0, -1);
		shadowCam.lookAt(m.pos);
		shadowCam.updateMatrixWorld();
		U.uShadowMat.value.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse);
		const ov = scene.overrideMaterial, rt = renderer.getRenderTarget();
		scene.overrideMaterial = shadowDepth;
		renderer.setRenderTarget(shadowRT);
		renderer.clear();
		renderer.render(scene, shadowCam);
		renderer.setRenderTarget(rt);
		scene.overrideMaterial = ov;
	}
	const tileMat = new THREE.ShaderMaterial({
		uniforms: { ...U, uGround: { value: null }, uPaint: { value: new THREE.Vector4(0, 0, 0, 0) }, uShow: { value: 0 } },
		transparent: true,
		vertexShader: `attribute float edge; varying vec3 vW, vN; varying vec2 vUv; varying float vE;
      void main(){ vUv=uv; vE=edge; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader:
			COMMON +
			`uniform sampler2D uGround, uAO; uniform vec4 uPaint; uniform float uShow; varying vec3 vW, vN; varying vec2 vUv; varying float vE;
      `+SHADOW+`
      void main(){ vec4 g=texture2D(uGround,vUv); if(uPaint.a>.5){ if(uDL<.02) discard; g=vec4(uPaint.rgb,uDL); } float a=g.a*vE*uShow; if(a<.01) discard;
        vec3 n=normalize(vN); float ng=1.-smoothstep(-.07,.03,uSunElev);
        float ndl=max(dot(n,uSun),0.); float lit=ndl*cloudShadow(vW)*sunShadow(vW,n,ndl);
        vec3 b0=g.rgb; float occ=1.;
        if(uDL>.001){ // OSM land cover is flat paint: give each class its own summer texture
          vec2 q=vW.xz; float n1=fbm(q*5.), n2=noise(q*90.), n3=noise(q*2.1+9.), n4=noise(q*260.);
          float bare=1.-smoothstep(.035,.075,distance(g.rgb,vec3(.541,.514,.439)));
          float crop=1.-smoothstep(.03,.06,distance(g.rgb,vec3(.518,.486,.345)));
          float lawn=smoothstep(.27,.31,g.r)*(1.-smoothstep(.47,.50,g.r))*smoothstep(-.03,.0,g.g-g.r)*smoothstep(.06,.10,g.g-g.b);
          float wood=smoothstep(.05,.10,g.g-g.r)*(1.-smoothstep(.36,.42,g.r));
          float sand=smoothstep(.66,.74,g.r)*smoothstep(.10,.17,g.r-g.b);
          vec3 meadow=mix(vec3(.55,.50,.31),vec3(.32,.38,.20),smoothstep(.28,.62,n1*.7+n3*.35))*(.84+.2*n2+.14*n4);
          float ang=floor(n3*4.)*.8; float row=.5+.5*sin(dot(q,vec2(cos(ang),sin(ang)))*420.); float rf=1.-smoothstep(.3,1.2,fwidth(dot(q,vec2(cos(ang),sin(ang)))*420.));
          vec3 field=mix(vec3(.68,.56,.32),vec3(.42,.45,.24),smoothstep(.45,.55,n3))*(.9+.14*n2)*(1.-.08*row*rf);
          vec3 d=satur(g.rgb,1.35)*1.12;
          d=mix(d,meadow,bare); d=mix(d,mix(vec3(.36,.42,.21),vec3(.24,.33,.16),smoothstep(.3,.65,n1))*(.82+.22*n2+.14*n4),lawn); d=mix(d,field,crop); d=mix(d,vec3(.17,.29,.12)*(.75+.6*n2),wood); d=mix(d,vec3(.74,.63,.44)*(.93+.1*n4),sand); d=min(d,vec3(.70,.68,.64)+sand);
          d=mix(d,vec3(.60,.52,.38),1.-smoothstep(.80,1.,g.a));
          b0=mix(b0,d,uDL); occ=mix(1.,1.-.55*texture2D(uAO,vUv).r,uDL); }
        vec3 c=b0*(ambColor(n.y)*1.55*occ+sunColor()*lit*1.05*mix(1.,occ,.35));
        // night: pools glow, streets carry warm lamp light
        float pool=smoothstep(.25,.45,g.b-g.r)*smoothstep(.55,.7,g.g);
        float sat=max(g.r,max(g.g,g.b))-min(g.r,min(g.g,g.b));
        float street=smoothstep(.8,.86,g.r)*(1.-smoothstep(.04,.1,sat));
        c+=vec3(.25,.85,1.)*pool*(.25+.9*ng)*.6*(1.-uDL) + vec3(1.,.66,.34)*street*ng*.22;
        c=mix(c,vec3(.25,1.05,1.15)*(.7+.5*lit),pool*uDL);
        { float la=texture2D(uGround,vUv,3.5).a, w=noise(vW.xz*70.+uTime*.15)*.10+.05*sin(uTime*.9+noise(vW.xz*9.)*9.);
          float fo=smoothstep(.10,.02,abs(la-.46-w))*step(uPaint.a,.5); c=mix(c,vec3(2.4),fo*uDL*.8); }
        c+=cursorLight(vW)*.8;
        gl_FragColor=vec4(tone(fogged(c,vW,.0029)),a); }`
	});
	const fpMat = new THREE.ShaderMaterial({
		uniforms: { ...U, uShow: { value: 0 } },
		transparent: true,
		vertexShader: `attribute float hi, hm; attribute vec2 rf; varying vec3 vW, vN; varying float vHi, vHm; varying vec2 vRf;
      void main(){ vHi=hi; vRf=rf; vHm=hm; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader:
			COMMON +
			`uniform float uShow; varying vec3 vW, vN; varying float vHi, vHm; varying vec2 vRf;
      `+SHADOW+`
      void main(){ if(uShow<.01) discard;
        vec3 n=normalize(vN); float day=smoothstep(-.10,.25,uSunElev); float ng=1.-smoothstep(-.07,.03,uSunElev);
        float ndl=max(dot(n,uSun),0.); float lit=ndl*cloudShadow(vW)*sunShadow(vW,n,ndl);
        float roof=step(.5,vRf.x), wall=1.-roof;
        vec3 base=mix(vec3(.86,.84,.80),vec3(.95,.93,.9),roof);
        { float s=vRf.y; vec3 wl=s<.45?vec3(.86,.82,.74):s<.7?vec3(.86,.75,.58):s<.88?vec3(.82,.65,.51):vec3(.76,.78,.78);
          vec3 tile=mix(vec3(.74,.33,.19),vec3(.62,.25,.15),fract(s*5.))*(.9+.2*noise(vW.xz*900.));
          base=mix(base,mix(wl,mix(vec3(.66,.63,.57),tile,step(1.5,vRf.x)),roof),uDL); }
        float ao=mix(.62,1.,smoothstep(0.,7.,vHm));
        vec3 c=base*(ambColor(n.y)*1.6+sunColor()*lit*1.1)*mix(1.,ao,wall);
        // floors and windows (3 m storeys, ~4 m bays)
        float along=(abs(n.x)>abs(n.z)?vW.z:vW.x)*1000.;
        vec2 f=vec2(fract(along/3.6),fract(vHm/3.));
        float win=step(.22,f.x)*step(f.x,.78)*step(.28,f.y)*step(f.y,.78)*wall*step(1.,vHm);
        float fw=fwidth(along/3.6)+fwidth(vHm/3.);
        win*=1.-smoothstep(.3,.9,fw);
        c=mix(c,c*vec3(.55,.62,.72),win*(1.-ng)*.55);                 // glass reads darker by day
        { float st=fract(vHm/3.), far=1.-smoothstep(.35,1.1,fwidth(vHm/3.));   // balcony slabs with the shade under them
          c*=1.+wall*uDL*far*(.14*step(st,.16)-.18*smoothstep(.70,.95,st)); }
        float on=step(.45,hash(floor(vec2(along/3.6,vHm/3.))+floor(vW.xz*91.)));
        c+=vec3(1.,.72,.42)*win*on*ng*1.6;
        c=mix(c,c*.55+vec3(.02,.025,.04),ng*.35);
        // the object's complex: warm stone, glowing parapets
        float par=smoothstep(.85,1.,fract(vHm/3.))*wall*step(2.,vHm)*0.;
        c=mix(c,c*vec3(1.22,1.07,.86)+vec3(.1,.07,.035),vHi*(1.-.75*uDL));
        c+=vec3(1.,.74,.42)*vHi*(step(.5,n.y)*.1+win*on*.5*(1.-day*.6));
        c+=cursorLight(vW)*.6;
        gl_FragColor=vec4(tone(fogged(c,vW,.0029)),uShow); }`
	});
	// one shared promise per object: callers during the (now yielding) build wait instead of getting null
	function loadTile(m) {
		return (m.tileP ??= buildTile(m));
	}
	async function buildTile(m) {
		if (m.tile !== undefined) return m.tile;
		m.tile = null;
		const base = `/objects/${m.slug}/tile/`;
		let meta, gBlob, hImg;
		try {
			[meta, gBlob, hImg] = await Promise.all([
				fetch(base + 'tile.json').then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
				fetch(base + 'ground.webp').then((r) => (r.ok ? r.blob() : Promise.reject(r.status))),
				loadImg(base + 'height.png')
			]);
		} catch {
			return null;
		}
		// decoded from the Blob, so off the main thread (from an <img> createImageBitmap decodes synchronously):
		// the texture (phones get 2048²) and a small copy for tree scattering
		const small = { resizeWidth: 512, resizeHeight: 512, resizeQuality: 'medium' };
		let gBmp = null, gSmall;
		try {
			[gBmp, gSmall] = await Promise.all([
				createImageBitmap(gBlob, { imageOrientation: 'flipY', ...(mobile ? { resizeWidth: 2048, resizeHeight: 2048, resizeQuality: 'high' } : {}) }),
				createImageBitmap(gBlob, small)
			]);
		} catch {
			gBmp = null;
			gSmall = await loadImg(base + 'ground.webp'); // no createImageBitmap options: plain image for both uses
		}
		await yieldT();
		const [S, N, Wl, E] = meta.bbox;
		const hc = Object.assign(document.createElement('canvas'), { width: hImg.width, height: hImg.height }).getContext('2d', { willReadFrequently: true });
		hc.drawImage(hImg, 0, 0);
		const hd = hc.getImageData(0, 0, hImg.width, hImg.height).data, HN = hImg.width;
		const fineAt = (fu, fv) => {
			// fu, fv in 0..1 over the tile (v down = south); metres, sea clamped to 0
			const x = Math.min(HN - 1.001, Math.max(0, fu * (HN - 1))), y = Math.min(HN - 1.001, Math.max(0, fv * (HN - 1)));
			const i0 = Math.floor(x), j0 = Math.floor(y), ax = x - i0, ay = y - j0;
			const h = (i, j) => {
				const k = (j * HN + i) * 4;
				return Math.max(0, ((hd[k] << 8) | hd[k + 1]) / 10 - 1000);
			};
			return (h(i0, j0) * (1 - ax) + h(i0 + 1, j0) * ax) * (1 - ay) + (h(i0, j0 + 1) * (1 - ax) + h(i0 + 1, j0 + 1) * ax) * ay;
		};
		const toW = (lat, lon) => {
			const [u, v] = proj.uv(lat, lon);
			return [(u - 0.5) * KW, (v - 0.5) * KH, u, v];
		};
		const EDGE = 0.1; // outer band where the tile melts into the coarse model
		const SEG = mobile ? 160 : 256;
		const pos = new Float32Array((SEG + 1) ** 2 * 3), uv = new Float32Array((SEG + 1) ** 2 * 2), edge = new Float32Array((SEG + 1) ** 2);
		const groundY = (fu, fv) => {
			const [x, z, u, v] = toW(N - (N - S) * fv, Wl + (E - Wl) * fu);
			const e = Math.min(fu, 1 - fu, fv, 1 - fv) / EDGE;
			const w = THREE.MathUtils.smoothstep(e, 0, 1);
			const fine = (fineAt(fu, fv) / 1000) * EX;
			return [x, THREE.MathUtils.lerp(heightLin(u, v), fine, w) + 0.003, z, w];
		};
		for (let j = 0, k = 0; j <= SEG; j++)
			for (let i = 0; i <= SEG; i++, k++) {
				const fu = i / SEG, fv = j / SEG;
				const [x, y, z, w] = groundY(fu, fv);
				pos.set([x, y, z], k * 3);
				uv.set([fu, 1 - fv], k * 2);
				edge[k] = w;
			}
		const idx = [];
		for (let j = 0; j < SEG; j++)
			for (let i = 0; i < SEG; i++) {
				const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1;
				idx.push(a, c, b, b, c, d);
			}
		const gg = new THREE.BufferGeometry();
		gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		gg.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
		gg.setIndex(idx);
		gg.computeVertexNormals();
		const gt = new THREE.Texture(gBmp || gSmall);
		if (gBmp) gt.flipY = false; // already flipped while decoding
		gt.anisotropy = renderer.capabilities.getMaxAnisotropy();
		gt.needsUpdate = true;
		renderer.initTexture(gt); // upload in its own task, not in the frame the tile appears
		await yieldT();
		const aoN = mobile ? 1024 : 2048;
		const aoC = Object.assign(document.createElement('canvas'), { width: aoN, height: aoN }), ax = aoC.getContext('2d');
		ax.fillStyle = '#000';
		ax.fillRect(0, 0, aoN, aoN);
		ax.filter = `blur(${aoN / 700}px)`;
		ax.fillStyle = '#fff';
		ax.beginPath();
		for (const b of meta.buildings) {
			b.p.forEach(([la, lo], i) => ax[i ? 'lineTo' : 'moveTo'](((lo - Wl) / (E - Wl)) * aoN, ((N - la) / (N - S)) * aoN));
			ax.closePath();
		}
		ax.fill();
		const aoT = new THREE.CanvasTexture(aoC);
		aoT.colorSpace = THREE.NoColorSpace;
		const mat = tileMat.clone();
		mat.uniforms = { ...U, uAO: { value: aoT }, uPaint: { value: new THREE.Vector4(0, 0, 0, 0) }, uGround: { value: gt }, uShow: { value: 0 } };
		mat.side = THREE.DoubleSide;
		const ground = new THREE.Mesh(gg, mat);
		ground.layers.enable(1);
		ground.renderOrder = 1;
		ground.frustumCulled = false;
		const grp = new THREE.Group();
		grp.add(ground);
		await yieldT();
		if (dayLook)
			for (const [list, w, rgb, lift] of [[meta.paths || [], 0.0046, [0.62, 0.57, 0.47], 0.0009], [(meta.roads || []).map((q) => q[1]), 0.0085, [0.47, 0.47, 0.47], 0.0013]]) {
				const rp = [], ru = [], re = [], ri = [];
				for (const line of list) {
					const L = [];
					for (let i = 0; i < line.length; i++) { // follow the relief: a point every ~20 m
						const [la, lo] = line[i], nx = line[i + 1];
						const n = nx ? Math.max(1, Math.ceil(Math.hypot((nx[0] - la) * 111, (nx[1] - lo) * 81.5) / 0.02)) : 1;
						for (let k = 0; k < (nx ? n : 1); k++) L.push([(lo + (nx ? ((nx[1] - lo) * k) / n : 0) - Wl) / (E - Wl), (N - la - (nx ? ((nx[0] - la) * k) / n : 0)) / (N - S)]);
					}
					const G3 = L.map(([a, b]) => groundY(a, b));
					let prev = -1;
					for (let i = 0; i < L.length; i++) {
						const [a, b] = L[i], A = G3[Math.max(0, i - 1)], B = G3[Math.min(L.length - 1, i + 1)];
						if (Math.min(a, 1 - a, b, 1 - b) < 0.02) { prev = -1; continue; }
						const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, ox = (-dz / l) * w * 0.5, oz = (dx / l) * w * 0.5, v = rp.length / 3;
						rp.push(G3[i][0] + ox, G3[i][1] + lift, G3[i][2] + oz, G3[i][0] - ox, G3[i][1] + lift, G3[i][2] - oz);
						ru.push(a, 1 - b, a, 1 - b);
						re.push(G3[i][3], G3[i][3]);
						if (prev >= 0) ri.push(prev, prev + 1, v, prev + 1, v + 1, v);
						prev = v;
					}
				}
				if (!ri.length) continue;
				const rg = new THREE.BufferGeometry();
				rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
				rg.setAttribute('normal', new THREE.Float32BufferAttribute(rp.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
				rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
				rg.setAttribute('edge', new THREE.Float32BufferAttribute(re, 1));
				rg.setIndex(ri);
				const rm = tileMat.clone();
				rm.uniforms = { ...mat.uniforms, uPaint: { value: new THREE.Vector4(...rgb, 1) }, uShow: { value: 0 } };
				rm.side = THREE.DoubleSide;
				rm.polygonOffset = true;
				rm.polygonOffsetFactor = -2;
				rm.polygonOffsetUnits = -4;
				const rmesh = new THREE.Mesh(rg, rm);
				rmesh.frustumCulled = false;
				rmesh.renderOrder = 1.5;
				grp.add(rmesh);
			}
		// footprints: walls + roofs, sitting on the fine ground; complex buildings flagged for the warm highlight
		const P = [], Nn = [], HI = [], HM = [], RF = [], I = [];
		// OSM has no heights for the complex: take the storeys from the listing («3 из 7»)
		const storeys = +(/из\s*(\d+)/.exec(m.p.floor || '')?.[1] || 0);
		const rings = [];
		const ringArea = (R) => Math.abs(R.reduce((a, [x, z], i) => a + x * R[(i + 1) % R.length][1] - R[(i + 1) % R.length][0] * z, 0) / 2);
		const poly = m.ctx?.poly;
		const fu = (lon) => (lon - Wl) / (E - Wl), fv = (lat) => (N - lat) / (N - S);
		for (const b of meta.buildings) {
			const ring = b.p.map(([la, lo]) => toW(la, lo));
			if (ring.length < 3) continue;
			let cx = 0, cz = 0, gmin = 1e9;
			for (const [x, z] of ring) { cx += x; cz += z; }
			cx /= ring.length; cz /= ring.length;
			const inner = b.p.every(([la, lo]) => Math.min(fu(lo), 1 - fu(lo), fv(la), 1 - fv(la)) > EDGE * 1.05);
			if (!inner) continue;
			for (const [la, lo] of b.p) gmin = Math.min(gmin, groundY(fu(lo), fv(la))[1]);
			// complex = its OSM grounds, or (when the grounds aren't mapped) the blocks right around the pin
			const hi = poly ? (inPoly(cx, cz, poly) ? 1 : 0) : Math.hypot(cx - m.pos.x, cz - m.pos.z) < 0.11 ? 1 : 0;
			const bh = hi && storeys && ringArea(ring) > 0.00015 ? Math.max(b.h, storeys * 3) : b.h;
			const y0 = gmin - 0.002, y1 = gmin + bh * HBm + 0.002;
			rings.push({ r: ring.map(([x, z]) => ({ x, z })), cx, cz, y0: gmin, h: bh });
			const seed = Math.abs(Math.sin(cx * 912.7 + cz * 377.3) * 43758.5453) % 1;
			// orientation: make the ring counter-clockwise seen from above (x right, z down)
			let area = 0;
			for (let i = 0; i < ring.length; i++) { const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length]; area += x1 * z2 - x2 * z1; }
			const R2 = area > 0 ? ring : [...ring].reverse();
			for (let i = 0; i < R2.length; i++) {
				const [x1, z1] = R2[i], [x2, z2] = R2[(i + 1) % R2.length];
				const nx = z2 - z1, nz = -(x2 - x1), nl = Math.hypot(nx, nz) || 1;
				const v0 = P.length / 3;
				P.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y1, z1);
				for (let q = 0; q < 4; q++) { Nn.push(nx / nl, 0, nz / nl); HI.push(hi); }
				HM.push(0, 0, bh, bh);
				RF.push(0, seed, 0, seed, 0, seed, 0, seed);
				I.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2);
			}
			// small houses get a tiled hip roof, everything else a flat one
			const sd = R2.length === 4 ? [0, 1, 2, 3].map((i) => Math.hypot(R2[(i + 1) % 4][0] - R2[i][0], R2[(i + 1) % 4][1] - R2[i][1])) : null;
			const low = bh <= 9;
			if (dayLook && low && sd && Math.min(...sd) > 0.004 && Math.min(...sd) < 0.021 && Math.max(...sd) < 0.11) {
				const o = sd[0] + sd[2] >= sd[1] + sd[3] ? 0 : 1; // start of a long side
				const q = [0, 1, 2, 3].map((i) => R2[(i + o) % 4]);
				const sh = (sd[1 - o] + sd[3 - o]) / 2, lg = (sd[o] + sd[o + 2]) / 2, ry = y1 + sh * 0.34 * 1.25, ins = Math.min(0.5, (sh * 0.5) / lg);
				const mA = [(q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2], mB = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2];
				const e0 = [mA[0] + (mB[0] - mA[0]) * ins, ry, mA[1] + (mB[1] - mA[1]) * ins], e1 = [mB[0] + (mA[0] - mB[0]) * ins, ry, mB[1] + (mA[1] - mB[1]) * ins];
				const c = q.map(([x, z]) => [cx + (x - cx) * 1.07, y1 - 0.0004, cz + (z - cz) * 1.07]);
				for (const f of [[c[0], c[1], e1], [c[0], e1, e0], [c[2], c[3], e0], [c[2], e0, e1], [c[1], c[2], e1], [c[3], c[0], e0]]) {
					const ux = f[1][0] - f[0][0], uy = f[1][1] - f[0][1], uz = f[1][2] - f[0][2], vx = f[2][0] - f[0][0], vy = f[2][1] - f[0][1], vz = f[2][2] - f[0][2];
					const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
					const l = (Math.hypot(nx, ny, nz) || 1) * (ny < 0 ? -1 : 1), v0 = P.length / 3;
					for (const p of f) { P.push(...p); Nn.push(nx / l, ny / l, nz / l); HI.push(hi); HM.push(bh); RF.push(2, seed); }
					I.push(v0, v0 + 1, v0 + 2);
				}
				continue;
			}
			const tri = THREE.ShapeUtils.triangulateShape(R2.map(([x, z]) => new THREE.Vector2(x, z)), []);
			const r0 = P.length / 3;
			for (const [x, z] of R2) { P.push(x, y1, z); Nn.push(0, 1, 0); HI.push(hi); HM.push(bh); RF.push(dayLook && low && ringArea(ring) < 0.0005 ? 2 : 1, seed); }
			for (const [a, b2, c] of tri) I.push(r0 + a, r0 + c, r0 + b2);
		}
		if (P.length) {
			const bg = new THREE.BufferGeometry();
			bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
			bg.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
			bg.setAttribute('hi', new THREE.Float32BufferAttribute(HI, 1));
			bg.setAttribute('hm', new THREE.Float32BufferAttribute(HM, 1));
			bg.setAttribute('rf', new THREE.Float32BufferAttribute(RF, 2));
			bg.setIndex(I);
			const bm = fpMat.clone();
			bm.uniforms = { ...U, uShow: { value: 0 } };
			bm.side = THREE.DoubleSide;
			const bmesh = new THREE.Mesh(bg, bm);
			bmesh.layers.enable(1);
			bmesh.frustumCulled = false;
			bmesh.renderOrder = 2;
			grp.add(bmesh);
		}
		await yieldT();
		// trees: OSM trees + felt crowns scattered over woods, parks and lawns read from the ground texture
		{
			const gc = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }).getContext('2d', { willReadFrequently: true });
			gc.drawImage(gSmall, 0, 0, 512, 512);
			const gd = gc.getImageData(0, 0, 512, 512).data;
			let rnd = 11;
			const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
			const pts = meta.trees.map(([la, lo]) => [fu(lo), fv(la), 1]);
			const WANT = mobile ? 3200 : dayLook ? 15000 : 7000;
			for (let k = 0; k < WANT * 6 && pts.length < WANT; k++) {
				const a = rand(), b = rand();
				const q = (Math.floor(b * 511) * 512 + Math.floor(a * 511)) * 4;
				const r = gd[q], g = gd[q + 1], bl = gd[q + 2], al = gd[q + 3];
				if (al < 200) continue;
				const wood = g > r + 15 && g > bl + 30 && r < 115; // dark green
				const park = g > r + 8 && g > bl + 35 && r >= 115 && r < 160;
				if ((wood && rand() < 0.9) || (park && rand() < 0.18)) pts.push([a, b, wood ? 1.15 : 0.9]);
				// gardens between the houses and scrub on open land
				else if (dayLook && Math.abs(r - 141) < 14 && Math.abs(g - 136) < 14 && Math.abs(bl - 128) < 14 && rand() < 0.16) pts.push([a, b, 0.8]);
				else if (dayLook && Math.abs(r - 138) < 7 && Math.abs(bl - 112) < 9 && rand() < 0.09) pts.push([a, b, 0.7]);
			}
			const inner = pts.filter(([a, b]) => Math.min(a, 1 - a, b, 1 - b) > EDGE);
			const tm = modelMat('TREE', { NOHOLE: 1 });
			tm.uniforms.uNear.value.set(1e3, 1e3 + 1);
			const crownG = new THREE.IcosahedronGeometry(1, 1);
			if (dayLook) { // lumpy crowns instead of perfect balls (same offset for shared corners)
				const cp = crownG.attributes.position;
				for (let i = 0; i < cp.count; i++) {
					const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), k = 1 + 0.2 * Math.sin(x * 5.1 + z * 3.7) * Math.cos(y * 4.3 + x * 2.2);
					cp.setXYZ(i, x * k, y * k, z * k);
				}
				crownG.computeVertexNormals();
			}
			const trees = new THREE.InstancedMesh(crownG, tm, inner.length);
			const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
			inner.forEach(([a, b, s], i) => {
				const [x, y, z] = groundY(a, b);
				const r = (0.0028 + rand() * 0.0022) * s;
				ps.set(x, y + r * 1.3, z);
				sc.set(r, r * 1.45, r);
				trees.setMatrixAt(i, m4.compose(ps, q, sc));
				const h = rand();
				trees.setColorAt(i, col.setRGB(0.13 + h * 0.07, 0.22 + h * 0.08, 0.1 + h * 0.03));
			});
			trees.frustumCulled = false;
			trees.layers.enable(1);
			trees.visible = false;
			grp.add(trees);
			m.tileTrees = trees;
		}

		// life layer: cars on real streets, people on footways and on the route to the beach, bathers, boards
		{
			const toPts = (line, lift) => line.map(([la, lo]) => {
				const a = fu(lo), b = fv(la);
				const [x, y, z] = groundY(a, b);
				return new THREE.Vector3(x, y + lift, z);
			});
			const A0 = toW(N, Wl), B0 = toW(S, E);
			const wUV = (x, z) => [(x - A0[0]) / (B0[0] - A0[0]), (z - A0[1]) / (B0[1] - A0[1])];
			const wLL = (x, z) => { const [a, b] = wUV(x, z); return [N - (N - S) * b, Wl + (E - Wl) * a]; };
			const innerPt = ([la, lo]) => Math.min(fu(lo), 1 - fu(lo), fv(la), 1 - fv(la)) > EDGE * 1.1;
			const mkLine = (P) => {
				const cum = [0];
				for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
				return { P, cum, len: cum.at(-1) };
			};
			const lines = (arr, lift) => arr.map((l) => l.filter(innerPt)).filter((l) => l.length > 1).map((l) => mkLine(toPts(l, lift))).filter((l) => l.len > 0.03);
			const roadsL = lines((meta.roads || []).map((r) => r[1]), 0.0025);
			const pathsL = lines(meta.paths || [], 0.0025);
			const walkL = m.p.ctx?.beach?.path ? mkLine(toPts(m.p.ctx.beach.path, 0.0025)) : null;
			const coastL = lines(meta.coast || [], 0);
			let rnd = 23;
			const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
			const pick = (L) => {
				const tot = L.reduce((a, l) => a + l.len, 0);
				let x = rand() * tot;
				for (const l of L) if ((x -= l.len) <= 0) return l;
				return L[0];
			};
			const agents = [];
			// kind: 0 car, 1 walker, 2 beach-route walker, 3 bather on sand, 4 swimmer, 5 board
			const NCAR = roadsL.length ? (mobile ? 50 : 140) : 0, NWALK = pathsL.length ? (mobile ? 140 : 380) : 0, NROUTE = walkL ? (mobile ? 24 : 50) : 0;
			for (let i = 0; i < NCAR; i++) agents.push({ k: 0, l: pick(roadsL), s: 0, v: (0.006 + rand() * 0.006) * 2.2, dir: rand() < 0.5 ? 1 : -1, r: rand() });
			for (let i = 0; i < NWALK; i++) agents.push({ k: 1, l: pick(pathsL), s: 0, v: (0.0011 + rand() * 0.0006) * 3, dir: rand() < 0.5 ? 1 : -1, r: rand() });
			for (let i = 0; i < NROUTE; i++) agents.push({ k: 2, l: walkL, s: 0, v: (0.0011 + rand() * 0.0005) * 3, dir: i % 3 ? 1 : -1, r: rand() });
			// beach: points along the real shoreline, on the sand (land side) and in the water (sea side)
			const beachOK = (v) => {
				if (!meta.beaches?.length) return true;
				const [la, lo] = wLL(v.x, v.z);
				return meta.beaches.some((b) => {
					let c = false;
					for (let i = 0, j = b.length - 1; i < b.length; j = i++)
						if (b[i][0] > la !== b[j][0] > la && lo < ((b[j][1] - b[i][1]) * (la - b[i][0])) / (b[j][0] - b[i][0]) + b[i][1]) c = !c;
					return c;
				});
			};
			const NB = coastL.length ? (mobile ? 160 : 420) : 0;
			for (let i = 0, tries = 0; i < NB && tries < NB * 30; tries++) {
				const l = pick(coastL), s0 = rand() * l.len;
				let k = 1;
				while (k < l.cum.length - 1 && l.cum[k] < s0) k++;
				const a = l.P[k - 1], b = l.P[k], t = (s0 - l.cum[k - 1]) / (l.cum[k] - l.cum[k - 1] || 1);
				const base = a.clone().lerp(b, t);
				const nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
				// OSM coastline: land on the left of the way direction
				const kind = rand() < 0.7 ? 3 : 4;
				// OSM coastline keeps land on its left; in our x-east/z-south frame that is -(normal)
				const off = kind === 3 ? -(0.006 + rand() * 0.03) : 0.004 + rand() * 0.02;
				const p = base.clone().add(new THREE.Vector3((nx / nl) * off, 0, (nz / nl) * off));
				if (kind === 3 && !beachOK(p)) continue;
				p.y = kind === 3 ? groundY(...wUV(p.x, p.z))[1] + 0.002 : 0.004;
				agents.push({ k: kind, p, ph: rand() * 6.28, r: rand() });
				i++;
			}
			if (coastL.length)
				for (let i = 0; i < (mobile ? 3 : 6); i++) {
					const l = pick(coastL), s0 = rand() * l.len;
					let k = 1;
					while (k < l.cum.length - 1 && l.cum[k] < s0) k++;
					const a = l.P[k - 1], b = l.P[k];
					const nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
					const o = 0.05 + rand() * 0.08;
					const p = a.clone().add(new THREE.Vector3((nx / nl) * o, 0, (nz / nl) * o));
					p.y = 0.004;
					agents.push({ k: 5, p, c: p.clone(), ph: rand() * 6.28, r: rand(), dx: (b.x - a.x) / (l.cum[k] - l.cum[k - 1] || 1), dz: (b.z - a.z) / (l.cum[k] - l.cum[k - 1] || 1) });
				}
			if (dayLook && meta.beaches?.length) { // rows of parasols on the mapped beaches
				const um = [], cap = mobile ? 500 : 1600;
				for (const l of coastL)
					for (let s = 0.004; s < l.len && um.length < cap; s += 0.0075) {
						if (Math.sin(s * 21) < -0.35) continue; // free beach between the rows
						let k = 1;
						while (k < l.cum.length - 1 && l.cum[k] < s) k++;
						const a = l.P[k - 1], b = l.P[k], t = (s - l.cum[k - 1]) / (l.cum[k] - l.cum[k - 1] || 1);
						const nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
						for (const off of [0.013, 0.02, 0.027]) {
							const p = a.clone().lerp(b, t).add(new THREE.Vector3((-nx / nl) * off, 0, (-nz / nl) * off));
							if (!beachOK(p)) continue;
							p.y = groundY(...wUV(p.x, p.z))[1] + 0.0028;
							um.push([p, Math.floor(s / 0.12) % 3]);
						}
					}
				if (um.length) {
					const pm = modelMat('TREE', { NOHOLE: 1 });
					pm.uniforms.uNear.value.set(1e3, 1e3 + 1);
					const par = new THREE.InstancedMesh(new THREE.ConeGeometry(0.0021, 0.0011, 8), pm, um.length);
					const mm = new THREE.Matrix4(), cc = [new THREE.Color(0.95, 0.93, 0.86), new THREE.Color(0.1, 0.5, 0.56), new THREE.Color(0.95, 0.66, 0.24)];
					um.forEach(([p, c], i) => (par.setMatrixAt(i, mm.makeTranslation(p.x, p.y, p.z)), par.setColorAt(i, cc[c])));
					par.frustumCulled = false;
					par.layers.enable(1);
					grp.add(par);
				}
			}
			for (const a of agents) if (a.l) a.s = rand() * a.l.len;
			const NA = agents.length;
			const apos = new Float32Array(NA * 3), akind = new Float32Array(NA), arank = new Float32Array(NA), adir = new Float32Array(NA);
			agents.forEach((a, i) => { akind[i] = a.k; arank[i] = a.r; adir[i] = a.dir > 0 ? 1 : 0; });
			const ag = new THREE.BufferGeometry();
			ag.setAttribute('position', new THREE.BufferAttribute(apos, 3));
			ag.setAttribute('kind', new THREE.BufferAttribute(akind, 1));
			ag.setAttribute('rank', new THREE.BufferAttribute(arank, 1));
			ag.setAttribute('fwd', new THREE.BufferAttribute(adir, 1));
			const lifeMat = new THREE.ShaderMaterial({
				uniforms: { ...U, uPx: { value: renderer.getPixelRatio() }, uShow: { value: 0 }, uBusy: { value: 1 } },
				transparent: true,
				depthWrite: false,
				vertexShader: `attribute float kind, rank, fwd; uniform float uPx, uSunElev, uShow, uBusy; varying float vK, vA, vF, vN;
          void main(){ vK=kind; vF=fwd; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
            float day=smoothstep(-.05,.2,uSunElev); vN=1.-smoothstep(-.07,.03,uSunElev);
            // how busy each kind is at this hour (rank decides who is out)
            float busy = kind<.5 ? mix(.35,1.,day) : kind<2.5 ? mix(.12,1.,day) : kind<3.5 ? day*day : kind<4.5 ? day*day*.8 : day;
            vA = step(rank, busy*uBusy)*uShow;
            float px = kind<.5 ? 5.5 : kind>4.5 ? 6. : 3.6;
            gl_PointSize = clamp(px/(-mv.z), 1.3, kind<.5?4.5:3.2)*uPx; }`,
				fragmentShader: `varying float vK, vA, vF, vN; void main(){ if(vA<.01) discard; vec2 d=gl_PointCoord-.5; float r=length(d); if(r>.5) discard;
          vec3 day = vK<.5 ? mix(vec3(.92,.92,.9),vec3(.75,.2,.15),step(.82,fract(vF*7.13+vK))) : vK<2.5 ? vec3(.98,.88,.74) : vK<3.5 ? vec3(1.,.62,.42) : vK<4.5 ? vec3(.95,.95,.9) : vec3(1.,.95,.85);
          vec3 night = vK<.5 ? mix(vec3(1.,.18,.08),vec3(1.,.92,.75),vF)*2. : vec3(1.,.8,.55)*.9;
          vec3 c=mix(day,night,vN);
          float a=(1.-smoothstep(.3,.5,r))*vA;
          gl_FragColor=vec4(c,a); }`
			});
			const lifePts = new THREE.Points(ag, lifeMat);
			lifePts.frustumCulled = false;
			lifePts.renderOrder = 5;
			grp.add(lifePts);
			const tv = new THREE.Vector3();
			const along = (a, dt) => {
				const l = a.l;
				a.s += a.v * a.dir * dt;
				if (a.s > l.len || a.s < 0) {
					if (a.k === 0 && rand() < 0.5) a.s = a.s > l.len ? a.s - l.len : a.s + l.len;
					else { a.dir *= -1; a.s = Math.min(l.len, Math.max(0, a.s)); }
				}
				let k = 1;
				while (k < l.cum.length - 1 && l.cum[k] < a.s) k++;
				const p0 = l.P[k - 1], p1 = l.P[k];
				tv.lerpVectors(p0, p1, (a.s - l.cum[k - 1]) / (l.cum[k] - l.cum[k - 1] || 1));
				if (a.k === 0) {
					const nx = -(p1.z - p0.z), nz = p1.x - p0.x, nl = Math.hypot(nx, nz) || 1;
					tv.x += (nx / nl) * 0.003 * a.dir;
					tv.z += (nz / nl) * 0.003 * a.dir;
				}
				return tv;
			};
			m.lifeMat = lifeMat;
			m.walkLine = walkL;
			m.updateLife = (dt, time) => {
				for (let i = 0; i < NA; i++) {
					const a = agents[i];
					let v;
					if (a.l) v = along(a, dt);
					else if (a.k === 4) v = tv.copy(a.p).setY(0.004 + Math.sin(time * 1.3 + a.ph) * 0.0006);
					else if (a.k === 5) {
						const o = Math.sin(time * 0.05 + a.ph) * 0.05;
						v = tv.set(a.c.x + a.dx * o, 0.004, a.c.z + a.dz * o);
					} else v = a.p;
					apos[i * 3] = v.x;
					apos[i * 3 + 1] = v.y;
					apos[i * 3 + 2] = v.z;
				}
				ag.attributes.position.needsUpdate = true;
			};
		}
		// link the tile's shaders in parallel now, not on the first frame it is shown
		try {
			await Promise.race([renderer.compileAsync(grp, camera, scene), new Promise((r) => setTimeout(r, 3000))]);
		} catch {}
		if (m.ctx?.walk && m.p.ctx?.beach?.path) {
			const src = m.p.ctx.beach.path, D = [];
			src.forEach(([la, lo], i) => {
				const nx = src[i + 1], n = nx ? Math.max(1, Math.ceil(Math.hypot((nx[0] - la) * 111, (nx[1] - lo) * 81.5) / 0.015)) : 1;
				for (let k = 0; k < n; k++) {
					const a = la + (nx ? ((nx[0] - la) * k) / n : 0), b = lo + (nx ? ((nx[1] - lo) * k) / n : 0);
					const [x, y, z] = groundY(fu(b), fv(a));
					D.push(new THREE.Vector3(x, y + 0.003, z));
				}
			});
			const fresh = ribbon(D.filter((p, i) => !i || p.distanceTo(D[i - 1]) > 1e-4), 0.016);
			m.ctx.walk.geometry.dispose();
			m.ctx.walk.geometry = fresh.geometry;
			m.ctx.walk.material.uniforms.uLen.value = fresh.material.uniforms.uLen.value;
			fresh.material.dispose();
		}
		grp.visible = false;
		scene.add(grp);
		const a = toW(N, Wl), b = toW(S, E);
		const bx = (b[0] - a[0]) * EDGE * 1.02, bz = (b[1] - a[1]) * EDGE * 1.02;
		if (m.lifeMat) gsap.set(m.lifeMat.uniforms.uShow, { value: 0 });
		m.bldAt = (x, z) => rings.find((b) => Math.abs(b.cx - x) < 0.2 && Math.abs(b.cz - z) < 0.2 && inPoly(x, z, b.r)) ?? null;
		m.groundAt = (x, z) => {
			const a0 = toW(N, Wl), b0 = toW(S, E);
			const u = (x - a0[0]) / (b0[0] - a0[0]), v = (z - a0[1]) / (b0[1] - a0[1]);
			if (u < 0 || u > 1 || v < 0 || v > 1) return null;
			return groundY(u, v)[1];
		};
		m.tile = { grp, tex: gt, rect: new THREE.Vector4(a[0], a[1], b[0], b[1]), hole: new THREE.Vector4(a[0] + bx, a[1] + bz, b[0] - bx, b[1] - bz), mats: [mat, ...grp.children.filter((c) => c.material?.uniforms?.uShow && c !== ground).map((c) => c.material)] };
		return m.tile;
	}
	async function tileShow(m, on) {
		const t = on ? await loadTile(m) : m?.tile;
		if (!t) return;
		if (on && current !== m) return;
		if (on) {
			U.uHole.value.copy(t.hole);
			U.uTileRect.value.copy(t.rect);
			U.uTileMap.value = t.tex;
			t.grp.visible = true;
			if (m.tileTrees) m.tileTrees.visible = true;
			// cut the coarse land only once the fine ground is opaque: an early hole shows the sea's surf under the land
			gsap.delayedCall(1.5, () => current === m && t.grp.visible && (U.uHoleK.value = 1));
		}
		for (const mt of [...t.mats, ...(m.lifeMat ? [m.lifeMat] : [])]) gsap.to(mt.uniforms.uShow, { value: on ? 1 : 0, duration: on ? 1.6 : 0.5, ease: 'sine.inOut', delay: on && mt === m.lifeMat ? 1.2 : 0 });
		if (!on)
			gsap.delayedCall(0.5, () => {
				if (current === m) return;
				t.grp.visible = false;
				U.uHoleK.value = 0;
			});
	}

	const tapeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
	const tape = new THREE.Line(tapeGeo, new THREE.LineDashedMaterial({ color: 0xffc77a, dashSize: 0.03, gapSize: 0.025, transparent: true, opacity: 0, depthTest: false }));
	tape.renderOrder = 7;
	scene.add(tape);

	// ---------- camera choreography ----------
	const POSES = {
		over: mobile
			? { pos: new THREE.Vector3(250, 360, -330), tgt: new THREE.Vector3(10, -20, 40) }
			: { pos: new THREE.Vector3(215, 150, -205), tgt: new THREE.Vector3(35, -15, 22) },
		intro: { pos: world(42.7, 27.95).setY(2.2), tgt: world(42.98, 27.99).setY(0.8) }
	};
	const objectPose = (m) => {
		if (m.ctx) {
			const A = THREE.MathUtils.degToRad((m.p.ctx.sun?.[5]?.az ?? 60) + 18);
			const d = new THREE.Vector3(Math.sin(A), 0, -Math.cos(A)); // toward the June sunrise
			const left = new THREE.Vector3(d.z, 0, -d.x);
			const D = mobile ? 1.5 : 1.05;
			let H = mobile ? 0.48 : 0.4;
			// inland objects: hills behind the camera are exaggerated ×4 — keep the eye above every slope on the way
			const cp = m.pos.clone().addScaledVector(d, -D).addScaledVector(left, mobile ? 0 : -0.18);
			// the sight line camera → object must pass above the ground: camY ≥ (h + margin − objY·k) / (1 − k)
			let need = 0;
			for (let i = 0; i < 12; i++) {
				const k = i / 12, q = cp.clone().lerp(m.pos, k);
				const h = heightLin(q.x / KW + 0.5, q.z / KH + 0.5) + 0.06;
				need = Math.max(need, (h - m.pos.y * k) / (1 - k));
			}
			H = Math.max(H, need - m.pos.y + 0.12);
			return {
				pos: cp.setY(m.pos.y + H),
				tgt: m.pos.clone().addScaledVector(d, mobile ? 0.12 : 0.25).addScaledVector(left, mobile ? 0 : 0.3).setY(m.pos.y - (mobile ? 0.26 : 0.03)),
				via: m.pos.clone().addScaledVector(d, 6).add(new THREE.Vector3(0, 7, 0))
			};
		}
		const side = new THREE.Vector3(-m.toSea.z, 0, m.toSea.x);
		return {
			pos: m.pos.clone().addScaledVector(m.toSea, mobile ? 11 : 7.5).addScaledVector(side, mobile ? 2 : 3.2).add(new THREE.Vector3(0, mobile ? 7.5 : 4.6, 0)),
			tgt: m.pos.clone().addScaledVector(side, mobile ? 0 : -1.6).addScaledVector(m.toSea, mobile ? 2.5 : 0).add(new THREE.Vector3(0, mobile ? -1.5 : 0.2, 0)),
			via: m.coast.clone().addScaledVector(m.toSea, 9).add(new THREE.Vector3(24, 18, -8))
		};
	};
	let pose = reduce ? POSES.over : POSES.intro;
	camera.position.copy(pose.pos);
	target.copy(pose.tgt);
	let tween = null, current = null, phase = 'idle';
	let sunPlay = false, sunCam = false;
	let walking = false, objBase = null, arrT = 0, walkTween = null, viewing = null;
	// ---- real photo over the terrace view: the model dissolves into the owner's photo ----
	// pano = { src, type: 'flat' | 'equirect', hfov (deg, flat), horizon (0..1 from top, flat), heading (deg from north | null = view dir) }
	let panoMesh = null;
	const panoMat = new THREE.ShaderMaterial({
		uniforms: { uTex: { value: null }, uOp: { value: 0 }, uEye: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uTanH: { value: 0.4 }, uTanV: { value: 0.7 }, uHor: { value: 0.5 }, uEq: { value: 0 } },
		vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
		fragmentShader: `uniform sampler2D uTex; uniform float uOp,uTanH,uTanV,uHor,uEq; uniform vec3 uEye,uFwd,uRight; varying vec3 vW;
			void main(){
				vec3 d=normalize(vW-cameraPosition);
				float f=dot(d,uFwd), r=dot(d,uRight);
				vec2 uv; float a=1.;
				if(uEq>.5){
					uv=vec2(atan(r,f)/6.2831853+.5, asin(clamp(d.y,-1.,1.))/3.1415927+.5);
				}else{
					if(f<=.05) discard;
					float x=(r/f)/uTanH, y=(d.y/length(vec2(f,r)))/uTanV;
					uv=vec2(x*.5+.5, (1.-uHor)+y*.5);
					// soft frame: the photo melts into the model at its edges
					a=smoothstep(1.,.72,abs(x))*smoothstep(0.,.06,uv.y)*smoothstep(1.,.94,uv.y);
				}
				if(a*uOp<.003) discard;
				gl_FragColor=vec4(texture2D(uTex,uv).rgb*.92, a*uOp);
			}`,
		transparent: true,
		depthTest: false,
		depthWrite: false,
		side: THREE.BackSide
	});
	const panoCache = new Map();
	function panoSrc(pano) {
		return pano.srcM && (mobile || renderer.capabilities.maxTextureSize < 8192) ? pano.srcM : pano.src;
	}
	function loadPano(pano) {
		const src = panoSrc(pano);
		if (!panoCache.has(src))
			panoCache.set(src, new THREE.TextureLoader().loadAsync(src).then((t) => {
				t.colorSpace = THREE.NoColorSpace;
				t.minFilter = THREE.LinearFilter;
				t.generateMipmaps = false;
				if (pano.type === 'equirect') t.wrapS = THREE.RepeatWrapping;
				renderer.initTexture(t); // upload now, not on the first frame it shows (no hitch mid-dissolve)
				return t;
			}).catch(() => null));
		return panoCache.get(src);
	}
	function showPano(tex, pano, v, onPhoto, early = false) {
		hidePano(true);
		tex.colorSpace = THREE.NoColorSpace; // shown as-is: the scene renders in linear-out
		tex.minFilter = THREE.LinearFilter;
		tex.generateMipmaps = false;
		if (pano.type === 'equirect') tex.wrapS = THREE.RepeatWrapping; // no filtering line where the panorama wraps
		const u = panoMat.uniforms;
		u.uTex.value = tex;
		const head = pano.heading != null ? new THREE.Vector3(Math.sin(THREE.MathUtils.degToRad(pano.heading)), 0, -Math.cos(THREE.MathUtils.degToRad(pano.heading))) : v.dir.clone();
		u.uFwd.value.copy(head).normalize();
		u.uRight.value.crossVectors(u.uFwd.value, new THREE.Vector3(0, 1, 0)).normalize();
		u.uEq.value = pano.type === 'equirect' ? 1 : 0;
		const th = Math.tan(THREE.MathUtils.degToRad((pano.hfov ?? 50) / 2));
		u.uTanH.value = th;
		u.uTanV.value = th * (tex.image.height / tex.image.width);
		u.uHor.value = pano.horizon ?? 0.5;
		u.uEye.value.copy(v.pos);
		panoMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 24), panoMat);
		panoMesh.position.copy(v.pos);
		panoMesh.renderOrder = 999;
		panoMesh.frustumCulled = false;
		panoMesh.onBeforeRender = function (r, sc, cam) {
			this.position.copy(cam.position);
			this.updateMatrixWorld();
		};
		scene.add(panoMesh);
		v.sway = pano.type === 'equirect' ? 0.35 : 0.14; // a flat photo only covers ~50°: look around it gently
		if (pano.type === 'equirect') lookAround(v);
		u.uOp.value = 0;
		// in flight: quick first veil (hides the crude ground-level model), slow settle; after landing: gentle dissolve
		gsap.to(u.uOp, { value: 1, duration: reduce ? 0 : early ? 2.8 : 2.2, delay: reduce || early ? 0 : 0.4, ease: early ? 'power2.out' : 'sine.inOut', onStart: () => onPhoto(true) });
	}
	// 360° panorama: drag anywhere on the picture (not on controls) to look around
	let lookOff = null;
	function lookAround(v) {
		lookOff?.();
		let down = null;
		const skip = (t) => t.closest?.('button,a,input,label,select,textarea,video,.sheet,[role=dialog]');
		const pd = (e) => {
			if (!viewing || skip(e.target) || scrollY > innerHeight * 0.5) return;
			if (e.pointerType === 'mouse') e.preventDefault(); // no text selection while dragging the view
			down = { x: e.clientX, y: e.clientY };
		};
		const pm = (e) => {
			if (!down || !viewing) return;
			const dx = e.clientX - down.x, dy = e.clientY - down.y;
			down = { x: e.clientX, y: e.clientY };
			if (!viewing.look) viewing.look = { yaw: Math.sin((performance.now() / 1000 - viewing.t) * 0.09) * (viewing.sway ?? (lookMode === 2 ? 0.12 : 0.32)), pitch: 0 };
			viewing.look.yaw -= dx * 0.003;
			viewing.look.pitch = Math.max(-0.9, Math.min(0.7, viewing.look.pitch - dy * 0.0025));
		};
		const pu = () => (down = null);
		addEventListener('pointerdown', pd);
		addEventListener('pointermove', pm);
		addEventListener('pointerup', pu);
		addEventListener('pointercancel', pu);
		lookOff = () => {
			removeEventListener('pointerdown', pd);
			removeEventListener('pointermove', pm);
			removeEventListener('pointerup', pu);
			removeEventListener('pointercancel', pu);
			lookOff = null;
		};
	}
	// flat photo: the lens that keeps the whole frame inside the photo (k = how far the dissolve is)
	function panoFit() {
		if (!panoMesh) return null;
		const u = panoMat.uniforms;
		if (u.uEq.value > 0.5 || u.uOp.value <= 0) return null;
		const tV = u.uTanV.value, tH = u.uTanH.value, asp = camera.aspect;
		const hMax = Math.atan(0.76 * tH);
		let vh = Math.min(THREE.MathUtils.degToRad(21), Math.atan(0.85 * tV));
		vh = Math.min(vh, Math.atan(Math.tan(hMax - 0.03) / asp));
		const hh = Math.atan(Math.tan(vh) * asp);
		// aim at the photo's centre; portrait screens pan slowly across its width
		return { k: u.uOp.value, fov: THREE.MathUtils.radToDeg(2 * vh), tanP: 2 * (u.uHor.value - 0.5) * tV, sway: Math.max(0, hMax - hh) * 0.85 };
	}
	function hidePano(now = false) {
		lookOff?.();
		if (!panoMesh) return;
		const mesh = panoMesh;
		panoMesh = null;
		gsap.killTweensOf(panoMat.uniforms.uOp);
		const done = () => { scene.remove(mesh); mesh.geometry.dispose(); };
		if (now) done();
		else gsap.to(panoMat.uniforms.uOp, { value: 0, duration: 0.6, onComplete: () => (panoMesh ? null : done()) });
	}
	const setPhase = (p) => {
		phase = p;
		if (p === 'over') ctrlFrom(camera.position, target);
		onPhase?.(p);
	};

	function camTo({ pos, tgt }, dur, via) {
		tween?.kill();
		const p0 = camera.position.clone(), t0 = target.clone();
		const mid = via || pos.clone().lerp(p0, 0.5).add(new THREE.Vector3(0, Math.min(18, p0.distanceTo(pos) * 0.15), 0));
		const curve = new THREE.CatmullRomCurve3([p0, mid, pos], false, 'centripetal');
		const s = { k: 0 };
		const ease = gsap.parseEase('power3.inOut');
		return new Promise((resolve) => {
			if (reduce || dur === 0) {
				camera.position.copy(pos);
				target.copy(tgt);
				return resolve();
			}
			tween = gsap.to(s, {
				k: 1,
				duration: dur,
				ease: 'power2.inOut',
				onUpdate() {
					camera.position.copy(curve.getPoint(s.k));
					target.copy(t0).lerp(tgt, ease(s.k));
				},
				onComplete: resolve
			});
		});
	}
	let sunAzRest = SUN_AZ0;
	// real-world azimuth (deg from north, clockwise) -> scene sun azimuth (x east, z south)
	const azFromNorth = (deg) => {
		const a = THREE.MathUtils.degToRad(deg);
		return Math.atan2(-Math.cos(a), Math.sin(a));
	};
	const sunTo = (v, dur) => gsap.to(U.uSunElev, { value: v, duration: reduce ? 0 : dur, ease: 'sine.inOut', onUpdate: setSun });

	function hideTape() {
		gsap.to(tape.material, { opacity: 0, duration: 0.3 });
	}

	// ---------- free map camera (home only) ----------
	const ctrl = { tgt: new THREE.Vector3(), dist: 1, az: 0, pol: 1, touched: false };
	const cur = { tgt: new THREE.Vector3(), dist: 1, az: 0, pol: 1 };
	const LIM = { dMin: 10, dMax: 560, pMin: 0.08, pMax: 1.4, x: KW * 0.46, z: KH * 0.46 };
	function ctrlFrom(pos, tgt) {
		const o = pos.clone().sub(tgt), d = o.length();
		ctrl.tgt.copy(tgt).setY(0);
		ctrl.dist = d;
		ctrl.pol = Math.acos(Math.min(1, o.y / d));
		ctrl.az = Math.atan2(o.x, o.z);
		Object.assign(cur, { dist: ctrl.dist, az: ctrl.az, pol: ctrl.pol });
		cur.tgt.copy(ctrl.tgt);
	}
	function clampCtrl() {
		ctrl.dist = Math.min(LIM.dMax, Math.max(LIM.dMin, ctrl.dist));
		ctrl.pol = Math.min(LIM.pMax, Math.max(LIM.pMin, ctrl.pol));
		ctrl.tgt.x = Math.min(LIM.x, Math.max(-LIM.x, ctrl.tgt.x));
		ctrl.tgt.z = Math.min(LIM.z, Math.max(-LIM.z, ctrl.tgt.z));
	}
	function applyCtrl(dt, rate = 9) {
		const k = 1 - Math.exp(-dt * rate);
		cur.tgt.lerp(ctrl.tgt, k);
		cur.dist += (ctrl.dist - cur.dist) * k;
		cur.az += (ctrl.az - cur.az) * k;
		cur.pol += (ctrl.pol - cur.pol) * k;
		target.copy(cur.tgt);
		const sp = Math.sin(cur.pol);
		camera.position.set(cur.tgt.x + cur.dist * sp * Math.sin(cur.az), cur.tgt.y + cur.dist * Math.cos(cur.pol), cur.tgt.z + cur.dist * sp * Math.cos(cur.az));
		const gh = Math.max(0, heightUV(camera.position.x / KW + 0.5, camera.position.z / KH + 0.5));
		if (camera.position.y < gh + 1.5) camera.position.y = gh + 1.5;
	}
	const touch = () => {
		if (!ctrl.touched) {
			ctrl.touched = true;
			canvas.style.touchAction = 'none'; // exploring: one finger drives the map instead of scrolling the story
			onInteract?.();
		}
	};
	function pan(dx, dy) {
		const s = (0.00085 * ctrl.dist * 900) / innerHeight;
		const right = new THREE.Vector3(Math.cos(ctrl.az), 0, -Math.sin(ctrl.az));
		const fwd = new THREE.Vector3(-Math.sin(ctrl.az), 0, -Math.cos(ctrl.az));
		ctrl.tgt.addScaledVector(right, -dx * s).addScaledVector(fwd, dy * s / Math.max(0.35, Math.cos(ctrl.pol)));
		clampCtrl();
		touch();
	}
	const ptrs = new Map();
	let gesture = null;
	const canUse = () => phase === 'over' && controlsOn;
	canvas.style.touchAction = 'pan-y';
	function onDown(e) {
		if (!canUse()) return;
		if (e.pointerType === 'touch') {
			ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
			if (ptrs.size < 2 && !ctrl.touched) return; // story: one finger scrolls the page; two fingers drive the map
			for (const id of ptrs.keys()) canvas.setPointerCapture?.(id);
			gesture = 'pan';
			return;
		}
		canvas.setPointerCapture(e.pointerId);
		ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
		gesture = e.button === 2 || e.shiftKey || e.ctrlKey ? 'rotate' : 'pan';
		canvas.style.cursor = 'grabbing';
	}
	function onMoveP(e) {
		if (!ptrs.has(e.pointerId) || !canUse()) return;
		const prev = ptrs.get(e.pointerId);
		const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
		if (ptrs.size === 1) {
			if (e.pointerType === 'touch' && !ctrl.touched) return;
			if (gesture === 'rotate') {
				ctrl.az -= dx * 0.005;
				ctrl.pol = ctrl.pol - dy * 0.004;
				clampCtrl();
				touch();
			} else pan(dx, dy);
		} else if (ptrs.size === 2) {
			const [a, b] = [...ptrs.values()];
			const other = a === prev ? b : a;
			const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
			const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
			const a0 = Math.atan2(prev.y - other.y, prev.x - other.x), a1 = Math.atan2(e.clientY - other.y, e.clientX - other.x);
			if (d0 > 0 && d1 > 0) ctrl.dist *= d0 / d1;
			ctrl.az += a1 - a0;
			// both fingers sliding up/down together tilt the view (like map apps); otherwise they pan
			const odx = other.vx || 0, ody = other.vy || 0;
			prev.vx = dx;
			prev.vy = dy;
			if (Math.abs(dy) > Math.abs(dx) * 1.5 && dy * ody > 0 && Math.abs(ody) > Math.abs(odx)) {
				ctrl.pol -= dy * 0.003;
				clampCtrl();
				touch();
			} else pan(dx / 2, dy / 2);
		}
		prev.x = e.clientX;
		prev.y = e.clientY;
	}
	function onUp(e) {
		ptrs.delete(e.pointerId);
		if (!ptrs.size) canvas.style.cursor = canUse() ? 'grab' : '';
	}
	function onWheel(e) {
		if (!canUse() || !(e.ctrlKey || e.metaKey || ctrl.touched)) return; // story mode: plain wheel scrolls the day
		e.preventDefault();
		ctrl.dist *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022);
		clampCtrl();
		touch();
	}
	function onKey(e) {
		if (!canUse() || e.target.closest?.('input,textarea')) return;
		const step = 40;
		const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
		if (map[e.key]) {
			pan(...map[e.key]);
			e.preventDefault();
		} else if (e.key === '+' || e.key === '=') {
			ctrl.dist *= 0.8;
			clampCtrl();
			touch();
		} else if (e.key === '-') {
			ctrl.dist *= 1.25;
			clampCtrl();
			touch();
		}
	}
	let controlsOn = true;
	canvas.addEventListener('pointerdown', onDown);
	canvas.addEventListener('pointermove', onMoveP);
	canvas.addEventListener('pointerup', onUp);
	canvas.addEventListener('pointercancel', onUp);
	canvas.addEventListener('wheel', onWheel, { passive: false });
	canvas.addEventListener('contextmenu', (e) => e.preventDefault());
	addEventListener('keydown', onKey);

	// ---------- time of day driven by the home scroll story ----------
	const DAY_KEYS = [
		[0, SUN_HOME, SUN_AZ0],
		[0.34, 0.95, Math.PI / 2],
		[0.68, 0.035, Math.PI - 0.35],
		[1, -0.2, Math.PI - 0.15]
	];
	let dayP = 0;
	const STORY = [
		[0, POSES.over],
		[0.34, mobile
			? { pos: world(42.95, 28.3).setY(60), tgt: world(43.3, 27.95).setY(0) }
			: { pos: world(43.1, 28.22).setY(26), tgt: world(43.3, 27.97).setY(0) }],
		[0.68, mobile
			? { pos: world(42.82, 28.35).setY(30), tgt: world(42.55, 27.6).setY(0) }
			: { pos: world(42.8, 28.22).setY(13), tgt: world(42.56, 27.6).setY(0) }],
		[1, mobile
			? { pos: world(42.93, 28.17).setY(7), tgt: world(43.2, 27.93).setY(1) }
			: { pos: world(43.0, 28.62).setY(8.5), tgt: world(42.98, 27.92).setY(1.2) }]
	];
	const _sp = new THREE.Vector3(), _st = new THREE.Vector3();
	let storyShift = 0, mobLift = 0;
	const SHIFT = [[0, 0.12], [0.34, 1], [0.68, 1], [1, 0.55]];
	const shiftAt = (p) => {
		for (let i = 1; i < SHIFT.length; i++) if (p <= SHIFT[i][0]) {
			const k = (p - SHIFT[i - 1][0]) / (SHIFT[i][0] - SHIFT[i - 1][0]);
			return SHIFT[i - 1][1] + (SHIFT[i][1] - SHIFT[i - 1][1]) * k * k * (3 - 2 * k);
		}
		return SHIFT.at(-1)[1];
	};
	function storyPose(p) {
		for (let i = 1; i < STORY.length; i++) {
			const [p0, a] = STORY[i - 1], [p1, b] = STORY[i];
			if (p <= p1) {
				let k = (p - p0) / (p1 - p0);
				k = k * k * (3 - 2 * k);
				_sp.lerpVectors(a.pos, b.pos, k);
				_st.lerpVectors(a.tgt, b.tgt, k);
				return;
			}
		}
	}
	function ctrlAim(pos, tgt) {
		const o = pos.clone().sub(tgt), d = o.length();
		ctrl.tgt.copy(tgt);
		ctrl.dist = d;
		ctrl.pol = Math.acos(Math.min(1, o.y / d));
		let az = Math.atan2(o.x, o.z);
		while (az - cur.az > Math.PI) az -= Math.PI * 2;
		while (az - cur.az < -Math.PI) az += Math.PI * 2;
		ctrl.az = az;
	}
	function dayAt(p) {
		for (let i = 1; i < DAY_KEYS.length; i++) {
			const [p0, e0, a0] = DAY_KEYS[i - 1], [p1, e1, a1] = DAY_KEYS[i];
			if (p <= p1) {
				let k = (p - p0) / (p1 - p0);
				k = k * k * (3 - 2 * k);
				return [e0 + (e1 - e0) * k, a0 + (a1 - a0) * k];
			}
		}
		return DAY_KEYS.at(-1).slice(1);
	}

	relabel();
	const api = {
		setLang(lg) {
			if (!CTX_T[lg] || lg === LANG) return;
			LANG = lg;
			relabel();
		},
		zoom(f) {
			if (phase !== 'over') return;
			ctrl.dist *= f;
			clampCtrl();
			touch();
		},
		setDay(p) {
			dayP = Math.min(1, Math.max(0, p));
		},
		_dbg: import.meta.env.DEV ? { camera, target, ctrl, cur, POSES, ctrlFrom, U, renderer, marks, THREE, get outl() { return outlMesh; } } : null,
		phase: () => phase,
		/** Dawn intro. Resolves when the overview is reached. */
		async intro({ skip = false } = {}) {
			if (reduce || skip) {
				sunTo(SUN_HOME, skip ? 1.2 : 0);
				gsap.to(U.uRibbon, { value: 1, duration: skip ? 1.2 : 0 });
				camera.position.copy(POSES.over.pos);
				target.copy(POSES.over.tgt);
				setPhase('over');
				return;
			}
			setPhase('intro');
			sunTo(SUN_HOME, 4.6).delay(0.4);
			await new Promise((r) => setTimeout(r, 3100));
			if (phase !== 'intro') return;
			setPhase('turn');
			gsap.fromTo(U.uRibbon, { value: 0 }, { value: 1, duration: 4.2, delay: 0.6, ease: 'power1.inOut' });
			await camTo(POSES.over, 3.8, A.clone().add(new THREE.Vector3(98, 18, -26)));
			if (phase === 'turn') setPhase('over');
		},
		skipIntro() {
			if (phase !== 'intro' && phase !== 'turn') return;
			tween?.kill();
			gsap.killTweensOf(U.uSunElev);
			sunTo(SUN_HOME, 0.6);
			gsap.to(U.uRibbon, { value: 1, duration: 0.6 });
			setPhase('flying');
			camTo(POSES.over, 1.4).then(() => setPhase('over'));
		},
		async overview({ instant = false } = {}) {
			hideTape();
			gsap.to(U.uFocusAmt, { value: 0, duration: 1.6 });
			gsap.to(U.uRibbon, { value: 1, duration: 0.8 });
			ctxShow(current, false);
			tileShow(current, false);
			sunAzRest = SUN_AZ0;
			objBase = null;
			walking = false;
			hidePano(true);
			viewing = null;
			for (const mk of marks) if (mk.ctx?.grp) mk.ctx.grp.visible = true;
			walkTween?.kill();
			const via = current ? current.coast.clone().addScaledVector(current.toSea, 18).add(new THREE.Vector3(0, 14, 0)) : undefined;
			current = null;
			setPhase('flying');
			sunTo(SUN_HOME, instant ? 0 : 2.4);
			await camTo(POSES.over, instant ? 0 : 2.8, via);
			if (!current) setPhase('over');
		},
		async focus(slug, { instant = false } = {}) {
			const m = marks.find((x) => x.slug === slug);
			if (!m) return;
			hideTape();
			hidePano(true);
			viewing = null;
			if (current && current !== m) {
				ctxShow(current, false);
				tileShow(current, false);
			}
			current = m;
			setPhase('flying');
			U.uFocus.value.copy(m.pos);
			gsap.to(U.uFocusAmt, { value: 1, duration: 2.6, ease: 'power2.inOut' });
			gsap.to(U.uRibbon, { value: 1, duration: 0.8 });
			if (m.ctx) {
				sunAzRest = azFromNorth(m.p.ctx.sun[new Date().getMonth()].az);
				// don't fly down onto the coarse map and pop the relief in after landing: wait for the tile (capped)
				const tp = loadTile(m);
				if (!instant && m.tile === null) await Promise.race([tp, new Promise((r) => setTimeout(r, 8000))]);
				if (current !== m) return;
			}
			sunTo(m.p.mood, instant ? 0 : 3.2);
			// the descent crosses the coarse map while the relief tile and buildings fade in: hide it behind the
			// page's title veil (raised only now — while the tile downloads the overview map stays on screen)
			// and lift it once the detailed tile is in place (orbit start / late in the flight)
			if (!instant && !reduce) onVeil(true);
			const op = objectPose(m);
			objBase = null;
			// the detailed relief tile fades in while the camera is still descending, so the landing is already detailed
			const reveal = m.ctx && m.toSea && lookMode === 2 && !instant && !reduce;
			const early = m.ctx && !instant ? gsap.delayedCall(reveal ? 2.2 : 3.4 * 0.5, () => current === m && tileShow(m, true)) : null;
			if (reveal) {
				// film opening: come in from the sea low over the water, then a slow drone orbit around the complex
				// that settles into the usual view. The complex stays mid-distance the whole time — no close-ups.
				const c = m.pos, s = m.toSea.clone().setY(0).normalize();
				const e = op.pos.clone().sub(c).setY(0);
				const r1 = e.length(), h1 = op.pos.y - c.y;
				e.normalize();
				const R0 = mobile ? 3.2 : 2.6, H0 = 0.3;
				const a0 = Math.atan2(s.z, s.x);
				let da = Math.atan2(e.z, e.x) - a0;
				da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI; // shorter way round
				const gAt = (x, z) => heightLin(x / KW + 0.5, z / KH + 0.5);
				const ptAt = (k, d) => {
					const a = a0 + d * k, r = THREE.MathUtils.lerp(R0, r1, k);
					return new THREE.Vector3(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
				};
				// go round the side with the lower ground: hills right under the lens read as giant crude slopes
				const hiOf = (d) => {
					let m = -1e9;
					for (let i = 0; i <= 24; i++) {
						const p = ptAt(i / 24, d);
						m = Math.max(m, gAt(p.x, p.z) - c.y - THREE.MathUtils.lerp(H0, h1, (i / 24) ** 2));
					}
					return m;
				};
				const alt = da > 0 ? da - Math.PI * 2 : da + Math.PI * 2;
				if (hiOf(alt) < hiOf(da) - 0.15) da = alt;
				const poseAt = (k) => {
					const p = ptAt(k, da);
					// clearance over the ground around this point, not only right under it
					let g = gAt(p.x, p.z);
					for (let i = 0; i < 6; i++) g = Math.max(g, gAt(p.x + Math.cos(i) * 0.25, p.z + Math.sin(i) * 0.25));
					p.y = Math.max(c.y + THREE.MathUtils.lerp(H0, h1, k * k), g + 0.32);
					return p;
				};
				const look0 = c.clone().setY(c.y + 0.02);
				// the approach and the first part of the orbit pass the coarse map behind the title veil — skip that part
				// of the orbit (start at K0) and lift the veil as the visible settle begins
				const K0 = 0.38;
				const lookAt = (k) => look0.clone().lerp(op.tgt, THREE.MathUtils.smoothstep(k, 0.45, 1));
				await camTo({ pos: poseAt(K0), tgt: lookAt(K0) }, 3.2, op.via);
				if (current !== m) return;
				gsap.delayedCall(0.2, () => current === m && onVeil(false));
				const st = { k: K0 };
				await new Promise((res) => {
					tween = gsap.to(st, {
						k: 1,
						duration: 5.2 * (1 - K0) + 0.6,
						ease: 'sine.out',
						onUpdate() {
							camera.position.copy(poseAt(st.k));
							target.copy(lookAt(st.k));
						},
						onComplete: res
					});
				});
			} else {
				const lift = instant ? null : gsap.delayedCall(3.4 * 0.75, () => current === m && onVeil(false));
				await camTo(op, instant ? 0 : 3.4, op.via);
				lift?.kill();
			}
			onVeil(false);
			early?.kill();
			if (current !== m) return;
			objBase = { pos: op.pos.clone(), tgt: op.tgt.clone() };
			arrT = performance.now() / 1000;
			if (m.ctx) {
				ctxShow(m, true);
				tileShow(m, true);
			} else {
				tapeGeo.setFromPoints([m.pos.clone().add(new THREE.Vector3(0, 0.06, 0)), m.coast.clone().add(new THREE.Vector3(0, 0.06, 0))]);
				tape.computeLineDistances();
				gsap.to(tape.material, { opacity: 1, duration: 0.6 });
			}
			setPhase('object');
		},
		setPointer(x, y) { pointer.x = x; pointer.y = y; },
		/** fly low along the real walking route from the complex to the water; onT(0..1) drives the page timer */
		async walkToSea(onT = () => {}) {
			const m = current;
			const L = m?.walkLine;
			if (!L || walking || phase !== 'object') return false;
			walking = true;
			const P = L.P.map((v) => v.clone());
			const last = P.at(-1), prev = P.at(-2);
			const seaDir = m.toSea.clone();
			P.push(last.clone().addScaledVector(seaDir, 0.05).setY(0.004));
			const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal', 0.3);
			const EYE = 0.05;
			if (m.ctx?.walk) gsap.to(m.ctx.walk.material.uniforms.uShow, { value: lookMode === 2 ? 1 : 0.22, duration: 1.2 });
			m.ctx?.fan?.children.forEach((r) => gsap.to(r.material.uniforms.uShow, { value: 0, duration: 0.8 }));
			const at = (k) => curve.getPointAt(Math.min(1, Math.max(0, k)));
			const p0 = at(0), p1 = at(0.06);
			const back = p0.clone().sub(p1).setY(0).normalize();
			// film: a drone shot following the walker from above and behind — no eye-level close-ups of the simple houses
			const cine = lookMode === 2 && !reduce;
			const UP = new THREE.Vector3(0, 1, 0);
			const dronePose = (k, dir) => {
				const p = at(k);
				const side = new THREE.Vector3().crossVectors(dir, UP).normalize();
				return { pos: p.clone().addScaledVector(dir, -0.34).addScaledVector(side, 0.1).setY(p.y + 0.3), tgt: at(Math.min(k + 0.16, 1)).setY(p.y) };
			};
			const dirAt = (k) => {
				const d = at(Math.min(k + 0.12, 0.999)).sub(at(Math.max(0, k - 0.04))).setY(0);
				return d.lengthSq() < 1e-8 ? seaDir.clone() : d.normalize();
			};
			const sun0 = { e: U.uSunElev.value, a: U.uSunAz.value };
			if (cine) await camTo(dronePose(0, dirAt(0)), 2.4);
			else await camTo({ pos: p0.clone().addScaledVector(back, 0.12).setY(p0.y + 0.09), tgt: p1.clone().setY(p1.y - 0.01) }, reduce ? 0 : 2);
			if (!walking) return false;
			const st = { k: 0 };
			const sDir = dirAt(0);
			await new Promise((res) => {
				walkTween = gsap.to(st, {
					k: 1,
					duration: reduce ? 0 : cine ? 12 : 10,
					ease: 'sine.inOut',
					onUpdate() {
						if (cine) {
							sDir.lerp(dirAt(st.k).lerp(seaDir, Math.max(0, st.k - 0.75) / 0.25), 0.04).normalize(); // smoothed heading: no jerks on corners
							const ps = dronePose(st.k, sDir);
							camera.position.lerp(ps.pos, st.k < 0.02 ? 1 : 0.08);
							target.lerp(ps.tgt, st.k < 0.02 ? 1 : 0.08);
							onT(st.k);
							return;
						}
						const p = at(st.k), q = at(Math.min(st.k + 0.12, 0.999));
						const dir = q.clone().sub(p).setY(0);
						if (dir.lengthSq() < 1e-8) dir.copy(seaDir);
						dir.normalize().lerp(seaDir, Math.max(0, st.k - 0.7) / 0.3).normalize(); // turn to face the sea at the end
						camera.position.copy(p).setY(p.y + EYE + 0.05 * (1 - Math.min(1, st.k * 6)));
						target.copy(p).addScaledVector(dir, 0.5).setY(p.y + EYE * 0.55);
						onT(st.k);
					},
					onComplete: res
				});
			});
			if (!walking) return false;
			// at the water's edge: lift the eyes to the sea
			const end = at(1);
			if (cine) {
				// the payoff: water's edge at sea level, morning sun over the sea (the visitor's own hour comes back after)
				const sd = seaDir.clone().lerp(new THREE.Vector3(Math.cos(sunAzRest), 0, Math.sin(sunAzRest)), 0.35).normalize();
				if (U.uDL.value < 0.5) {
					gsap.to(U.uSunElev, { value: 0.07, duration: 2.6, ease: 'sine.inOut', onUpdate: setSun });
					gsap.to(U.uSunAz, { value: sunAzRest, duration: 2.6, ease: 'sine.inOut', onUpdate: setSun });
				}
				await camTo({ pos: end.clone().addScaledVector(sd, -0.06).setY(0.022), tgt: end.clone().addScaledVector(sd, 2).setY(0.035) }, 2.6);
				onT(1, 'sea');
				await new Promise((r) => setTimeout(r, 3800));
				gsap.to(U.uSunElev, { value: sun0.e, duration: 3, ease: 'sine.inOut', onUpdate: setSun });
				gsap.to(U.uSunAz, { value: sun0.a, duration: 3, ease: 'sine.inOut', onUpdate: setSun });
			} else {
				await camTo({ pos: end.clone().addScaledVector(seaDir, -0.05).setY(0.035), tgt: end.clone().addScaledVector(seaDir, 1.2).setY(0.03) }, reduce ? 0 : 2.2);
				await new Promise((r) => setTimeout(r, reduce ? 0 : 2500));
			}
			if (!walking || current !== m) return false;
			const op = objectPose(m);
			await camTo(op, reduce ? 0 : 3, end.clone().addScaledVector(seaDir, -0.3).setY(0.4));
			walking = false;
			arrT = performance.now() / 1000;
			if (m.ctx?.walk) gsap.to(m.ctx.walk.material.uniforms.uShow, { value: 1, duration: 1.2 });
			if (m.ctx?.fan) gsap.to(m.ctx.fan.children[0].material.uniforms.uShow, { value: 0.45, duration: 1.2 });
			return true;
		},
		/** start downloading (and GPU-uploading) a terrace photo/panorama ahead of the terrace flight */
		preloadPano(pano) {
			if (pano) loadPano(pano);
		},
		/** resolves once the current object's detailed relief is loaded and faded in */
		async detailReady() {
			const m = current;
			if (!m?.ctx) return;
			await loadTile(m);
			await new Promise((r) => setTimeout(r, 1700));
		},
		/** object page: put the eye on the apartment's terrace (floor height, facing azDeg or the sea); off flies back */
		async terraceView(on, { floor = 2, az = null, pano = null, onPhoto = () => {} } = {}) {
			const m = current;
			if (!m?.bldAt || walking || phase !== 'object') return false;
			if (!on) {
				if (!viewing) return false;
				hidePano();
				viewing = null;
				if (m.ctx?.grp) m.ctx.grp.visible = true;
				gsap.to(U.uOutl, { value: 0.1, duration: 1.2 });
				const op = objectPose(m);
				await camTo(op, reduce ? 0 : 2.6);
				objBase = { pos: op.pos.clone(), tgt: op.tgt.clone() };
				arrT = performance.now() / 1000;
				if (m.ctx?.walk) gsap.to(m.ctx.walk.material.uniforms.uShow, { value: 1, duration: 1 });
				return true;
			}
			const dir = az != null ? new THREE.Vector3(Math.sin(THREE.MathUtils.degToRad(az)), 0, -Math.cos(THREE.MathUtils.degToRad(az))) : m.toSea.clone().setY(0).normalize();
			// start at the pin, step out of the apartment's own block along the view direction
			const p = m.pos.clone();
			let b = m.bldAt(p.x, p.z);
			if (!b) {
				// pin between blocks: take the nearest complex block
				let best = 1e9;
				for (let k = 0; k < 24; k++) {
					const q = m.pos.clone().add(new THREE.Vector3(Math.cos(k * 0.2618) * 0.025, 0, Math.sin(k * 0.2618) * 0.025));
					const bb = m.bldAt(q.x, q.z);
					if (bb) { const d = Math.hypot(bb.cx - m.pos.x, bb.cz - m.pos.z); if (d < best) { best = d; b = bb; } }
				}
				if (b) p.set(b.cx, 0, b.cz);
			}
			for (let k = 0; k < 120 && m.bldAt(p.x, p.z); k++) p.addScaledVector(dir, 0.002);
			p.addScaledVector(dir, 0.0025); // balcony depth
			const g = b ? b.y0 : m.groundAt(p.x, p.z) ?? m.pos.y;
			const eye = g + ((Math.max(1, floor) - 1) * 3 + 1.5) * HBm;
			p.y = eye;
			objBase = null;
			if (m.ctx?.walk) gsap.to(m.ctx.walk.material.uniforms.uShow, { value: 0, duration: 0.8 });
			m.ctx?.fan?.children.forEach((r) => gsap.to(r.material.uniforms.uShow, { value: 0, duration: 0.8 }));
			viewing = { pos: p.clone(), dir, t: 0 };
			gsap.to(U.uOutl, { value: 0, duration: 0.8 });
			if (m.ctx?.grp) gsap.delayedCall(0.8, () => viewing && (m.ctx.grp.visible = false));
			const texP = pano ? loadPano(pano) : null;
			// if the photo is already loaded, start dissolving into it once the camera is close to the eye point
			let shown = false, ready = null;
			const v0 = viewing;
			texP?.then((t) => (ready = t));
			const FLY = reduce ? 0 : 3.2;
			const near = gsap.delayedCall(FLY * 0.48, () => {
				if (shown || viewing !== v0 || !ready) return;
				shown = true;
				showPano(ready, pano, viewing, onPhoto, true);
			});
			await camTo({ pos: p, tgt: p.clone().addScaledVector(dir, 0.8).setY(eye - 0.012) }, FLY, p.clone().lerp(camera.position, 0.5).setY(Math.max(camera.position.y, eye) + 0.05));
			near.kill();
			if (viewing) viewing.t = performance.now() / 1000;
			if (texP && viewing && !shown) {
				const tex = await texP;
				if (tex && viewing === v0) showPano(tex, pano, viewing, onPhoto);
			}
			return true;
		},
		/** object page: sun at a real azimuth (deg from north) and elevation (deg), e.g. the hour slider */
		objectSunAt(azDeg, elevDeg, dur = 0.5) {
			if (!current) return;
			current.ctx?.fan?.children.forEach((r) => gsap.to(r.material.uniforms.uShow, { value: 0, duration: 0.5 })); // the ray is about sunrise only
			sunAzRest = azFromNorth(azDeg);
			gsap.to(U.uSunAz, { value: sunAzRest, duration: reduce ? 0 : dur, onUpdate: setSun, overwrite: true });
			gsap.to(U.uSunElev, { value: THREE.MathUtils.degToRad(elevDeg), duration: reduce ? 0 : dur, onUpdate: setSun, overwrite: true });
		},
		/** object page: show the sun at a real azimuth; play=true runs a sunrise from below the sea horizon */
		setLook(name) {
			lookMode = LOOKS[name] ?? 0;
		},
		objectSun(azDeg, { play = false } = {}) {
			if (!current?.ctx) return;
			sunAzRest = azFromNorth(azDeg);
			gsap.to(U.uSunAz, { value: sunAzRest, duration: reduce ? 0 : 1.2, ease: 'sine.inOut', onUpdate: setSun });
			if (current.ctx.fan)
				current.ctx.fan.children.forEach((r) => {
					// one ray for the chosen month, re-aimed at its exact azimuth
					const a = THREE.MathUtils.degToRad(azDeg);
					r.rotation.set(0, 0, 0);
					r.position.set(0, 0, 0);
					r.updateMatrix();
					gsap.to(r.material.uniforms.uShow, { value: r === current.ctx.fan.children[0] ? 0.45 : 0, duration: 0.6 });
					if (r === current.ctx.fan.children[0]) {
						const d0 = THREE.MathUtils.degToRad(r.userData.az);
						const piv = current.pos;
						r.position.copy(piv);
						r.rotation.y = d0 - a;
						r.position.sub(piv.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), d0 - a));
					}
				});
			if (play && !reduce) {
				gsap.killTweensOf(U.uSunElev);
				U.uSunElev.value = -0.1;
				setSun();
				sunPlay = true;
				// SPIKE (kino): turn around and look into the sunrise from behind the complex — it reads as a silhouette
				if (lookMode === 2 && objBase) {
					sunCam = true;
					// the month's sunrise ray is a map diagram: off while we look into the real sun
					current.ctx?.fan?.children.forEach((r) => gsap.to(r.material.uniforms.uShow, { value: 0, duration: 0.8, delay: 0.7, overwrite: true }));
					const dir = new THREE.Vector3(Math.cos(sunAzRest), 0, Math.sin(sunAzRest));
					const d = objBase.pos.distanceTo(objBase.tgt);
					const c0 = current.pos.clone();
					camTo({ pos: c0.clone().addScaledVector(dir, -d * 0.55).add(new THREE.Vector3(0, d * 0.09, 0)), tgt: c0.clone().addScaledVector(dir, d * 1.2).add(new THREE.Vector3(0, d * (innerWidth < innerHeight ? 0.17 : 0.05), 0)) }, 3.2); // portrait: horizon in the lower third, the sky gets the height
				}
				return new Promise((res) =>
					gsap.to(U.uSunElev, {
						value: 0.12, duration: lookMode === 2 ? 9 : 7, ease: 'sine.inOut', onUpdate: setSun,
						onComplete: async () => {
							sunPlay = false;
							if (sunCam) {
								await new Promise((r) => setTimeout(r, 1200));
								await camTo(objBase, 2.6);
								sunCam = false;
								if (current?.ctx?.fan) gsap.to(current.ctx.fan.children[0].material.uniforms.uShow, { value: 0.45, duration: 1.2 });
							}
							res();
						}
					})
				);
			}
		},
		orbit(dAz, dPol) {
			if (phase !== 'over') return;
			ctrl.az += dAz;
			ctrl.pol += dPol;
			clampCtrl();
			touch();
		},
		flyToPlace(lat, lon) {
			if (phase !== 'over') return;
			ctrl.tgt.copy(world(lat, lon)).setY(0);
			ctrl.dist = Math.min(ctrl.dist, 42);
			ctrl.pol = Math.min(ctrl.pol, 0.95);
			clampCtrl();
			touch();
		},
		setControls(v) {
			controlsOn = v;
			canvas.style.cursor = v && phase === 'over' ? 'grab' : '';
		},
		async resetView() {
			ctrl.touched = false; // the story camera glides back to the pose for the current time of day
			canvas.style.touchAction = 'pan-y';
		},
		explore() {
			touch();
		},
		setPaused(v) { paused = v; },
		destroy() {
			gsap.ticker.remove(tick);
			document.documentElement.classList.remove('day3d', 'daylit');
			removeEventListener('resize', resize);
			removeEventListener('keydown', onKey);
			tween?.kill();
			renderer.dispose();
			scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
			tex.dispose();
		}
	};

	// ---------- frame loop ----------
	const pointer = { x: 0, y: 0 };
	const rayc = new THREE.Raycaster(), ndc2 = new THREE.Vector2(), hitP = new THREE.Vector3(), seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
	let ripI = 0, ripLast = -9, lastHit = new THREE.Vector3(1e9, 0, 0), pmx = 0, pmy = 0;
	// soft light that follows the cursor over the map (like a lamp held over a model)
	const curTgt = new THREE.Vector4(0, 0, 1, 0);
	function updateRipples(dt) {
		const C = U.uCursor.value;
		const active = !mobile && (phase === 'over' || phase === 'object');
		if (active) {
			ndc2.set(pointer.x * 2, -pointer.y * 2);
			rayc.setFromCamera(ndc2, camera);
			if (rayc.ray.intersectPlane(seaPlane, hitP) && Math.abs(hitP.x) < KW / 2 && Math.abs(hitP.z) < KH / 2) {
				const moved = pointer.x !== pmx || pointer.y !== pmy;
				pmx = pointer.x;
				pmy = pointer.y;
				curTgt.set(hitP.x, hitP.z, camera.position.distanceTo(hitP) * 0.045, moved ? 1 : Math.max(0.55, curTgt.w - dt * 0.15));
			} else curTgt.w = 0;
		} else curTgt.w = 0;
		const k = 1 - Math.exp(-dt * 10);
		C.x += (curTgt.x - C.x) * k;
		C.y += (curTgt.y - C.y) * k;
		C.z += (curTgt.z - C.z) * k;
		C.w += (curTgt.w - C.w) * (1 - Math.exp(-dt * 3));
	}

	// flyby flock: a skein of gulls crossing the frame now and then in story mode
	const FB = 13;
	const fbGeo = gullGeo.clone();
	fbGeo.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(FB).map((_, i) => (i * 0.41) % 1), 1));
	const fbMesh = new THREE.InstancedMesh(fbGeo, gullMesh.material, FB);
	fbMesh.frustumCulled = false;
	fbMesh.visible = false;
	scene.add(fbMesh);
	const fb = { t: -1, next: 6, o: new THREE.Vector3(), r: new THREE.Vector3(), f: new THREE.Vector3(), d: 1, dir: 1 };
	function updateFlyby(dt) {
		if (reduce || phase !== 'over') { fbMesh.visible = false; return; }
		if (fb.t < 0) {
			fb.next -= dt;
			if (fb.next > 0) return;
			const f = target.clone().sub(camera.position);
			const D = f.length();
			f.normalize();
			const r = new THREE.Vector3().crossVectors(f, camera.up).normalize();
			fb.d = D * 0.16;
			fb.dir = Math.random() < 0.5 ? 1 : -1;
			fb.f.copy(f);
			fb.r.copy(r).multiplyScalar(fb.dir);
			fb.o.copy(camera.position).addScaledVector(f, fb.d).addScaledVector(fb.r, -fb.d * 0.9).addScaledVector(camera.up, fb.d * (0.05 + Math.random() * 0.12));
			fb.t = 0;
		}
		fb.t += dt;
		const k = fb.t / 9;
		if (k > 1) { fb.t = -1; fb.next = 14 + Math.random() * 10; fbMesh.visible = false; return; }
		fbMesh.visible = true;
		const lead = fb.o.clone().addScaledVector(fb.r, fb.d * 1.8 * k).addScaledVector(fb.f, fb.d * 0.25 * k);
		const yaw = Math.atan2(fb.r.x, fb.r.z);
		gullQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
		for (let i = 0; i < FB; i++) {
			const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1;
			gullP.copy(lead).addScaledVector(fb.r, -row * fb.d * 0.035).addScaledVector(fb.f, sd * row * fb.d * 0.03);
			gullP.y += Math.sin(U.uTime.value * 0.8 + i) * fb.d * 0.004 - row * fb.d * 0.004;
			gullS.setScalar(fb.d * 0.0085);
			gullM.compose(gullP, gullQ, gullS);
			fbMesh.setMatrixAt(i, gullM);
		}
		fbMesh.instanceMatrix.needsUpdate = true;
	}

	// ---------- post: bloom + tilt-shift (miniature look of the diorama) ----------
	const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
	composer.addPass(new RenderPass(scene, camera));
	const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.26, 0.85, 0.86);
	composer.addPass(bloom);
	const tilt = new ShaderPass({
		uniforms: { tDiffuse: { value: null }, uAmt: { value: 0 }, uFocus: { value: 0.55 }, uRes: { value: new THREE.Vector2(1, 1) } },
		vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
		fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt, uFocus; uniform vec2 uRes; varying vec2 vUv;
      void main(){ float d=abs(vUv.y-uFocus); float rad=uAmt*smoothstep(.12,.55,d)*9.;
        vec4 acc=texture2D(tDiffuse,vUv); float wsum=1.;
        if(rad>.3){ for(int i=0;i<12;i++){ float a=float(i)*2.39996; float rr=sqrt(float(i)+.5)/3.5;
            vec2 o=vec2(cos(a),sin(a))*rr*rad/uRes; acc+=texture2D(tDiffuse,vUv+o); wsum+=1.; } }
        gl_FragColor=acc/wsum; }`
	});
	composer.addPass(tilt);
	// close-ups (object page, sunrise, walk) are graded as film: the simple models read as shapes in light, not as props.
	// ?look=none shows the plain render (debug / comparison).
	const LOOKS = { none: 0, kino: 2 };
	let lookMode = LOOKS[new URLSearchParams(location.search).get('look')] ?? 2;
	const grade = new ShaderPass({
		uniforms: {
			tDiffuse: { value: null }, uMode: { value: lookMode }, uK: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
			uSunUV: { value: new THREE.Vector3(0.5, 0.5, 0) }, uBars: { value: 0 }
		},
		vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
		fragmentShader: `uniform sampler2D tDiffuse; uniform float uMode, uK, uTime, uBars; uniform vec2 uRes; uniform vec3 uSunUV; varying vec2 vUv;
		float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
		vec3 sat(vec3 c, float s){ float l=dot(c,vec3(.2126,.7152,.0722)); return mix(vec3(l),c,s); }
		void main(){
			vec3 c = texture2D(tDiffuse, vUv).rgb, o = c;
			vec2 q = vUv - .5; q.x *= uRes.x/uRes.y;
			float l = dot(c, vec3(.2126,.7152,.0722));
			if (uMode > 1.5) {
				// KINO: contrast, teal shadows / amber highlights, sun glow + streak, grain, letterbox
				c = sat(clamp(c, 0., 1.), 1.08);
				c = c*c*(3.-2.*c) * .55 + c * .45;          // S-curve
				c = pow(max(c, 0.), vec3(1.08));
				vec3 sh = vec3(.02,.06,.08), hi = vec3(.12,.05,-.03);
				c += sh * (1.-smoothstep(0.,.45,l)) + hi * smoothstep(.45,1.,l);
				if (uSunUV.z > 0.) {
					vec2 d = vUv - uSunUV.xy; d.x *= uRes.x/uRes.y;
					float g = exp(-length(d) * 3.2) * .55 + exp(-length(d) * 14.) * .6;
					float st = exp(-abs(d.y) * 90.) * exp(-abs(d.x) * 2.2) * .35;
					c += vec3(1., .62, .32) * (g + st) * uSunUV.z;
					c = mix(c, c + vec3(.10,.06,.03), smoothstep(.9, .2, length(d)) * .5 * uSunUV.z); // haze toward the sun
				}
				c *= 1. - .45 * smoothstep(.35, 1.0, length(q));
				c += (h(vUv*uRes + fract(uTime*7.)) - .5) * .05;
				float bar = uBars;
				if (vUv.y < bar || vUv.y > 1. - bar) c = vec3(0.);
			}
			gl_FragColor = vec4(mix(o, c, uK), 1.);
		}`
	});
	composer.addPass(grade);
	const _sunP = new THREE.Vector3();
	let cineK = 0;
	const HOME_K = 0.5; // the coast map: same film, lighter (text sits over it)
	const _frus = new THREE.Frustum(), _fm = new THREE.Matrix4(), _bs = new THREE.Sphere();
	let usePost = true;
	const look = new THREE.Vector3(), ndc = new THREE.Vector3(), fwd = new THREE.Vector3();
	let paused = false, last = 0;
	const frame = { view: { az: 0, pol: 0 }, towns: landmarks.map((l) => ({ name: l.name, tier: l.tier, x: 0, y: 0, d: 0, vis: false })), pins: marks.map((m) => ({ slug: m.slug, x: 0, y: 0, vis: false })), tape: { x: 0, y: 0, vis: false }, ctx: [], horizonY: 0, latlon: [0, 0] };
	function tick(time) {
		const dt = Math.min(0.1, time - last);
		last = time;
		if (paused) return;
		U.uTime.value = time;
		U.uDL.value = dayLook * THREE.MathUtils.smoothstep(U.uSunElev.value, 0.1, 0.42);
		document.documentElement.classList.toggle('daylit', U.uDL.value > 0.5);
		document.documentElement.classList.toggle('day3d', U.uDL.value > 0.5 && !walking && !viewing && scrollY < (phase === 'over' ? 1e9 : innerHeight * 0.45));
		{
			const want = phase === 'intro' || phase === 'idle' ? 0 : 1;
			const v = U.uDio.value;
			U.uDio.value = reduce ? want : v + (want - v) * (1 - Math.exp(-dt * (want ? 0.9 : 3)));
			if (Math.abs(U.uDio.value - want) < 0.001) U.uDio.value = want;
			walls.visible = U.uDio.value > 0.002;
			walls.children[4].position.y = -BOT * U.uDio.value;
		}
		if (phase === 'over' && controlsOn && !gsap.isTweening(U.uSunElev)) {
			const [e, a] = dayAt(dayP);
			const k = reduce ? 1 : 1 - Math.exp(-dt * 3);
			U.uSunElev.value += (e - U.uSunElev.value) * k;
			U.uSunAz.value += (a - U.uSunAz.value) * k;
			setSun();
		} else if (phase !== 'over' && Math.abs(U.uSunAz.value - sunAzRest) > 1e-4 && !gsap.isTweening(U.uSunAz)) {
			gsap.to(U.uSunAz, { value: sunAzRest, duration: reduce ? 0 : 1.6, onUpdate: setSun });
		}
		{
			// keep the moon ahead of the viewer so its path always lies on the water in frame
			const f = target.clone().sub(camera.position).setY(0).normalize();
			if (sunCam || walking) U.uMoon.value.set(-f.x, 0.15, -f.z).normalize(); // film shots look into the sun: one light in the sky
			else U.uMoon.value.set(f.x - f.z * 0.3, 0.15, f.z + f.x * 0.3).normalize();
		}
		updateShips(dt);
		updateGulls(dt);
		updateSea(dt);
		if (typeof updateCars === 'function') updateCars(dt);
		if (current?.updateLife && current.tile?.grp.visible) current.updateLife(dt, time);
		for (const mk of marks) if (mk.tile?.grp.visible) { mk.beam.visible = false; mk.sparks.visible = false; } else if (!mk.ctx || mk !== current) { mk.beam.visible = mk.sparks.visible = !mk.p.hidden || mk === current; } // unlisted (demo) objects: no marker on the map
		{
			// map-scale boats are giants next to the detailed tile: keep them out of it
			const H = U.uHole.value, on = U.uHoleK.value > 0.5;
			const close = phase === 'object' || phase === 'flying' || walking || viewing;
			const away = (o) =>
				close ? o.position.distanceTo(camera.position) > (viewing ? 9 : 8) : !on || o.position.x < H.x - 2 || o.position.x > H.z + 2 || o.position.z < H.y - 2 || o.position.z > H.w + 2;
			// near the object the boats are map-scale props: only far away (silhouettes on the horizon), and
			// a boat never appears or vanishes inside the frame — the switch waits until it is off screen
			_frus.setFromProjectionMatrix(_fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
			const vis = (o) => {
				const want = away(o);
				if (want === o.visible) return want;
				_bs.center.copy(o.position);
				_bs.radius = 0.4;
				return close && _frus.intersectsSphere(_bs) && o.position.distanceTo(camera.position) > 2.5 ? o.visible : want;
			};
			for (const y of yachts) y.g.visible = vis(y.g);
			for (const sh of ships) sh.obj.visible = vis(sh.obj);
			// map-scale gull flocks (~70 m wingspan) turn into giant white darts next to the tile
			if (on && current?.tile?.grp.visible) flockMesh.visible = false;
		}
		if (current?.tile?.grp.visible) for (const mk of marks) if (mk !== current && mk.pos.distanceTo(current.pos) < 3) mk.beam.visible = mk.sparks.visible = false;
		updateLighthouses(time);
		const story = phase === 'over' && controlsOn && !ctrl.touched && !tween?.isActive();
		if (story) {
			storyPose(dayP);
			ctrlAim(_sp, _st);
		}
		if (phase === 'over' && !tween?.isActive()) applyCtrl(dt, story ? 2.2 : 9);
		const drift = phase === 'over' && !reduce && !ctrl.touched ? 1 : 0;
		look.copy(target).add(new THREE.Vector3(pointer.x * 3 * drift, -pointer.y * 2 * drift, 0));
		storyShift += ((story && !mobile ? shiftAt(dayP) : 0) - storyShift) * (1 - Math.exp(-dt * 2));
		if (storyShift > 0.001) {
			const fwd = target.clone().sub(camera.position), d = fwd.length();
			const right = fwd.cross(camera.up).normalize();
			look.addScaledVector(right, -0.2 * d * storyShift);
		}
		// object page: a slow drift around the complex while the visitor reads
		if (phase === 'object' && objBase && !walking && !sunCam && !tween?.isActive() && !reduce) {
			const ang = Math.sin((performance.now() / 1000 - arrT) * 0.06) * 0.18;
			const o = objBase.pos.clone().sub(objBase.tgt);
			const c = Math.cos(ang), sn = Math.sin(ang);
			camera.position.set(objBase.tgt.x + o.x * c - o.z * sn, objBase.pos.y, objBase.tgt.z + o.x * sn + o.z * c);
		}
		if (viewing && !tween?.isActive()) {
			const lk = viewing.look;
			const fit = panoFit();
			const sway = fit ? fit.sway : (viewing.sway ?? (lookMode === 2 ? 0.12 : 0.32));
			const a = lk ? lk.yaw : Math.sin((performance.now() / 1000 - viewing.t) * 0.09) * sway;
			const d = viewing.dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
			const dy = fit ? THREE.MathUtils.lerp(-0.012, fit.tanP * 0.8, fit.k) : -0.012;
			target.copy(viewing.pos).addScaledVector(d, 0.8).setY(viewing.pos.y + dy + (lk ? Math.tan(lk.pitch) * 0.8 : 0));
			camera.position.copy(viewing.pos);
		}
		{
			// a flat terrace photo fills the frame: narrow the lens to the photo as it dissolves in
			const fit = panoFit();
			const fov = fit ? THREE.MathUtils.lerp(42, fit.fov, fit.k) : 42;
			if (Math.abs(camera.fov - fov) > 0.01) {
				camera.fov = fov;
				camera.updateProjectionMatrix();
			}
		}
		if (current?.groundAt && (phase === 'object' || phase === 'flying')) {
			const g = current.groundAt(camera.position.x, camera.position.z);
			const clear = viewing ? 0.004 : walking ? 0.03 : 0.12;
			if (g !== null && camera.position.y < g + clear) camera.position.y = g + clear;
		}
		camera.lookAt(look);
		// phones: the text sits in the lower half, so lift the picture into the upper part of the screen
		if (mobile) {
			const want = story ? (innerHeight < 720 ? -0.1 : -0.07) + 0.24 * Math.min(1, dayP / 0.12) : 0; // hero: drop the model below the title
			mobLift += (want - mobLift) * (1 - Math.exp(-dt * 2.5));
			const w = innerWidth, h = innerHeight;
			if (Math.abs(mobLift) > 0.002) camera.setViewOffset(w, h, 0, mobLift * h, w, h);
			else if (camera.view?.enabled) camera.clearViewOffset();
		}
		const nearP = Math.min(6, Math.max(walking || viewing ? 0.002 : 0.05, camera.position.y * 0.12));
		if (Math.abs(nearP - camera.near) > 1e-3) {
			camera.near = nearP;
			camera.updateProjectionMatrix();
		}
		skyMesh.position.copy(camera.position);
		clouds.position.x = camera.position.x;
		clouds.position.z = camera.position.z;
		updateRipples(dt);
		updateFlyby(dt);
		renderShadow();
		if (usePost) {
			const camD = camera.position.distanceTo(target);
			tilt.uniforms.uAmt.value = (mobile ? 0.5 : 0.75) * (1 - 0.8 * THREE.MathUtils.smoothstep(-U.uSunElev.value, 0.02, 0.15)) * U.uDio.value * THREE.MathUtils.smoothstep(camD, 40, 160);
			{
				// film grade near the object: soft at rest, full in the shots (sunrise, walk)
				const near = phase === 'object' || phase === 'flying' ? 1 : 0;
				const shot = walking || sunPlay || sunCam ? 1 : 0;
				const G = grade.uniforms;
				G.uK.value += ((lookMode ? (near ? 0.55 + 0.45 * shot : HOME_K) * (1 - 0.82 * U.uDL.value) : 0) - G.uK.value) * (1 - Math.exp(-dt * 2)); // the map gets the same film, lighter
				G.uMode.value = lookMode;
				G.uTime.value = time;
				if (lookMode === 2) {
					_sunP.copy(U.uSun.value).multiplyScalar(500).add(camera.position).project(camera);
					const vis = _sunP.z < 1 && Math.abs(_sunP.x) < 1.6 && Math.abs(_sunP.y) < 1.6 ? 1 : 0;
					G.uSunUV.value.set(_sunP.x * 0.5 + 0.5, _sunP.y * 0.5 + 0.5, vis * THREE.MathUtils.smoothstep(0.35 - U.uSunElev.value, 0, 0.35) * G.uK.value);
					// letterbox: 2.39:1 on landscape screens, thin bands on portrait phones
					const asp = innerWidth / innerHeight;
					const barW = asp > 1.2 ? Math.max(0.06, 0.5 * (1 - asp / 2.39)) : 0.07;
					cineK += (((shot || viewing) && near ? 1 : 0) - cineK) * (1 - Math.exp(-dt * 2.5));
					G.uBars.value = barW * cineK * (1 - U.uDL.value); // no letterbox over the bright scene
					bloom.strength = (0.26 + 0.34 * G.uK.value) * (1 - 0.8 * U.uDL.value);
				} else {
					G.uBars.value = 0;
					bloom.strength = 0.26;
				}
			}
			composer.render(dt);
		} else renderer.render(scene, camera);

		const W = innerWidth, H = innerHeight;
		for (let i = 0; i < marks.length; i++) {
			const m = marks[i];
			const cd = camera.position.distanceTo(m.pos);
			m.beam.scale.set(cd * 0.0016, 1, cd * 0.0016);
			const hi = current === m ? 1 : 0;
			m.ring.material.uniforms.uHi.value += (hi - m.ring.material.uniforms.uHi.value) * 0.05;
			m.ring.scale.setScalar(Math.max(0.28, cd * 0.022) * (m.ctx && current === m ? 0.35 : 1));
			m.ring.visible = !(current && current !== m && current.tile?.grp.visible && m.pos.distanceTo(current.pos) < 3) && !(current === m && (walking || sunCam || viewing)) && (!m.p.hidden || current === m); // film shots: no map marker blooming in the frame
			const su = m.sparks.material.uniforms;
			su.uHi.value = m.ring.material.uniforms.uHi.value;
			su.uH.value = cd * 0.06;
			su.uR.value = cd * 0.004;
			su.uPx.value = renderer.getPixelRatio();
			ndc.copy(m.pos).add(new THREE.Vector3(0, 2.2, 0)).project(camera);
			const f = frame.pins[i];
			f.x = (ndc.x * 0.5 + 0.5) * W;
			f.y = (-ndc.y * 0.5 + 0.5) * H;
			f.vis = ndc.z < 1 && Math.abs(ndc.x) < 1.05 && Math.abs(ndc.y) < 1.05;
		}
		for (let i = 0; i < landmarks.length; i++) {
			ndc.copy(landmarks[i].pos).project(camera);
			const f = frame.towns[i];
			f.x = (ndc.x * 0.5 + 0.5) * W;
			f.y = (-ndc.y * 0.5 + 0.5) * H;
			f.vis = ndc.z < 1 && Math.abs(ndc.x) < 0.95 && Math.abs(ndc.y) < 0.95;
			f.d = camera.position.distanceTo(landmarks[i].pos);
		}
		frame.ctx.length = 0;
		if (current?.ctx && phase === 'object' && !viewing) {
			for (const l of current.ctx.labels) {
				ndc.copy(l.pos).project(camera);
				frame.ctx.push({ kind: l.kind, text: l.text, sub: l.sub, x: (ndc.x * 0.5 + 0.5) * W, y: (-ndc.y * 0.5 + 0.5) * H, vis: ndc.z < 1 && Math.abs(ndc.x) < 0.92 && Math.abs(ndc.y) < 0.9 });
			}
		}
		if (current && !current.ctx && phase === 'object') {
			ndc.copy(current.pos).lerp(current.coast, 0.5).add(new THREE.Vector3(0, 0.35, 0)).project(camera);
			frame.tape.x = (ndc.x * 0.5 + 0.5) * W;
			frame.tape.y = (-ndc.y * 0.5 + 0.5) * H;
			frame.tape.vis = ndc.z < 1;
		} else frame.tape.vis = false;
		camera.getWorldDirection(fwd);
		fwd.y = 0;
		fwd.normalize();
		ndc.copy(camera.position).addScaledVector(fwd, 1500).setY(0).project(camera);
		frame.horizonY = (-ndc.y * 0.5 + 0.5) * H;
		frame.latlon = toLatLon(camera.position);
		frame.view.az = cur.az;
		frame.view.pol = cur.pol;
		onFrame?.(frame);
	}
	function resize() {
		renderer.setSize(innerWidth, innerHeight, false);
		composer.setPixelRatio(renderer.getPixelRatio());
		composer.setSize(innerWidth, innerHeight);
		bloom.resolution.set(innerWidth / 2, innerHeight / 2);
		tilt.uniforms.uRes.value.set(innerWidth, innerHeight);
		grade.uniforms.uRes.value.set(innerWidth, innerHeight);
		camera.aspect = innerWidth / innerHeight;
		camera.updateProjectionMatrix();
	}
	resize();
	addEventListener('resize', resize);
	builtRes();
	await yieldT();
	// upload the big data textures one per task now, instead of all inside the first frame
	for (const t of [U.uMap?.value, U.uLU?.value, U.uWN?.value]) {
		if (!t?.image) continue;
		renderer.initTexture(t);
		await yieldT();
	}
	// buildings join the scene before the shader warm-up (their own task, not part of the build freeze)
	if (bldDone) await Promise.race([bldDone, new Promise((r) => setTimeout(r, 4000))]);
	await yieldT();
	// compile all programs in parallel (KHR_parallel_shader_compile) while the loader still shows,
	// instead of a multi-second freeze on the first frame
	try {
		await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 8000))]);
	} catch {}
	gsap.ticker.add(tick);
	return api;
}
