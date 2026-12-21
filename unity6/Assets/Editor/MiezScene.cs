using System;
using System.Linq;
using System.Collections.Generic;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.AI;
using Unity.AI.Navigation;
using Miez.Gameplay;

namespace Miez.Editor
{
    public static partial class MiezScene
    {
        public const string Models = "Assets/Miez/Models/";
        const string Output = "Assets/Generated";
        public const string SceneFile = "Assets/Scenes/Teilor.unity";
        static readonly Dictionary<string,Material> mats = new Dictionary<string,Material>();
        static readonly List<NavMeshBuildSource> geometry = new List<NavMeshBuildSource>();

        [MenuItem("MIEZ/Generate Teilor")]
        static void Menu()
        {
            if (EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) Generate();
        }

        public static void Generate()
        {
            mats.Clear();
            geometry.Clear();
            if (!AssetDatabase.IsValidFolder(Output)) AssetDatabase.CreateFolder("Assets","Generated");
            if (!AssetDatabase.IsValidFolder("Assets/Scenes")) AssetDatabase.CreateFolder("Assets","Scenes");
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            SetupPipeline();
            var view = CameraAndLight();
            var game = Node("MIEZ").gameObject.AddComponent<Playground>();
            game.view = view;
            game.mix = Anchor("mix",-.96f,-.48f,-90);
            game.bake = Anchor("bake",-1.1f,-2.31f,180);
            game.serve = Anchor("serve",1.29f,.96f,0);
            game.supply = Anchor("supply",3.28f,-2.42f,180);
            game.cafe = Anchor("coffee",12,-.27f,180);
            game.parking = Anchor("parking",13,18,90);
            var district = Node("Strada Teilor");
            var bakery = Shop(false,district);
            var cafe = Shop(true,district);
            Street(district);
            var start = new Vector3(.4f,0,-.15f);
            BakeNavigation(start,game.mix,game.bake,game.serve,game.supply,game.cafe,game.parking);
            var controller = Controller();
            game.player = Actor("Brutar",start,controller,false);
            game.employee = Actor("Mira",new Vector3(2,0,-1.6f),controller,true);
            foreach(var shop in new[]{bakery,cafe})
            {
                shop.observer = view.transform;
                shop.person = game.player;
            }
            game.car = Car();
            Physics.SyncTransforms();
            AssetDatabase.SaveAssets();
            if (!EditorSceneManager.SaveScene(scene, SceneFile)) throw new InvalidOperationException(SceneFile);
            EditorBuildSettings.scenes = new[]{new EditorBuildSettingsScene(SceneFile,true)};
            Debug.Log("MIEZ: scene assembled, stations reachable. " + SceneFile);
        }

        static Transform Node(string name,Transform parent = null)
        {
            var node = new GameObject(name).transform;
            node.SetParent(parent,false);
            return node;
        }
        static Transform Anchor(string name,float x,float z,float angle)
        {
            var go = Node("Post " + name);
            go.SetPositionAndRotation(new Vector3(x,0,z),Quaternion.Euler(0,angle,0));
            return go;
        }

        static void SetupPipeline()
        {
            const string file = Output + "/TeilorURP.asset";
            var pipe = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(file);
            if (!pipe)
            {
                var data = ScriptableObject.CreateInstance<UniversalRendererData>();
                ResourceReloader.ReloadAllNullIn(data, UniversalRenderPipelineAsset.packagePath);
                AssetDatabase.CreateAsset(data,Output+"/TeilorForward.asset");
                pipe = UniversalRenderPipelineAsset.Create(data);
                AssetDatabase.CreateAsset(pipe,file);
            }
            pipe.msaaSampleCount = 2;
            pipe.shadowDistance = 31;
            pipe.shadowCascadeCount = 2;
            pipe.mainLightShadowmapResolution = 2048;
            pipe.supportsHDR = true;
            EditorUtility.SetDirty(pipe);
            GraphicsSettings.defaultRenderPipeline = pipe;
            QualitySettings.renderPipeline = pipe;
            QualitySettings.anisotropicFiltering = AnisotropicFiltering.Enable;
            AssetDatabase.SaveAssets();
        }

        static Camera CameraAndLight()
        {
            var camera = Node("Main Camera").gameObject.AddComponent<Camera>();
            camera.tag = "MainCamera";
            camera.transform.position = new Vector3(1.2f,5.68f,7.8f);
            camera.transform.LookAt(new Vector3(0,1,0));
            camera.nearClipPlane = .18f;
            camera.farClipPlane = 88;
            camera.fieldOfView = 43;
            camera.allowHDR = true;
            camera.allowMSAA = true;
            camera.backgroundColor = new Color(.78f,.84f,.89f);
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.gameObject.AddComponent<AudioListener>();
            camera.GetUniversalAdditionalCameraData().renderPostProcessing = true;
            var volume = Node("Film").gameObject.AddComponent<Volume>();
            volume.isGlobal = true;
            const string path = Output+"/Film.asset";
            var profile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(path);
            if (!profile)
            {
                profile = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(profile,path);
                var tonemap = profile.Add<Tonemapping>(true);
                tonemap.mode.Override(TonemappingMode.ACES);
                var grade = profile.Add<ColorAdjustments>(false);
                grade.saturation.Override(-6f);
                grade.contrast.Override(5f);
                grade.postExposure.Override(.38f);
                foreach(var feature in profile.components) AssetDatabase.AddObjectToAsset(feature,profile);
                EditorUtility.SetDirty(profile);
            }
            volume.sharedProfile = profile;
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(.86f,.89f,.97f);
            RenderSettings.ambientEquatorColor = new Color(.72f,.67f,.61f);
            RenderSettings.ambientGroundColor = new Color(.46f,.39f,.34f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogStartDistance = 23;
            RenderSettings.fogEndDistance = 72;
            RenderSettings.fogColor = camera.backgroundColor;
            var probe = AssetDatabase.LoadAssetAtPath<Cubemap>(Models+"Textures/venice.hdr");
            if (!probe) throw new InvalidOperationException("Missing reflection cubemap: Textures/venice.hdr");
            RenderSettings.defaultReflectionMode = DefaultReflectionMode.Custom;
            RenderSettings.customReflectionTexture = probe;
            RenderSettings.reflectionIntensity = .55f;
            var sun = Node("Soare").gameObject.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.transform.rotation = Quaternion.Euler(56,214,0);
            sun.intensity = 1.72f;
            sun.shadows = LightShadows.Soft;
            sun.shadowNormalBias = .36f;
            sun.shadowBias = .045f;
            sun.color = new Color(1,.918f,.805f);
            RenderSettings.sun = sun;
            foreach(float x in new[]{-1f,12f})
            {
                var point = Node("Lumină de lucru").gameObject.AddComponent<Light>();
                point.transform.position = new Vector3(x,2.8f,-1.32f);
                point.type = LightType.Point;
                point.range = 5.8f;
                point.intensity = 3.2f;
                point.color = new Color(1,.71f,.42f);
            }
            return camera;
        }

        // The same world-space boxes define static collisions and walkable geometry.
        // Vehicles use a carving obstacle and aren't baked into the ground.
        static void Block(Transform root,float x,float z,float width,float depth,float height=2.2f,
            bool ground=false,bool curb=false)
        {
            var parent=Node(ground?"Ground":curb?"Curb":"Block",root);
            parent.localPosition=new Vector3(x,(ground?-1:1)*height*.5f,z);
            var col=parent.gameObject.AddComponent<BoxCollider>();
            col.size=new Vector3(width,height,depth);
            if(curb){ parent.gameObject.layer=8; return; }
            geometry.Add(new NavMeshBuildSource{
                shape=NavMeshBuildSourceShape.Box, area=ground?0:1,
                transform=parent.localToWorldMatrix, size=col.size
            });
        }
        static void BakeNavigation(Vector3 start, params Transform[] stops)
        {
            var settings=NavMesh.GetSettingsByIndex(0);
            settings.agentRadius=.245f;
            settings.agentHeight=1.82f;
            settings.agentClimb=.18f;
            settings.overrideVoxelSize=true;
            settings.voxelSize=.055f;
            var bounds=new Bounds(new Vector3(6,0,8),new Vector3(50,10,30));
            var data=NavMeshBuilder.BuildNavMeshData(settings,geometry,bounds,Vector3.zero,Quaternion.identity);
            if(!data) throw new InvalidOperationException("NavMesh build failed");
            const string file=Output+"/TeilorNav.asset";
            AssetDatabase.CreateAsset(data,file);
            var surface=Node("Trasee").gameObject.AddComponent<NavMeshSurface>();
            surface.agentTypeID=settings.agentTypeID;
            surface.useGeometry=NavMeshCollectGeometry.PhysicsColliders;
            surface.layerMask=~(1<<8);
            surface.navMeshData=data;
            surface.AddData();
            NavMeshHit source;
            if(!NavMesh.SamplePosition(start,out source,.32f,NavMesh.AllAreas))
                throw new InvalidOperationException("Brutar missing from navigation");
            foreach(var stop in stops)
            {
                var path=new NavMeshPath();
                NavMeshHit hit;
                if(!NavMesh.SamplePosition(stop.position,out hit,.32f,NavMesh.AllAreas) ||
                   !NavMesh.CalculatePath(source.position,hit.position,NavMesh.AllAreas,path) ||
                    path.status!=NavMeshPathStatus.PathComplete)
                    throw new InvalidOperationException("Unreachable: "+stop.name);
            }
        }
    }
}
