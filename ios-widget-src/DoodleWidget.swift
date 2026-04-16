// DoodleWidget.swift
// Add this file as a Widget Extension target in Xcode (see SETUP.md Step 5)
// App Group: group.com.doodleapp.shared

import WidgetKit
import SwiftUI

struct DrawingEntry: TimelineEntry {
    let date: Date
    let imageData: Data?
}

struct DrawingProvider: TimelineProvider {
    private let groupID = "group.com.doodleapp.shared"

    func placeholder(in context: Context) -> DrawingEntry {
        DrawingEntry(date: Date(), imageData: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (DrawingEntry) -> Void) {
        completion(DrawingEntry(date: Date(), imageData: loadImageData()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DrawingEntry>) -> Void) {
        let entry = DrawingEntry(date: Date(), imageData: loadImageData())
        // .never = only update when the app calls WidgetCenter.reloadAllTimelines()
        completion(Timeline(entries: [entry], policy: .never))
    }

    private func loadImageData() -> Data? {
        UserDefaults(suiteName: groupID)?.data(forKey: "latestDrawing")
    }
}

struct DoodleWidgetEntryView: View {
    var entry: DrawingProvider.Entry

    var body: some View {
        ZStack {
            Color(red: 1.0, green: 0.99, blue: 0.976) // #FFFDF9
            if let data = entry.imageData, let uiImage = UIImage(data: data) {
                Image(uiImage: uiImage)
                    .resizable()
                    .scaledToFit()
                    .padding(10)
            } else {
                VStack(spacing: 4) {
                    Text("💌")
                        .font(.system(size: 28))
                    Text("Waiting for\na doodle…")
                        .font(.system(size: 12, weight: .medium))
                        .multilineTextAlignment(.center)
                        .foregroundColor(Color(red: 0.61, green: 0.55, blue: 0.51))
                }
            }
        }
        .containerBackground(Color(red: 1.0, green: 0.99, blue: 0.976), for: .widget)
    }
}

@main
struct DoodleWidget: Widget {
    let kind = "DoodleWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DrawingProvider()) { entry in
            DoodleWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("Doodle")
        .description("Latest doodle from your partner.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
