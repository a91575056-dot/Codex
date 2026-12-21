using UnityEngine;
using UnityEngine.AI;

namespace Miez.Gameplay
{
    // Visual layer only. Neither animation events nor frame time change economic state.
    internal sealed class ActorMotion
    {
        readonly Animator animator;
        readonly Transform root, left, right;
        readonly GameObject rollingPin, tray, bread, cup;
        readonly Material wood, steel, crust, clay;
        readonly NavMeshAgent agent;
        string clip = "";
        float crossfade;
        public ActorMotion(Transform actor)
        {
            root=actor;
            agent=actor.GetComponent<NavMeshAgent>();
            animator=actor.GetComponentInChildren<Animator>();
            if(animator) animator.applyRootMotion=false;
            foreach(var t in actor.GetComponentsInChildren<Transform>(true))
            {
                if(t.name=="GripL")left=t;
                if(t.name=="GripR")right=t;
            }
            if(!left || !right) return;
            var shader=Shader.Find("Universal Render Pipeline/Lit");
            if(!shader)return;
            wood=Tint(shader,new Color(.66f,.36f,.15f));
            steel=Tint(shader,new Color(.23f,.27f,.29f));
            crust=Tint(shader,new Color(.79f,.39f,.09f));
            clay=Tint(shader,new Color(.97f,.94f,.84f));
            rollingPin=Tool(PrimitiveType.Cylinder,wood,new Vector3(.074f,.234f,.074f));
            tray=Tool(PrimitiveType.Cube,steel,new Vector3(.39f,.018f,.29f));
            bread=Tool(PrimitiveType.Sphere,crust,new Vector3(.265f,.126f,.192f));
            cup=Tool(PrimitiveType.Cylinder,clay,new Vector3(.099f,.066f,.099f));
        }

        static Material Tint(Shader shader,Color c)
        {
            var mat=new Material(shader);
            mat.SetColor("_BaseColor",c);
            mat.SetFloat("_Smoothness",.28f);
            return mat;
        }

        GameObject Tool(PrimitiveType primitive,Material mat,Vector3 size)
        {
            GameObject obj = GameObject.CreatePrimitive(primitive);
            obj.SetActive(false);
            Object.Destroy(obj.GetComponent<Collider>());
            obj.transform.SetParent(root,false);
            obj.transform.localScale=size;
            obj.GetComponent<Renderer>().sharedMaterial=mat;
            return obj;
        }

        public void Dispose()
        {
            if(wood)Object.Destroy(wood);
            if(steel)Object.Destroy(steel);
            if(crust)Object.Destroy(crust);
            if(clay)Object.Destroy(clay);
        }

        public void Play(string action, bool paused)
        {
            if(!animator || !root.gameObject.activeInHierarchy)return;
            float v=agent.velocity.magnitude;
            string next = v>.14f ? (v>2.5f ? "run" : "walk") : string.IsNullOrEmpty(action) ? "idle" : action;
            if(next!=clip)
            {
                clip=next;
                crossfade=Time.time+.13f;
                animator.CrossFadeInFixedTime("Base Layer."+(next=="coffee"?"serve":next),.16f,0);
            }
            // Match metres travelled to the stride length of the exported gait.
            animator.speed=paused ? 0 : next=="walk" ? Mathf.Clamp(v/1.34f,.35f,1.65f)
                : next=="run" ? Mathf.Clamp(v/3.348f,.68f,1.42f) : 1;
        }

        public void Attach()
        {
            if(!rollingPin || !root.gameObject.activeInHierarchy)return;
            bool ready=Time.time>=crossfade;
            rollingPin.SetActive(ready && clip=="mix");
            tray.SetActive(ready && clip=="bake");
            bread.SetActive(ready && (clip=="bake" || clip=="serve"));
            cup.SetActive(ready && clip=="coffee");
            Vector3 across=right.position-left.position;
            if(across.sqrMagnitude<.0001f)return;
            Vector3 middle=(left.position+right.position)*.5f;
            Quaternion level=Quaternion.AngleAxis(-Mathf.Atan2(across.z,across.x)*Mathf.Rad2Deg,Vector3.up);
            rollingPin.transform.SetPositionAndRotation(middle,Quaternion.FromToRotation(Vector3.up,across));
            tray.transform.SetPositionAndRotation(middle,level);
            bread.transform.SetPositionAndRotation(middle+Vector3.up*.072f,level);
            cup.transform.SetPositionAndRotation(right.position+Vector3.up*.05f,level);
        }
    }
}
