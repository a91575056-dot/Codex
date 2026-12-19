using UnityEngine;

namespace Miez
{
    // Isolated viewer for the Windows asset-transfer pilot. Gameplay runs in the web client.
    [RequireComponent(typeof(Camera))]
    public sealed class MiezCamera : MonoBehaviour
    {
        public Animator actor;
        public static readonly string[] Clips = { "idle", "walk", "run", "mix", "bake", "serve", "turn" };
        private static readonly Vector3 Target = new Vector3(0, 1.05f, 0);
        private float yaw = -24f;
        private float pitch = 31f;
        private float distance = 11.8f;
        private Vector3 lastMouse;
        private bool eco;

        private void Start()
        {
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = 60;
        }

        private void LateUpdate()
        {
            Vector2 pixels = Vector2.zero;
            if (Input.touchCount >= 2)
            {
                Touch a = Input.GetTouch(0);
                Touch b = Input.GetTouch(1);
                float before = Vector2.Distance(a.position - a.deltaPosition, b.position - b.deltaPosition);
                float after = Vector2.Distance(a.position, b.position);
                if (before > 1 && after > 1) distance *= before / after;
            }
            else if (Input.touchCount == 1)
            {
                Touch t = Input.GetTouch(0);
                if (t.phase == TouchPhase.Moved) pixels = t.deltaPosition;
            }
            else
            {
                if (Input.GetMouseButton(0) && !Input.GetMouseButtonDown(0))
                    pixels = Input.mousePosition - lastMouse;
                distance *= Mathf.Exp(-0.10f * Input.mouseScrollDelta.y);
            }
            lastMouse = Input.mousePosition;
            float scale = 190f / Mathf.Max(320, Screen.height);
            yaw += pixels.x * scale;
            pitch = Mathf.Clamp(pitch - pixels.y * scale, 9, 78);
            distance = Mathf.Clamp(distance, 2.5f, 22f);

            if (Input.GetKeyDown(KeyCode.F))
            {
                eco = !eco;
                Application.targetFrameRate = eco ? 30 : 60;
            }
            if (actor != null)
            {
                for (int i = 0; i < Clips.Length; i++)
                {
                    if (Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha1 + i)))
                        actor.CrossFadeInFixedTime("Base Layer." + Clips[i], 0.18f);
                }
            }
            Frame();
        }

        public void Frame()
        {
            float aspect = Mathf.Max(0.44f, GetComponent<Camera>().aspect);
            float radius = distance / Mathf.Min(1, aspect);
            Vector3 arm = Quaternion.Euler(-pitch, yaw, 0) * Vector3.forward;
            transform.position = Target + arm * radius;
            transform.LookAt(Target);
        }
    }
}
