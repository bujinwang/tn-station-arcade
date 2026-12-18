Shader "Station/Finish" {
    Properties {
        _Base ("Base", Color) = (1,1,1,1)
        _Lamp ("Light", Float) = 0
        _Paper ("Sheet", Float) = 0
        _MainTex ("Artwork", 2D) = "white" {}
    }
    SubShader {
        Tags {"RenderType"="Opaque" "Queue"="Geometry"}
        Pass {
            Cull Back ZWrite On
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            float4 _Base;
            float _Lamp, _Paper;
            sampler2D _MainTex;
            struct app {float4 vertex:POSITION; float3 normal:NORMAL; float2 uv:TEXCOORD0;};
            struct vary {float4 clip:SV_POSITION; float3 pos:TEXCOORD0; float3 normal:TEXCOORD1; float2 uv:TEXCOORD2;};
            vary vert(app v) {
                vary o;
                o.clip=UnityObjectToClipPos(v.vertex);
                o.pos=mul(unity_ObjectToWorld,v.vertex).xyz;
                o.normal=UnityObjectToWorldNormal(v.normal);
                o.uv=v.uv;
                return o;
            }
            float4 frag(vary i):SV_Target {
                if(_Paper>.5) return tex2D(_MainTex,i.uv);
                float3 n=normalize(i.normal);
                float3 v=normalize(_WorldSpaceCameraPos.xyz-i.pos);
                float3 l=normalize(float3(-.57,.82,-.61));
                float key=saturate(dot(n,l));
                float rim=pow(1-saturate(dot(n,v)),3);
                float back=saturate(dot(n,normalize(float3(.65,.4,.85))));
                float shine=pow(saturate(dot(n,normalize(l+v))),42);
                float3 shade=_Base.rgb*(.49+.58*key+.12*n.y)+float3(.087,.26,.44)*back*back+float3(.16,.29,.48)*rim+shine*.31;
                float3 c=lerp(shade,_Base.rgb,saturate(_Lamp))*(1+max(0,_Lamp-1)*.42);
                float fog=saturate((i.pos.z-2)*.043);
                c=lerp(c,float3(.047,.102,.207),fog);
                return float4(c,1);
            }
            ENDCG
        }
    }
}
