using UnityEngine;

namespace Miez.Presentation
{
    // Per-building masks. No global clip plane and no culling of the street,
    // furniture, trees or actors. Physics is independent of wall visibility.
    [DefaultExecutionOrder(500)]
    public sealed class Storefront : MonoBehaviour
    {
        public Transform observer, person;
        public Renderer[] roof, front, rear, west, east;
        public float halfWidth;
        private bool inside;
        private void LateUpdate()
        {
            if (!observer || !person) return;
            Vector3 target = transform.InverseTransformPoint(person.position) + Vector3.up * 1.2f;
            Vector3 eye = transform.InverseTransformPoint(observer.position);
            float edge = inside ? .07f : -.07f;
            inside = person.gameObject.activeInHierarchy &&
                Mathf.Abs(target.x) < halfWidth + edge && Mathf.Abs(target.z) < 4f + edge;
            Vector3 sight = target - eye;
            var volume = new Bounds(Vector3.up * 1.84f,new Vector3(2*halfWidth,3.68f,8));
            bool block = person.gameObject.activeInHierarchy &&
                volume.IntersectRay(new Ray(eye,sight.normalized),out float dist) && dist < sight.magnitude;
            bool open = inside || block || volume.Contains(eye);
            Show(roof,!open);
            Show(front,!open || eye.z < 3.24f);
            Show(rear,!open || eye.z > -3.75f);
            Show(west,!open || eye.x > -halfWidth+.45f);
            Show(east,!open || eye.x < halfWidth-.45f);
        }
        static void Show(Renderer[] items,bool visible)
        {
            if (items == null) return;
            foreach(var item in items)
                if (item && item.enabled != visible) item.enabled = visible;
        }
    }
}
