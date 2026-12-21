using System;
using Miez.Core;
class Parity {
    static void Main() {
        var game = Economy.ReferenceV5();
        foreach (string action in new[]{"mix","bake","serve"}) {
            if (!game.Act(action)) throw new Exception(action);
            game.Advance(5);
        }
        Console.WriteLine($"{game.Cash} {game.Sold} {game.Flour}");
        Economy copy;
        if (game.Cash != 129 || game.Sold != 1 || game.Flour != 22 ||
            !Economy.TryLoad(game.Save(),out copy) || copy.Save()!=game.Save())
            throw new Exception("V5 snapshot");
        if (!copy.Act("hire",1) || !game.Act("hire",1) || copy.Save()!=game.Save())
            throw new Exception("resume");
    }
}
