using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.AI;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using Miez.Gameplay;

namespace Miez.Editor
{
    // Called by Unity only after script compilation and Package Manager resolution.
    public static class MiezBuild
    {
        const string Street = "Assets/Scenes/Teilor.unity";
        const string Models = "Assets/Miez/Models/";
        const string Apk = "Builds/Miez-V6.apk";

        static void Check(bool ok, string reason)
        {
            if (!ok) throw new BuildFailedException("MIEZ V6: " + reason);
        }

        public static void Prepare()
        {
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
            foreach (var id in new[] { "bakery", "human", "street" })
            {
                var path = Models + id + ".fbx";
                var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(path);
                Check(prefab != null && prefab.GetComponentsInChildren<Renderer>(true).Length > 0,
                    "No mesh after FBX import: " + path);
            }

            MiezScene.Generate();
            Check(File.Exists(Street), "Generator did not save " + Street);
            var scene = EditorSceneManager.OpenScene(Street, OpenSceneMode.Single);
            Check(scene.IsValid() && scene.isLoaded, "Could not reload generated scene");
            Check(GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset,
                "The active quality level does not use URP");
            Check(Camera.main != null, "No active MainCamera");
            Check(UnityEngine.Object.FindFirstObjectByType<Playground>() != null, "Missing gameplay");
            int triangles = NavMesh.CalculateTriangulation().indices.Length / 3;
            Check(triangles > 0, "No walkable navigation data after reloading scene");
            foreach (var root in scene.GetRootGameObjects())
                foreach (var component in root.GetComponentsInChildren<Component>(true))
                    Check(component != null, "Missing script under " + root.name);

            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(Street, true) };
            AssetDatabase.SaveAssets();
            Debug.Log("MIEZ_SCENE_READY " + Street + " navTriangles=" + triangles);
        }

        public static void Android()
        {
            Check(EditorUserBuildSettings.activeBuildTarget == BuildTarget.Android,
                "Launch with -buildTarget Android");
            Check(BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Android, BuildTarget.Android),
                "Install Android Build Support from Unity Hub");
            Prepare();
            var target = NamedBuildTarget.Android;
            PlayerSettings.SetScriptingBackend(target, ScriptingImplementation.IL2CPP);
            PlayerSettings.SetApplicationIdentifier(target, "ro.miez.teilor.preview");
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel26;
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;
            PlayerSettings.Android.useCustomKeystore = false;
            EditorUserBuildSettings.exportAsGoogleAndroidProject = false;
            EditorUserBuildSettings.buildAppBundle = false;
            Directory.CreateDirectory("Builds");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { Street },
                locationPathName = Apk,
                targetGroup = BuildTargetGroup.Android,
                target = BuildTarget.Android,
                options = BuildOptions.Development | BuildOptions.StrictMode | BuildOptions.CompressWithLz4
            });
            Check(report != null && report.summary.result == BuildResult.Succeeded &&
                  report.summary.totalErrors == 0 && File.Exists(Apk) && new FileInfo(Apk).Length > 0,
                  "Android compilation failed. Inspect the editor log");
            Debug.Log("MIEZ_APK_READY " + Apk + " bytes=" + report.summary.totalSize);
        }
    }
}
