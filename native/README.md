# 룬브릿지 모바일 테스트 빌드

두 앱은 프로젝트 루트의 단일 파일 RuneBridge.html을 앱 내부에서 실행합니다. 최신 버전의 Android System WebView 또는 iOS 16 이상의 WKWebView가 필요합니다. 오프라인 대전용으로 구성했습니다. Android는 네트워크 권한이 없고 인터넷 요청을 차단합니다. 온라인 대전은 웹 서버 버전을 사용하세요.

## Android

Ubuntu 22.04 x86_64, JDK 17, zip/unzip, p7zip-full 환경에서 프로젝트 루트 기준으로 실행합니다. 최초 도구 준비는 다음 명령을 사용합니다.

```bash
export RUNE_TOOLS="$(mktemp -d)"
(
  cd "$RUNE_TOOLS" || exit 1
  apt-get download android-liblog android-libbase android-libunwind android-libbacktrace android-libcutils android-libutils android-libziparchive android-libandroidfw android-libaapt libandroid-23-java android-sdk-platform-23 libapksig-java apksigner dalvik-exchange libprotobuf-lite23 libzopfli1 aapt zipalign
  for f in *.deb; do dpkg-deb -x "$f" .; done
)
bash native/build.sh
```

빌드 결과는 native/RuneBridge-debug.apk입니다. 서명 검증과 HTML 바이트 비교를 자동 실행합니다. Android 8 이상을 대상으로 하며 최근 WebView로 업데이트한 기기에서 테스트하세요. 매 빌드마다 임시 서명 키가 달라서 이전 테스트 앱 위에 업데이트할 수 없습니다. 기존 앱 삭제 시 로컬 데이터가 사라집니다. 스토어 배포 전 공식 SDK 기반 빌드, 출시용 서명 키, 최신 대상 API 검토, 실기기 검증이 필요합니다.

## iOS

프로젝트 디렉터리 구조를 유지한 채 Mac에서 native/ios/RuneBridge.xcodeproj를 열고 iPhone 시뮬레이터에서 실행합니다. 아래는 서명 없이 컴파일하는 명령입니다.

```bash
xcodebuild -project native/ios/RuneBridge.xcodeproj -target RuneBridge -configuration Debug -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO build
```

실기기 배포에는 고유한 번들 ID와 개발팀 서명 설정이 필요합니다. Linux 작업 환경에서는 Xcode 빌드와 실기기 검증을 수행하지 않았습니다. 앱 아이콘 카탈로그와 배포 서명, 스토어 심사 준비는 별도입니다.
