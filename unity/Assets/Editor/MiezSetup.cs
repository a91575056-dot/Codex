using System;
using System.Linq;
using UnityEditor;
using UnityEditor.Animations;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Miez.Editor
{
    public static class MiezSetup
    {
        private const string Output = "Assets/MiezGenerated";
        private const string Human = "Assets/Models/human.glb";
        private const string Bakery = "Assets/Models/bakery.glb";

        [MenuItem("MIEZ/Build preview scene")]
        public static void BuildPreview()
        {
            if (!Application.isBatchMode && !EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
                return;
            if (!AssetDatabase.IsValidFolder(Output)) AssetDatabase.CreateFolder("Assets", "MiezGenerated");
            EnableUrp();

            // Reimport after the pipeline switch so glTFast selects its URP shader graphs.
            GameObject shop = Import(Bakery);
            GameObject person = Import(Human);
            var clips = AssetDatabase.LoadAllAssetsAtPath(Human).OfType<AnimationClip>().ToArray();
            foreach (string name in MiezCamera.Clips)
            {
                if (!clips.Any(c => c.name == name && !c.legacy))
                    throw new InvalidOperationException($"Missing Mecanim clip {name}. Check glTFast import settings.");
            }
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            UnityEngine.Object.Instantiate(shop, Vector3.zero, Quaternion.identity).name = "MIEZ";
            var baker = UnityEngine.Object.Instantiate(person, new Vector3(0.6f, 0, 0.04f), Quaternion.identity);
            baker.name = "Brutar";
            foreach (var part in baker.GetComponentsInChildren<SkinnedMeshRenderer>())
            {
                var material = part.sharedMaterial;
                if (material && material.name == "Bun") part.enabled = false;
            }
            Animator animator = baker.GetComponentInChildren<Animator>(true);
            if (!animator) animator = baker.AddComponent<Animator>();
            var controller = AnimatorController.CreateAnimatorControllerAtPath(
                AssetDatabase.GenerateUniqueAssetPath(Output + "/Brutar.controller"));
            var graph = controller.layers[0].stateMachine;
            foreach (string name in MiezCamera.Clips)
            {
                var state = graph.AddState(name);
                state.motion = clips.First(c => c.name == name);
                if (name == "idle") graph.defaultState = state;
            }
            animator.runtimeAnimatorController = controller;
            animator.applyRootMotion = false;

            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.84f, 0.87f, 0.96f);
            RenderSettings.ambientEquatorColor = new Color(0.74f, 0.68f, 0.59f);
            RenderSettings.ambientGroundColor = new Color(0.42f, 0.33f, 0.27f);
            var sun = new GameObject("Soare").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1f, 0.91f, 0.78f);
            sun.intensity = 1.55f;
            sun.shadows = LightShadows.Soft;
            sun.transform.rotation = Quaternion.Euler(54, 142, 0);
            RenderSettings.sun = sun;
            var camera = new GameObject("Camera").AddComponent<Camera>();
            camera.tag = "MainCamera";
            camera.nearClipPlane = 0.05f;
            camera.farClipPlane = 85;
            camera.fieldOfView = 49;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(0.18f, 0.24f, 0.25f);
            camera.gameObject.AddComponent<UniversalAdditionalCameraData>();
            camera.gameObject.AddComponent<AudioListener>();
            var orbit = camera.gameObject.AddComponent<MiezCamera>();
            orbit.actor = animator;
            orbit.Frame();

            var file = AssetDatabase.GenerateUniqueAssetPath(Output + "/Miez.unity");
            if (!EditorSceneManager.SaveScene(scene, file)) throw new InvalidOperationException(file);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(file, true) }
                .Concat(EditorBuildSettings.scenes.Where(s => s.path != file)).ToArray();
            AssetDatabase.SaveAssets();
            Debug.Log("MIEZ preview ready: " + file);
        }

        private static GameObject Import(string path)
        {
            AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceSynchronousImport | ImportAssetOptions.ForceUpdate);
            var asset = AssetDatabase.LoadAssetAtPath<GameObject>(path);
            if (!asset || asset.GetComponentsInChildren<Renderer>(true).Length == 0)
                throw new InvalidOperationException($"Check Prepare.ps1 and glTFast import for {path}");
            return asset;
        }

        private static void EnableUrp()
        {
            const string file = Output + "/MiezURP.asset";
            var pipeline = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(file);
            if (!pipeline)
            {
                var data = ScriptableObject.CreateInstance<UniversalRendererData>();
                AssetDatabase.CreateAsset(data, AssetDatabase.GenerateUniqueAssetPath(Output + "/MiezRenderer.asset"));
                ResourceReloader.ReloadAllNullIn(data, UniversalRenderPipelineAsset.packagePath);
                pipeline = UniversalRenderPipelineAsset.Create(data);
                pipeline.msaaSampleCount = 2;
                pipeline.shadowDistance = 32;
                AssetDatabase.CreateAsset(pipeline, file);
                EditorUtility.SetDirty(data);
                EditorUtility.SetDirty(pipeline);
            }
            GraphicsSettings.defaultRenderPipeline = pipeline;
            QualitySettings.renderPipeline = pipeline;
            AssetDatabase.SaveAssets();
        }
    }
}
