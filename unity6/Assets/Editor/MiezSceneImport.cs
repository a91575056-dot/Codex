using System;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace Miez.Editor
{
    // Only process our own exported assets. Never change the user's other FBX files.
    public sealed class MiezSceneImport : AssetPostprocessor
    {
        public override uint GetVersion() => 2;
        private void OnPreprocessModel()
        {
            if (!assetPath.StartsWith(MiezScene.Models, StringComparison.Ordinal)) return;
            string name = Path.GetFileNameWithoutExtension(assetPath);
            var model = (ModelImporter)assetImporter;
            bool rigged = name == "human" || name == "street";
            model.materialImportMode = ModelImporterMaterialImportMode.ImportStandard;
            model.materialLocation = ModelImporterMaterialLocation.InPrefab;
            model.materialName = ModelImporterMaterialName.BasedOnMaterialName;
            model.useFileScale = true;
            model.bakeAxisConversion = true;
            model.importCameras = false;
            model.importLights = false;
            model.addCollider = false;
            model.importNormals = ModelImporterNormals.Import;
            model.isReadable = false;
            model.animationType = rigged ? ModelImporterAnimationType.Generic : ModelImporterAnimationType.None;
            model.importAnimation = name == "human";
            model.optimizeGameObjects = false; // GripL/GripR must be available to runtime props.
            if (rigged) model.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel;
        }
        private void OnPreprocessAnimation()
        {
            if (assetPath != MiezScene.Models + "human.fbx") return;
            var importer = (ModelImporter)assetImporter;
            var clips = importer.defaultClipAnimations;
            foreach (var clip in clips)
            {
                clip.loopTime = true;
                clip.lockRootRotation = true;
                clip.lockRootHeightY = true;
                clip.lockRootPositionXZ = true;
            }
            if (clips.Length > 0) importer.clipAnimations = clips;
        }
        private void OnPreprocessTexture()
        {
            if (!assetPath.StartsWith(MiezScene.Models, StringComparison.Ordinal)) return;
            bool environment = assetPath.EndsWith(".hdr",StringComparison.OrdinalIgnoreCase);
            var tex = (TextureImporter)assetImporter;
            tex.mipmapEnabled = true;
            tex.maxTextureSize = environment ? 256 : 2048;
            tex.filterMode = FilterMode.Trilinear;
            tex.anisoLevel = environment ? 1 : 4;
            tex.isReadable = false;
            if (environment)
            {
                tex.textureShape = TextureImporterShape.TextureCube;
                tex.generateCubemap = TextureImporterGenerateCubemap.Cylindrical;
                var config = new TextureImporterSettings();
                tex.ReadTextureSettings(config);
                if (Enum.TryParse("Specular", out TextureImporterCubemapConvolution mode)) config.cubemapConvolution = mode;
                config.seamlessCubemap = true;
                tex.SetTextureSettings(config);
            }
            else
            {
                var android = tex.GetPlatformTextureSettings("Android");
                android.overridden = true;
                android.format = TextureImporterFormat.ETC2_RGBA8;
                android.maxTextureSize = 2048;
                tex.SetPlatformTextureSettings(android);
                var apple = tex.GetPlatformTextureSettings("iPhone");
                apple.overridden = true;
                apple.format = TextureImporterFormat.ASTC_6x6;
                apple.maxTextureSize = 2048;
                tex.SetPlatformTextureSettings(apple);
            }
        }
    }
}
