# Hide Top Bar

SillyTavern의 상단 메뉴를 숨겨서 채팅 화면을 넓게 씁니다. 메뉴가 필요할 때는 화면 맨 위의 손잡이를 아래로 끌어 엽니다.

<p>
  <img src="docs/hidden.png" width="230" alt="메뉴를 숨긴 화면: 맨 위 가운데에 가는 손잡이만 보임">
  <img src="docs/pulling.png" width="230" alt="손잡이를 아래로 끄는 중: 메뉴가 손가락을 따라 내려옴">
  <img src="docs/open.png" width="230" alt="메뉴를 연 화면">
</p>

## 설치

SillyTavern의 **Extensions → Install extension**에 아래 주소를 넣습니다.

```
https://github.com/STLoft/Hide-Top-Bar
```

## 쓰는 법

- 설치하면 상단 메뉴가 숨고, 채팅창이 화면 맨 위까지 올라옵니다.
- 맨 위 가운데의 손잡이를 아래로 끌면 메뉴가 따라 내려옵니다. 손잡이를 그냥 눌러도 열립니다.
- 메뉴 아래의 손잡이를 위로 밀거나, 채팅을 누르면 다시 숨습니다.
- 메뉴에서 서랍(설정, 캐릭터 목록 등)을 연 동안에는 메뉴가 숨지 않습니다.
- 메뉴는 채팅 위에 덮여서 열리므로, 열고 닫을 때 채팅 화면이 밀리지 않습니다.

## 설정

<img src="docs/settings.png" width="380" alt="확장 설정의 Hide Top Bar 칸">

**Extensions** 화면의 **Hide Top Bar** 칸에서 정합니다.

| 항목 | 설명 |
|---|---|
| 상단 메뉴 숨기기 | 끄면 원래 화면으로 돌아갑니다. |
| 채팅을 누르면 메뉴 닫기 | 메뉴를 연 뒤 채팅을 누르면 다시 숨깁니다. |
| Chat Top Bar 줄도 같이 숨기기 | Chat Top Bar 확장이 있을 때, 메뉴를 숨긴 동안 그 줄도 숨깁니다. 메뉴를 열면 메뉴 아래에 같이 나옵니다. 기본은 꺼짐입니다. |
| 손잡이 진하기 | 손잡이 선의 진하기입니다. |
| 손잡이 길이 · 두께 | 보이는 선과 손가락으로 잡는 자리가 같이 바뀝니다. |

## 다른 확장과 함께 쓰기

- **Chat Top Bar**(공식 확장 Extension-TopInfoBar)가 있으면, 메뉴를 숨긴 동안 그 줄 어디서든 아래로 끌어도 메뉴가 열립니다. 그 줄의 버튼을 그냥 누르면 원래대로 동작합니다.
- **[Side Dock](https://github.com/STLoft/Side-Dock)**은 메뉴를 숨겨 두면 화면 맨 위부터 씁니다.

## 다른 확장에서 열고 닫기

```js
HideTopBar.open();
HideTopBar.close();
HideTopBar.toggle();
```

예시 화면의 테마는 BooksOriginal입니다.
