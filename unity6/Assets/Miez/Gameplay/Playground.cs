using UnityEngine;
using UnityEngine.AI;
using Miez.Core;
namespace Miez.Gameplay {
public sealed class Playground:MonoBehaviour {
 public Transform player,employee,mix,bake,serve,supply,cafe,parking,car;
 public Camera view;
 Economy g;
 ActorMotion hero,assistant;
 RoadCar vehicle;
 NavMeshAgent nav;
 bool driving,film,menu;
 float yaw=12,zoom=11,turn,pedal;
 bool brake;
 string pending="",status="";
 Transform goal;
 Vector2 drag;
 const string key="Miez6.Core";
 void Start(){
 if(!Economy.TryLoad(PlayerPrefs.GetString(key,""),out g))g=new Economy();
 nav=player.GetComponent<NavMeshAgent>();hero=new ActorMotion(player);assistant=new ActorMotion(employee);
 vehicle=new RoadCar(car,parking);Application.targetFrameRate=SystemInfo.graphicsMemorySize>=3000?60:30;
 }
 void Save(){if(g==null)return;PlayerPrefs.SetString(key,g.Save());PlayerPrefs.Save();}
 void OnApplicationPause(bool pause){if(pause)Save();}
 void OnDestroy(){Save();hero?.Dispose();assistant?.Dispose();}
 void Act(string op){g.Act(op);status=g.Message;Save();}
 Transform Station(string op){return op=="mix"?mix:op=="bake"?bake:op=="buy"?supply:op=="coffee"?cafe:serve;}
 void Visit(string op){
 if(g.Job!="")return;
 pending=op;goal=Station(op);
 nav.SetDestination(op=="auto"?car.position-car.right*1.6f:goal.position);
 }
 void Update(){
 float dt=Time.deltaTime;
 if(!menu)g.Advance(dt);
 if(driving){
 vehicle.Tick(dt,turn,pedal,brake);turn=pedal=0;brake=false;
 }else{
 if(pending!=""&&!nav.pathPending&&nav.hasPath&&nav.remainingDistance<.32f){
 var op=pending;pending="";nav.ResetPath();
 if(op=="auto"&&Vector3.Distance(player.position,car.position)<3){driving=true;player.gameObject.SetActive(false);}
 else if(op!="auto"&&Vector3.Distance(player.position,goal.position)<.65f){player.rotation=goal.rotation;Act(op);}
 }
 if(Input.GetMouseButtonDown(0))drag=Input.mousePosition;
 if(Input.GetMouseButton(0)&&!menu&&Input.mousePosition.y>Screen.height*.25f){
 var delta=(Vector2)Input.mousePosition-drag;yaw+=delta.x*.24f;drag=Input.mousePosition;}
 if(Input.touchCount==2){Touch a=Input.GetTouch(0),b=Input.GetTouch(1);
 zoom=Mathf.Clamp(zoom+((a.position-b.position-a.deltaPosition+b.deltaPosition).magnitude-(a.position-b.position).magnitude)*.012f,5,19);}
 }
 employee.gameObject.SetActive(g.Hired);
 if(g.Hired&&g.WorkerJob!=""){
 var agent=employee.GetComponent<NavMeshAgent>();var p=Station(g.WorkerJob).position;
 if((agent.destination-p).sqrMagnitude>.15f)agent.SetDestination(p);}
 hero.Play(g.Job,menu);assistant.Play(g.WorkerJob,menu);
 }
 void LateUpdate(){
 hero.Attach();assistant.Attach();
 var p=(driving?car:player).position+Vector3.up;
 if(film)yaw+=Time.deltaTime*7;
 view.transform.position=Vector3.Lerp(view.transform.position,p+Quaternion.Euler(34,yaw,0)*Vector3.back*zoom,1-Mathf.Exp(-8*Time.deltaTime));
 view.transform.LookAt(p);
 }
 void OnGUI(){
 float k=Screen.width/650f;GUI.matrix=Matrix4x4.Scale(new Vector3(k,k,1));float h=Screen.height/k;
 if(film){if(Event.current.type==EventType.MouseDown){film=false;view.rect=new Rect(0,0,1,1);}return;}
 GUI.skin.button.fontSize=21;GUI.skin.box.fontSize=20;
 GUI.Box(new Rect(8,22,630,46),"MIEZ    "+g.Cash+" lei     Ziua "+g.Day+"    "+(driving?vehicle.Kmh+" km/h":g.SuggestedAction+"  "+(int)(100*g.Progress)+"%"));
 if(driving){
 if(GUI.RepeatButton(new Rect(8,h-106,100,90),"◀"))turn=-1;
 if(GUI.RepeatButton(new Rect(112,h-106,100,90),"▶"))turn=1;
 if(GUI.RepeatButton(new Rect(300,h-106,100,90),"R"))pedal=-1;
 if(GUI.RepeatButton(new Rect(408,h-106,110,90),"STOP"))brake=true;
 if(GUI.RepeatButton(new Rect(525,h-106,110,90),"Gaz"))pedal=1;
 if(GUI.Button(new Rect(10,76,250,62),vehicle.Parked?"Parcat · Ieși":"Ieși la oprire")&&vehicle.Stopped){
 Vector3 pos;if(vehicle.Door(1,out pos)||vehicle.Door(-1,out pos)){driving=false;player.position=pos;player.gameObject.SetActive(true);nav.Warp(pos);}}
 return;}
 if(GUI.Button(new Rect(8,76,174,52),"Administrare"))menu=!menu;
 if(GUI.Button(new Rect(508,76,130,52),"9 : 16")){film=true;float w=Mathf.Min(1,9f*Screen.height/(16*Screen.width));view.rect=new Rect((1-w)/2,0,w,1);}
 if(menu){
 string[] ops={"hire","train","all","autoSupply","leaseCafe","barista","beans","campaign","own","buyCafe","borrow","repay"};
 string[] labels={"Angajează","Învață","Polivalent","Aprovizionare","Închiriază Zori","Barista","Cafea","Promovare","Cumpără Miez","Cumpără Zori","Credit 100","Rambursare"};
 for(int i=0;i<ops.Length;i++)if(GUI.Button(new Rect(8+i%3*211,137+i/3*48,207,46),labels[i])){g.Act(ops[i],i>=10?100:0);status=g.Message;Save();}
 }else{
 Rect pad=new Rect(20,h-273,143,143);
 GUI.Box(pad,"+");
 if(Input.GetMouseButton(0)&&pad.Contains(Event.current.mousePosition)&&g.Job==""&&Event.current.type==EventType.Repaint){
 pending="";nav.ResetPath();var d=(Event.current.mousePosition-pad.center)/70;
 nav.Move(Quaternion.Euler(0,yaw,0)*new Vector3(d.x,0,-d.y)*Time.deltaTime*3);}
 string[] jobs={"mix","bake","serve","buy","coffee","auto"};
 string[] names={"Aluat","Coace","Vinde","Stoc","Zori","Auto"};
 for(int i=0;i<6;i++)if(GUI.Button(new Rect(8+i*106,h-83,104,67),names[i]))Visit(jobs[i]);
 }
 GUI.Box(new Rect(10,h-126,625,40),status);
 }
}
}
