# PROJECT: DOOMSDAY — S.H.I.E.L.D. DATABASE

映画『Avengers: Doomsday』の非公式ファンメイド予習サイト。
HTML / CSS / Vanilla JS / JSON のみで動作し、GitHub Pages にそのまま置けます。

## 動作確認（ローカル）

JSONを `fetch` で読み込むため、`index.html` をダブルクリック（file://）で開くとデータが表示されません。必ずローカルサーバー経由で開いてください。

```bash
cd doomsday-guide
python -m http.server 8000
# → ブラウザで http://localhost:8000/ を開く
```

VS Code の「Live Server」拡張でも可。

### チェックリスト
- [ ] トップのカウントダウン・統計（人数/年表件数/用語数）が表示される
- [ ] CHARACTERS で陣営ごとにカードが並ぶ
- [ ] 検索：`ばっきー`（ひらがな）、`sentry`（英語）、`盾`（能力）でヒットする
- [ ] 陣営フィルターと検索を同時に使える／該当なしでメッセージが出る
- [ ] カードクリックでモーダル → ESC・背景クリック・CLOSEで閉じる
- [ ] `characters.html#doom` のようにURLで直接ファイルを開ける
- [ ] スマホ幅（DevToolsのデバイスモード）で横スクロールが出ない・メニューが折りたたまれる

## GitHub Pages で公開

1. GitHubで新しいリポジトリを作成（例：`doomsday-guide`、Public）
2. このフォルダの中身をリポジトリ直下に push
   ```bash
   cd doomsday-guide
   git init
   git add .
   git commit -m "Initial release"
   git branch -M main
   git remote add origin https://github.com/<ユーザー名>/doomsday-guide.git
   git push -u origin main
   ```
3. リポジトリの **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** / **/(root)** → Save
4. 1〜2分後に `https://<ユーザー名>.github.io/doomsday-guide/` で公開される

パスはすべて相対パスなので、サブディレクトリ配下でもそのまま動きます。
`.nojekyll` は Jekyll 処理を無効化するためのファイルです（消さないでください）。

## キャラクターの追加

`data/characters.json` にオブジェクトを1つ追加するだけで一覧・フィルター・検索・モーダルに反映されます。

```json
{
  "id": "unique-id",
  "name": "日本語名",
  "englishName": "ENGLISH NAME",
  "alias": "ヒーロー名・通称",
  "aliasEn": "HERO NAME",
  "actor": "演者名",
  "faction": "MCU",
  "image": "assets/characters/unique-id.jpg",
  "description": "一言紹介（カードに表示）",
  "ability": "能力・特徴",
  "history": ["重要な過去の出来事1", "出来事2"],
  "lastStatus": "最後に確認できる状態",
  "works": ["作品名"],
  "memo": "個人的な補足・覚え方",
  "doomsday": { "status": "CONFIRMED", "note": "出典・根拠のメモ" }
}
```

- `faction`：文字列、または配列（例：`["MCU", "NEW AVENGERS"]`）。配列の先頭が「所属表示・一覧での配置先」になり、残りの陣営のフィルターにも表示されます。
- `doomsday.status`：`CONFIRMED`（公式発表・公式映像で確定）／`REPORTED`（報道ベース）／`UNCONFIRMED`（未確認）。キャラクター情報とは分けて管理しています。
- 新しい陣営を増やす場合は `js/characters.js` の `FACTIONS` に1行追加します。

## 画像について

- `image` が空、またはファイルが読み込めない場合は、イニシャル入りの共通プレースホルダーを自動表示します（レイアウトは崩れません）。
- 推奨比率は **4:5**（例：800×1000px）。`assets/characters/` に置いて `image` にパスを書きます。
- 公式スクリーンショット・宣材写真の無断転載はしないでください。使用許諾を得た画像、自作イラスト、利用条件を確認した素材のみを使用してください。

## データの方針

- 掲載内容は公開済みの作品・公式発表・報道に基づいています。Doomsday本編の役柄・ストーリーは未公開のため記載していません。
- 参戦ステータスは 2026年12月時点の情報です。公開前後に追加発表があれば `doomsday` 欄を更新してください。

## 構成

```
doomsday-guide/
├── index.html / characters.html / timeline.html / glossary.html
├── css/   style.css（変数・部品） layout.css（ページ） responsive.css（ブレークポイント）
├── js/    main.js（共通：ヘッダー/検索正規化/安全なDOM生成） + 各ページ用
├── data/  characters.json / timeline.json / glossary.json
└── assets/ characters/ backgrounds/ icons/
```

---
非公式ファンメイドサイトです。Marvel Studios、The Walt Disney Company とは関係ありません。
