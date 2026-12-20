# Gin Rummy Playroom v1.0.0 の公開手順

[README](../README.md) · [開発ガイド](DEVELOPMENT.md)

初公開版のタグは `v1.0.0`、リポジトリ名の例は `gin-rummy-playroom` です。

## 公開ファイルを作る

用意済みの `output/github-upload/` から公開する場合は次の節へ進みます。フォークしたソースから用意する場合は Node.js 22 以上で次を実行します。

```sh
npm ci
npm run build:book
npm test
npm run release
```

[公開用スクリプト](../scripts/prepare-github.mjs) は単体HTMLを再ビルドし、同じファイル一覧からアップロード用の2組とRelease用のZIPを作ります。ZIPを読み戻して全ファイルの内容を照合します。出力先がすでに存在すると停止します。別名で作るには `npm run release -- github-upload-next` を使います。

## GitHubに手動でアップロードする

空のリポジトリを用意します。GitHub側で README やライセンスを作る必要はありません。次の順で、それぞれリポジトリのルートに **フォルダーの中身** をアップロードしてコミットします。

| 手順 | アップロード元 | ルートに並ぶもの |
| --- | --- | --- |
| 1 | `01-game/` | `index.html`、`src/`、`assets/`、`dist/`、`docs/`、README、ライセンスなど |
| 2 | `02-development/` | `package.json`、`package-lock.json`、`scripts/`、`tests/` |

`.nojekyll`、`.gitattributes`、`.gitignore` も含めてください。アップロード後にルートの一覧で確認します。`01-game`、`02-development` という親フォルダーや ZIP 自体はリポジトリに置きません。更新時は前の版だけにあったファイルが残っていないか確認します。

## GitHub Pagesで遊べるようにする

リポジトリの **Settings → Pages** で **Deploy from a branch** を選び、公開ブランチ（例 `main`）と `/ (root)` を指定します。公開先を開き、部屋に4人と代打3件が出ること、プレイガイドが開くことを確認します。

- ユーザーページ用リポジトリなら `https://<ユーザー名>.github.io/`
- プロジェクトページなら `https://<ユーザー名>.github.io/gin-rummy-playroom/`

どちらでも同じ相対パスを使います。独自のサーバー処理や公開先でのビルドは不要です。

## Releaseを作る

2組のアップロードを終えたコミットにタグ `v1.0.0` を付け、タイトルを **Gin Rummy Playroom v1.0.0** とします。`output/github-upload/gin-rummy-playroom-v1.0.0.zip` を添付します。公開前に展開して `index.html` を直接開き、オフラインで遊べることを確認してください。

次の版では `package.json`、`package-lock.json`、`index.html` のタイトルと部屋の表記、日英README、この手順の版番号をそろえます。新しいモジュールや画像を追加したときは公開用スクリプトのファイル一覧も更新し、ZIPを空の場所に展開してビルドとテストを再確認します。
