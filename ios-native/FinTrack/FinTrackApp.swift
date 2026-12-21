import Foundation
import SwiftUI

@main
struct FinTrackApp: App {
    var body: some Scene {
        WindowGroup { FinTrackNativeView() }
    }
}

private enum Currency: String, CaseIterable, Identifiable, Hashable {
    case mdl = "MDL", eur = "EUR"
    var id: String { rawValue }
}

private func money(_ minor: Int, _ currency: Currency = .mdl) -> String {
    let value = Decimal(minor) / 100
    return value.formatted(.currency(code: currency.rawValue).locale(Locale(identifier: "ro_MD")))
}

private struct Wallet: Identifiable {
    let currency: Currency
    let card: Int
    let cash: Int
    var id: Currency { currency }
    var total: Int { card + cash }
}

private struct Category: Identifiable {
    let id: String
    let title: String
    let percent: Int
    var balance: Int
}

private struct DemoEntry: Identifiable {
    let id: String
    let title: String
    let caption: String
    let amount: Int
}

private struct FinTrackNativeView: View {
    @State private var currency: Currency = .mdl
    @State private var source: Category?
    @State private var categories = [
        Category(id: "food", title: "Alimente", percent: 25, balance: 246000),
        Category(id: "home", title: "Locuință", percent: 25, balance: 358000),
        Category(id: "transport", title: "Transport", percent: 10, balance: 78000),
        Category(id: "leisure", title: "Distracții", percent: 10, balance: 92000),
        Category(id: "invest", title: "Investiții", percent: 15, balance: 173600),
        Category(id: "reserve", title: "Fond de urgență", percent: 10, balance: 114000),
        Category(id: "other", title: "Alte cheltuieli", percent: 5, balance: 41200)
    ]
    private let wallets = [
        Wallet(currency: .mdl, card: 1478000, cash: 364000),
        Wallet(currency: .eur, card: 84000, cash: 16000)
    ]
    private let entries = [
        DemoEntry(id: "a", title: "Cumpărături", caption: "Alimente · Card", amount: -28650),
        DemoEntry(id: "b", title: "Salariu", caption: "Venit · Card", amount: 1250000),
        DemoEntry(id: "c", title: "Transport", caption: "Transport · Numerar", amount: -1800)
    ]

    var body: some View {
        TabView {
            NavigationStack { home }
                .tabItem { Label("Panou", systemImage: "house") }
            NavigationStack { budgetList }
                .tabItem { Label("Bugete", systemImage: "wallet.bifold") }
            NavigationStack { activityList }
                .tabItem { Label("Tranzacții", systemImage: "list.bullet.rectangle") }
        }
        .tint(Color.indigo)
        .sheet(item: $source) { category in
            DemoMoveSheet(source: category, options: categories.filter { $0.id != category.id }) { splits in
                guard let from = categories.firstIndex(where: { $0.id == category.id }),
                      !splits.isEmpty, splits.keys.allSatisfy({ id in
                          id != category.id && categories.contains(where: { $0.id == id })
                      }), splits.values.allSatisfy({ $0 > 0 }) else { return }
                let total = splits.values.reduce(0, +)
                guard total <= categories[from].balance else { return }
                categories[from].balance -= total
                for i in categories.indices {
                    categories[i].balance += splits[categories[i].id] ?? 0
                }
            }
        }
    }

    private var home: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Demo nativ · date fictive")
                    .font(.footnote).foregroundStyle(.secondary)
                VStack(spacing: 12) {
                    TabView(selection: $currency) {
                        ForEach(wallets) { wallet in
                            VStack(spacing: 12) {
                                Text("Sold total").font(.subheadline)
                                Text(money(wallet.total, wallet.currency))
                                    .font(.system(.largeTitle, design: .rounded, weight: .semibold))
                                    .monospacedDigit().minimumScaleFactor(0.65).lineLimit(1)
                                HStack(spacing: 12) {
                                    walletTile("Card", icon: "creditcard", value: money(wallet.card, wallet.currency))
                                    walletTile("Numerar", icon: "banknote", value: money(wallet.cash, wallet.currency))
                                }
                            }
                            .padding(.horizontal, 14)
                            .tag(wallet.currency)
                        }
                    }
                    .tabViewStyle(.page(indexDisplayMode: .never))
                    .frame(height: 164)
                    Picker("Moneda soldului", selection: $currency) {
                        ForEach(Currency.allCases) { value in Text(value.rawValue).tag(value) }
                    }
                    .pickerStyle(.segmented)
                    .frame(maxWidth: 180)
                }
                .padding(.vertical, 12)
                .padding(.horizontal, 8)
                .foregroundStyle(.white)
                .background(.linearGradient(colors: [.indigo, Color(red: 0.13, green: 0.24, blue: 0.5)], startPoint: .topTrailing, endPoint: .bottomLeading), in: RoundedRectangle(cornerRadius: 25))
                Text("Activitate recentă").font(.headline)
                ForEach(entries) { entry in
                    HStack(spacing: 12) {
                        Image(systemName: entry.amount > 0 ? "arrow.down.left" : "arrow.up.right")
                            .frame(width: 28)
                            .accessibilityHidden(true)
                        VStack(alignment: .leading) {
                            Text(entry.title)
                            Text(entry.caption).font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Text(money(entry.amount)).monospacedDigit().font(.subheadline.weight(.semibold))
                    }
                    Divider()
                }
            }
            .padding(16)
        }
        .navigationTitle("FinTrack")
    }

    private func walletTile(_ title: String, icon: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Label(title, systemImage: icon).font(.caption)
            Text(value).font(.subheadline.weight(.semibold)).monospacedDigit().minimumScaleFactor(0.75).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(.white.opacity(0.14), in: RoundedRectangle(cornerRadius: 12))
    }

    private var budgetList: some View {
        List {
            Section {
                LabeledContent("Disponibil", value: money(categories.reduce(0) { $0 + $1.balance }))
            } footer: {
                Text("Demo. Glisează o categorie pentru «Mută» sau atinge rândul.")
            }
            Section("Categorii") {
                ForEach(categories) { category in
                    Button {
                        if category.balance > 0 { source = category }
                    } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(category.title).foregroundStyle(.primary)
                                Text("\(category.percent)% din venit").foregroundStyle(.secondary).font(.caption)
                            }
                            Spacer()
                            Text(money(category.balance)).foregroundStyle(.primary).monospacedDigit().font(.subheadline.weight(.semibold))
                        }
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        if category.balance > 0 {
                            Button { source = category } label: { Label("Mută", systemImage: "arrow.left.arrow.right") }
                                .tint(.indigo)
                        }
                    }
                }
            }
        }
        .navigationTitle("Bugete")
    }

    private var activityList: some View {
        List(entries) { entry in
            VStack(alignment: .leading, spacing: 4) {
                LabeledContent(entry.title, value: money(entry.amount))
                Text(entry.caption).font(.caption).foregroundStyle(.secondary)
            }
        }
        .navigationTitle("Tranzacții")
    }
}

private struct DemoMoveSheet: View {
    let source: Category
    let options: [Category]
    let confirm: ([String: Int]) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var amounts: [String: String] = [:]
    @State private var review = false

    private func parse(_ input: String) -> Int? {
        let clean = input.trimmingCharacters(in: .whitespacesAndNewlines)
        if clean.isEmpty { return 0 }
        let normalized = clean.replacingOccurrences(of: ",", with: ".")
        let parts = normalized.split(separator: ".", omittingEmptySubsequences: false)
        guard (1...2).contains(parts.count),
              (1...8).contains(parts[0].count),
              parts[0].allSatisfy({ "0123456789".contains($0) }),
              let major = Int(parts[0]) else { return nil }
        if parts.count == 1 { return major * 100 }
        let fraction = parts[1]
        guard (1...2).contains(fraction.count),
              fraction.allSatisfy({ "0123456789".contains($0) }),
              let minor = Int(fraction) else { return nil }
        return major * 100 + (fraction.count == 1 ? minor * 10 : minor)
    }

    private var splits: [String: Int] {
        var filtered: [String: Int] = [:]
        for category in options {
            if let value = parse(amounts[category.id] ?? ""), value > 0 {
                filtered[category.id] = value
            }
        }
        return filtered
    }
    private var total: Int { splits.values.reduce(0, +) }
    private var canReview: Bool {
        !splits.isEmpty && total <= source.balance && options.allSatisfy { parse(amounts[$0.id] ?? "") != nil }
    }

    private func inputText(_ minor: Int) -> String {
        "\(minor / 100),\(String(format: "%02d", minor % 100))"
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Din \(source.title)") {
                    LabeledContent("Disponibil · demo", value: money(source.balance))
                }
                if review {
                    Section("După mutare") {
                        LabeledContent(source.title, value: money(source.balance - total))
                        ForEach(options.filter { splits[$0.id] != nil }) { target in
                            LabeledContent(target.title, value: money(target.balance + (splits[target.id] ?? 0)))
                        }
                    }
                    Button("Confirmă mutarea demo") {
                        guard canReview else { return }
                        confirm(splits)
                        dismiss()
                    }
                    Button("Înapoi la sume") { review = false }
                } else {
                    if !options.isEmpty {
                        Button("Împarte tot egal") {
                            let share = source.balance / options.count
                            let extra = source.balance % options.count
                            amounts = Dictionary(uniqueKeysWithValues: options.enumerated().map { (index, target) in
                                (target.id, inputText(share + (index < extra ? 1 : 0)))
                            })
                        }
                    }
                    Section("Categorii destinație") {
                        ForEach(options) { target in
                            VStack(alignment: .leading) {
                                Text(target.title)
                                HStack {
                                    TextField("0,00 MDL", text: Binding(
                                        get: { amounts[target.id] ?? "" },
                                        set: { amounts[target.id] = $0 }
                                    ))
                                    .keyboardType(.decimalPad)
                                    .accessibilityLabel("Sumă pentru \(target.title)")
                                    Button("Tot aici") { amounts = [target.id: inputText(source.balance)] }
                                        .buttonStyle(.borderless)
                                }
                            }
                        }
                    }
                    if total > source.balance { Text("Suma depășește disponibilul.").foregroundStyle(.red) }
                    Button("Vezi repartizarea") { review = true }
                        .disabled(!canReview)
                }
            }
            .navigationTitle("Mută buget")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Închide") { dismiss() } } }
        }
    }
}
