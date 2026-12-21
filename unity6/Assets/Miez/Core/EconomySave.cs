using System;
using System.IO;

namespace Miez.Core
{
    public sealed partial class Economy
    {
        // Fixed-width little endian payload. All bounds checked before returning a candidate.
        // Includes pending tasks, per-employee tuition, accrued wages and both PRNG streams.
        // The checksum detects accidental corruption only. No untrusted object deserialization.
        const string Prefix = "MIEZ6.1:";
        const int Limit = 100000000;
        static uint Checksum(byte[] data, int length)
        {
            uint hash = 2166136261;
            for (int i = 0; i < length; i++) hash = unchecked((hash ^ data[i]) * 16777619u);
            return hash;
        }

        static void WriteOrder(BinaryWriter writer, Order order)
        {
            writer.Write(order.Id); writer.Write(order.Item); writer.Write(order.Price);
            writer.Write(order.Left); writer.Write(order.Initial);
        }

        static void WriteTask(BinaryWriter writer, Operation task)
        {
            writer.Write(task.Station); writer.Write(task.Left == 0 ? 0 : task.Item);
            writer.Write(task.Duration); writer.Write(task.Left);
            writer.Write(task.Reservation); writer.Write(task.Completed);
        }

        public string Save()
        {
            using (var ms = new MemoryStream())
            using (var w = new BinaryWriter(ms))
            {
                w.Write(legacy);
                w.Write(ticks); w.Write((int)Math.Round(fraction * 1e10));
                w.Write(seed); w.Write(cafeSeed); w.Write(serial); w.Write(nextArrival);
                w.Write(offerLeft); w.Write(campaign);
                w.Write(Cash); w.Write(Sold); w.Write(Reputation); w.Write(Lost);
                w.Write(Borrowed); w.Write(Bank); w.Write(Interest);
                w.Write(Beans); w.Write(Coffees); w.Write(CoffeeLost); w.Write(CoffeePrice);
                w.Write(nextCup); w.Write(service); w.Write(rentAccrued); w.Write(cafePayroll);
                w.Write(payroll); w.Write(fatigue); w.Write(cursor);
                w.Write(SupplierRoute); w.Write(ContestVenue); w.Write(ContestTarget);
                w.Write(contestDay); w.Write(contestStart); w.Write(ContestWins); w.Write(ContestMisses);
                w.Write(Hired); w.Write(repeat); w.Write(all); w.Write(CafeOpen);
                w.Write(Barista); w.Write(BakeryOwned); w.Write(CafeOwned); w.Write(AutoSupply);
                foreach (var list in new [] { ingredients, dough, stock, prices, level })
                    foreach (int entry in list) w.Write(entry);
                foreach (var list in new [] { demo, trained })
                {
                    w.Write(list.Count);
                    foreach (int entry in list) w.Write(entry);
                }
                foreach (var list in new [] { customers, cups })
                {
                    w.Write(list.Count);
                    foreach (var order in list) WriteOrder(w, order);
                }
                WriteTask(w, player);
                WriteTask(w, worker);
                w.Write(Checksum(ms.GetBuffer(), (int)ms.Position));
                return Prefix + Convert.ToBase64String(ms.ToArray());
            }
        }

        static void Require(bool condition)
        {
            if (!condition) throw new InvalidDataException("Salvare incompatibilă.");
        }

        static int Read(BinaryReader r, int min = 0, int max = Limit)
        {
            int value = r.ReadInt32();
            Require(value >= min && value <= max);
            return value;
        }

        static bool Flag(BinaryReader r)
        {
            int value = r.ReadByte();
            Require(value < 2);
            return value != 0;
        }

        void ReadTask(BinaryReader r, Operation task)
        {
            task.Station = Read(r,-1,2); task.Item = Read(r,0,5);
            task.Duration = Read(r,0,100); task.Left = Read(r,0,task.Duration);
            task.Reservation = Read(r,0,serial); task.Completed = Read(r);
            Require((task.Station < 0) == (task.Left == 0));
            Require((task.Station < 0) == (task.Duration == 0));
            Require((task.Station == 2) == (task.Reservation > 0));
            if (task.Station == 2)
                Require(customers.Exists(c => c.Id == task.Reservation && c.Item == task.Item));
        }

        void Restore(BinaryReader r)
        {
            ticks = Read(r,0,2000000000);
            fraction = Read(r,0,999999999) / 1e10;
            seed = r.ReadUInt32(); cafeSeed = r.ReadUInt32();
            serial = Read(r,1); nextArrival = Read(r,ticks+1,ticks+1000);
            offerLeft = Read(r,1,DayTicks); campaign = Read(r,0,DayTicks);
            Cash = Read(r,-Limit); Sold = Read(r); Reputation = Read(r,0,100); Lost = Read(r);
            Borrowed = Read(r,0,400); Bank = Read(r); Interest = Read(r);
            Require(Borrowed % 10 == 0 && Bank % 10 == 0);
            Beans = Read(r); Coffees = Read(r); CoffeeLost = Read(r); CoffeePrice = Read(r,1,30);
            nextCup = Read(r,0,ticks+1000); service = Read(r,0,29);
            rentAccrued = Read(r,0,DayTicks-1); cafePayroll = Read(r,0,DayTicks-1);
            payroll = Read(r,0,DayTicks-1); fatigue = Read(r,0,10000); cursor = Read(r,0,5);
            SupplierRoute = Read(r,-1,1); ContestVenue = Read(r,-1,1); ContestTarget = Read(r,0,14);
            contestDay = Read(r,0,Day+1); contestStart = Read(r); ContestWins = Read(r); ContestMisses = Read(r);
            Hired = Flag(r); repeat = Flag(r); all = Flag(r); CafeOpen = Flag(r);
            Barista = Flag(r); BakeryOwned = Flag(r); CafeOwned = Flag(r); AutoSupply = Flag(r);
            foreach (var list in new [] { ingredients, dough, stock, prices, level })
                for (int i = 0; i < list.Length; i++)
                    list[i] = list == prices ? Read(r,1,50) : list == level ? Read(r,0,3) : Read(r);
            foreach (var list in new [] { demo, trained })
                for (int count = Read(r,0,6); count > 0; count--) list.Add(Read(r,0,17));
            customers.Clear();
            int previousId = 0;
            for (int count = Read(r,0,4); count > 0; count--)
            {
                int id = Read(r,previousId+1,serial), product = Read(r,0,5), price = Read(r,1,50);
                int left = Read(r,1,1300), initial = Read(r,left,1300);
                customers.Add(new Order(id,product,price,initial) { Left = left });
                previousId = id;
            }
            for (int count = Read(r,0,3); count > 0; count--)
            {
                Read(r,0,0); Read(r,0,0);
                int price = Read(r,1,30), expires = Read(r,ticks+1,ticks+450);
                Read(r,expires,expires);
                cups.Add(new Order(0,0,price,expires));
            }
            ReadTask(r,player); ReadTask(r,worker);
            Require(player.Station == -1 || worker.Station != player.Station);
            Require(!repeat || (Hired && !all && cursor < trained.Count));
            Require(!all || Hired);
            Require(Hired || worker.Station == -1);
            Require(CafeOpen ? nextCup > ticks : nextCup == 0 && !Barista && !CafeOwned && cups.Count == 0 && Beans == 0);
            Require(service == 0 || Barista && Beans > 0 && cups.Count > 0);
            Require(!legacy || (SupplierRoute < 0 && ContestVenue < 0));
            Require(CafeOpen || SupplierRoute != 1 && ContestVenue != 1);
            if (ContestVenue == -1) Require(ContestTarget == 0 && contestDay == 0 && contestStart == 0);
            else
            {
                Require(contestDay >= Day && contestStart <= (ContestVenue == 0 ? Sold : Coffees));
                Require(ContestTarget == (ContestVenue == 0 ? 11 : 9) + Math.Min(3,ContestWins / 3));
            }
        }

        public static bool TryLoad(string raw, out Economy game)
        {
            game = null;
            if (string.IsNullOrEmpty(raw) || raw.Length > 4096 ||
                !raw.StartsWith(Prefix, StringComparison.Ordinal)) return false;
            try
            {
                var data = Convert.FromBase64String(raw.Substring(Prefix.Length));
                if (data.Length < 5) return false;
                using (var ms = new MemoryStream(data))
                using (var r = new BinaryReader(ms))
                {
                    ms.Position = data.Length - 4;
                    if (Checksum(data, data.Length - 4) != r.ReadUInt32()) return false;
                    ms.Position = 0;
                    var candidate = new Economy(Flag(r));
                    candidate.Restore(r);
                    if (ms.Position != data.Length - 4) return false;
                    game = candidate;
                    return true;
                }
            }
            catch (FormatException) { return false; }
            catch (EndOfStreamException) { return false; }
            catch (InvalidDataException) { return false; }
        }
    }
}
