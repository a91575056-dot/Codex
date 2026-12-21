Shader "Miez/Atelier"
{
    Properties
    {
        [MainTexture] _BaseMap("Albedo", 2D) = "white" {}
        [MainColor] _BaseColor("Tint", Color) = (1,1,1,1)
        _Metallic("Metallic", Range(0,1)) = 0
        _Smoothness("Smoothness", Range(0,1)) = 0.4
        _UseColor("Vertex paint", Range(0,1)) = 1
        _EmissionColor("Emission", Color) = (0,0,0,1)
        [NoScaleOffset] _OcclusionMap("Floor AO", 2D) = "white" {}
        _Floor("Floor origin & size", Vector) = (0,0,10,8)
        [HideInInspector] _Cull("Cull", Float) = 2
        [HideInInspector] _Cutoff("Cutoff", Float) = 0.5
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Pass
        {
            Name "Forward"
            Tags { "LightMode"="UniversalForwardOnly" }
            Cull [_Cull]
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile_fog
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);
            TEXTURE2D(_OcclusionMap); SAMPLER(sampler_OcclusionMap);
            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST, _Floor;
                half4 _BaseColor, _EmissionColor;
                half _Metallic, _Smoothness, _UseColor, _Cutoff;
            CBUFFER_END
            struct Vertex
            {
                float4 pos : POSITION;
                half3 normal : NORMAL;
                float2 uv : TEXCOORD0;
                half4 paint : COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };
            struct Interpolated
            {
                float4 clip : SV_POSITION;
                float3 ws : TEXCOORD0;
                half3 n : TEXCOORD1;
                float2 uv : TEXCOORD2;
                half4 tintFog : TEXCOORD3;
                half3 extra : TEXCOORD4;
            };
            Interpolated Vert(Vertex v)
            {
                UNITY_SETUP_INSTANCE_ID(v);
                Interpolated o;
                o.ws = TransformObjectToWorld(v.pos.xyz);
                o.clip = TransformWorldToHClip(o.ws);
                o.n = TransformObjectToWorldNormal(v.normal);
                o.uv = TRANSFORM_TEX(v.uv,_BaseMap);
                o.tintFog = half4(lerp(half3(1,1,1), v.paint.rgb, _UseColor), ComputeFogFactor(o.clip.z));
                o.extra = VertexLighting(o.ws,o.n);
                return o;
            }
            half4 Frag(Interpolated i) : SV_Target
            {
                InputData d = (InputData)0;
                d.positionWS = i.ws;
                d.positionCS = i.clip;
                d.normalWS = NormalizeNormalPerPixel(i.n);
                d.viewDirectionWS = GetWorldSpaceNormalizeViewDir(i.ws);
                d.shadowCoord = TransformWorldToShadowCoord(i.ws);
                d.bakedGI = SampleSH(d.normalWS);
                d.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(i.clip);
                d.shadowMask = half4(1,1,1,1);
                d.vertexLighting = i.extra;
                SurfaceData s = (SurfaceData)0;
                s.albedo = SAMPLE_TEXTURE2D(_BaseMap,sampler_BaseMap,i.uv).rgb * i.tintFog.rgb * _BaseColor.rgb;
                s.smoothness = _Smoothness;
                s.metallic = _Metallic;
                s.emission = _EmissionColor.rgb;
                s.normalTS = half3(0,0,1);
                s.alpha = 1;
                float2 floorUV = (i.ws.xz - _Floor.xy) / _Floor.zw + .5;
                s.occlusion = SAMPLE_TEXTURE2D(_OcclusionMap,sampler_OcclusionMap,floorUV).r;
                half4 c = UniversalFragmentPBR(d,s);
                c.rgb = MixFog(c.rgb,i.tintFog.w);
                return c;
            }
            ENDHLSL
        }
        UsePass "Universal Render Pipeline/Lit/ShadowCaster"
        UsePass "Universal Render Pipeline/Lit/DepthOnly"
    }
}
