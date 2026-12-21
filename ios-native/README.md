# FinTrack pentru iPhone: prototip SwiftUI

Aplicație nativă iOS (SwiftUI), nu WebView, Safari sau PWA. Are panou cu swipe între MDL și EUR, bugete cu acțiune nativă de swipe, confirmare de transfer și istoric demonstrativ. Folosește exclusiv date fictive. Transferul demonstrativ trăiește doar în memoria sesiunii; nu accesează backend-ul.

## Compilare pe Mac
- Xcode cu SDK iOS și [XcodeGen](https://github.com/yonaskolb/XcodeGen).
- Din acest director: `xcodegen generate`, apoi deschide `FinTrackNative.xcodeproj` în Xcode.
- Rulează pe simulator. Pentru iPhone, alege echipa de semnare și un bundle ID înregistrat; pentru TestFlight creează înregistrarea în App Store Connect și distribuie arhiva semnată. Directorul nu include acreditări sau fișiere de semnare.

## Înainte de lansarea reală
Conectarea prin SDK-ul Supabase cu o cheie publicabilă (nu service role), maparea datelor aceluiași profil, conectarea transferurilor la RPC-ul existent, formularele pentru tranzacții și verificarea pe un iPhone. Nu s-a efectuat o compilare Xcode în acest workspace Linux.
