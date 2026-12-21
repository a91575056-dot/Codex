using UnityEngine;
using UnityEditor;
using UnityEngine.AI;
using UnityEditor.Animations;
using Miez.Presentation;
using System.Linq;
namespace Miez.Editor {
public static partial class MiezScene {
 static GameObject Piece(Transform root,string name,Vector3 pos,Vector3 size,string hex,PrimitiveType type=PrimitiveType.Cube){
 var g=GameObject.CreatePrimitive(type);g.name=name;g.transform.SetParent(root,false);g.transform.localPosition=pos;g.transform.localScale=size;
 Object.DestroyImmediate(g.GetComponent<Collider>());
 if(!mats.TryGetValue(hex,out var mat)){
 string path=Output+"/"+hex+".mat"; mat=AssetDatabase.LoadAssetAtPath<Material>(path);
 if(!mat){mat=new Material(Shader.Find("Universal Render Pipeline/Lit"));ColorUtility.TryParseHtmlString("#"+hex,out var c);mat.color=c;mat.enableInstancing=true;mat.SetFloat("_Smoothness",.29f);AssetDatabase.CreateAsset(mat,path);}
 mats[hex]=mat;}
 g.GetComponent<Renderer>().sharedMaterial=mat;return g;
 }
 static Transform Model(string name,Transform parent){
 var go=(GameObject)PrefabUtility.InstantiatePrefab(AssetDatabase.LoadAssetAtPath<GameObject>(Models+name+".fbx"));
 go.transform.SetParent(parent,false);return go.transform;
 }
 static Storefront Shop(bool coffee,Transform district){
 var root=Node(coffee?"Zori":"Miez",district);
 root.position=new Vector3(coffee?12:0,0,0);
 var s=root.gameObject.AddComponent<Storefront>();s.halfWidth=5;
 var wall="E3C7A1";var stain=coffee?"824332":"164B3C";
 Renderer Panel(string n,float x,float z,float w,float d){
 Block(root,x,z,w,d,3.5f);
 return Piece(root,n,new Vector3(x,1.75f,z),new Vector3(w,3.5f,d),wall).GetComponent<Renderer>();}
 s.east=new[]{Panel("Est",5,0,.14f,8)};
 s.west=new[]{Panel("Vest",-5,0,.14f,8)};
 s.rear=new[]{Panel("Spate",0,-4,10,.14f)};
 s.roof=new[]{Piece(root,"Acoperiș",new Vector3(0,3.65f,0),new Vector3(10.3f,.28f,8.4f),stain).GetComponent<Renderer>()};
 var front=Node("Vitrină",root);
 for(int i=-4;i<=4;i++){
 if(i==3)continue;
 Piece(front,"Soclu",new Vector3(i,.4f,4),new Vector3(1,.8f,.2f),stain);
 Piece(front,"Montant",new Vector3(i-.5f,1.8f,4),new Vector3(.09f,3.5f,.2f),"926640");
 Block(root,i,4,1,.2f);}
 for(int i=-12;i<=12;i++)Piece(front,"Marchiză",new Vector3(i*.4f,2.65f,4.48f),new Vector3(.4f,.1f,1.1f),i%2==0?stain:"FFF2CE").transform.localRotation=Quaternion.Euler(12,0,0);
 s.front=front.GetComponentsInChildren<Renderer>();
 if(!coffee){
 Model("bakery",root);
 Block(root,-2.6f,-.45f,2.5f,1.25f);Block(root,-.4f,1.9f,4.4f,1);Block(root,0,-3.6f,9,.83f);
 }else{
 Piece(root,"Parchet",Vector3.zero,new Vector3(10,.025f,8),"BB8D66");
 Block(root,0,-1.7f,6,1);
 Piece(root,"Bar",new Vector3(0,.5f,-1.7f),new Vector3(6,1,1),stain);
 Piece(root,"Marmură",new Vector3(0,1.02f,-1.7f),new Vector3(6.15f,.07f,1.1f),"FFF3DE");
 for(int i=-2;i<=2;i++){
 Piece(root,"Ceașcă",new Vector3(i,1.15f,-1.4f),new Vector3(.2f,.1f,.2f),"F3EDDD",PrimitiveType.Cylinder);
 Piece(root,"Cafea",new Vector3(i,1.251f,-1.4f),new Vector3(.16f,.002f,.16f),"421E12",PrimitiveType.Cylinder);}
 for(int i=-3;i<=1;i+=2){
 Block(root,i,2,1.4f,1.4f);
 Piece(root,"Masă",new Vector3(i,.76f,2),new Vector3(1.25f,.045f,1.25f),"925331",PrimitiveType.Cylinder);
 Piece(root,"Picior",new Vector3(i,.36f,2),new Vector3(.18f,.36f,.18f),"354238",PrimitiveType.Cylinder);
 foreach(int side in new[]{-1,1}) Piece(root,"Taburet",new Vector3(i,.23f,2+side*.79f),new Vector3(.46f,.23f,.46f),"2C6251",PrimitiveType.Cylinder);
 }}
 return s;
 }
 static void Street(Transform d){
 Block(d,6,8,46,28,.16f,true);
 Piece(d,"Pavaj",new Vector3(6,-.07f,8),new Vector3(46,.1f,28),"B9B09D");
 Piece(d,"Bulevard",new Vector3(6,-.056f,12),new Vector3(46,.1f,9),"454949");
 for(int i=-14;i<28;i+=3)Piece(d,"Linie",new Vector3(i,0,12),new Vector3(1.6f,.01f,.1f),"FFEFCE");
 foreach(int z in new[]{7,21})Block(d,6,z,46,.2f,.22f,false,true);
 foreach(int x in new[]{-16,28})Block(d,x,14,.2f,14,.3f,false,true);
 foreach(int x in new[]{-8,0,7,18,24}){
 Block(d,x,6,.6f,.6f);
 Piece(d,"Tei",new Vector3(x,1.5f,6),new Vector3(.33f,1.5f,.33f),"684435",PrimitiveType.Cylinder);
 for(int j=-1;j<=1;j++)Piece(d,"Frunziș",new Vector3(x+j*.72f,4-Mathf.Abs(j)*.53f,6),new Vector3(2,2.3f,2),j==0?"729645":"496D32",PrimitiveType.Sphere);}
 foreach(int x in new[]{10,16})Piece(d,"Parcare",new Vector3(x,0,18),new Vector3(.12f,.01f,3),"FBD383");
 }
 static Transform Car(){
 var root=Node("Automobil");root.position=new Vector3(0,0,14);root.rotation=Quaternion.Euler(0,90,0);
 var b=root.gameObject.AddComponent<BoxCollider>();b.center=Vector3.up*.79f;b.size=new Vector3(1.8f,1.36f,4.2f);
 Piece(root,"Corp",Vector3.up*.63f,new Vector3(1.8f,.72f,4.2f),"AB4527");
 Piece(root,"Geam",new Vector3(0,1.16f,-.22f),new Vector3(1.55f,.59f,2.4f),"233944");
 Piece(root,"Plafon",new Vector3(0,1.48f,-.22f),new Vector3(1.59f,.08f,2.45f),"AB4527");
 foreach(int i in new[]{-1,1})foreach(int j in new[]{-1,1}){
 var t=Node((j>0?"F":"R")+(i<0?"L":"R"),root);t.localPosition=new Vector3(i*.86f,.34f,j*1.32f);
 Piece(t,"Roată",Vector3.zero,new Vector3(.68f,.11f,.68f),"232323",PrimitiveType.Cylinder).transform.localRotation=Quaternion.Euler(0,0,90);}
 return root;
 }
 static AnimatorController Controller(){
 string path=Output+"/Motion.controller";AssetDatabase.DeleteAsset(path);
 var ctrl=AnimatorController.CreateAnimatorControllerAtPath(path);
 foreach(var clip in AssetDatabase.LoadAllAssetsAtPath(Models+"human.fbx").OfType<AnimationClip>().Where(c=>!c.name.StartsWith("__"))){
 var state=ctrl.layers[0].stateMachine.AddState(clip.name);state.motion=clip;
 if(clip.name=="idle")ctrl.layers[0].stateMachine.defaultState=state;}
 return ctrl;
 }
 static Transform Actor(string title,Vector3 start,RuntimeAnimatorController ctrl,bool worker){
 var root=Node(title);root.position=start;var agent=root.gameObject.AddComponent<NavMeshAgent>();agent.radius=.24f;agent.height=1.8f;agent.speed=2.4f;
 var model=Model("human",root);var anim=model.GetComponent<Animator>()??model.gameObject.AddComponent<Animator>();anim.runtimeAnimatorController=ctrl;anim.applyRootMotion=false;
 var low=Model("street",root);
 Renderer[] Clothes(Transform obj){
 var hidden=worker?new[]{"Locks","Beard","Curls","Bob","Frames","Jersey","Scarf","Canvas"}:new[]{"Bun","Curls","Bob","Frames","Jersey","Scarf","Canvas"};
 foreach(var r in obj.GetComponentsInChildren<Renderer>())if(hidden.Contains(r.name))r.gameObject.SetActive(false);
 return obj.GetComponentsInChildren<Renderer>();}
 var lod=root.gameObject.AddComponent<LODGroup>();lod.SetLODs(new[]{new LOD(.12f,Clothes(model)),new LOD(0,Clothes(low))});lod.RecalculateBounds();
 return root;
 }
}
}
