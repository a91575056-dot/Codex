using System;
using System.Collections.Generic;

namespace Miez.Core
{
    /// <summary>Explicit commands plus a fixed 100 ms clock. No frame, audio, or Unity dependencies.</summary>
    public sealed partial class Economy
    {
        const int DayTicks = 1800;
        static readonly string[] Products = { "Pâine cu maia", "Croissant", "Brioșă", "Baghetă", "Pain au chocolat", "Brownie" };
        static readonly string[] Actions = { "mix", "bake", "serve" };
        static readonly int[] BasePrice = { 10, 13, 12, 8, 17, 18 };
        static readonly int[] Staples = { 0, 3, 1, 0, 1, 2, 4, 5 };
        static readonly int[] Rival = { 1, 3, 0, 5, 2, 4 };
        static readonly int[] BakeryWeek = { 100, 75, 115, 85, 110, 78, 83 };
        static readonly int[] CafeWeek = { 100, 85, 120, 76, 118, 73, 64 };
        static readonly int[,] Recipes = {
            {2,0,0,0}, {1,2,0,0}, {1,1,1,0}, {1,0,0,0}, {1,2,0,1}, {1,1,2,2}
        };
        static readonly double[,] Seconds = {
            {2.4,3.6}, {3.4,2.8}, {2.6,3.2}, {1.9,3.0}, {3.5,3.2}, {3.1,4.2}
        };
        static readonly int[] Costs = {14,26,56};
        static readonly int[,] Packs = { {16,0,0,0}, {0,10,8,4}, {24,16,12,10} };
        static readonly int[] Upgrades = {55,105,185};

        sealed class Order
        {
            public int Id, Item, Price, Left, Initial;
            public Order(int id, int item, int price, int patience)
            {
                Id = id; Item = item; Price = price; Left = Initial = patience;
            }
        }

        sealed class Operation
        {
            public int Station = -1, Item, Duration, Left, Reservation, Completed;
            public string Name { get { return Station < 0 ? "" : Actions[Station]; } }
        }

        // Lessons are stable action/product pairs, never references to a target or scene.
        readonly List<int> demo = new List<int>(6);
        readonly List<int> trained = new List<int>(6);
        readonly List<Order> customers = new List<Order>(4) { new Order(1, 0, 10, 1300) };
        readonly List<Order> cups = new List<Order>(3);
        readonly Operation player = new Operation(), worker = new Operation();
        readonly int[] ingredients = {24,16,12,10};
        readonly int[] dough = new int[6], stock = new int[6], level = new int[3];
        readonly int[] prices = (int[])BasePrice.Clone();

        int ticks, serial = 1, nextArrival = 150, offerLeft = DayTicks;
        int campaign, service, nextCup, cafePayroll, rentAccrued, payroll, fatigue, cursor;
        uint seed = 1679, cafeSeed = 9127;
        double fraction;
        bool repeat, all;
        readonly bool legacy;

        public Economy() : this(false) { }
        private Economy(bool v5) { legacy = v5; }

        // Isolated reference mode for the dual-runtime compatibility runner.
        public static Economy ReferenceV5() { return new Economy(true); }

        int contestDay, contestStart;
        public int SupplierRoute { get; private set; } = -1;
        public int CoopCost { get { return SupplierRoute < 0 ? 180 : 50; } }
        public int ContestVenue { get; private set; } = -1;
        public int ContestTarget { get; private set; }
        public int ContestWins { get; private set; }
        public int ContestMisses { get; private set; }
        public int ContestScore
        {
            get { return ContestVenue < 0 || Day < contestDay ? 0 : (ContestVenue == 0 ? Sold : Coffees) - contestStart; }
        }
        public int ContestReward { get { return 70 + 10 * Math.Min(3, ContestWins / 3); } }

        void Settle()
        {
            if (ContestVenue < 0) return;
            if (Day == contestDay)
            {
                contestStart = ContestVenue == 0 ? Sold : Coffees;
                return;
            }
            if (ContestScore >= ContestTarget) { Cash += ContestReward; ContestWins++; }
            else ContestMisses++;
            ContestVenue = -1;
            contestDay = contestStart = ContestTarget = 0;
        }

        public int Cash { get; private set; } = 120;
        public int Sold { get; private set; }
        public int Lost { get; private set; }
        public int Reputation { get; private set; } = 50;
        public int Beans { get; private set; }
        public int Coffees { get; private set; }
        public int CoffeeLost { get; private set; }
        public int CoffeePrice { get; private set; } = 9;
        public int Borrowed { get; private set; }
        public int Bank { get; private set; }
        public int Interest { get; private set; }
        public int Demand { get { return customers.Count; } }
        public int CoffeeQueue { get { return cups.Count; } }
        public int Flour { get { return ingredients[0]; } }
        public int Dough { get { return dough[Product]; } }
        public int Bread { get { return stock[Product]; } }
        public int Stock(int i) { return stock[i]; }
        public int DoughFor(int i) { return dough[i]; }
        public int Ingredient(int i) { return ingredients[i]; }
        public int Day { get { return ticks / DayTicks + 1; } }
        public int BakeryCost { get { return legacy ? 420 : 1350; } }
        public int CafeCost { get { return legacy ? 480 : 1750; } }
        public int BakeryDemandPercent { get { return legacy ? 100 : BakeryWeek[(Day-1)%7]; } }
        public int CafeDemandPercent { get { return legacy ? 100 : CafeWeek[(Day-1)%7]; } }
        public int RivalProduct { get { return Rival[(Day-1)%6]; } }
        public int RivalPrice { get { return BasePrice[RivalProduct] - 1 - (Day-1)%2; } }
        public int DemoCount { get { return demo.Count; } }
        public bool Hired { get; private set; }
        public bool Trained { get { return repeat; } }
        public bool CafeOpen { get; private set; }
        public bool Barista { get; private set; }
        public bool BakeryOwned { get; private set; }
        public bool CafeOwned { get; private set; }
        public bool AutoSupply { get; private set; }
        public string Message { get; private set; } = "";
        public string Job { get { return player.Name; } }
        public string WorkerJob { get { return worker.Name; } }
        public int WorkerProduct { get { return worker.Item; } }
        public int Product
        {
            get
            {
                if (player.Left != 0) return player.Item;
                int next = Next(false);
                return next >= 0 ? next % 6 : customers.Count == 0 ? 0 : customers[0].Item;
            }
        }
        public string ProductName { get { return Products[Product]; } }
        public string SuggestedAction
        {
            get { int next = Next(false); return next < 0 ? "" : Actions[next / 6]; }
        }
        public float Progress { get { return player.Left == 0 ? 0f : 1f - (float)player.Left / player.Duration; } }

        bool Reply(bool success, string message)
        {
            Message = message;
            return success;
        }
        bool Refuse(string reason = "Fonduri insuficiente.") { return Reply(false, reason); }

        public bool Act(string action, int value = 0)
        {
            int station = Array.IndexOf(Actions, action);
            if (station >= 0)
            {
                if (value < 0 || value > 6) return Refuse("Produs necunoscut.");
                int item = value == 0 ? Product : value - 1;
                if (!Start(player, station, item))
                    return Refuse("Verifică postul, ingredientele și comanda.");
                return Reply(true, Products[item]);
            }

            switch (action)
            {
                case "contest":
                case "coop":
                    if (legacy || value < 0 || value > 1 || (value == 1 && !CafeOpen))
                        return Refuse("Verifică afacerea aleasă.");
                    if (action == "contest")
                    {
                        if (ContestVenue >= 0) return Refuse("Ai rezervat deja un stand.");
                        if (Cash < 25) return Refuse();
                        Cash -= 25;
                        ContestVenue = value;
                        ContestTarget = (value == 0 ? 11 : 9) + Math.Min(3, ContestWins / 3);
                        contestDay = Day + 1;
                    }
                    else
                    {
                        if (SupplierRoute == value) return Refuse("Rută deja activă.");
                        if (Cash < CoopCost) return Refuse();
                        Cash -= CoopCost;
                        SupplierRoute = value;
                    }
                    break;
                case "buy":
                    if (value < 0 || value >= 3) return Refuse("Furnizor necunoscut.");
                    if (Cash < Costs[value] && !(value == 0 && Flour < 2)) return Refuse();
                    Supply(value, 0);
                    break;
                case "own":
                    if (BakeryOwned || !Hired) return Refuse("Ai nevoie de un angajat și de o brutărie în chirie.");
                    if (Cash < BakeryCost) return Refuse();
                    Cash -= BakeryCost;
                    BakeryOwned = true;
                    break;
                case "hire":
                    if (Hired) return Refuse("Mira lucrează deja aici.");
                    if (Cash < 25) return Refuse();
                    Cash -= 25;
                    Hired = true;
                    break;
                case "train":
                    if (!Hired || worker.Left != 0 || demo.Count == 0)
                        return Refuse("Arată o operație și alege un angajat liber.");
                    trained.Clear();
                    trained.AddRange(demo);
                    cursor = 0;
                    repeat = true;
                    all = false;
                    break;
                case "all":
                    if (!Hired || worker.Left != 0) return Refuse("Angajat indisponibil.");
                    all = true;
                    repeat = false;
                    cursor = 0;
                    break;
                case "clear": demo.Clear(); break;
                case "leaseCafe":
                case "buyCafe":
                    bool buy = action == "buyCafe";
                    if (CafeOwned || (!buy && CafeOpen)) return Refuse("Spațiu deja ocupat.");
                    int cost = buy ? CafeCost : 65;
                    if (Cash < cost) return Refuse();
                    Cash -= cost;
                    if (!CafeOpen)
                    {
                        Beans = 8;
                        nextCup = ticks + 120;
                        cups.Add(new Order(0,0,9,ticks + 450));
                    }
                    CafeOpen = true;
                    CafeOwned = buy;
                    break;
                case "coffee":
                    if (player.Left != 0 || !ServeCup()) return Refuse("Verifică postul, coada și stocul.");
                    break;
                case "beans":
                    if (!CafeOpen) return Refuse("Deschide cafeneaua.");
                    if (Cash < 20) return Refuse();
                    Cash -= 20;
                    Beans += 10;
                    break;
                case "barista":
                    if (!CafeOpen) return Refuse("Deschide cafeneaua.");
                    Barista = !Barista;
                    service = 0;
                    break;
                case "coffeePrice":
                    if (!CafeOpen || value < 1 || value > 30) return Refuse("Verifică prețul și cafeneaua.");
                    CoffeePrice = value;
                    break;
                case "price":
                    if (value < 1 || value > 50) return Refuse("Alege un preț între 1 și 50.");
                    prices[Product] = value;
                    break;
                case "deposit":
                case "withdraw":
                case "borrow":
                case "repay":
                    if (value != 10 && value != 50 && value != 100) return Refuse("Alege 10, 50 sau 100 lei.");
                    if (action == "borrow")
                    {
                        if (Borrowed + value > 400) return Refuse("Limita de credit este 400 lei.");
                        Borrowed += value; Cash += value;
                    }
                    else if (action == "repay")
                    {
                        if (value > Cash || value > Borrowed) return Refuse();
                        Borrowed -= value; Cash -= value;
                    }
                    else if (action == "deposit")
                    {
                        if (value > Cash) return Refuse();
                        Cash -= value; Bank += value;
                    }
                    else
                    {
                        if (value > Bank) return Refuse();
                        Bank -= value; Cash += value;
                    }
                    break;
                case "campaign":
                    if (campaign > 0) return Refuse("Campanie activă.");
                    if (Cash < 24) return Refuse();
                    Cash -= 24;
                    campaign = DayTicks;
                    break;
                case "autoSupply": AutoSupply = !AutoSupply; break;
                case "upgrade":
                    if (value < 0 || value > 2 || level[value] >= 3) return Refuse("Verifică nivelul postului.");
                    int price = Upgrades[level[value]];
                    if (Cash < price) return Refuse();
                    Cash -= price;
                    level[value]++;
                    break;
                default: return Refuse("Comandă necunoscută.");
            }
            return Reply(true, "Operație efectuată.");
        }

        void Supply(int index, int extra)
        {
            Cash -= Costs[index] + extra;
            for (int i = 0; i < 4; i++) ingredients[i] += Packs[index,i];
        }

        int Needed(int item)
        {
            int count = -stock[item];
            foreach (var client in customers)
                if (client.Item == item && client.Id != player.Reservation && client.Id != worker.Reservation) count++;
            if (player.Item == item && player.Station >= 0 && player.Station < 2) count--;
            if (worker.Item == item && worker.Station >= 0 && worker.Station < 2) count--;
            return count;
        }

        bool Can(int station, int item)
        {
            if (player.Station == station || worker.Station == station) return false;
            if (station == 0)
            {
                for (int i = 0; i < 4; i++) if (ingredients[i] < Recipes[item,i]) return false;
                return true;
            }
            if (station == 1) return dough[item] > 0;
            if (stock[item] == 0) return false;
            foreach (var client in customers) if (client.Item == item) return true;
            return false;
        }

        int Next(bool employee)
        {
            if (employee ? !Hired || worker.Left != 0 : player.Left != 0) return -1;
            if (employee && repeat)
            {
                int code = trained[cursor], item = code % 6;
                if (code < 6 && Needed(item) < dough[item]) return -1;
                return Can(code / 6, item) ? code : -1;
            }
            if (!employee || all)
                foreach (var client in customers) if (Can(2,client.Item)) return 12 + client.Item;
            foreach (var client in customers)
            {
                int item = client.Item, need = Needed(item);
                if (need <= 0) continue;
                if (Can(1,item)) return 6 + item;
                if (need > dough[item] && Can(0,item)) return item;
            }
            return -1;
        }

        bool Start(Operation job, int station, int item)
        {
            if (job.Left != 0 || !Can(station,item)) return false;
            int skill = Math.Min(9, job.Completed / 7);
            double pace = job == worker ? 1 - fatigue / 100.0 * .0035 : 1;
            double basic = station == 2 ? 1.65 : Seconds[item,station];
            job.Left = job.Duration = Round(basic / ((1 + level[station] * .22 + skill * .045) * pace) * 10);
            job.Station = station;
            job.Item = item;
            if (station == 0) for (int i = 0; i < 4; i++) ingredients[i] -= Recipes[item,i];
            if (station == 1) { dough[item]--; Cash--; }
            if (station == 2)
            {
                stock[item]--;
                foreach (var client in customers)
                    if (client.Item == item) { job.Reservation = client.Id; break; }
            }
            return true;
        }

        void Finish(Operation job)
        {
            if (job.Station == 0) dough[job.Item]++;
            if (job.Station == 1) stock[job.Item]++;
            if (job.Station == 2)
            {
                for (int i = 0; i < customers.Count; i++)
                    if (customers[i].Id == job.Reservation)
                    {
                        var client = customers[i];
                        Cash += client.Price;
                        Sold++;
                        Rate(client.Left * 2 > client.Initial ? 2 : 1);
                        customers.RemoveAt(i);
                        break;
                    }
            }
            job.Completed++;
            if (job == player)
            {
                if (demo.Count == 6) demo.RemoveAt(0);
                demo.Add(job.Station * 6 + job.Item);
            }
            else if (repeat) cursor = (cursor + 1) % trained.Count;
            job.Station = -1;
            job.Reservation = job.Duration = 0;
        }

        static int Round(double n) { return (int)Math.Floor(n + .5); }
        static double Random(ref uint state)
        {
            state = unchecked(state * 1664525u + 1013904223u);
            return state / 4294967296.0;
        }
        void Rate(int delta) { Reputation = Math.Max(0, Math.Min(100, Reputation + delta)); }

        void Arrival()
        {
            if (Demand < 4)
            {
                int item = Staples[(int)(Random(ref seed) * 8)], price = prices[item];
                int penalty = item == RivalProduct && price > RivalPrice ? 2 : 0;
                int ceiling = Round(BasePrice[item] * (.89 + Reputation * .0025 + Random(ref seed) * .44)) - penalty;
                if (price <= ceiling)
                    customers.Add(new Order(++serial,item,price,10 * (65 + (int)(Random(ref seed) * 36))));
                else
                {
                    Lost++;
                    if (price > BasePrice[item] * 1.65) Rate(-1);
                }
            }
            double phase = (ticks % DayTicks) / (double)DayTicks;
            double interval = phase < .35 ? 13 : phase < .72 ? 18 : 15;
            double frequency = (campaign > 0 ? 1.4 : 1) * (BakeryDemandPercent / 100.0);
            nextArrival = ticks + Round((interval + Random(ref seed) * 4 - Reputation * .065) / frequency * 10);
        }

        bool ServeCup()
        {
            if (!CafeOpen || cups.Count == 0 || Beans < 1) return false;
            Cash += cups[0].Price - 1;
            cups.RemoveAt(0);
            service = 0;
            Beans--;
            Coffees++;
            if (Coffees % 4 == 0) Rate(1);
            return true;
        }

        void Accrue(ref int balance, int daily)
        {
            balance += daily;
            if (balance >= DayTicks) { balance -= DayTicks; Cash--; }
        }

        void CafePulse()
        {
            if (!CafeOpen) return;
            if (!CafeOwned) Accrue(ref rentAccrued,12);
            if (Barista)
            {
                Accrue(ref cafePayroll,18);
                if (cups.Count > 0 && Beans > 0 && ++service == 30) ServeCup();
            }
            while (cups.Count > 0 && cups[0].Left <= ticks)
            {
                cups.RemoveAt(0); CoffeeLost++; service = 0; Rate(-1);
            }
            if (ticks < nextCup) return;
            bool morning = ticks % DayTicks < 450;
            int budget = Round(7 + Reputation * .035 + Random(ref cafeSeed) * 4 + (morning ? 1 : 0));
            if (cups.Count < 3 && CoffeePrice <= budget)
                cups.Add(new Order(0,0,CoffeePrice,ticks + 450));
            else CoffeeLost++;
            int interval = morning ? 11 : ticks % DayTicks < 1050 ? 15 : 22;
            nextCup = ticks + Round((interval + Random(ref cafeSeed) * 3) * (campaign > 0 ? .72 : 1) / (CafeDemandPercent / 100.0) * 10);
        }

        void Pulse()
        {
            int action = Next(true);
            if (action >= 0) Start(worker,action/6,action%6);
            if (player.Left > 0 && --player.Left == 0) Finish(player);
            if (Hired)
            {
                fatigue = Math.Min(10000, fatigue + (worker.Left > 0 ? 7 : 3));
                Accrue(ref payroll,16);
            }
            if (worker.Left > 0 && --worker.Left == 0) Finish(worker);
            ticks++;
            CafePulse();
            for (int i = customers.Count - 1; i >= 0; i--)
            {
                var c = customers[i];
                if (c.Id == player.Reservation || c.Id == worker.Reservation) continue;
                if (--c.Left <= 0) { customers.RemoveAt(i); Lost++; Rate(-2); }
            }
            // Even an unsigned offer consumes one draw from the bakery PRNG in V5.
            if (--offerLeft == 0) { Random(ref seed); offerLeft = DayTicks; }
            bool settlement = ticks % DayTicks == 0;
            if (settlement) Cash -= BakeryOwned ? 4 : 22;
            if (ticks >= nextArrival) Arrival();
            if (settlement)
            {
                int due = (Borrowed * 3 + 99) / 100;
                Cash -= due;
                Interest += due;
            }
            if (campaign > 0) campaign--;
            if (!AutoSupply) return;
            int surcharge = legacy ? 0 : SupplierRoute == 0 ? -8 : 6;
            foreach (int n in ingredients)
                if (n < 2 && Cash >= Costs[2] + surcharge) { Supply(2,surcharge); break; }
            int restock = legacy ? 20 : SupplierRoute == 1 ? 17 : 23;
            if (CafeOpen && Beans < 2 && Cash >= restock) { Cash -= restock; Beans += 10; }
        }

        public void Advance(double seconds)
        {
            if (double.IsNaN(seconds) || seconds <= 0 || seconds > 86400) return;
            double elapsed = fraction + seconds;
            int steps = (int)Math.Floor(elapsed * 10 + 1e-7);
            fraction = Math.Max(0, Math.Floor((elapsed - steps / 10.0) * 1e10 + .5) / 1e10);
            if (steps > 0 && fraction < 1e-9) fraction = 0;
            for (int n = 0; n < steps; n++) Pulse();
        }
    }
}
