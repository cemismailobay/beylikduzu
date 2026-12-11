var Gs=Object.defineProperty;var Vs=(u,e)=>{for(var t in e)Gs(u,t,{get:e[t],enumerable:!0})};import{Clock as Ys,HalfFloatType as Zs,NoBlending as $s,Vector2 as Jt,WebGLRenderTarget as Js}from"./three.module.min.js";var Y={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};import{ShaderMaterial as $t,UniformsUtils as Qs}from"./three.module.min.js";import{BufferGeometry as js,Float32BufferAttribute as Zt,OrthographicCamera as Ks,Mesh as Xs}from"./three.module.min.js";var B=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},Ws=new Ks(-1,1,1,-1,0,1),it=class extends js{constructor(){super(),this.setAttribute("position",new Zt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Zt([0,2,0,0,2,0],2))}},qs=new it,z=class{constructor(e){this._mesh=new Xs(qs,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Ws)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var me=class extends B{constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof $t?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=Qs.clone(e.uniforms),this.material=new $t({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new z(this.material)}render(e,t,i){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=i.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}};var ge=class extends B{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,i){let s=e.getContext(),n=e.state;n.buffers.color.setMask(!1),n.buffers.depth.setMask(!1),n.buffers.color.setLocked(!0),n.buffers.depth.setLocked(!0);let r,o;this.inverse?(r=0,o=1):(r=1,o=0),n.buffers.stencil.setTest(!0),n.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),n.buffers.stencil.setFunc(s.ALWAYS,r,4294967295),n.buffers.stencil.setClear(o),n.buffers.stencil.setLocked(!0),e.setRenderTarget(i),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),n.buffers.color.setLocked(!1),n.buffers.depth.setLocked(!1),n.buffers.color.setMask(!0),n.buffers.depth.setMask(!0),n.buffers.stencil.setLocked(!1),n.buffers.stencil.setFunc(s.EQUAL,1,4294967295),n.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),n.buffers.stencil.setLocked(!0)}},Pe=class extends B{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var rt=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let i=e.getSize(new Jt);this._width=i.width,this._height=i.height,t=new Js(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:Zs}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new me(Y),this.copyPass.material.blending=$s,this.clock=new Ys}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());let t=this.renderer.getRenderTarget(),i=!1;for(let s=0,n=this.passes.length;s<n;s++){let r=this.passes[s];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,i),r.needsSwap){if(i){let o=this.renderer.getContext(),a=this.renderer.state.buffers.stencil;a.setFunc(o.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),a.setFunc(o.EQUAL,1,4294967295)}this.swapBuffers()}ge!==void 0&&(r instanceof ge?i=!0:r instanceof Pe&&(i=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Jt);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let i=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(i,s),this.renderTarget2.setSize(i,s);for(let n=0;n<this.passes.length;n++)this.passes[n].setSize(i,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};import{Color as en}from"./three.module.min.js";var ot=class extends B{constructor(e,t,i=null,s=null,n=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=i,this.clearColor=s,this.clearAlpha=n,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new en}render(e,t,i){let s=e.autoClear;e.autoClear=!1;let n,r;this.overrideMaterial!==null&&(r=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor)),this.clearAlpha!==null&&(n=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:i),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(n),this.overrideMaterial!==null&&(this.scene.overrideMaterial=r),e.autoClear=s}};import{ColorManagement as tn,RawShaderMaterial as sn,UniformsUtils as nn,LinearToneMapping as rn,ReinhardToneMapping as on,CineonToneMapping as an,AgXToneMapping as ln,ACESFilmicToneMapping as cn,SRGBTransfer as un}from"./three.module.min.js";var es={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = OptimizedCineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};var at=class extends B{constructor(){super();let e=es;this.uniforms=nn.clone(e.uniforms),this.material=new sn({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new z(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},tn.getTransfer(this._outputColorSpace)===un&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===rn?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===on?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===an?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===cn?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===ln&&(this.material.defines.AGX_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}};import{AdditiveBlending as hn,Color as ss,HalfFloatType as lt,MeshBasicMaterial as dn,ShaderMaterial as De,UniformsUtils as ns,Vector2 as Z,Vector3 as ve,WebGLRenderTarget as ct}from"./three.module.min.js";import{Color as fn}from"./three.module.min.js";var ts={name:"LuminosityHighPassShader",shaderID:"luminosityHighPass",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new fn(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			vec3 luma = vec3( 0.299, 0.587, 0.114 );

			float v = dot( texel.xyz, luma );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};var Te=class u extends B{constructor(e,t,i,s){super(),this.strength=t!==void 0?t:1,this.radius=i,this.threshold=s,this.resolution=e!==void 0?new Z(e.x,e.y):new Z(256,256),this.clearColor=new ss(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let n=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);this.renderTargetBright=new ct(n,r,{type:lt}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let c=0;c<this.nMips;c++){let h=new ct(n,r,{type:lt});h.texture.name="UnrealBloomPass.h"+c,h.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(h);let d=new ct(n,r,{type:lt});d.texture.name="UnrealBloomPass.v"+c,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),n=Math.round(n/2),r=Math.round(r/2)}let o=ts;this.highPassUniforms=ns.clone(o.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new De({uniforms:this.highPassUniforms,vertexShader:o.vertexShader,fragmentShader:o.fragmentShader}),this.separableBlurMaterials=[];let a=[3,5,7,9,11];n=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);for(let c=0;c<this.nMips;c++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(a[c])),this.separableBlurMaterials[c].uniforms.invSize.value=new Z(1/n,1/r),n=Math.round(n/2),r=Math.round(r/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let l=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=l,this.bloomTintColors=[new ve(1,1,1),new ve(1,1,1),new ve(1,1,1),new ve(1,1,1),new ve(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;let f=Y;this.copyUniforms=ns.clone(f.uniforms),this.blendMaterial=new De({uniforms:this.copyUniforms,vertexShader:f.vertexShader,fragmentShader:f.fragmentShader,blending:hn,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new ss,this.oldClearAlpha=1,this.basic=new dn,this.fsQuad=new z(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let i=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(i,s);for(let n=0;n<this.nMips;n++)this.renderTargetsHorizontal[n].setSize(i,s),this.renderTargetsVertical[n].setSize(i,s),this.separableBlurMaterials[n].uniforms.invSize.value=new Z(1/i,1/s),i=Math.round(i/2),s=Math.round(s/2)}render(e,t,i,s,n){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();let r=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),n&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=i.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=i.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let o=this.renderTargetBright;for(let a=0;a<this.nMips;a++)this.fsQuad.material=this.separableBlurMaterials[a],this.separableBlurMaterials[a].uniforms.colorTexture.value=o.texture,this.separableBlurMaterials[a].uniforms.direction.value=u.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[a]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[a].uniforms.colorTexture.value=this.renderTargetsHorizontal[a].texture,this.separableBlurMaterials[a].uniforms.direction.value=u.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[a]),e.clear(),this.fsQuad.render(e),o=this.renderTargetsVertical[a];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,n&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(i),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=r}getSeperableBlurMaterial(e){let t=[];for(let i=0;i<e;i++)t.push(.39894*Math.exp(-.5*i*i/(e*e))/e);return new De({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new Z(.5,.5)},direction:{value:new Z(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new De({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}};Te.BlurDirectionX=new Z(1,0);Te.BlurDirectionY=new Z(0,1);import{AddEquation as Le,Color as Mn,CustomBlending as Sn,DataTexture as bn,DepthTexture as wn,DepthStencilFormat as En,DstAlphaFactor as os,DstColorFactor as as,HalfFloatType as ls,MeshNormalMaterial as Rn,NearestFilter as cs,NoBlending as $,RepeatWrapping as us,RGBAFormat as _n,ShaderMaterial as Se,UniformsUtils as be,UnsignedByteType as yn,UnsignedInt248Type as Cn,WebGLRenderTarget as fs,ZeroFactor as Ue}from"./three.module.min.js";import{DataTexture as pn,Matrix4 as ut,RepeatWrapping as is,Vector2 as mn,Vector3 as ft}from"./three.module.min.js";var xe={name:"GTAOShader",defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,DEPTH_SWIZZLING:"x",SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new mn},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new ut},cameraProjectionMatrixInverse:{value:new ut},cameraWorldMatrix:{value:new ut},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new ft(-1,-1,-1)},sceneBoxMax:{value:new ft(1,1,1)}},vertexShader:`

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		varying vec2 vUv;
		uniform highp sampler2D tNormal;
		uniform highp sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform float cameraNear;
		uniform float cameraFar;
		uniform mat4 cameraProjectionMatrix;
		uniform mat4 cameraProjectionMatrixInverse;		
		uniform mat4 cameraWorldMatrix;
		uniform float radius;
		uniform float distanceExponent;
		uniform float thickness;
		uniform float distanceFallOff;
		uniform float scale;
		#if SCENE_CLIP_BOX == 1
			uniform vec3 sceneBoxMin;
			uniform vec3 sceneBoxMax;
		#endif
		
		#include <common>
		#include <packing>

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(vec3(ao), 1.)
		#endif

		vec3 getViewPosition(const in vec2 screenPosition, const in float depth) {
			vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2.0 - 1.0, 1.0);
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}

		float getDepth(const vec2 uv) {  
			return textureLod(tDepth, uv.xy, 0.0).DEPTH_SWIZZLING;
		}

		float fetchDepth(const ivec2 uv) {   
			return texelFetch(tDepth, uv.xy, 0).DEPTH_SWIZZLING;
		}

		float getViewZ(const in float depth) {
			#if PERSPECTIVE_CAMERA == 1
				return perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
			#else
				return orthographicDepthToViewZ(depth, cameraNear, cameraFar);
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ? ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz : -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ? ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz : -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
			#if NORMAL_VECTOR_TYPE == 2
				return normalize(textureLod(tNormal, uv, 0.).rgb);
			#elif NORMAL_VECTOR_TYPE == 1
				return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
			#else
				return computeNormalFromDepth(uv);
			#endif
		}

		vec3 getSceneUvAndDepth(vec3 sampleViewPos) {
			vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
			vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * 0.5 + 0.5;
			float sampleSceneDepth = getDepth(sampleUv);
			return vec3(sampleUv, sampleSceneDepth);
		}
		
		void main() {
			float depth = getDepth(vUv.xy);
			if (depth >= 1.0) {
				discard;
				return;
			}
			vec3 viewPos = getViewPosition(vUv, depth);
			vec3 viewNormal = getViewNormal(vUv);

			float radiusToUse = radius;
			float distanceFalloffToUse = thickness;
			#if SCREEN_SPACE_RADIUS == 1
				float radiusScale = getViewPosition(vec2(0.5 + float(SCREEN_SPACE_RADIUS_SCALE) / resolution.x, 0.0), depth).x;
				radiusToUse *= radiusScale;
				distanceFalloffToUse *= radiusScale;
			#endif

			#if SCENE_CLIP_BOX == 1
				vec3 worldPos = (cameraWorldMatrix * vec4(viewPos, 1.0)).xyz;
				float boxDistance = length(max(vec3(0.0), max(sceneBoxMin - worldPos, worldPos - sceneBoxMax)));
				if (boxDistance > radiusToUse) {
					discard;
					return;
				}
			#endif
			
			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
			vec3 randomVec = noiseTexel.xyz * 2.0 - 1.0;
			vec3 tangent = normalize(vec3(randomVec.xy, 0.));
			vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);
			mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));

			const int DIRECTIONS = SAMPLES < 30 ? 3 : 5;
			const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;
			float ao = 0.0, totalWeight = 0.0;
			for (int i = 0; i < DIRECTIONS; ++i) {
				
				float angle = float(i) / float(DIRECTIONS) * PI;
				vec4 sampleDir = vec4(cos(angle), sin(angle), 0., 0.5 + 0.5 * noiseTexel.w); 
				sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);

				vec3 viewDir = normalize(-viewPos.xyz);
				vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));
				vec3 sliceTangent = cross(sliceBitangent, viewDir);
				vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));
				
				vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);
				vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));
				
				for (int j = 0; j < STEPS; ++j) {
					vec3 sampleViewOffset = sampleDir.xyz * radiusToUse * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);	

					vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);
					vec3 sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					vec3 viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));
					}		

					sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);
					sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));
					}
				}

				vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);
				float nx = dot(normalInSlice, sliceTangent);
				float ny = dot(normalInSlice, viewDir);
				float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);
				float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);
				float occlusion = nx * nxb + ny * nyb;
				ao += occlusion;
			}

			ao = clamp(ao / float(DIRECTIONS), 0., 1.);		
		#if SCENE_CLIP_BOX == 1
			ao = mix(ao, 1., smoothstep(0., radiusToUse, boxDistance));
		#endif
			ao = pow(ao, scale);

			gl_FragColor = FRAGMENT_OUTPUT;
		}`},Ae={name:"GTAODepthShader",defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		uniform sampler2D tDepth;
		uniform float cameraNear;
		uniform float cameraFar;
		varying vec2 vUv;

		#include <packing>

		float getLinearDepth( const in vec2 screenPosition ) {
			#if PERSPECTIVE_CAMERA == 1
				float fragCoordZ = texture2D( tDepth, screenPosition ).x;
				float viewZ = perspectiveDepthToViewZ( fragCoordZ, cameraNear, cameraFar );
				return viewZToOrthographicDepth( viewZ, cameraNear, cameraFar );
			#else
				return texture2D( tDepth, screenPosition ).x;
			#endif
		}

		void main() {
			float depth = getLinearDepth( vUv );
			gl_FragColor = vec4( vec3( 1.0 - depth ), 1.0 );

		}`},Ne={name:"GTAOBlendShader",uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		uniform float intensity;
		uniform sampler2D tDiffuse;
		varying vec2 vUv;

		void main() {
			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);
		}`};function rs(u=5){let e=Math.floor(u)%2===0?Math.floor(u)+1:Math.floor(u),t=gn(e),i=t.length,s=new Uint8Array(i*4);for(let r=0;r<i;++r){let o=t[r],a=2*Math.PI*o/i,l=new ft(Math.cos(a),Math.sin(a),0).normalize();s[r*4]=(l.x*.5+.5)*255,s[r*4+1]=(l.y*.5+.5)*255,s[r*4+2]=127,s[r*4+3]=255}let n=new pn(s,e,e);return n.wrapS=is,n.wrapT=is,n.needsUpdate=!0,n}function gn(u){let e=Math.floor(u)%2===0?Math.floor(u)+1:Math.floor(u),t=e*e,i=Array(t).fill(0),s=Math.floor(e/2),n=e-1;for(let r=1;r<=t;){if(s===-1&&n===e?(n=e-2,s=0):(n===e&&(n=0),s<0&&(s=e-1)),i[s*e+n]!==0){n-=2,s++;continue}else i[s*e+n]=r++;n++,s--}return i}import{Matrix4 as vn,Vector2 as Tn,Vector3 as xn}from"./three.module.min.js";var Me={name:"PoissonDenoiseShader",defines:{SAMPLES:16,SAMPLE_VECTORS:ht(16,2,1),NORMAL_VECTOR_TYPE:1,DEPTH_VALUE_SOURCE:0},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Tn},cameraProjectionMatrixInverse:{value:new vn},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`

		varying vec2 vUv;

		uniform sampler2D tDiffuse;
		uniform sampler2D tNormal;
		uniform sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform mat4 cameraProjectionMatrixInverse;
		uniform float lumaPhi;
		uniform float depthPhi;
		uniform float normalPhi;
		uniform float radius;
		uniform int index;
		
		#include <common>
		#include <packing>

		#ifndef SAMPLE_LUMINANCE
		#define SAMPLE_LUMINANCE dot(vec3(0.2125, 0.7154, 0.0721), a)
		#endif

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(denoised, 1.)
		#endif

		float getLuminance(const in vec3 a) {
			return SAMPLE_LUMINANCE;
		}

		const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;

		vec3 getViewPosition(const in vec2 screenPosition, const in float depth) {
			vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2.0 - 1.0, 1.0);
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}
		
		float getDepth(const vec2 uv) {
		#if DEPTH_VALUE_SOURCE == 1    
			return textureLod(tDepth, uv.xy, 0.0).a;
		#else
			return textureLod(tDepth, uv.xy, 0.0).r;
		#endif
		}

		float fetchDepth(const ivec2 uv) {
			#if DEPTH_VALUE_SOURCE == 1    
				return texelFetch(tDepth, uv.xy, 0).a;
			#else
				return texelFetch(tDepth, uv.xy, 0).r;
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ?  ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz
									: -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ?  ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz
									: -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
		#if NORMAL_VECTOR_TYPE == 2
			return normalize(textureLod(tNormal, uv, 0.).rgb);
		#elif NORMAL_VECTOR_TYPE == 1
			return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
		#else
			return computeNormalFromDepth(uv);
		#endif
		}

		void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {
			vec4 sampleTexel = textureLod(tDiffuse, sampleUv, 0.0);
			float sampleDepth = getDepth(sampleUv);
			vec3 sampleNormal = getViewNormal(sampleUv);
			vec3 neighborColor = sampleTexel.rgb;
			vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);
			
			float normalDiff = dot(viewNormal, sampleNormal);
			float normalSimilarity = pow(max(normalDiff, 0.), normalPhi);
			float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));
			float lumaSimilarity = max(1.0 - lumaDiff / lumaPhi, 0.0);
			float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));
			float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);
			float w = lumaSimilarity * depthSimilarity * normalSimilarity;
		
			denoised += w * neighborColor;
			totalWeight += w;
		}
		
		void main() {
			float depth = getDepth(vUv.xy);	
			vec3 viewNormal = getViewNormal(vUv);	
			if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {
				discard;
				return;
			}
			vec4 texel = textureLod(tDiffuse, vUv, 0.0);
			vec3 center = texel.rgb;
			vec3 viewPos = getViewPosition(vUv, depth);

			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
      		vec2 noiseVec = vec2(sin(noiseTexel[index % 4] * 2. * PI), cos(noiseTexel[index % 4] * 2. * PI));
    		mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);
		
			float totalWeight = 1.0;
			vec3 denoised = texel.rgb;
			for (int i = 0; i < SAMPLES; i++) {
				vec3 sampleDir = poissonDisk[i];
				vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);
				vec2 sampleUv = vUv + offset;
				denoiseSample(center, viewNormal, viewPos, sampleUv, denoised, totalWeight);
			}
		
			if (totalWeight > 0.) { 
				denoised /= totalWeight;
			}
			gl_FragColor = FRAGMENT_OUTPUT;
		}`};function ht(u,e,t){let i=An(u,e,t),s="vec3[SAMPLES](";for(let n=0;n<u;n++){let r=i[n];s+=`vec3(${r.x}, ${r.y}, ${r.z})${n<u-1?",":")"}`}return s}function An(u,e,t){let i=[];for(let s=0;s<u;s++){let n=2*Math.PI*e*s/u,r=Math.pow(s/(u-1),t);i.push(new xn(Math.cos(n),Math.sin(n),r))}return i}var Ie=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let t=0;t<512;t++)this.perm[t]=this.p[t&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}dot(e,t,i){return e[0]*t+e[1]*i}dot3(e,t,i,s){return e[0]*t+e[1]*i+e[2]*s}dot4(e,t,i,s,n){return e[0]*t+e[1]*i+e[2]*s+e[3]*n}noise(e,t){let i,s,n,r=.5*(Math.sqrt(3)-1),o=(e+t)*r,a=Math.floor(e+o),l=Math.floor(t+o),f=(3-Math.sqrt(3))/6,c=(a+l)*f,h=a-c,d=l-c,m=e-h,g=t-d,p,v;m>g?(p=1,v=0):(p=0,v=1);let S=m-p+f,R=g-v+f,A=m-1+2*f,D=g-1+2*f,N=a&255,y=l&255,T=this.perm[N+this.perm[y]]%12,x=this.perm[N+p+this.perm[y+v]]%12,M=this.perm[N+1+this.perm[y+1]]%12,b=.5-m*m-g*g;b<0?i=0:(b*=b,i=b*b*this.dot(this.grad3[T],m,g));let w=.5-S*S-R*R;w<0?s=0:(w*=w,s=w*w*this.dot(this.grad3[x],S,R));let C=.5-A*A-D*D;return C<0?n=0:(C*=C,n=C*C*this.dot(this.grad3[M],A,D)),70*(i+s+n)}noise3d(e,t,i){let s,n,r,o,l=(e+t+i)*.3333333333333333,f=Math.floor(e+l),c=Math.floor(t+l),h=Math.floor(i+l),d=1/6,m=(f+c+h)*d,g=f-m,p=c-m,v=h-m,S=e-g,R=t-p,A=i-v,D,N,y,T,x,M;S>=R?R>=A?(D=1,N=0,y=0,T=1,x=1,M=0):S>=A?(D=1,N=0,y=0,T=1,x=0,M=1):(D=0,N=0,y=1,T=1,x=0,M=1):R<A?(D=0,N=0,y=1,T=0,x=1,M=1):S<A?(D=0,N=1,y=0,T=0,x=1,M=1):(D=0,N=1,y=0,T=1,x=1,M=0);let b=S-D+d,w=R-N+d,C=A-y+d,E=S-T+2*d,I=R-x+2*d,P=A-M+2*d,k=S-1+3*d,K=R-1+3*d,L=A-1+3*d,U=f&255,G=c&255,O=h&255,F=this.perm[U+this.perm[G+this.perm[O]]]%12,te=this.perm[U+D+this.perm[G+N+this.perm[O+y]]]%12,ye=this.perm[U+T+this.perm[G+x+this.perm[O+M]]]%12,Ce=this.perm[U+1+this.perm[G+1+this.perm[O+1]]]%12,X=.6-S*S-R*R-A*A;X<0?s=0:(X*=X,s=X*X*this.dot3(this.grad3[F],S,R,A));let W=.6-b*b-w*w-C*C;W<0?n=0:(W*=W,n=W*W*this.dot3(this.grad3[te],b,w,C));let q=.6-E*E-I*I-P*P;q<0?r=0:(q*=q,r=q*q*this.dot3(this.grad3[ye],E,I,P));let Q=.6-k*k-K*K-L*L;return Q<0?o=0:(Q*=Q,o=Q*Q*this.dot3(this.grad3[Ce],k,K,L)),32*(s+n+r+o)}noise4d(e,t,i,s){let n=this.grad4,r=this.simplex,o=this.perm,a=(Math.sqrt(5)-1)/4,l=(5-Math.sqrt(5))/20,f,c,h,d,m,g=(e+t+i+s)*a,p=Math.floor(e+g),v=Math.floor(t+g),S=Math.floor(i+g),R=Math.floor(s+g),A=(p+v+S+R)*l,D=p-A,N=v-A,y=S-A,T=R-A,x=e-D,M=t-N,b=i-y,w=s-T,C=x>M?32:0,E=x>b?16:0,I=M>b?8:0,P=x>w?4:0,k=M>w?2:0,K=b>w?1:0,L=C+E+I+P+k+K,U=r[L][0]>=3?1:0,G=r[L][1]>=3?1:0,O=r[L][2]>=3?1:0,F=r[L][3]>=3?1:0,te=r[L][0]>=2?1:0,ye=r[L][1]>=2?1:0,Ce=r[L][2]>=2?1:0,X=r[L][3]>=2?1:0,W=r[L][0]>=1?1:0,q=r[L][1]>=1?1:0,Q=r[L][2]>=1?1:0,Yt=r[L][3]>=1?1:0,Ge=x-U+l,Ve=M-G+l,je=b-O+l,Ke=w-F+l,Xe=x-te+2*l,We=M-ye+2*l,qe=b-Ce+2*l,Qe=w-X+2*l,Ye=x-W+3*l,Ze=M-q+3*l,$e=b-Q+3*l,Je=w-Yt+3*l,et=x-1+4*l,tt=M-1+4*l,st=b-1+4*l,nt=w-1+4*l,oe=p&255,ae=v&255,le=S&255,ce=R&255,Bs=o[oe+o[ae+o[le+o[ce]]]]%32,Fs=o[oe+U+o[ae+G+o[le+O+o[ce+F]]]]%32,ks=o[oe+te+o[ae+ye+o[le+Ce+o[ce+X]]]]%32,Hs=o[oe+W+o[ae+q+o[le+Q+o[ce+Yt]]]]%32,zs=o[oe+1+o[ae+1+o[le+1+o[ce+1]]]]%32,ue=.6-x*x-M*M-b*b-w*w;ue<0?f=0:(ue*=ue,f=ue*ue*this.dot4(n[Bs],x,M,b,w));let fe=.6-Ge*Ge-Ve*Ve-je*je-Ke*Ke;fe<0?c=0:(fe*=fe,c=fe*fe*this.dot4(n[Fs],Ge,Ve,je,Ke));let he=.6-Xe*Xe-We*We-qe*qe-Qe*Qe;he<0?h=0:(he*=he,h=he*he*this.dot4(n[ks],Xe,We,qe,Qe));let de=.6-Ye*Ye-Ze*Ze-$e*$e-Je*Je;de<0?d=0:(de*=de,d=de*de*this.dot4(n[Hs],Ye,Ze,$e,Je));let pe=.6-et*et-tt*tt-st*st-nt*nt;return pe<0?m=0:(pe*=pe,m=pe*pe*this.dot4(n[zs],et,tt,st,nt)),27*(f+c+h+d+m)}};var Oe=class u extends B{constructor(e,t,i,s,n,r,o){super(),this.width=i!==void 0?i:512,this.height=s!==void 0?s:512,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=new Map,this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=rs(),this.pdNoiseTexture=this.generateNoise(),this.gtaoRenderTarget=new fs(this.width,this.height,{type:ls}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new Se({defines:Object.assign({},xe.defines),uniforms:be.clone(xe.uniforms),vertexShader:xe.vertexShader,fragmentShader:xe.fragmentShader,blending:$,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.definesPERSPECTIVE_CAMERA=this.camera.isPerspectiveCamera?1:0,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new Rn,this.normalMaterial.blending=$,this.pdMaterial=new Se({defines:Object.assign({},Me.defines),uniforms:be.clone(Me.uniforms),vertexShader:Me.vertexShader,fragmentShader:Me.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new Se({defines:Object.assign({},Ae.defines),uniforms:be.clone(Ae.uniforms),vertexShader:Ae.vertexShader,fragmentShader:Ae.fragmentShader,blending:$}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new Se({uniforms:be.clone(Y.uniforms),vertexShader:Y.vertexShader,fragmentShader:Y.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:as,blendDst:Ue,blendEquation:Le,blendSrcAlpha:os,blendDstAlpha:Ue,blendEquationAlpha:Le}),this.blendMaterial=new Se({uniforms:be.clone(Ne.uniforms),vertexShader:Ne.vertexShader,fragmentShader:Ne.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:Sn,blendSrc:as,blendDst:Ue,blendEquation:Le,blendSrcAlpha:os,blendDstAlpha:Ue,blendEquationAlpha:Le}),this.fsQuad=new z(null),this.originalClearColor=new Mn,this.setGBuffer(n?n.depthTexture:void 0,n?n.normalTexture:void 0),r!==void 0&&this.updateGtaoMaterial(r),o!==void 0&&this.updatePdMaterial(o)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this.fsQuad.dispose()}setGBuffer(e,t){e!==void 0?(this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1):(this.depthTexture=new wn,this.depthTexture.format=En,this.depthTexture.type=Cn,this.normalRenderTarget=new fs(this.width,this.height,{minFilter:cs,magFilter:cs,type:ls,depthTexture:this.depthTexture}),this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0);let i=this.normalTexture?1:0,s=this.depthTexture===this.normalTexture?"w":"x";this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=i,this.gtaoMaterial.defines.DEPTH_SWIZZLING=s,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=i,this.pdMaterial.defines.DEPTH_SWIZZLING=s,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.normalRenderTarget.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&(e.screenSpaceRadius?1:0)!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=e.screenSpaceRadius?1:0,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=ht(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(e,t,i){switch(this._renderGBuffer&&(this.overrideVisibility(),this.renderOverride(e,this.normalMaterial,this.normalRenderTarget,7829503,1),this.restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this.renderPass(e,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.renderPass(e,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case u.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=i.texture,this.copyMaterial.blending=$,this.renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case u.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=$,this.renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case u.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=$,this.renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case u.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.renderPass(e,this.depthRenderMaterial,this.renderToScreen?null:t);break;case u.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalRenderTarget.texture,this.copyMaterial.blending=$,this.renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case u.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=i.texture,this.copyMaterial.blending=$,this.renderPass(e,this.copyMaterial,this.renderToScreen?null:t),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.renderPass(e,this.blendMaterial,this.renderToScreen?null:t);break;default:console.warn("THREE.GTAOPass: Unknown output type.")}}renderPass(e,t,i,s,n){e.getClearColor(this.originalClearColor);let r=e.getClearAlpha(),o=e.autoClear;e.setRenderTarget(i),e.autoClear=!1,s!=null&&(e.setClearColor(s),e.setClearAlpha(n||0),e.clear()),this.fsQuad.material=t,this.fsQuad.render(e),e.autoClear=o,e.setClearColor(this.originalClearColor),e.setClearAlpha(r)}renderOverride(e,t,i,s,n){e.getClearColor(this.originalClearColor);let r=e.getClearAlpha(),o=e.autoClear;e.setRenderTarget(i),e.autoClear=!1,s=t.clearColor||s,n=t.clearAlpha||n,s!=null&&(e.setClearColor(s),e.setClearAlpha(n||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=o,e.setClearColor(this.originalClearColor),e.setClearAlpha(r)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(i){t.set(i,i.visible),(i.isPoints||i.isLine)&&(i.visible=!1)})}restoreVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(i){let s=t.get(i);i.visible=s}),t.clear()}generateNoise(e=64){let t=new Ie,i=e*e*4,s=new Uint8Array(i);for(let r=0;r<e;r++)for(let o=0;o<e;o++){let a=r,l=o;s[(r*e+o)*4]=(t.noise(a,l)*.5+.5)*255,s[(r*e+o)*4+1]=(t.noise(a+e,l)*.5+.5)*255,s[(r*e+o)*4+2]=(t.noise(a,l+e)*.5+.5)*255,s[(r*e+o)*4+3]=(t.noise(a+e,l+e)*.5+.5)*255}let n=new bn(s,e,e,_n,yn);return n.wrapS=us,n.wrapT=us,n.needsUpdate=!0,n}};Oe.OUTPUT={Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};import{DataTextureLoader as Pn,DataUtils as Be,FloatType as dt,HalfFloatType as Fe,LinearFilter as hs,LinearSRGBColorSpace as Dn}from"./three.module.min.js";var pt=class extends Pn{constructor(e){super(e),this.type=Fe}parse(e){let r=function(T,x){switch(T){case 1:throw new Error("THREE.RGBELoader: Read Error: "+(x||""));case 2:throw new Error("THREE.RGBELoader: Write Error: "+(x||""));case 3:throw new Error("THREE.RGBELoader: Bad File Format: "+(x||""));default:case 4:throw new Error("THREE.RGBELoader: Memory Error: "+(x||""))}},c=function(T,x,M){x=x||1024;let w=T.pos,C=-1,E=0,I="",P=String.fromCharCode.apply(null,new Uint16Array(T.subarray(w,w+128)));for(;0>(C=P.indexOf(`
`))&&E<x&&w<T.byteLength;)I+=P,E+=P.length,w+=128,P+=String.fromCharCode.apply(null,new Uint16Array(T.subarray(w,w+128)));return-1<C?(M!==!1&&(T.pos+=E+C+1),I+P.slice(0,C)):!1},h=function(T){let x=/^#\?(\S+)/,M=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,b=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,w=/^\s*FORMAT=(\S+)\s*$/,C=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,E={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0},I,P;for((T.pos>=T.byteLength||!(I=c(T)))&&r(1,"no header found"),(P=I.match(x))||r(3,"bad initial token"),E.valid|=1,E.programtype=P[1],E.string+=I+`
`;I=c(T),I!==!1;){if(E.string+=I+`
`,I.charAt(0)==="#"){E.comments+=I+`
`;continue}if((P=I.match(M))&&(E.gamma=parseFloat(P[1])),(P=I.match(b))&&(E.exposure=parseFloat(P[1])),(P=I.match(w))&&(E.valid|=2,E.format=P[1]),(P=I.match(C))&&(E.valid|=4,E.height=parseInt(P[1],10),E.width=parseInt(P[2],10)),E.valid&2&&E.valid&4)break}return E.valid&2||r(3,"missing format specifier"),E.valid&4||r(3,"missing image size specifier"),E},d=function(T,x,M){let b=x;if(b<8||b>32767||T[0]!==2||T[1]!==2||T[2]&128)return new Uint8Array(T);b!==(T[2]<<8|T[3])&&r(3,"wrong scanline width");let w=new Uint8Array(4*x*M);w.length||r(4,"unable to allocate buffer space");let C=0,E=0,I=4*b,P=new Uint8Array(4),k=new Uint8Array(I),K=M;for(;K>0&&E<T.byteLength;){E+4>T.byteLength&&r(1),P[0]=T[E++],P[1]=T[E++],P[2]=T[E++],P[3]=T[E++],(P[0]!=2||P[1]!=2||(P[2]<<8|P[3])!=b)&&r(3,"bad rgbe scanline format");let L=0,U;for(;L<I&&E<T.byteLength;){U=T[E++];let O=U>128;if(O&&(U-=128),(U===0||L+U>I)&&r(3,"bad scanline data"),O){let F=T[E++];for(let te=0;te<U;te++)k[L++]=F}else k.set(T.subarray(E,E+U),L),L+=U,E+=U}let G=b;for(let O=0;O<G;O++){let F=0;w[C]=k[O+F],F+=b,w[C+1]=k[O+F],F+=b,w[C+2]=k[O+F],F+=b,w[C+3]=k[O+F],C+=4}K--}return w},m=function(T,x,M,b){let w=T[x+3],C=Math.pow(2,w-128)/255;M[b+0]=T[x+0]*C,M[b+1]=T[x+1]*C,M[b+2]=T[x+2]*C,M[b+3]=1},g=function(T,x,M,b){let w=T[x+3],C=Math.pow(2,w-128)/255;M[b+0]=Be.toHalfFloat(Math.min(T[x+0]*C,65504)),M[b+1]=Be.toHalfFloat(Math.min(T[x+1]*C,65504)),M[b+2]=Be.toHalfFloat(Math.min(T[x+2]*C,65504)),M[b+3]=Be.toHalfFloat(1)},p=new Uint8Array(e);p.pos=0;let v=h(p),S=v.width,R=v.height,A=d(p.subarray(p.pos),S,R),D,N,y;switch(this.type){case dt:y=A.length/4;let T=new Float32Array(y*4);for(let M=0;M<y;M++)m(A,M*4,T,M*4);D=T,N=dt;break;case Fe:y=A.length/4;let x=new Uint16Array(y*4);for(let M=0;M<y;M++)g(A,M*4,x,M*4);D=x,N=Fe;break;default:throw new Error("THREE.RGBELoader: Unsupported type: "+this.type)}return{width:S,height:R,data:D,header:v.string,gamma:v.gamma,exposure:v.exposure,type:N}}setDataType(e){return this.type=e,this}load(e,t,i,s){function n(r,o){switch(r.type){case dt:case Fe:r.colorSpace=Dn,r.minFilter=hs,r.magFilter=hs,r.generateMipmaps=!1,r.flipY=!0;break}t&&t(r,o)}return super.load(e,n,i,s)}};import{AnimationClip as Ln,Bone as Un,Box3 as On,BufferAttribute as gt,BufferGeometry as Bn,ClampToEdgeWrapping as Fn,Color as ne,ColorManagement as ps,DirectionalLight as kn,DoubleSide as Hn,FileLoader as bs,FrontSide as zn,Group as vt,ImageBitmapLoader as Gn,InstancedMesh as Vn,InterleavedBuffer as jn,InterleavedBufferAttribute as Kn,Interpolant as Xn,InterpolateDiscrete as Wn,InterpolateLinear as ws,Line as qn,LineBasicMaterial as Qn,LineLoop as Yn,LineSegments as Zn,LinearFilter as Es,LinearMipmapLinearFilter as Rs,LinearMipmapNearestFilter as $n,LinearSRGBColorSpace as V,Loader as Jn,LoaderUtils as Re,Material as Tt,MathUtils as ei,Matrix4 as ke,Mesh as ti,MeshBasicMaterial as Ee,MeshPhysicalMaterial as j,MeshStandardMaterial as _s,MirroredRepeatWrapping as si,NearestFilter as ni,NearestMipmapLinearFilter as ii,NearestMipmapNearestFilter as ri,NumberKeyframeTrack as ms,Object3D as ys,OrthographicCamera as oi,PerspectiveCamera as ai,PointLight as li,Points as ci,PointsMaterial as ui,PropertyBinding as fi,Quaternion as Cs,QuaternionKeyframeTrack as gs,RepeatWrapping as St,Skeleton as hi,SkinnedMesh as di,Sphere as pi,SpotLight as mi,Texture as vs,TextureLoader as gi,TriangleFanDrawMode as vi,TriangleStripDrawMode as Ti,Vector2 as Ps,Vector3 as ie,VectorKeyframeTrack as Ts,SRGBColorSpace as _e,InstancedBufferAttribute as xi}from"./three.module.min.js";import{BufferAttribute as Pr,BufferGeometry as Dr,Float32BufferAttribute as Nr,InstancedBufferAttribute as Ir,InterleavedBuffer as Lr,InterleavedBufferAttribute as Ur,TriangleFanDrawMode as ds,TriangleStripDrawMode as Nn,TrianglesDrawMode as In,Vector3 as Or}from"./three.module.min.js";function mt(u,e){if(e===In)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),u;if(e===ds||e===Nn){let t=u.getIndex();if(t===null){let r=[],o=u.getAttribute("position");if(o!==void 0){for(let a=0;a<o.count;a++)r.push(a);u.setIndex(r),t=u.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),u}let i=t.count-2,s=[];if(e===ds)for(let r=1;r<=i;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<i;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));s.length/3!==i&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");let n=u.clone();return n.setIndex(s),n.clearGroups(),n}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),u}var bt=class extends Jn{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new _t(t)}),this.register(function(t){return new Ot(t)}),this.register(function(t){return new Bt(t)}),this.register(function(t){return new Ft(t)}),this.register(function(t){return new Ct(t)}),this.register(function(t){return new Pt(t)}),this.register(function(t){return new Dt(t)}),this.register(function(t){return new Nt(t)}),this.register(function(t){return new Rt(t)}),this.register(function(t){return new It(t)}),this.register(function(t){return new yt(t)}),this.register(function(t){return new Ut(t)}),this.register(function(t){return new Lt(t)}),this.register(function(t){return new wt(t)}),this.register(function(t){return new kt(t)}),this.register(function(t){return new Ht(t)})}load(e,t,i,s){let n=this,r;if(this.resourcePath!=="")r=this.resourcePath;else if(this.path!==""){let l=Re.extractUrlBase(e);r=Re.resolveURL(l,this.path)}else r=Re.extractUrlBase(e);this.manager.itemStart(e);let o=function(l){s?s(l):console.error(l),n.manager.itemError(e),n.manager.itemEnd(e)},a=new bs(this.manager);a.setPath(this.path),a.setResponseType("arraybuffer"),a.setRequestHeader(this.requestHeader),a.setWithCredentials(this.withCredentials),a.load(e,function(l){try{n.parse(l,r,function(f){t(f),n.manager.itemEnd(e)},o)}catch(f){o(f)}},i,o)}setDRACOLoader(e){return this.dracoLoader=e,this}setDDSLoader(){throw new Error('THREE.GLTFLoader: "MSFT_texture_dds" no longer supported. Please update to "KHR_texture_basisu".')}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,i,s){let n,r={},o={},a=new TextDecoder;if(typeof e=="string")n=JSON.parse(e);else if(e instanceof ArrayBuffer)if(a.decode(new Uint8Array(e,0,4))===Ds){try{r[_.KHR_BINARY_GLTF]=new zt(e)}catch(c){s&&s(c);return}n=JSON.parse(r[_.KHR_BINARY_GLTF].content)}else n=JSON.parse(a.decode(e));else n=e;if(n.asset===void 0||n.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let l=new qt(n,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});l.fileLoader.setRequestHeader(this.requestHeader);for(let f=0;f<this.pluginCallbacks.length;f++){let c=this.pluginCallbacks[f](l);c.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),o[c.name]=c,r[c.name]=!0}if(n.extensionsUsed)for(let f=0;f<n.extensionsUsed.length;++f){let c=n.extensionsUsed[f],h=n.extensionsRequired||[];switch(c){case _.KHR_MATERIALS_UNLIT:r[c]=new Et;break;case _.KHR_DRACO_MESH_COMPRESSION:r[c]=new Gt(n,this.dracoLoader);break;case _.KHR_TEXTURE_TRANSFORM:r[c]=new Vt;break;case _.KHR_MESH_QUANTIZATION:r[c]=new jt;break;default:h.indexOf(c)>=0&&o[c]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+c+'".')}}l.setExtensions(r),l.setPlugins(o),l.parse(i,s)}parseAsync(e,t){let i=this;return new Promise(function(s,n){i.parse(e,t,s,n)})}};function Ai(){let u={};return{get:function(e){return u[e]},add:function(e,t){u[e]=t},remove:function(e){delete u[e]},removeAll:function(){u={}}}}var _={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},wt=class{constructor(e){this.parser=e,this.name=_.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let i=0,s=t.length;i<s;i++){let n=t[i];n.extensions&&n.extensions[this.name]&&n.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,n.extensions[this.name].light)}}_loadLight(e){let t=this.parser,i="light:"+e,s=t.cache.get(i);if(s)return s;let n=t.json,a=((n.extensions&&n.extensions[this.name]||{}).lights||[])[e],l,f=new ne(16777215);a.color!==void 0&&f.setRGB(a.color[0],a.color[1],a.color[2],V);let c=a.range!==void 0?a.range:0;switch(a.type){case"directional":l=new kn(f),l.target.position.set(0,0,-1),l.add(l.target);break;case"point":l=new li(f),l.distance=c;break;case"spot":l=new mi(f),l.distance=c,a.spot=a.spot||{},a.spot.innerConeAngle=a.spot.innerConeAngle!==void 0?a.spot.innerConeAngle:0,a.spot.outerConeAngle=a.spot.outerConeAngle!==void 0?a.spot.outerConeAngle:Math.PI/4,l.angle=a.spot.outerConeAngle,l.penumbra=1-a.spot.innerConeAngle/a.spot.outerConeAngle,l.target.position.set(0,0,-1),l.add(l.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+a.type)}return l.position.set(0,0,0),l.decay=2,ee(l,a),a.intensity!==void 0&&(l.intensity=a.intensity),l.name=t.createUniqueName(a.name||"light_"+e),s=Promise.resolve(l),t.cache.add(i,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,i=this.parser,n=i.json.nodes[e],o=(n.extensions&&n.extensions[this.name]||{}).light;return o===void 0?null:this._loadLight(o).then(function(a){return i._getNodeRef(t.cache,o,a)})}},Et=class{constructor(){this.name=_.KHR_MATERIALS_UNLIT}getMaterialType(){return Ee}extendParams(e,t,i){let s=[];e.color=new ne(1,1,1),e.opacity=1;let n=t.pbrMetallicRoughness;if(n){if(Array.isArray(n.baseColorFactor)){let r=n.baseColorFactor;e.color.setRGB(r[0],r[1],r[2],V),e.opacity=r[3]}n.baseColorTexture!==void 0&&s.push(i.assignTexture(e,"map",n.baseColorTexture,_e))}return Promise.all(s)}},Rt=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=s.extensions[this.name].emissiveStrength;return n!==void 0&&(t.emissiveIntensity=n),Promise.resolve()}},_t=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];if(r.clearcoatFactor!==void 0&&(t.clearcoat=r.clearcoatFactor),r.clearcoatTexture!==void 0&&n.push(i.assignTexture(t,"clearcoatMap",r.clearcoatTexture)),r.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=r.clearcoatRoughnessFactor),r.clearcoatRoughnessTexture!==void 0&&n.push(i.assignTexture(t,"clearcoatRoughnessMap",r.clearcoatRoughnessTexture)),r.clearcoatNormalTexture!==void 0&&(n.push(i.assignTexture(t,"clearcoatNormalMap",r.clearcoatNormalTexture)),r.clearcoatNormalTexture.scale!==void 0)){let o=r.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Ps(o,o)}return Promise.all(n)}},yt=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];return r.iridescenceFactor!==void 0&&(t.iridescence=r.iridescenceFactor),r.iridescenceTexture!==void 0&&n.push(i.assignTexture(t,"iridescenceMap",r.iridescenceTexture)),r.iridescenceIor!==void 0&&(t.iridescenceIOR=r.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),r.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=r.iridescenceThicknessMinimum),r.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=r.iridescenceThicknessMaximum),r.iridescenceThicknessTexture!==void 0&&n.push(i.assignTexture(t,"iridescenceThicknessMap",r.iridescenceThicknessTexture)),Promise.all(n)}},Ct=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_SHEEN}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[];t.sheenColor=new ne(0,0,0),t.sheenRoughness=0,t.sheen=1;let r=s.extensions[this.name];if(r.sheenColorFactor!==void 0){let o=r.sheenColorFactor;t.sheenColor.setRGB(o[0],o[1],o[2],V)}return r.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=r.sheenRoughnessFactor),r.sheenColorTexture!==void 0&&n.push(i.assignTexture(t,"sheenColorMap",r.sheenColorTexture,_e)),r.sheenRoughnessTexture!==void 0&&n.push(i.assignTexture(t,"sheenRoughnessMap",r.sheenRoughnessTexture)),Promise.all(n)}},Pt=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];return r.transmissionFactor!==void 0&&(t.transmission=r.transmissionFactor),r.transmissionTexture!==void 0&&n.push(i.assignTexture(t,"transmissionMap",r.transmissionTexture)),Promise.all(n)}},Dt=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_VOLUME}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];t.thickness=r.thicknessFactor!==void 0?r.thicknessFactor:0,r.thicknessTexture!==void 0&&n.push(i.assignTexture(t,"thicknessMap",r.thicknessTexture)),t.attenuationDistance=r.attenuationDistance||1/0;let o=r.attenuationColor||[1,1,1];return t.attenuationColor=new ne().setRGB(o[0],o[1],o[2],V),Promise.all(n)}},Nt=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_IOR}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=s.extensions[this.name];return t.ior=n.ior!==void 0?n.ior:1.5,Promise.resolve()}},It=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_SPECULAR}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];t.specularIntensity=r.specularFactor!==void 0?r.specularFactor:1,r.specularTexture!==void 0&&n.push(i.assignTexture(t,"specularIntensityMap",r.specularTexture));let o=r.specularColorFactor||[1,1,1];return t.specularColor=new ne().setRGB(o[0],o[1],o[2],V),r.specularColorTexture!==void 0&&n.push(i.assignTexture(t,"specularColorMap",r.specularColorTexture,_e)),Promise.all(n)}},Lt=class{constructor(e){this.parser=e,this.name=_.EXT_MATERIALS_BUMP}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];return t.bumpScale=r.bumpFactor!==void 0?r.bumpFactor:1,r.bumpTexture!==void 0&&n.push(i.assignTexture(t,"bumpMap",r.bumpTexture)),Promise.all(n)}},Ut=class{constructor(e){this.parser=e,this.name=_.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:j}extendMaterialParams(e,t){let i=this.parser,s=i.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let n=[],r=s.extensions[this.name];return r.anisotropyStrength!==void 0&&(t.anisotropy=r.anisotropyStrength),r.anisotropyRotation!==void 0&&(t.anisotropyRotation=r.anisotropyRotation),r.anisotropyTexture!==void 0&&n.push(i.assignTexture(t,"anisotropyMap",r.anisotropyTexture)),Promise.all(n)}},Ot=class{constructor(e){this.parser=e,this.name=_.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,i=t.json,s=i.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let n=s.extensions[this.name],r=t.options.ktx2Loader;if(!r){if(i.extensionsRequired&&i.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,n.source,r)}},Bt=class{constructor(e){this.parser=e,this.name=_.EXT_TEXTURE_WEBP,this.isSupported=null}loadTexture(e){let t=this.name,i=this.parser,s=i.json,n=s.textures[e];if(!n.extensions||!n.extensions[t])return null;let r=n.extensions[t],o=s.images[r.source],a=i.textureLoader;if(o.uri){let l=i.options.manager.getHandler(o.uri);l!==null&&(a=l)}return this.detectSupport().then(function(l){if(l)return i.loadTextureImage(e,r.source,a);if(s.extensionsRequired&&s.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");return i.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){let t=new Image;t.src="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}},Ft=class{constructor(e){this.parser=e,this.name=_.EXT_TEXTURE_AVIF,this.isSupported=null}loadTexture(e){let t=this.name,i=this.parser,s=i.json,n=s.textures[e];if(!n.extensions||!n.extensions[t])return null;let r=n.extensions[t],o=s.images[r.source],a=i.textureLoader;if(o.uri){let l=i.options.manager.getHandler(o.uri);l!==null&&(a=l)}return this.detectSupport().then(function(l){if(l)return i.loadTextureImage(e,r.source,a);if(s.extensionsRequired&&s.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");return i.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){let t=new Image;t.src="data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}},kt=class{constructor(e){this.name=_.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){let t=this.parser.json,i=t.bufferViews[e];if(i.extensions&&i.extensions[this.name]){let s=i.extensions[this.name],n=this.parser.getDependency("buffer",s.buffer),r=this.parser.options.meshoptDecoder;if(!r||!r.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return n.then(function(o){let a=s.byteOffset||0,l=s.byteLength||0,f=s.count,c=s.byteStride,h=new Uint8Array(o,a,l);return r.decodeGltfBufferAsync?r.decodeGltfBufferAsync(f,c,h,s.mode,s.filter).then(function(d){return d.buffer}):r.ready.then(function(){let d=new ArrayBuffer(f*c);return r.decodeGltfBuffer(new Uint8Array(d),f,c,h,s.mode,s.filter),d})})}else return null}},Ht=class{constructor(e){this.name=_.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,i=t.nodes[e];if(!i.extensions||!i.extensions[this.name]||i.mesh===void 0)return null;let s=t.meshes[i.mesh];for(let l of s.primitives)if(l.mode!==H.TRIANGLES&&l.mode!==H.TRIANGLE_STRIP&&l.mode!==H.TRIANGLE_FAN&&l.mode!==void 0)return null;let r=i.extensions[this.name].attributes,o=[],a={};for(let l in r)o.push(this.parser.getDependency("accessor",r[l]).then(f=>(a[l]=f,a[l])));return o.length<1?null:(o.push(this.parser.createNodeMesh(e)),Promise.all(o).then(l=>{let f=l.pop(),c=f.isGroup?f.children:[f],h=l[0].count,d=[];for(let m of c){let g=new ke,p=new ie,v=new Cs,S=new ie(1,1,1),R=new Vn(m.geometry,m.material,h);for(let A=0;A<h;A++)a.TRANSLATION&&p.fromBufferAttribute(a.TRANSLATION,A),a.ROTATION&&v.fromBufferAttribute(a.ROTATION,A),a.SCALE&&S.fromBufferAttribute(a.SCALE,A),R.setMatrixAt(A,g.compose(p,v,S));for(let A in a)if(A==="_COLOR_0"){let D=a[A];R.instanceColor=new xi(D.array,D.itemSize,D.normalized)}else A!=="TRANSLATION"&&A!=="ROTATION"&&A!=="SCALE"&&m.geometry.setAttribute(A,a[A]);ys.prototype.copy.call(R,m),this.parser.assignFinalMaterial(R),d.push(R)}return f.isGroup?(f.clear(),f.add(...d),f):d[0]}))}},Ds="glTF",we=12,xs={JSON:1313821514,BIN:5130562},zt=class{constructor(e){this.name=_.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,we),i=new TextDecoder;if(this.header={magic:i.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Ds)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-we,n=new DataView(e,we),r=0;for(;r<s;){let o=n.getUint32(r,!0);r+=4;let a=n.getUint32(r,!0);if(r+=4,a===xs.JSON){let l=new Uint8Array(e,we+r,o);this.content=i.decode(l)}else if(a===xs.BIN){let l=we+r;this.body=e.slice(l,l+o)}r+=o}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},Gt=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=_.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let i=this.json,s=this.dracoLoader,n=e.extensions[this.name].bufferView,r=e.extensions[this.name].attributes,o={},a={},l={};for(let f in r){let c=Xt[f]||f.toLowerCase();o[c]=r[f]}for(let f in e.attributes){let c=Xt[f]||f.toLowerCase();if(r[f]!==void 0){let h=i.accessors[e.attributes[f]],d=re[h.componentType];l[c]=d.name,a[c]=h.normalized===!0}}return t.getDependency("bufferView",n).then(function(f){return new Promise(function(c,h){s.decodeDracoFile(f,function(d){for(let m in d.attributes){let g=d.attributes[m],p=a[m];p!==void 0&&(g.normalized=p)}c(d)},o,l,V,h)})})}},Vt=class{constructor(){this.name=_.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}},jt=class{constructor(){this.name=_.KHR_MESH_QUANTIZATION}},He=class extends Xn{constructor(e,t,i,s){super(e,t,i,s)}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,s=this.valueSize,n=e*s*3+s;for(let r=0;r!==s;r++)t[r]=i[n+r];return t}interpolate_(e,t,i,s){let n=this.resultBuffer,r=this.sampleValues,o=this.valueSize,a=o*2,l=o*3,f=s-t,c=(i-t)/f,h=c*c,d=h*c,m=e*l,g=m-l,p=-2*d+3*h,v=d-h,S=1-p,R=v-h+c;for(let A=0;A!==o;A++){let D=r[g+A+o],N=r[g+A+a]*f,y=r[m+A+o],T=r[m+A]*f;n[A]=S*D+R*N+p*y+v*T}return n}},Mi=new Cs,Kt=class extends He{interpolate_(e,t,i,s){let n=super.interpolate_(e,t,i,s);return Mi.fromArray(n).normalize().toArray(n),n}},H={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},re={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},As={9728:ni,9729:Es,9984:ri,9985:$n,9986:ii,9987:Rs},Ms={33071:Fn,33648:si,10497:St},xt={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Xt={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},J={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},Si={CUBICSPLINE:void 0,LINEAR:ws,STEP:Wn},At={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function bi(u){return u.DefaultMaterial===void 0&&(u.DefaultMaterial=new _s({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:zn})),u.DefaultMaterial}function se(u,e,t){for(let i in t.extensions)u[i]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[i]=t.extensions[i])}function ee(u,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(u.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function wi(u,e,t){let i=!1,s=!1,n=!1;for(let l=0,f=e.length;l<f;l++){let c=e[l];if(c.POSITION!==void 0&&(i=!0),c.NORMAL!==void 0&&(s=!0),c.COLOR_0!==void 0&&(n=!0),i&&s&&n)break}if(!i&&!s&&!n)return Promise.resolve(u);let r=[],o=[],a=[];for(let l=0,f=e.length;l<f;l++){let c=e[l];if(i){let h=c.POSITION!==void 0?t.getDependency("accessor",c.POSITION):u.attributes.position;r.push(h)}if(s){let h=c.NORMAL!==void 0?t.getDependency("accessor",c.NORMAL):u.attributes.normal;o.push(h)}if(n){let h=c.COLOR_0!==void 0?t.getDependency("accessor",c.COLOR_0):u.attributes.color;a.push(h)}}return Promise.all([Promise.all(r),Promise.all(o),Promise.all(a)]).then(function(l){let f=l[0],c=l[1],h=l[2];return i&&(u.morphAttributes.position=f),s&&(u.morphAttributes.normal=c),n&&(u.morphAttributes.color=h),u.morphTargetsRelative=!0,u})}function Ei(u,e){if(u.updateMorphTargets(),e.weights!==void 0)for(let t=0,i=e.weights.length;t<i;t++)u.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(u.morphTargetInfluences.length===t.length){u.morphTargetDictionary={};for(let i=0,s=t.length;i<s;i++)u.morphTargetDictionary[t[i]]=i}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function Ri(u){let e,t=u.extensions&&u.extensions[_.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Mt(t.attributes):e=u.indices+":"+Mt(u.attributes)+":"+u.mode,u.targets!==void 0)for(let i=0,s=u.targets.length;i<s;i++)e+=":"+Mt(u.targets[i]);return e}function Mt(u){let e="",t=Object.keys(u).sort();for(let i=0,s=t.length;i<s;i++)e+=t[i]+":"+u[t[i]]+";";return e}function Wt(u){switch(u){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function _i(u){return u.search(/\.jpe?g($|\?)/i)>0||u.search(/^data\:image\/jpeg/)===0?"image/jpeg":u.search(/\.webp($|\?)/i)>0||u.search(/^data\:image\/webp/)===0?"image/webp":"image/png"}var yi=new ke,qt=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new Ai,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let i=!1,s=!1,n=-1;typeof navigator<"u"&&(i=/^((?!chrome|android).)*safari/i.test(navigator.userAgent)===!0,s=navigator.userAgent.indexOf("Firefox")>-1,n=s?navigator.userAgent.match(/Firefox\/([0-9]+)\./)[1]:-1),typeof createImageBitmap>"u"||i||s&&n<98?this.textureLoader=new gi(this.options.manager):this.textureLoader=new Gn(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new bs(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let i=this,s=this.json,n=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(r){return r._markDefs&&r._markDefs()}),Promise.all(this._invokeAll(function(r){return r.beforeRoot&&r.beforeRoot()})).then(function(){return Promise.all([i.getDependencies("scene"),i.getDependencies("animation"),i.getDependencies("camera")])}).then(function(r){let o={scene:r[0][s.scene||0],scenes:r[0],animations:r[1],cameras:r[2],asset:s.asset,parser:i,userData:{}};return se(n,o,s),ee(o,s),Promise.all(i._invokeAll(function(a){return a.afterRoot&&a.afterRoot(o)})).then(function(){e(o)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],i=this.json.meshes||[];for(let s=0,n=t.length;s<n;s++){let r=t[s].joints;for(let o=0,a=r.length;o<a;o++)e[r[o]].isBone=!0}for(let s=0,n=e.length;s<n;s++){let r=e[s];r.mesh!==void 0&&(this._addNodeRef(this.meshCache,r.mesh),r.skin!==void 0&&(i[r.mesh].isSkinnedMesh=!0)),r.camera!==void 0&&this._addNodeRef(this.cameraCache,r.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,i){if(e.refs[t]<=1)return i;let s=i.clone(),n=(r,o)=>{let a=this.associations.get(r);a!=null&&this.associations.set(o,a);for(let[l,f]of r.children.entries())n(f,o.children[l])};return n(i,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let i=0;i<t.length;i++){let s=e(t[i]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let i=[];for(let s=0;s<t.length;s++){let n=e(t[s]);n&&i.push(n)}return i}getDependency(e,t){let i=e+":"+t,s=this.cache.get(i);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(n){return n.loadNode&&n.loadNode(t)});break;case"mesh":s=this._invokeOne(function(n){return n.loadMesh&&n.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(n){return n.loadBufferView&&n.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(n){return n.loadMaterial&&n.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(n){return n.loadTexture&&n.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(n){return n.loadAnimation&&n.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(n){return n!=this&&n.getDependency&&n.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(i,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let i=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(n,r){return i.getDependency(e,r)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],i=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[_.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(n,r){i.load(Re.resolveURL(t.uri,s.path),n,void 0,function(){r(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(i){let s=t.byteLength||0,n=t.byteOffset||0;return i.slice(n,n+s)})}loadAccessor(e){let t=this,i=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let r=xt[s.type],o=re[s.componentType],a=s.normalized===!0,l=new o(s.count*r);return Promise.resolve(new gt(l,r,a))}let n=[];return s.bufferView!==void 0?n.push(this.getDependency("bufferView",s.bufferView)):n.push(null),s.sparse!==void 0&&(n.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),n.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(n).then(function(r){let o=r[0],a=xt[s.type],l=re[s.componentType],f=l.BYTES_PER_ELEMENT,c=f*a,h=s.byteOffset||0,d=s.bufferView!==void 0?i.bufferViews[s.bufferView].byteStride:void 0,m=s.normalized===!0,g,p;if(d&&d!==c){let v=Math.floor(h/d),S="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+v+":"+s.count,R=t.cache.get(S);R||(g=new l(o,v*d,s.count*d/f),R=new jn(g,d/f),t.cache.add(S,R)),p=new Kn(R,a,h%d/f,m)}else o===null?g=new l(s.count*a):g=new l(o,h,s.count*a),p=new gt(g,a,m);if(s.sparse!==void 0){let v=xt.SCALAR,S=re[s.sparse.indices.componentType],R=s.sparse.indices.byteOffset||0,A=s.sparse.values.byteOffset||0,D=new S(r[1],R,s.sparse.count*v),N=new l(r[2],A,s.sparse.count*a);o!==null&&(p=new gt(p.array.slice(),p.itemSize,p.normalized));for(let y=0,T=D.length;y<T;y++){let x=D[y];if(p.setX(x,N[y*a]),a>=2&&p.setY(x,N[y*a+1]),a>=3&&p.setZ(x,N[y*a+2]),a>=4&&p.setW(x,N[y*a+3]),a>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}}return p})}loadTexture(e){let t=this.json,i=this.options,n=t.textures[e].source,r=t.images[n],o=this.textureLoader;if(r.uri){let a=i.manager.getHandler(r.uri);a!==null&&(o=a)}return this.loadTextureImage(e,n,o)}loadTextureImage(e,t,i){let s=this,n=this.json,r=n.textures[e],o=n.images[t],a=(o.uri||o.bufferView)+":"+r.sampler;if(this.textureCache[a])return this.textureCache[a];let l=this.loadImageSource(t,i).then(function(f){f.flipY=!1,f.name=r.name||o.name||"",f.name===""&&typeof o.uri=="string"&&o.uri.startsWith("data:image/")===!1&&(f.name=o.uri);let h=(n.samplers||{})[r.sampler]||{};return f.magFilter=As[h.magFilter]||Es,f.minFilter=As[h.minFilter]||Rs,f.wrapS=Ms[h.wrapS]||St,f.wrapT=Ms[h.wrapT]||St,s.associations.set(f,{textures:e}),f}).catch(function(){return null});return this.textureCache[a]=l,l}loadImageSource(e,t){let i=this,s=this.json,n=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(c=>c.clone());let r=s.images[e],o=self.URL||self.webkitURL,a=r.uri||"",l=!1;if(r.bufferView!==void 0)a=i.getDependency("bufferView",r.bufferView).then(function(c){l=!0;let h=new Blob([c],{type:r.mimeType});return a=o.createObjectURL(h),a});else if(r.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");let f=Promise.resolve(a).then(function(c){return new Promise(function(h,d){let m=h;t.isImageBitmapLoader===!0&&(m=function(g){let p=new vs(g);p.needsUpdate=!0,h(p)}),t.load(Re.resolveURL(c,n.path),m,void 0,d)})}).then(function(c){return l===!0&&o.revokeObjectURL(a),c.userData.mimeType=r.mimeType||_i(r.uri),c}).catch(function(c){throw console.error("THREE.GLTFLoader: Couldn't load texture",a),c});return this.sourceCache[e]=f,f}assignTexture(e,t,i,s){let n=this;return this.getDependency("texture",i.index).then(function(r){if(!r)return null;if(i.texCoord!==void 0&&i.texCoord>0&&(r=r.clone(),r.channel=i.texCoord),n.extensions[_.KHR_TEXTURE_TRANSFORM]){let o=i.extensions!==void 0?i.extensions[_.KHR_TEXTURE_TRANSFORM]:void 0;if(o){let a=n.associations.get(r);r=n.extensions[_.KHR_TEXTURE_TRANSFORM].extendTexture(r,o),n.associations.set(r,a)}}return s!==void 0&&(r.colorSpace=s),e[t]=r,r})}assignFinalMaterial(e){let t=e.geometry,i=e.material,s=t.attributes.tangent===void 0,n=t.attributes.color!==void 0,r=t.attributes.normal===void 0;if(e.isPoints){let o="PointsMaterial:"+i.uuid,a=this.cache.get(o);a||(a=new ui,Tt.prototype.copy.call(a,i),a.color.copy(i.color),a.map=i.map,a.sizeAttenuation=!1,this.cache.add(o,a)),i=a}else if(e.isLine){let o="LineBasicMaterial:"+i.uuid,a=this.cache.get(o);a||(a=new Qn,Tt.prototype.copy.call(a,i),a.color.copy(i.color),a.map=i.map,this.cache.add(o,a)),i=a}if(s||n||r){let o="ClonedMaterial:"+i.uuid+":";s&&(o+="derivative-tangents:"),n&&(o+="vertex-colors:"),r&&(o+="flat-shading:");let a=this.cache.get(o);a||(a=i.clone(),n&&(a.vertexColors=!0),r&&(a.flatShading=!0),s&&(a.normalScale&&(a.normalScale.y*=-1),a.clearcoatNormalScale&&(a.clearcoatNormalScale.y*=-1)),this.cache.add(o,a),this.associations.set(a,this.associations.get(i))),i=a}e.material=i}getMaterialType(){return _s}loadMaterial(e){let t=this,i=this.json,s=this.extensions,n=i.materials[e],r,o={},a=n.extensions||{},l=[];if(a[_.KHR_MATERIALS_UNLIT]){let c=s[_.KHR_MATERIALS_UNLIT];r=c.getMaterialType(),l.push(c.extendParams(o,n,t))}else{let c=n.pbrMetallicRoughness||{};if(o.color=new ne(1,1,1),o.opacity=1,Array.isArray(c.baseColorFactor)){let h=c.baseColorFactor;o.color.setRGB(h[0],h[1],h[2],V),o.opacity=h[3]}c.baseColorTexture!==void 0&&l.push(t.assignTexture(o,"map",c.baseColorTexture,_e)),o.metalness=c.metallicFactor!==void 0?c.metallicFactor:1,o.roughness=c.roughnessFactor!==void 0?c.roughnessFactor:1,c.metallicRoughnessTexture!==void 0&&(l.push(t.assignTexture(o,"metalnessMap",c.metallicRoughnessTexture)),l.push(t.assignTexture(o,"roughnessMap",c.metallicRoughnessTexture))),r=this._invokeOne(function(h){return h.getMaterialType&&h.getMaterialType(e)}),l.push(Promise.all(this._invokeAll(function(h){return h.extendMaterialParams&&h.extendMaterialParams(e,o)})))}n.doubleSided===!0&&(o.side=Hn);let f=n.alphaMode||At.OPAQUE;if(f===At.BLEND?(o.transparent=!0,o.depthWrite=!1):(o.transparent=!1,f===At.MASK&&(o.alphaTest=n.alphaCutoff!==void 0?n.alphaCutoff:.5)),n.normalTexture!==void 0&&r!==Ee&&(l.push(t.assignTexture(o,"normalMap",n.normalTexture)),o.normalScale=new Ps(1,1),n.normalTexture.scale!==void 0)){let c=n.normalTexture.scale;o.normalScale.set(c,c)}if(n.occlusionTexture!==void 0&&r!==Ee&&(l.push(t.assignTexture(o,"aoMap",n.occlusionTexture)),n.occlusionTexture.strength!==void 0&&(o.aoMapIntensity=n.occlusionTexture.strength)),n.emissiveFactor!==void 0&&r!==Ee){let c=n.emissiveFactor;o.emissive=new ne().setRGB(c[0],c[1],c[2],V)}return n.emissiveTexture!==void 0&&r!==Ee&&l.push(t.assignTexture(o,"emissiveMap",n.emissiveTexture,_e)),Promise.all(l).then(function(){let c=new r(o);return n.name&&(c.name=n.name),ee(c,n),t.associations.set(c,{materials:e}),n.extensions&&se(s,c,n),c})}createUniqueName(e){let t=fi.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,i=this.extensions,s=this.primitiveCache;function n(o){return i[_.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(o,t).then(function(a){return Ss(a,o,t)})}let r=[];for(let o=0,a=e.length;o<a;o++){let l=e[o],f=Ri(l),c=s[f];if(c)r.push(c.promise);else{let h;l.extensions&&l.extensions[_.KHR_DRACO_MESH_COMPRESSION]?h=n(l):h=Ss(new Bn,l,t),s[f]={primitive:l,promise:h},r.push(h)}}return Promise.all(r)}loadMesh(e){let t=this,i=this.json,s=this.extensions,n=i.meshes[e],r=n.primitives,o=[];for(let a=0,l=r.length;a<l;a++){let f=r[a].material===void 0?bi(this.cache):this.getDependency("material",r[a].material);o.push(f)}return o.push(t.loadGeometries(r)),Promise.all(o).then(function(a){let l=a.slice(0,a.length-1),f=a[a.length-1],c=[];for(let d=0,m=f.length;d<m;d++){let g=f[d],p=r[d],v,S=l[d];if(p.mode===H.TRIANGLES||p.mode===H.TRIANGLE_STRIP||p.mode===H.TRIANGLE_FAN||p.mode===void 0)v=n.isSkinnedMesh===!0?new di(g,S):new ti(g,S),v.isSkinnedMesh===!0&&v.normalizeSkinWeights(),p.mode===H.TRIANGLE_STRIP?v.geometry=mt(v.geometry,Ti):p.mode===H.TRIANGLE_FAN&&(v.geometry=mt(v.geometry,vi));else if(p.mode===H.LINES)v=new Zn(g,S);else if(p.mode===H.LINE_STRIP)v=new qn(g,S);else if(p.mode===H.LINE_LOOP)v=new Yn(g,S);else if(p.mode===H.POINTS)v=new ci(g,S);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+p.mode);Object.keys(v.geometry.morphAttributes).length>0&&Ei(v,n),v.name=t.createUniqueName(n.name||"mesh_"+e),ee(v,n),p.extensions&&se(s,v,p),t.assignFinalMaterial(v),c.push(v)}for(let d=0,m=c.length;d<m;d++)t.associations.set(c[d],{meshes:e,primitives:d});if(c.length===1)return n.extensions&&se(s,c[0],n),c[0];let h=new vt;n.extensions&&se(s,h,n),t.associations.set(h,{meshes:e});for(let d=0,m=c.length;d<m;d++)h.add(c[d]);return h})}loadCamera(e){let t,i=this.json.cameras[e],s=i[i.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return i.type==="perspective"?t=new ai(ei.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):i.type==="orthographic"&&(t=new oi(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),i.name&&(t.name=this.createUniqueName(i.name)),ee(t,i),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],i=[];for(let s=0,n=t.joints.length;s<n;s++)i.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?i.push(this.getDependency("accessor",t.inverseBindMatrices)):i.push(null),Promise.all(i).then(function(s){let n=s.pop(),r=s,o=[],a=[];for(let l=0,f=r.length;l<f;l++){let c=r[l];if(c){o.push(c);let h=new ke;n!==null&&h.fromArray(n.array,l*16),a.push(h)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[l])}return new hi(o,a)})}loadAnimation(e){let t=this.json,i=this,s=t.animations[e],n=s.name?s.name:"animation_"+e,r=[],o=[],a=[],l=[],f=[];for(let c=0,h=s.channels.length;c<h;c++){let d=s.channels[c],m=s.samplers[d.sampler],g=d.target,p=g.node,v=s.parameters!==void 0?s.parameters[m.input]:m.input,S=s.parameters!==void 0?s.parameters[m.output]:m.output;g.node!==void 0&&(r.push(this.getDependency("node",p)),o.push(this.getDependency("accessor",v)),a.push(this.getDependency("accessor",S)),l.push(m),f.push(g))}return Promise.all([Promise.all(r),Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(f)]).then(function(c){let h=c[0],d=c[1],m=c[2],g=c[3],p=c[4],v=[];for(let S=0,R=h.length;S<R;S++){let A=h[S],D=d[S],N=m[S],y=g[S],T=p[S];if(A===void 0)continue;A.updateMatrix&&A.updateMatrix();let x=i._createAnimationTracks(A,D,N,y,T);if(x)for(let M=0;M<x.length;M++)v.push(x[M])}return new Ln(n,void 0,v)})}createNodeMesh(e){let t=this.json,i=this,s=t.nodes[e];return s.mesh===void 0?null:i.getDependency("mesh",s.mesh).then(function(n){let r=i._getNodeRef(i.meshCache,s.mesh,n);return s.weights!==void 0&&r.traverse(function(o){if(o.isMesh)for(let a=0,l=s.weights.length;a<l;a++)o.morphTargetInfluences[a]=s.weights[a]}),r})}loadNode(e){let t=this.json,i=this,s=t.nodes[e],n=i._loadNodeShallow(e),r=[],o=s.children||[];for(let l=0,f=o.length;l<f;l++)r.push(i.getDependency("node",o[l]));let a=s.skin===void 0?Promise.resolve(null):i.getDependency("skin",s.skin);return Promise.all([n,Promise.all(r),a]).then(function(l){let f=l[0],c=l[1],h=l[2];h!==null&&f.traverse(function(d){d.isSkinnedMesh&&d.bind(h,yi)});for(let d=0,m=c.length;d<m;d++)f.add(c[d]);return f})}_loadNodeShallow(e){let t=this.json,i=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let n=t.nodes[e],r=n.name?s.createUniqueName(n.name):"",o=[],a=s._invokeOne(function(l){return l.createNodeMesh&&l.createNodeMesh(e)});return a&&o.push(a),n.camera!==void 0&&o.push(s.getDependency("camera",n.camera).then(function(l){return s._getNodeRef(s.cameraCache,n.camera,l)})),s._invokeAll(function(l){return l.createNodeAttachment&&l.createNodeAttachment(e)}).forEach(function(l){o.push(l)}),this.nodeCache[e]=Promise.all(o).then(function(l){let f;if(n.isBone===!0?f=new Un:l.length>1?f=new vt:l.length===1?f=l[0]:f=new ys,f!==l[0])for(let c=0,h=l.length;c<h;c++)f.add(l[c]);if(n.name&&(f.userData.name=n.name,f.name=r),ee(f,n),n.extensions&&se(i,f,n),n.matrix!==void 0){let c=new ke;c.fromArray(n.matrix),f.applyMatrix4(c)}else n.translation!==void 0&&f.position.fromArray(n.translation),n.rotation!==void 0&&f.quaternion.fromArray(n.rotation),n.scale!==void 0&&f.scale.fromArray(n.scale);return s.associations.has(f)||s.associations.set(f,{}),s.associations.get(f).nodes=e,f}),this.nodeCache[e]}loadScene(e){let t=this.extensions,i=this.json.scenes[e],s=this,n=new vt;i.name&&(n.name=s.createUniqueName(i.name)),ee(n,i),i.extensions&&se(t,n,i);let r=i.nodes||[],o=[];for(let a=0,l=r.length;a<l;a++)o.push(s.getDependency("node",r[a]));return Promise.all(o).then(function(a){for(let f=0,c=a.length;f<c;f++)n.add(a[f]);let l=f=>{let c=new Map;for(let[h,d]of s.associations)(h instanceof Tt||h instanceof vs)&&c.set(h,d);return f.traverse(h=>{let d=s.associations.get(h);d!=null&&c.set(h,d)}),c};return s.associations=l(n),n})}_createAnimationTracks(e,t,i,s,n){let r=[],o=e.name?e.name:e.uuid,a=[];J[n.path]===J.weights?e.traverse(function(h){h.morphTargetInfluences&&a.push(h.name?h.name:h.uuid)}):a.push(o);let l;switch(J[n.path]){case J.weights:l=ms;break;case J.rotation:l=gs;break;case J.position:case J.scale:l=Ts;break;default:i.itemSize===1?l=ms:l=Ts;break}let f=s.interpolation!==void 0?Si[s.interpolation]:ws,c=this._getArrayFromAccessor(i);for(let h=0,d=a.length;h<d;h++){let m=new l(a[h]+"."+J[n.path],t.array,c,f);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(m),r.push(m)}return r}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let i=Wt(t.constructor),s=new Float32Array(t.length);for(let n=0,r=t.length;n<r;n++)s[n]=t[n]*i;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(i){let s=this instanceof gs?Kt:He;return new s(this.times,this.values,this.getValueSize()/3,i)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function Ci(u,e,t){let i=e.attributes,s=new On;if(i.POSITION!==void 0){let o=t.json.accessors[i.POSITION],a=o.min,l=o.max;if(a!==void 0&&l!==void 0){if(s.set(new ie(a[0],a[1],a[2]),new ie(l[0],l[1],l[2])),o.normalized){let f=Wt(re[o.componentType]);s.min.multiplyScalar(f),s.max.multiplyScalar(f)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let n=e.targets;if(n!==void 0){let o=new ie,a=new ie;for(let l=0,f=n.length;l<f;l++){let c=n[l];if(c.POSITION!==void 0){let h=t.json.accessors[c.POSITION],d=h.min,m=h.max;if(d!==void 0&&m!==void 0){if(a.setX(Math.max(Math.abs(d[0]),Math.abs(m[0]))),a.setY(Math.max(Math.abs(d[1]),Math.abs(m[1]))),a.setZ(Math.max(Math.abs(d[2]),Math.abs(m[2]))),h.normalized){let g=Wt(re[h.componentType]);a.multiplyScalar(g)}o.max(a)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(o)}u.boundingBox=s;let r=new pi;s.getCenter(r.center),r.radius=s.min.distanceTo(s.max)/2,u.boundingSphere=r}function Ss(u,e,t){let i=e.attributes,s=[];function n(r,o){return t.getDependency("accessor",r).then(function(a){u.setAttribute(o,a)})}for(let r in i){let o=Xt[r]||r.toLowerCase();o in u.attributes||s.push(n(i[r],o))}if(e.indices!==void 0&&!u.index){let r=t.getDependency("accessor",e.indices).then(function(o){u.setIndex(o)});s.push(r)}return ps.workingColorSpace!==V&&"COLOR_0"in i&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${ps.workingColorSpace}" not supported.`),ee(u,e),Ci(u,e,t),Promise.all(s).then(function(){return e.targets!==void 0?wi(u,e.targets,t):u})}var Os={};Vs(Os,{clone:()=>Bi,retarget:()=>Is,retargetClip:()=>Oi});import{AnimationClip as Pi,AnimationMixer as Di,Matrix4 as Qt,Quaternion as Ni,QuaternionKeyframeTrack as Ii,SkeletonHelper as Li,Vector3 as Ns,VectorKeyframeTrack as Ui}from"./three.module.min.js";function Is(u,e,t={}){let i=new Ns,s=new Ni,n=new Ns,r=new Qt,o=new Qt,a=new Qt;t.preserveMatrix=t.preserveMatrix!==void 0?t.preserveMatrix:!0,t.preservePosition=t.preservePosition!==void 0?t.preservePosition:!0,t.preserveHipPosition=t.preserveHipPosition!==void 0?t.preserveHipPosition:!1,t.useTargetMatrix=t.useTargetMatrix!==void 0?t.useTargetMatrix:!1,t.hip=t.hip!==void 0?t.hip:"hip",t.names=t.names||{};let l=e.isObject3D?e.skeleton.bones:ze(e),f=u.isObject3D?u.skeleton.bones:ze(u),c,h,d,m,g;if(u.isObject3D?u.skeleton.pose():(t.useTargetMatrix=!0,t.preserveMatrix=!1),t.preservePosition){g=[];for(let p=0;p<f.length;p++)g.push(f[p].position.clone())}if(t.preserveMatrix){u.updateMatrixWorld(),u.matrixWorld.identity();for(let p=0;p<u.children.length;++p)u.children[p].updateMatrixWorld(!0)}if(t.offsets){c=[];for(let p=0;p<f.length;++p)h=f[p],d=t.names[h.name]||h.name,t.offsets[d]&&(h.matrix.multiply(t.offsets[d]),h.matrix.decompose(h.position,h.quaternion,h.scale),h.updateMatrixWorld()),c.push(h.matrixWorld.clone())}for(let p=0;p<f.length;++p){if(h=f[p],d=t.names[h.name]||h.name,m=Ls(d,l),a.copy(h.matrixWorld),m){if(m.updateMatrixWorld(),t.useTargetMatrix?o.copy(m.matrixWorld):(o.copy(u.matrixWorld).invert(),o.multiply(m.matrixWorld)),n.setFromMatrixScale(o),o.scale(n.set(1/n.x,1/n.y,1/n.z)),a.makeRotationFromQuaternion(s.setFromRotationMatrix(o)),u.isObject3D){let v=f.indexOf(h),S=c?c[v]:r.copy(u.skeleton.boneInverses[v]).invert();a.multiply(S)}a.copyPosition(o)}h.parent&&h.parent.isBone?(h.matrix.copy(h.parent.matrixWorld).invert(),h.matrix.multiply(a)):h.matrix.copy(a),t.preserveHipPosition&&d===t.hip&&h.matrix.setPosition(i.set(0,h.position.y,0)),h.matrix.decompose(h.position,h.quaternion,h.scale),h.updateMatrixWorld()}if(t.preservePosition)for(let p=0;p<f.length;++p)h=f[p],d=t.names[h.name]||h.name,d!==t.hip&&h.position.copy(g[p]);t.preserveMatrix&&u.updateMatrixWorld(!0)}function Oi(u,e,t,i={}){i.useFirstFramePosition=i.useFirstFramePosition!==void 0?i.useFirstFramePosition:!1,i.fps=i.fps!==void 0?i.fps:30,i.names=i.names||[],e.isObject3D||(e=Fi(e));let s=Math.round(t.duration*(i.fps/1e3)*1e3),n=1/i.fps,r=[],o=new Di(e),a=ze(u.skeleton),l=[],f,c,h,d,m;o.clipAction(t).play(),o.update(0),e.updateMatrixWorld();for(let g=0;g<s;++g){let p=g*n;Is(u,e,i);for(let v=0;v<a.length;++v)m=i.names[a[v].name]||a[v].name,h=Ls(m,e.skeleton),h&&(c=a[v],d=l[v]=l[v]||{bone:c},i.hip===m&&(d.pos||(d.pos={times:new Float32Array(s),values:new Float32Array(s*3)}),i.useFirstFramePosition&&(g===0&&(f=c.position.clone()),c.position.sub(f)),d.pos.times[g]=p,c.position.toArray(d.pos.values,g*3)),d.quat||(d.quat={times:new Float32Array(s),values:new Float32Array(s*4)}),d.quat.times[g]=p,c.quaternion.toArray(d.quat.values,g*4));o.update(n),e.updateMatrixWorld()}for(let g=0;g<l.length;++g)d=l[g],d&&(d.pos&&r.push(new Ui(".bones["+d.bone.name+"].position",d.pos.times,d.pos.values)),r.push(new Ii(".bones["+d.bone.name+"].quaternion",d.quat.times,d.quat.values)));return o.uncacheAction(t),new Pi(t.name,-1,r)}function Bi(u){let e=new Map,t=new Map,i=u.clone();return Us(u,i,function(s,n){e.set(n,s),t.set(s,n)}),i.traverse(function(s){if(!s.isSkinnedMesh)return;let n=s,r=e.get(s),o=r.skeleton.bones;n.skeleton=r.skeleton.clone(),n.bindMatrix.copy(r.bindMatrix),n.skeleton.bones=o.map(function(a){return t.get(a)}),n.bind(n.skeleton,n.bindMatrix)}),i}function Ls(u,e){for(let t=0,i=ze(e);t<i.length;t++)if(u===i[t].name)return i[t]}function ze(u){return Array.isArray(u)?u:u.bones}function Fi(u){let e=new Li(u.bones[0]);return e.skeleton=u,e}function Us(u,e,t){t(u,e);for(let i=0;i<u.children.length;i++)Us(u.children[i],e.children[i],t)}export{rt as EffectComposer,bt as GLTFLoader,Oe as GTAOPass,at as OutputPass,pt as RGBELoader,ot as RenderPass,me as ShaderPass,Os as SkeletonUtils,Te as UnrealBloomPass};
