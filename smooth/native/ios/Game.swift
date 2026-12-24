import SwiftUI
import WebKit

@main
struct RuneBridgeApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 7/255, green: 25/255, blue: 42/255).ignoresSafeArea()
                GameView()
            }.statusBar(hidden: true)
        }
    }
}

struct GameView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView()
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        if let game = Bundle.main.url(forResource: "RuneBridge", withExtension: "html") {
            view.loadFileURL(game, allowingReadAccessTo: game)
        } else {
            view.loadHTMLString("RuneBridge.html 파일을 찾을 수 없습니다.", baseURL: nil)
        }
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
