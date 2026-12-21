using UnityEngine;
using UnityEngine.AI;

namespace Miez.Gameplay
{
    // Unity bridge. The controller commits a pose only after checking the entire rotated body.
    internal sealed class RoadCar
    {
        readonly Transform body;
        readonly Transform bay;
        readonly BoxCollider bounds;
        readonly Collider[] contacts = new Collider[24];
        readonly Transform[] wheels = new Transform[4];
        readonly System.Func<double,double,double,bool> collision;
        readonly Driving drive;
        public bool Stopped => drive.Stopped;
        public bool Blocked => drive.Blocked;
        public int Kmh => Mathf.RoundToInt((float)drive.Speed * 3.6f);
        public float Remaining => Vector3.Distance(body.position, bay.position);
        public bool Parked => drive.Parked(bay.position.x, bay.position.z, bay.eulerAngles.y * Mathf.Deg2Rad);

        public RoadCar(Transform vehicle, Transform parking)
        {
            body = vehicle;
            bay = parking;
            bounds = body.GetComponent<BoxCollider>();
            drive = new Driving(body.position.x, body.position.z, body.eulerAngles.y * Mathf.Deg2Rad);
            string[] names = { "FL", "FR", "RL", "RR" };
            for (int i=0; i<4; i++) wheels[i]=body.Find(names[i]);
            collision = Obstructed;
        }

        bool Obstructed(double x, double z, double yaw)
        {
            Quaternion rot = Quaternion.Euler(0,(float)yaw * Mathf.Rad2Deg,0);
            Vector3 center = new Vector3((float)x, body.position.y, (float)z) + rot * bounds.center;
            Vector3 half = bounds.size * .5f;
            half.y -= .055f; // leave the road itself below the chassis
            int count = Physics.OverlapBoxNonAlloc(center,half,contacts,rot,~0,QueryTriggerInteraction.Ignore);
            if (count == contacts.Length) return true;
            for (int i=0; i<count; i++)
                if (!contacts[i].transform.IsChildOf(body)) return true;
            return false;
        }

        public void Tick(float elapsed, float steer, float pedal, bool brake)
        {
            drive.Step(elapsed,steer,pedal,brake,collision);
            body.SetPositionAndRotation(new Vector3((float)drive.X,body.position.y,(float)drive.Z),
                Quaternion.Euler(0,(float)drive.Yaw * Mathf.Rad2Deg,0));
            for (int i=0; i<4; i++)
                if (wheels[i])
                    wheels[i].localRotation = Quaternion.AngleAxis(i < 2 ? (float)drive.Steering * Mathf.Rad2Deg : 0,Vector3.up)
                        * Quaternion.AngleAxis((float)drive.Travel * Mathf.Rad2Deg / .32f,Vector3.right);
        }

        // Require ground connected to the pavement and body clearance at the door.
        public bool Door(int sign, out Vector3 position)
        {
            position = body.position + sign * body.right * 1.65f + body.forward * .42f;
            if (!NavMesh.SamplePosition(position,out NavMeshHit sample,.53f,NavMesh.AllAreas)) return false;
            position=sample.position;
            return !Physics.CheckCapsule(position + Vector3.up * .38f,position + Vector3.up * 1.51f,.29f,
                ~(1<<8),QueryTriggerInteraction.Ignore);
        }
    }
}
