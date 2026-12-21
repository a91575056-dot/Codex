using System;
using Miez.Gameplay;

class Check
{
    static bool Free(double x, double z, double yaw) { return false; }
    static void Require(bool ok, string name)
    {
        if (!ok) throw new Exception(name);
        Console.WriteLine("OK " + name);
    }
    static void Main()
    {
        var auto = new Driving(3, 18, Math.PI / 2);
        Require(auto.Parked(3,18,Math.PI/2) && auto.Parked(3,18,-Math.PI/2), "parcare în ambele sensuri");
        Require(!auto.Parked(3,19,Math.PI/2) && !auto.Parked(3,18,Math.PI/4), "linie depășită ori unghi incorect");
        auto.Step(1,0,1,false,Free);
        Require(auto.X > 4.6 && Math.Abs(auto.Z-18)<.001 && !auto.Stopped, "accelerare și deplasare");
        Require(!auto.Parked(auto.X,auto.Z,auto.Yaw), "interzice parcare în mișcare");
        auto.Step(1,0,0,true,Free);
        Require(auto.Stopped, "frânare");
        double x0=auto.X;
        auto.Step(1,0,-1,false,Free);
        Require(auto.Speed<0 && auto.X<x0, "marșarier");
        auto.Step(4,0,1,false,(x,z,yaw)=>x>=8);
        Require(auto.X<8 && auto.X>=7.85 && auto.Blocked && auto.Stopped,"obstacol înaintea poziției finale");
        auto.Step(1,0,-1,false,Free);
        Require(auto.X<7,"eliberare după obstacol");
        var a=new Driving(0,0,0);
        var b=new Driving(0,0,0);
        for(int i=0;i<60;i++) a.Step(1.0/30,.65,1,false,Free);
        for(int i=0;i<240;i++) b.Step(1.0/120,.65,1,false,Free);
        Require(a.Yaw>0 && a.X>1 && a.Z>0 && a.X==b.X && a.Z==b.Z && a.Yaw==b.Yaw, "viraj identic la 30 și 120 Hz");
        var c=new Driving(0,0,0);
        c.Step(6,0,1,false,Free);
        Require(c.Speed<=9 && c.Travel==c.Z,"limită de viteză și rulaj");
    }
}
