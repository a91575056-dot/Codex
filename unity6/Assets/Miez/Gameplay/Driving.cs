using System;

namespace Miez.Gameplay
{
    // Units: metres, seconds, radians. Local +Z is forward. Never reads Unity time or input.
    public sealed class Driving
    {
        const double Tick = 1.0 / 60.0, WheelBase = 2.62, MaxSteer = 0.58;
        public double X { get; private set; }
        public double Z { get; private set; }
        public double Yaw { get; private set; }
        public double Speed { get; private set; }
        public double Steering { get; private set; }
        public double Travel { get; private set; }
        public bool Blocked { get; private set; }
        public bool Stopped { get { return Math.Abs(Speed) < .01; } }
        double remainder;

        public Driving(double x, double z, double yaw)
        {
            X = x;
            Z = z;
            Yaw = yaw;
        }

        // Require the complete 1.84 x 4.24 m body within a 3.1 x 5.9 m bay.
        // Either heading works. A diagonal stop over the line does not count.
        public bool Parked(double cx, double cz, double heading)
        {
            double dx = X - cx, dz = Z - cz;
            double across = Math.Abs(dx * Math.Cos(heading) - dz * Math.Sin(heading));
            double along = Math.Abs(dx * Math.Sin(heading) + dz * Math.Cos(heading));
            double s = Math.Abs(Math.Sin(Yaw - heading)), c = Math.Abs(Math.Cos(Yaw - heading));
            return Stopped && s <= .259 && across + .92 * c + 2.12 * s < 1.55
                && along + 2.12 * c + .92 * s < 2.95;
        }

        static double Approach(double n, double target, double amount)
        {
            return Math.Max(n - amount, Math.Min(n + amount, target));
        }

        public void Step(double seconds, double steer, double pedal, bool brake,
            Func<double, double, double, bool> obstructed)
        {
            if (!(seconds > 0) || double.IsInfinity(seconds)) return;
            remainder += seconds;
            steer = Math.Max(-1, Math.Min(1, steer));
            pedal = Math.Max(-1, Math.Min(1, pedal));
            while (remainder >= Tick - 1e-10)
            {
                remainder -= Tick;
                Steering = Approach(Steering, steer * MaxSteer, 1.7 * Tick);
                bool reverseGear = Speed * pedal < 0;
                double target = brake || reverseGear ? 0 : pedal * (pedal >= 0 ? 9 : 3.5);
                double rate = brake ? 8.5 : reverseGear ? 6 : pedal == 0 ? 1.8 : 3.2;
                Speed = Approach(Speed, target, rate * Tick);
                if (Stopped) { Speed = 0; Blocked = false; continue; }
                double distance = Speed * Tick;
                double turn = distance * Math.Tan(Steering) / WheelBase;
                double x = X + distance * Math.Sin(Yaw + turn / 2);
                double z = Z + distance * Math.Cos(Yaw + turn / 2);
                // At 9 m/s centre movement per query is at most 15 cm.
                Blocked = obstructed(x, z, Yaw + turn);
                if (Blocked) { Speed = 0; continue; }
                X = x;
                Z = z;
                Yaw += turn;
                Travel += distance;
            }
        }
    }
}
