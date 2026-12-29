// The parts of Babylon this game uses. "@babylonjs/core" points here (vite.config.ts and tsconfig.json), because the whole
// package is 6 MB of code nobody calls on the loading screen. Need another class? Export it below.
export { BakedVertexAnimationManager } from "@babylonjs/core/BakedVertexAnimation/bakedVertexAnimationManager.js";
export { Bone } from "@babylonjs/core/Bones/bone.js";
export { Skeleton } from "@babylonjs/core/Bones/skeleton.js";
export { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js";
export { Camera } from "@babylonjs/core/Cameras/camera.js";
export { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
export { UniversalCamera } from "@babylonjs/core/Cameras/universalCamera.js";
export { BoundingBox } from "@babylonjs/core/Culling/boundingBox.js";
export { PickingInfo } from "@babylonjs/core/Collisions/pickingInfo.js";
export { Ray } from "@babylonjs/core/Culling/ray.js";
export { Constants } from "@babylonjs/core/Engines/constants.js";
export { Engine } from "@babylonjs/core/Engines/engine.js";
export { ShaderStore } from "@babylonjs/core/Engines/shaderStore.js";
export { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
export { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation.js";
export { ClusteredLightContainer } from "@babylonjs/core/Lights/Clustered/clusteredLightContainer.js";
export { DirectionalLight } from "@babylonjs/core/Lights/directionalLight.js";
export { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight.js";
export { PointLight } from "@babylonjs/core/Lights/pointLight.js";
export { SpotLight } from "@babylonjs/core/Lights/spotLight.js";
export { CascadedShadowGenerator } from "@babylonjs/core/Lights/Shadows/cascadedShadowGenerator.js";
export { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
export { ColorCurves } from "@babylonjs/core/Materials/colorCurves.js";
export { Effect } from "@babylonjs/core/Materials/effect.js";
export { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration.js";
export { Material } from "@babylonjs/core/Materials/material.js";
export { RegisterMaterialPlugin } from "@babylonjs/core/Materials/materialPluginManager.js";
export { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase.js";
export { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
export { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
export type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer.js";
export type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture.js";
export { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
export { Plane } from "@babylonjs/core/Maths/math.plane.js";
export { MirrorTexture } from "@babylonjs/core/Materials/Textures/mirrorTexture.js";
export { RawTexture2DArray } from "@babylonjs/core/Materials/Textures/rawTexture2DArray.js";
export { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js";
export { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js";
export { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
export { VideoTexture } from "@babylonjs/core/Materials/Textures/videoTexture.js";
export { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
export { Frustum } from "@babylonjs/core/Maths/math.frustum.js";
export { Matrix, Quaternion, Vector2, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector.js";
export type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh.js";
export type { InstancedMesh } from "@babylonjs/core/Meshes/instancedMesh.js";
export { LinesMesh } from "@babylonjs/core/Meshes/linesMesh.js";
export { Mesh } from "@babylonjs/core/Meshes/mesh.js";
export { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
export { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder.js";
export { SubMesh } from "@babylonjs/core/Meshes/subMesh.js";
export { TrailMesh } from "@babylonjs/core/Meshes/trailMesh.js";
export { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
export { ParticleSystem } from "@babylonjs/core/Particles/particleSystem.js";
export { PostProcess } from "@babylonjs/core/PostProcesses/postProcess.js";
export { SSAO2RenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline.js";
export { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js";
export { ReflectionProbe } from "@babylonjs/core/Probes/reflectionProbe.js";
export { Scene } from "@babylonjs/core/scene.js";

// Features that add themselves to the classes above.
import "@babylonjs/core/Collisions/collisionCoordinator.js"; // moveWithCollisions
import "@babylonjs/core/Engines/AbstractEngine/abstractEngine.query.js";
import "@babylonjs/core/Engines/AbstractEngine/abstractEngine.timeQuery.js"; // GPU time on the F3 overlay
import "@babylonjs/core/Engines/Extensions/engine.dynamicTexture.js";
import "@babylonjs/core/Engines/Extensions/engine.videoTexture.js";
import "@babylonjs/core/Engines/Extensions/engine.multiRender.js";
import "@babylonjs/core/Engines/Extensions/engine.query.js";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js";
import "@babylonjs/core/Meshes/instancedMesh.js"; // createInstance
import "@babylonjs/core/Meshes/thinInstanceMesh.js";
import "@babylonjs/core/Particles/particleSystemComponent.js";
import "@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent.js";
import "@babylonjs/core/Rendering/depthRendererSceneComponent.js";

// Shaders the first frames need. Babylon fetches any other one the first time it is used.
import "@babylonjs/core/Shaders/bloomMerge.fragment.js";
import "@babylonjs/core/Shaders/chromaticAberration.fragment.js";
import "@babylonjs/core/Shaders/circleOfConfusion.fragment.js";
import "@babylonjs/core/Shaders/color.fragment.js";
import "@babylonjs/core/Shaders/color.vertex.js";
import "@babylonjs/core/Shaders/default.fragment.js";
import "@babylonjs/core/Shaders/default.vertex.js";
import "@babylonjs/core/Shaders/depthBoxBlur.fragment.js";
import "@babylonjs/core/Shaders/depthOfFieldMerge.fragment.js";
import "@babylonjs/core/Shaders/extractHighlights.fragment.js";
import "@babylonjs/core/Shaders/fxaa.fragment.js";
import "@babylonjs/core/Shaders/fxaa.vertex.js";
import "@babylonjs/core/Shaders/grain.fragment.js";
import "@babylonjs/core/Shaders/imageProcessing.fragment.js";
import "@babylonjs/core/Shaders/kernelBlur.fragment.js";
import "@babylonjs/core/Shaders/kernelBlur.vertex.js";
import "@babylonjs/core/Shaders/particles.fragment.js";
import "@babylonjs/core/Shaders/particles.vertex.js";
import "@babylonjs/core/Shaders/postprocess.vertex.js";
import "@babylonjs/core/Shaders/shadowMap.fragment.js";
import "@babylonjs/core/Shaders/shadowMap.vertex.js";
import "@babylonjs/core/Shaders/sharpen.fragment.js";
